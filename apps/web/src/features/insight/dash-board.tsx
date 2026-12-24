"use client"

import type { RoleKey } from "@mofhr/contracts"
import { ArrowLeft, ArrowRight, GripVertical, LayoutGrid, Minus, Plus } from "lucide-react"
import { type PointerEvent, type ReactNode, createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Button, buttonClass } from "@/shared/ui/button"
import { Dock } from "@/shared/ui/dock"
import { type Placed, SIZES, WIDGETS, type WidgetId, type WidgetSize, dashCookie, defaultLayout, moveTo, writeLayout } from "./dash-layout"

interface Board {
  layout: Placed[]
  /** Show a layout; `keep` also remembers it for the next visit. */
  show: (next: Placed[], keep?: boolean) => void
  /** The role's cards as the page first came. */
  first: Placed[]
  reset: () => void
  editing: boolean
  setEditing: (on: boolean) => void
}
const BoardContext = createContext<Board | null>(null)
function useBoard(): Board {
  const b = useContext(BoardContext)
  if (!b) throw new Error("DashEdit is missing around the dashboard")
  return b
}

/** Holds the layout for the page's head (the "จัดหน้า" button) and its grid. Give it the role as `key`. */
export function DashEdit({ role, start, children }: { role: RoleKey; start: Placed[]; children: ReactNode }) {
  const [layout, setLayout] = useState(start)
  const [editing, setEditing] = useState(false)
  const show = (next: Placed[], keep = true) => {
    setLayout(next)
    if (keep) document.cookie = `${dashCookie(role)}=${writeLayout(next)}; path=/; max-age=31536000; samesite=lax`
  }
  const first = defaultLayout(role)
  const reset = () => {
    setLayout(first)
    document.cookie = `${dashCookie(role)}=; path=/; max-age=0; samesite=lax`
  }
  return <BoardContext value={{ layout, show, first, reset, editing, setEditing }}>{children}</BoardContext>
}

/** Starts the arranging. The way out is on the bar at the foot, so meanwhile this one steps aside; focus comes back to it. */
export function DashEditButton() {
  const { editing, setEditing } = useBoard()
  const button = useRef<HTMLButtonElement>(null)
  const was = useRef(false)
  useEffect(() => {
    if (was.current && !editing) button.current?.focus({ preventScroll: true })
    was.current = editing
  }, [editing])
  return (
    <button ref={button} type="button" onClick={() => setEditing(true)} className={buttonClass("outline", "md", editing ? "invisible" : undefined)} data-tip="ย้าย ปรับขนาด หรือซ่อนการ์ดในหน้านี้">
      <LayoutGrid className="size-4" aria-hidden />
      จัดหน้า
    </button>
  )
}

const HINT = (
  <>
    <span className="pointer-coarse:hidden">ลากการ์ดเพื่อสลับที่</span>
    <span className="hidden pointer-coarse:inline">ลากที่ปุ่มจุดเพื่อสลับที่</span> · กด – เพื่อซ่อน · เลือกขนาดที่ท้ายการ์ด · ระบบจำให้เอง
  </>
)
const SETTLE = "cubic-bezier(0.2, 0.8, 0.2, 1)"
/** How near the top or the foot of the window a held card scrolls the page. */
const EDGE = 110

interface Drag {
  id: WidgetId
  el: HTMLElement
  /** Where on the card it is held, and where the pointer is now. */
  grab: { x: number; y: number }
  at: { x: number; y: number }
  /** The card the pointer last traded places with; it must leave it before they trade again. */
  over: WidgetId | null
  from: Placed[]
  frame: number
}

/**
 * The widgets on their grid. Normally just that; while "จัดหน้า" is on they tremble as an iPhone's do, their contents
 * go still, and each can be dragged, moved by a button, resized or hidden. The others slide out of the way as a card
 * passes. `views` has every size each widget comes in, drawn by the server, so a new size shows at once.
 */
