"use client"

// Ported from the MFA POC apps/web/src/features/connect/components/org-minimap.tsx (read-only source), adapted to HR's org data.
// Every card of the open chart drawn small, the lit line of command in the brand colour, and the frame's view as a
// rectangle: click or drag on it to go there.

import { type PointerEvent, useMemo, useRef } from "react"
import { cn } from "@/shared/lib/cn"
import { bounds, type Box } from "./org-layout"

const WIDTH = 200
const HEIGHT = 128
const PAD = 8

export function OrgMinimap({
  boxes,
  lit,
  viewRect,
  onJump,
  className,
}: {
  boxes: Map<string, Box>
  lit: Set<string>
  /** What the frame shows, in the chart's own units. */
  viewRect: Box
  /** Centre the frame on this point of the chart. */
  onJump: (x: number, y: number) => void
  className?: string
}) {
  const all = useMemo(() => bounds(boxes.values()), [boxes])
  const scale = Math.min((WIDTH - PAD * 2) / Math.max(all.w, 1), (HEIGHT - PAD * 2) / Math.max(all.h, 1))
  const offsetX = PAD + (WIDTH - PAD * 2 - all.w * scale) / 2 - all.x * scale
  const offsetY = PAD + (HEIGHT - PAD * 2 - all.h * scale) / 2 - all.y * scale
  const dragging = useRef(false)

  const jump = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    onJump((event.clientX - box.left - offsetX) / scale, (event.clientY - box.top - offsetY) / scale)
  }

  return (
    <div data-minimap="" className={cn("bg-surface/90 border-line overflow-hidden rounded-control border shadow-md backdrop-blur", className)}>
      <svg
        role="img"
        aria-label="แผนที่ย่อของผัง"
        width={WIDTH}
        height={HEIGHT}
        className="block cursor-pointer touch-none"
        onPointerDown={(event) => {
          dragging.current = true
          event.currentTarget.setPointerCapture(event.pointerId)
          jump(event)
        }}
        onPointerMove={(event) => dragging.current && jump(event)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <title>แผนที่ย่อของผัง</title>
        {[...boxes].map(([id, box]) => (
          <rect
            key={id}
            x={offsetX + box.x * scale}
            y={offsetY + box.y * scale}
            width={Math.max(box.w * scale, 1.5)}
            height={Math.max(box.h * scale, 1.5)}
            rx={1.5}
            className={lit.has(id) ? "fill-primary" : "fill-line-strong"}
          />
        ))}
        <rect
          x={offsetX + viewRect.x * scale}
          y={offsetY + viewRect.y * scale}
          width={Math.max(viewRect.w * scale, 4)}
          height={Math.max(viewRect.h * scale, 4)}
          rx={3}
          className="fill-primary/10 stroke-primary"
          strokeWidth={1.5}
        />
      </svg>
    </div>
  )
}
