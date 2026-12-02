"use client"

// Ported from the MFA POC apps/web/src/features/connect/components/org-canvas.tsx (read-only source), adapted to HR's org data.
// Cards and lines glide from where they stood to the new layout: a branch opening or closing, the chart turning.

import { useLayoutEffect, useRef, useState } from "react"
import type { Box, Layout, Link } from "./org-layout"

export const TWEEN_MS = 420
export const clamp = (value: number, lo: number, hi: number) => Math.min(Math.max(value, lo), hi)
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

const lerpBox = (a: Box, b: Box, t: number): Box => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) })

export type Frame = { boxes: Map<string, Box>; alpha: Map<string, number>; links: Map<string, Link> }

/** The layout as drawn right now: it follows `layout` over TWEEN_MS. `instant` (a ref) makes the next change jump. */
export function useTweenedLayout(layout: Layout | null, instant: { current: boolean }): Frame {
  const [frame, setFrame] = useState<Frame>(() => ({ boxes: new Map(layout?.boxes), alpha: new Map(), links: new Map(layout?.links) }))
  const drawn = useRef(frame)
  useLayoutEffect(() => {
    drawn.current = frame
  })
  const lastLayout = useRef<Layout | null>(layout)
  useLayoutEffect(() => {
    if (!layout || layout === lastLayout.current) return
    const previous = lastLayout.current
    lastLayout.current = layout
    const from = drawn.current.boxes
    const links = new Map([...(previous?.links ?? []), ...layout.links])
    // Where a card that is not on the sheet yet comes from (or one leaving goes to): its nearest kept ancestor.
    const anchor = (id: string, boxes: Map<string, Box>, size: Box): Box => {
      for (let at = links.get(id)?.parentId; at; at = links.get(at)?.parentId) {
        const box = boxes.get(at)
        if (box) return { x: box.x + box.w / 2 - size.w / 2, y: box.y + box.h / 2 - size.h / 2, w: size.w, h: size.h }
      }
      return size
    }
    const start = new Map<string, Box>()
    const end = new Map<string, Box>()
    const fade = new Map<string, [number, number]>()
    for (const [id, box] of layout.boxes) {
      const was = from.get(id)
      start.set(id, was ?? anchor(id, from, box))
      end.set(id, box)
      if (!was) fade.set(id, [0, 1])
    }
    for (const [id, box] of from) {
      if (layout.boxes.has(id)) continue
      start.set(id, box)
      end.set(id, anchor(id, layout.boxes, box))
      fade.set(id, [1, 0])
    }
    const duration = reducedMotion() || instant.current ? 0 : TWEEN_MS
    instant.current = false
    const began = performance.now()
    let raf = 0
    const step = (now: number) => {
      const p = duration ? Math.min(1, (now - began) / duration) : 1
      const e = easeOut(p)
      const boxes = new Map<string, Box>()
      const alpha = new Map<string, number>()
      for (const [id, a] of start) boxes.set(id, lerpBox(a, end.get(id)!, e))
      for (const [id, [a, b]] of fade) alpha.set(id, lerp(a, b, e))
      if (p < 1) {
        setFrame({ boxes, alpha, links })
        raf = requestAnimationFrame(step)
      } else setFrame({ boxes: new Map(layout.boxes), alpha: new Map(), links: layout.links })
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [layout, instant])
  return frame
}
