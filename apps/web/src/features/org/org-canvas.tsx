"use client"

// Ported from the MFA POC apps/web/src/features/connect/components/org-canvas.tsx (read-only source), adapted to HR's org data.
// The organisation chart as a canvas: the layout is worked out in org-layout.ts, so every card and every line glides
// between two states (a branch opening or closing, the camera moving to a unit), and the line of command from the root
// down to the card under the pointer (or the one clicked) lights up. The minimap keeps the whole chart in sight.
// Drag or scroll to move, Ctrl / Cmd + wheel or a pinch to zoom. The camera (use-camera.ts), the tween (org-tween.ts),
// the cards (org-cards.tsx) and the toolbar (org-toolbar.tsx) are split out of what was one 1,600-line file.

import type { UnitDto } from "@mofhr/contracts"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { UnitCard, cardSize } from "./org-cards"
import { bounds, connector, layoutTree, type Box, type LayoutTree, type Orientation } from "./org-layout"
import { lineOfCommand, type OrgIndex } from "./org-model"
import { OrgMinimap } from "./org-minimap"
import { OrgBreadcrumb, OrgToolbar } from "./org-toolbar"
import { clamp, TWEEN_MS, useTweenedLayout } from "./org-tween"
import { MAX_ZOOM, MIN_ZOOM, useCamera, ZOOM_STEP, type View } from "./use-camera"

// The connectors keep their width on the screen at every zoom (non-scaling strokes): plain lines 2px, the line of
// command from the root to the lit card 3.5px in the brand colour.
const LINE_PX = 2
const LIT_LINE_PX = 3.5
const TOP_MARGIN = 24

/** The dotted sheet's spacing on screen: 20 chart px, doubled until it is at least 12 screen px apart. */
const dotGrid = (k: number) => 20 * k * 2 ** Math.max(0, Math.ceil(Math.log2(12 / (20 * k))))

/** Below this zoom a card's small print cannot be read, so the card shows its name and vacancy only, in large type. */
const COMPACT_BELOW = 0.58
/** The smallest zoom "พอดีจอ" goes to top-down: under it even the compact card's name is too small. */
const READABLE = 0.5