export function DashBoard({ views }: { views: Record<WidgetId, Partial<Record<WidgetSize, ReactNode>>> }) {
  const { layout, show, first, reset, editing, setEditing } = useBoard()
  const grid = useRef<HTMLDivElement>(null)
  const cells = useRef(new Map<WidgetId, HTMLElement>())
  const before = useRef<Map<WidgetId, { x: number; y: number }> | null>(null)
  const latest = useRef(layout)
  const drag = useRef<Drag | null>(null)
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null)
  // While a card is held the elements keep their place in the document and only `order` moves them: taking the held
  // element out of the document would lose the pointer.
  const [held, setHeld] = useState<{ id: WidgetId; dom: WidgetId[] } | null>(null)
  const [said, setSaid] = useState<string | null>(null)
  // once the page has been arranged its charts stay drawn, or each would grow again whenever its card moves
  const [settled, setSettled] = useState(false)

  const on = layout.filter((p) => p.on)
  const off = layout.filter((p) => !p.on)
  const drawn = held ? held.dom.map((id) => on.find((p) => p.id === id)!) : on

  const place = () => {
    const d = drag.current
    const g = grid.current?.getBoundingClientRect()
    if (!d || !g) return
    d.el.style.transform = `translate(${d.at.x - g.left - d.grab.x - d.el.offsetLeft}px, ${d.at.y - g.top - d.grab.y - d.el.offsetTop}px) scale(1.03)`
  }

  /** Change the layout, remembering where every card is so that it can slide from there. */
  const change = (next: Placed[], keep = true) => {
    const g = grid.current?.getBoundingClientRect()
    if (g) before.current = new Map([...cells.current].map(([id, el]) => [id, { x: el.getBoundingClientRect().left - g.left, y: el.getBoundingClientRect().top - g.top }]))
    latest.current = next
    show(next, keep)
  }

  useLayoutEffect(() => {
    latest.current = layout
    const was = before.current
    before.current = null
    const g = grid.current?.getBoundingClientRect()
    if (!was || !g) return
    place()
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    for (const [id, el] of cells.current) {
      if (id === drag.current?.id) continue
      for (const a of el.getAnimations()) if (a.id === "slide") a.cancel()
      const p = was.get(id)
      const r = el.getBoundingClientRect()
      const [dx, dy] = p ? [p.x - (r.left - g.left), p.y - (r.top - g.top)] : [0, 0]
      if (p && !dx && !dy) continue
      el.animate(p ? [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }] : [{ opacity: 0, transform: "scale(0.9)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: SETTLE, id: "slide" })
    }
  }, [layout])

  // ── dragging ──
  const tick = () => {
    const d = drag.current
    if (!d || !grid.current) return
    const foot = window.innerHeight - EDGE
    // down only while cards are still below: a held card stretches the page, which would otherwise scroll for ever
    const near = d.at.y < EDGE ? d.at.y - EDGE : d.at.y > foot && grid.current.getBoundingClientRect().bottom > foot ? d.at.y - foot : 0
    if (near) window.scrollBy({ top: near / 6, behavior: "instant" })
    place()
    const g = grid.current.getBoundingClientRect()
    const x = d.at.x - g.left
    const y = d.at.y - g.top
    // the cells of the grid, not where a sliding card happens to be drawn
    const under = [...cells.current].find(([, el]) => x >= el.offsetLeft && x < el.offsetLeft + el.offsetWidth && y >= el.offsetTop && y < el.offsetTop + el.offsetHeight)?.[0] ?? null
    if (!under || under === d.id) d.over = null
    else if (under !== d.over) {
      d.over = under
      change(moveTo(latest.current, d.id, under), false)
    }
    d.frame = requestAnimationFrame(tick)
  }
  const lift = (e: PointerEvent<HTMLElement>, id: WidgetId) => {
    const el = cells.current.get(id)
    const at = e.target as Element
    // a finger drags by the grip only: anywhere else it scrolls the page
    if (!el || e.button !== 0 || drag.current || at.closest("button") || (e.pointerType === "touch" && !at.closest("[data-grip]"))) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const r = el.getBoundingClientRect()
    drag.current = { id, el, grab: { x: e.clientX - r.left, y: e.clientY - r.top }, at: { x: e.clientX, y: e.clientY }, over: null, from: layout, frame: 0 }
    setHeld({ id, dom: on.map((p) => p.id) })
    drag.current.frame = requestAnimationFrame(tick)
  }
  const drop = (undo = false) => {
    const d = drag.current
    if (!d) return
    cancelAnimationFrame(d.frame)
    const at = d.el.style.transform
    d.el.style.transform = ""
    drag.current = null
    setHeld(null)
    if (undo) return change(d.from)
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) d.el.animate([{ transform: at }, { transform: "none" }], { duration: 260, easing: SETTLE, id: "slide" })
    if (latest.current !== d.from) {
      show(latest.current)
      tell(latest.current, d.id)
    }
  }

  // ── the buttons ──
  const tell = (next: Placed[], id: WidgetId) => {
    const list = next.filter((p) => p.on)
    setSaid(`ย้าย “${WIDGETS[id].name}” ไปลำดับที่ ${list.findIndex((p) => p.id === id) + 1} จาก ${list.length} แล้ว`)
  }
  const step = (id: WidgetId, by: -1 | 1) => {
    const to = on[on.findIndex((p) => p.id === id) + by]
    if (!to) return
    const next = moveTo(layout, id, to.id)
    change(next)
    tell(next, id)
  }
  const resize = (id: WidgetId, size: WidgetSize) => {
    change(layout.map((p) => (p.id === id ? { ...p, size } : p)))
    setSaid(`ปรับ “${WIDGETS[id].name}” เป็นขนาด${SIZES[size].label}แล้ว`)
  }
  const hide = (id: WidgetId) => {
    change(layout.map((p) => (p.id === id ? { ...p, on: false } : p)))
    setSaid(`ซ่อน “${WIDGETS[id].name}” แล้ว เพิ่มกลับได้ที่ใต้การ์ดทั้งหมด`)
  }
  const add = (id: WidgetId) => {
    const one = layout.find((p) => p.id === id)!
    change([...layout.filter((p) => p.id !== id), { ...one, on: true }])
    setSaid(`เพิ่ม “${WIDGETS[id].name}” ไว้ท้ายสุดแล้ว`)
  }

  useEffect(() => {
    if (!editing) return setSaid(null)
    setSettled(true)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (drag.current) drop(true)
      else setEditing(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [editing])
  useEffect(
    () => () => {
      if (drag.current) cancelAnimationFrame(drag.current.frame)
      if (hold.current) clearTimeout(hold.current.timer)
    },
    [],
  )

  // ── a finger held on a card starts it too, as on an iPhone ──
  const release = () => {
    if (hold.current) clearTimeout(hold.current.timer)
    hold.current = null
  }
  const press = (e: PointerEvent<HTMLElement>) => {
    if (editing || e.pointerType !== "touch" || (e.target as Element).closest("a, button, input, select, label")) return
    release()
    const timer = setTimeout(() => {
      window.getSelection()?.removeAllRanges()
      setEditing(true)
    }, 550)
    hold.current = { timer, x: e.clientX, y: e.clientY }
  }
  const stray = (e: PointerEvent<HTMLElement>) => {
    if (hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > 8) release()
  }

  return (
    <>
      <div ref={grid} data-settled={settled || undefined} className="relative grid auto-rows-[242px] grid-flow-dense grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {drawn.map((p) => {
          const { name, sizes } = WIDGETS[p.id]
          const at = on.indexOf(p)
          return (
            <div
              key={p.id}
              ref={(el) => {
                if (!el) return
                cells.current.set(p.id, el)
                return () => void cells.current.delete(p.id)
              }}
              data-widget={p.id}
              style={{ order: at }}
              className={cn("relative min-h-0 min-w-0", SIZES[p.size].span, held?.id === p.id && "z-10")}
              onPointerDown={press}
              onPointerMove={stray}
              onPointerUp={release}
              onPointerCancel={release}
            >
              <div className={cn("h-full", editing && held?.id !== p.id && "widget-shake", held?.id === p.id && "shadow-float rounded-card")}>
                <div className="h-full" inert={editing}>
                  {views[p.id][p.size]}
                </div>
                {editing ? (
                  <div
                    role="group"
                    aria-label={`จัดการ์ด ${name}`}
                    className={cn("ring-primary/25 rounded-card absolute inset-0 touch-pan-y ring-2 select-none", held?.id === p.id ? "ring-primary cursor-grabbing" : "cursor-grab")}
                    onPointerDown={(e) => lift(e, p.id)}
                    onPointerMove={(e) => {
                      if (drag.current) drag.current.at = { x: e.clientX, y: e.clientY }
                    }}
                    onPointerUp={() => drop()}
                    onPointerCancel={() => drop()}
                  >
                    <button type="button" onClick={() => hide(p.id)} aria-label={`ซ่อน ${name}`} data-tip="ซ่อนการ์ดนี้" className="bg-ink text-primary-fg shadow-raised hover:bg-danger absolute -top-2.5 -left-2.5 grid size-8 place-items-center rounded-full transition-colors">
                      <Minus className="size-4" strokeWidth={3} aria-hidden />
                    </button>
                    <div className="bg-surface border-line shadow-float absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full border p-1">
                      <span data-grip className="text-muted grid size-8 touch-none place-items-center" aria-hidden>
                        <GripVertical className="size-4" />
                      </span>
                      <Nudge label={`ย้าย ${name} ไปก่อนหน้า`} disabled={at === 0} onClick={() => step(p.id, -1)}>
                        <ArrowLeft className="size-4" aria-hidden />
                      </Nudge>
                      <Nudge label={`ย้าย ${name} ไปถัดไป`} disabled={at === on.length - 1} onClick={() => step(p.id, 1)}>
                        <ArrowRight className="size-4" aria-hidden />
                      </Nudge>
                      <span className="bg-line mx-1 h-5 w-px" aria-hidden />
                      {sizes.map((s) => (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={s === p.size}
                          aria-label={`${name} ขนาด${SIZES[s].label}`}
                          onClick={() => s !== p.size && resize(p.id, s)}
                          className={cn("h-8 rounded-full px-2.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors", s === p.size ? "bg-primary text-primary-fg" : "text-ink-2 hover:bg-selected")}
                        >
                          {SIZES[s].label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
      {!on.length ? <p className="text-muted py-10 text-center text-[14px]">ซ่อนการ์ดไว้ทั้งหมด {editing ? "เลือกการ์ดด้านล่างเพื่อเพิ่มกลับ" : "กด “จัดหน้า” เพื่อเพิ่มกลับ"}</p> : null}
      {editing && off.length ? (
        <section aria-label="การ์ดที่ซ่อนไว้" className="border-line-strong rounded-card border border-dashed px-5 py-4">
          <h2 className="text-[14px] font-semibold">การ์ดที่ซ่อนไว้</h2>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {off.map((p) => (
              <Button key={p.id} variant="outline" onClick={() => add(p.id)} aria-label={`เพิ่ม ${WIDGETS[p.id].name}`}>
                <Plus className="text-primary size-4" aria-hidden />
                {WIDGETS[p.id].name}
              </Button>
            ))}
          </div>
        </section>
      ) : null}
      {editing ? (
        <Dock title="กำลังจัดหน้าภาพรวม" note={said ?? HINT}>
          <Button
            variant="inverse-quiet"
            onClick={() => {
              change(first)
              reset()
              setSaid("คืนการ์ดทุกใบเป็นแบบเริ่มต้นแล้ว")
            }}
          >
            คืนค่าเริ่มต้น
          </Button>
          <Button variant="inverse" autoFocus onClick={() => setEditing(false)}>
            เสร็จ
          </Button>
        </Dock>
      ) : null}
    </>
  )
}

function Nudge({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className="text-ink-2 hover:bg-selected disabled:text-faint grid size-8 place-items-center rounded-full transition-colors disabled:hover:bg-transparent">
      {children}
    </button>
  )
}