/** `start` is a unit the page was opened at: the first view is of its branch; `wayTo` are units whose way down is open too. */
export function OrgCanvas({ index, selectedId, vacantOnly = false, onSelect, onOpenUnit, start, wayTo }: { index: OrgIndex; selectedId: string | null; vacantOnly?: boolean; onSelect: (id: string | null) => void; onOpenUnit: (id: string) => void; start?: string; wayTo?: string[] }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [orientation, setOrientation] = useState<Orientation>("v")
  // Set when the reader turns the chart: once the new layout is drawn, the camera takes it in.
  const refit = useRef(false)
  const instant = useRef(false)
  // The root and the path down to the selected unit start open.
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set([index.root.id, ...index.path(selectedId ?? index.root.id).map((u) => u.id), ...(wayTo ?? []).flatMap((id) => index.path(id).slice(0, -1).map((u) => u.id))]))
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [frameSize, setFrameSize] = useState({ w: 0, h: 0 })

  // A unit chosen from outside (the positions panel, a link): its path opens and the camera goes to it.
  const [lastSelected, setLastSelected] = useState(selectedId)
  const pendingFocus = useRef<string | null>(null)
  if (selectedId !== lastSelected) {
    setLastSelected(selectedId)
    if (selectedId) setOpenIds((cur) => new Set([...cur, ...index.path(selectedId).slice(0, -1).map((u) => u.id)]))
  }

  const openTree = useMemo((): LayoutTree => {
    const build = (unit: UnitDto): LayoutTree => ({
      id: unit.id,
      ...cardSize(unit, unit.id === index.root.id),
      children: openIds.has(unit.id) ? index.children(unit.id).map(build) : [],
    })
    return build(index.root)
  }, [index, openIds])
  const layout = useMemo(() => layoutTree(openTree, orientation), [openTree, orientation])
  const frame = useTweenedLayout(layout, instant)

  const fitCamera = useRef<() => void>(() => {})
  const camera = useCamera(frameRef, {
    tap: (id) => onSelect(id),
    fit: () => fitCamera.current(),
  })
  const { view, setView, viewRef, flyTo, stopFlight } = camera

  /** The view that shows a box whole, at no more than `maxK`: top-down its top just under the margin, centred
   *  across; left to right its left side in from the frame's edge, centred down. */
  const viewOf = useCallback(
    (box: Box, maxK: number): View | null => {
      const node = frameRef.current
      if (!node) return null
      const w = node.clientWidth
      const h = node.clientHeight
      const k = clamp(Math.min((w - 96) / Math.max(box.w, 1), (h - TOP_MARGIN - 24) / Math.max(box.h, 1), maxK), MIN_ZOOM, MAX_ZOOM)
      if (orientation === "h") return { k, x: Math.max(48, (w - box.w * k) / 2) - box.x * k, y: Math.max(TOP_MARGIN, TOP_MARGIN + (h - TOP_MARGIN - 24 - box.h * k) / 2) - box.y * k }
      return { k, x: (w - box.w * k) / 2 - box.x * k, y: TOP_MARGIN - box.y * k }
    },
    [orientation],
  )
  /** "พอดีจอ": the whole open chart when it can still be read; when it is too tall for that, its full width at a
   *  zoom the cards can be read at, from the top, the rest a scroll away. */
  const fit = useCallback(() => {
    const all = bounds(layout.boxes.values())
    const target = viewOf(all, 1)
    const node = frameRef.current
    if (!target || !node) return
    if (target.k >= READABLE || orientation === "h") return flyTo(target)
    const k = clamp((node.clientWidth - 48) / Math.max(all.w, 1), READABLE, 1)
    flyTo({ k, x: Math.max(24, (node.clientWidth - all.w * k) / 2) - all.x * k, y: TOP_MARGIN - all.y * k })
  }, [layout, viewOf, flyTo, orientation])
  useEffect(() => {
    fitCamera.current = fit
  }, [fit])

  /** A card in the frame, at the zoom in use (or closer): top-down in the middle a third of the way down, left to
   *  right a third of the way across in the middle — where what hangs below it has room. */
  const focus = useCallback(
    (id: string) => {
      const box = layout.boxes.get(id)
      const node = frameRef.current
      if (!box || !node) return
      const k = Math.max(viewRef.current.k, 0.75)
      const across = orientation === "h" ? 1 / 3 : 1 / 2
      const down = orientation === "h" ? 1 / 2 : 1 / 3
      flyTo({ k, x: node.clientWidth * across - (box.x + box.w / 2) * k, y: Math.max(TOP_MARGIN, node.clientHeight * down - (box.h / 2) * k) - box.y * k })
    },
    [layout, orientation, viewRef, flyTo],
  )

  // First paint: the whole open chart in the frame — or, when that would be too small to read, the selected unit.
  const placed = useRef(false)
  useLayoutEffect(() => {
    const node = frameRef.current
    if (!node) return
    const observer = new ResizeObserver(() => setFrameSize({ w: node.clientWidth, h: node.clientHeight }))
    observer.observe(node)
    let raf = 0
    if (!placed.current) {
      placed.current = true
      const fitted = viewOf(bounds(layout.boxes.values()), 1)
      const rootBox = layout.boxes.get(index.root.id)
      // opened at one unit: that unit at the top with what is open under it, at a zoom its cards can be read at
      const own = start ? layout.boxes.get(start) : undefined
      let near: View | null = null
      if (own && start) {
        const branch = bounds([...layout.boxes.keys()].filter((key) => lineOfCommand(key, layout.links).has(start)).map((key) => layout.boxes.get(key)!))
        const k = clamp(Math.min((node.clientWidth - 96) / Math.max(branch.w, 1), (node.clientHeight - TOP_MARGIN * 2) / Math.max(branch.h, 1)), 0.8, 1)
        near = { k, x: node.clientWidth / 2 - (branch.x + branch.w / 2) * k, y: TOP_MARGIN - own.y * k }
      }
      const target = near ?? (fitted && fitted.k < 0.5 && rootBox ? { k: 0.6, x: node.clientWidth / 2 - (rootBox.x + rootBox.w / 2) * 0.6, y: TOP_MARGIN - rootBox.y * 0.6 } : fitted)
      if (target)
        raf = requestAnimationFrame(() => {
          raf = 0
          setView(target)
        })
    }
    return () => {
      observer.disconnect()
      // Cancelled before it ran (Strict Mode runs this twice): the next run places the chart instead.
      if (raf) {
        cancelAnimationFrame(raf)
        placed.current = false
      }
    }
  }, [layout, viewOf, index.root.id, setView, start])

  // The reader turned the chart: the cards glide to their new places while the camera takes the new shape in.
  useEffect(() => {
    if (!refit.current) return
    refit.current = false
    const fitted = viewOf(bounds(layout.boxes.values()), 1)
    if (!fitted) return
    const timer = setTimeout(() => (fitted.k < 0.45 && selectedId && layout.boxes.has(selectedId) ? focus(selectedId) : flyTo(fitted)), 0)
    return () => clearTimeout(timer)
  }, [layout, viewOf, flyTo, focus, selectedId])

  // A unit picked from the breadcrumb or from outside: the camera goes to it once the layout has it.
  const goTo = (id: string) => {
    onSelect(id === index.root.id ? null : id)
    if (layout.boxes.has(id)) return focus(id)
    pendingFocus.current = id
    setOpenIds((cur) => new Set([...cur, ...index.path(id).slice(0, -1).map((u) => u.id)]))
  }
  useEffect(() => {
    const id = pendingFocus.current
    if (!id || !layout.boxes.has(id)) return
    pendingFocus.current = null
    const timer = setTimeout(() => focus(id), TWEEN_MS / 2)
    return () => clearTimeout(timer)
  }, [layout, focus])

  // A branch just opened: if it does not fit where it is, the camera takes it in.
  const reveal = useRef<string | null>(null)
  useEffect(() => {
    const id = reveal.current
    const node = frameRef.current
    if (!id || !node) return
    reveal.current = null
    const ids = [...layout.boxes.keys()].filter((key) => lineOfCommand(key, layout.links).has(id))
    const box = bounds(ids.map((key) => layout.boxes.get(key)!))
    const v = viewRef.current
    const left = box.x * v.k + v.x
    const top = box.y * v.k + v.y
    if (left >= 0 && top >= 0 && left + box.w * v.k <= node.clientWidth && top + box.h * v.k <= node.clientHeight) return
    const target = viewOf(box, v.k)
    if (target) {
      const timer = setTimeout(() => flyTo({ ...target, k: Math.max(target.k, 0.45) }), 80)
      return () => clearTimeout(timer)
    }
  }, [layout, viewOf, flyTo, viewRef])

  const toggle = useCallback((id: string) => {
    setOpenIds((cur) => {
      const next = new Set(cur)
      if (next.has(id)) next.delete(id)
      else {
        next.add(id)
        reveal.current = id
      }
      return next
    })
  }, [])

  // ── Drawing ──
  const lit = useMemo(() => lineOfCommand(hoverId ?? selectedId, frame.links), [hoverId, selectedId, frame.links])
  const sheet = useMemo(() => bounds(frame.boxes.values()), [frame.boxes])
  const lines = useMemo(() => {
    const out: { id: string; d: string; lit: boolean; alpha: number }[] = []
    for (const [id, box] of frame.boxes) {
      const link = frame.links.get(id)
      const parent = link && frame.boxes.get(link.parentId)
      if (!link || !parent) continue
      out.push({ id, d: connector(parent, box, link.route, orientation), lit: lit.has(id) && lit.has(link.parentId), alpha: frame.alpha.get(id) ?? 1 })
    }
    // The lit line is drawn last, over the others where they share a bus.
    return out.sort((a, b) => Number(a.lit) - Number(b.lit))
  }, [frame, lit, orientation])

  const onHover = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || camera.isGesturing()) return
    const id = (event.target as Element).closest<HTMLElement>("[data-node-id]")?.dataset.nodeId ?? null
    if (id !== hoverId) setHoverId(id)
  }

  const viewRect: Box = { x: -view.x / view.k, y: -view.y / view.k, w: frameSize.w / view.k, h: frameSize.h / view.k }
  const focusId = selectedId ?? index.root.id

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <OrgBreadcrumb path={index.path(focusId)} onGoTo={goTo} />
        <OrgToolbar
          orientation={orientation}
          onOrient={(next) => {
            if (next === orientation) return
            refit.current = true
            setOrientation(next)
          }}
          zoom={view.k}
          onZoomIn={() => camera.zoomBy(ZOOM_STEP)}
          onZoomOut={() => camera.zoomBy(1 / ZOOM_STEP)}
          onFit={fit}
          onCentre={() => focus(focusId)}
          onExpandAll={() => setOpenIds(new Set(index.units.map((u) => u.id)))}
          onCollapseAll={() => {
            setOpenIds(new Set([index.root.id]))
            onSelect(null)
          }}
        />
      </div>
      <div
        ref={frameRef}
        role="application"
        aria-label="ผังองค์กร ลากเพื่อเลื่อน ใช้ลูกศรเลื่อน + / − ย่อขยาย"
        tabIndex={0}
        className="canvas-dots bg-surface-muted border-line focus-visible:ring-primary relative h-[min(640px,72vh)] min-h-[420px] touch-none overflow-hidden rounded-card border outline-none select-none focus-visible:ring-2"
        style={{
          cursor: camera.dragging ? "grabbing" : "grab",
          // The dots move and scale with the chart, so a drag reads as one; never denser than 12px on the screen.
          backgroundSize: `${dotGrid(view.k)}px ${dotGrid(view.k)}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
        }}
        {...camera.handlers}
        onPointerMove={(event) => {
          camera.handlers.onPointerMove(event)
          onHover(event)
        }}
        onPointerLeave={() => setHoverId(null)}
      >
        <div className="absolute top-0 left-0" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, transformOrigin: "0 0" }}>
          <svg
            aria-hidden
            className="pointer-events-none absolute overflow-visible"
            style={{ left: sheet.x, top: sheet.y, width: Math.max(sheet.w, 1), height: Math.max(sheet.h, 1) }}
            viewBox={`${sheet.x} ${sheet.y} ${Math.max(sheet.w, 1)} ${Math.max(sheet.h, 1)}`}
          >
            {lines.map((line) => (
              <path
                key={line.id}
                d={line.d}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                opacity={line.alpha}
                className={cn("transition-[stroke] duration-200", line.lit ? "stroke-primary" : "stroke-line-strong")}
                strokeWidth={line.lit ? LIT_LINE_PX : LINE_PX}
              />
            ))}
          </svg>
          {[...frame.boxes].map(([id, box]) => {
            const unit = index.find(id)
            if (!unit) return null
            const alpha = frame.alpha.get(id)
            return (
              <div
                key={id}
                className="absolute"
                style={{
                  width: box.w,
                  height: box.h,
                  transform: `translate(${box.x}px, ${box.y}px)${alpha !== undefined ? ` scale(${0.92 + 0.08 * alpha})` : ""}`,
                  opacity: alpha,
                  pointerEvents: alpha !== undefined && alpha < 0.5 ? "none" : undefined,
                }}
              >
                <UnitCard
                  unit={unit}
                  kids={index.children(id).length}
                  depth={layout.depth.get(id) ?? 0}
                  open={openIds.has(id)}
                  lit={lit.has(id)}
                  current={id === selectedId}
                  compact={view.k < COMPACT_BELOW}
                  dim={vacantOnly && unit.vacant === 0}
                  orientation={orientation}
                  onToggle={toggle}
                  onOpenUnit={onOpenUnit}
                />
              </div>
            )
          })}
        </div>
        <OrgMinimap
          className="absolute bottom-3 left-3 hidden md:block"
          boxes={layout.boxes}
          lit={lit}
          viewRect={viewRect}
          onJump={(x, y) => {
            stopFlight()
            const current = viewRef.current
            setView({ ...current, x: frameSize.w / 2 - x * current.k, y: frameSize.h / 2 - y * current.k })
          }}
        />
      </div>
    </div>
  )
}
