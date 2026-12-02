"use client"

// Ported from the MFA POC apps/web/src/features/connect/components/org-canvas.tsx (read-only source), adapted to HR's org data.
// The camera over the sheet: pan (drag, wheel, arrow keys), zoom (Ctrl / Cmd + wheel, pinch, + / -), and flights that
// tween the view. A press that does not move is a tap and reports the card under it.

import { type KeyboardEvent, type PointerEvent, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { clamp, easeOut, lerp, reducedMotion } from "./org-tween"

export type View = { x: number; y: number; k: number }
export const MIN_ZOOM = 0.2
export const MAX_ZOOM = 1.6
export const ZOOM_STEP = 1.25
const FLIGHT_MS = 520

type Gesture = { x: number; y: number; view: View; distance?: number; moved: number; card?: string | null }

export function useCamera(frameRef: RefObject<HTMLDivElement | null>, on: { tap: (cardId: string | null) => void; fit: () => void }) {
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 0.8 })
  const viewRef = useRef(view)
  useLayoutEffect(() => {
    viewRef.current = view
  })
  const flight = useRef(0)
  const stopFlight = useCallback(() => cancelAnimationFrame(flight.current), [])
  const flyTo = useCallback((target: View) => {
    cancelAnimationFrame(flight.current)
    if (reducedMotion()) return setView(target)
    const from = viewRef.current
    const began = performance.now()
    const step = (now: number) => {
      const e = easeOut(Math.min(1, (now - began) / FLIGHT_MS))
      setView({ x: lerp(from.x, target.x, e), y: lerp(from.y, target.y, e), k: lerp(from.k, target.k, e) })
      if (e < 1) flight.current = requestAnimationFrame(step)
    }
    flight.current = requestAnimationFrame(step)
  }, [])

  // Ctrl / Cmd + wheel (and a trackpad pinch, which the browser sends as one) zooms about the pointer; a plain wheel
  // or two-finger scroll moves the sheet. React's wheel listener is passive, so this one is native.
  useEffect(() => {
    const node = frameRef.current
    if (!node) return
    const onWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault()
      stopFlight()
      const box = node.getBoundingClientRect()
      const px = event.clientX - box.left
      const py = event.clientY - box.top
      setView((current) => {
        if (!event.ctrlKey && !event.metaKey) return { ...current, x: current.x - event.deltaX, y: current.y - event.deltaY }
        const k = clamp(current.k * Math.exp(-event.deltaY / 250), MIN_ZOOM, MAX_ZOOM)
        return { k, x: px - ((px - current.x) / current.k) * k, y: py - ((py - current.y) / current.k) * k }
      })
    }
    node.addEventListener("wheel", onWheel, { passive: false })
    return () => node.removeEventListener("wheel", onWheel)
  }, [frameRef, stopFlight])

  const zoomBy = (factor: number) => {
    const node = frameRef.current
    if (!node) return
    const px = node.clientWidth / 2
    const py = node.clientHeight / 2
    const current = viewRef.current
    const k = clamp(current.k * factor, MIN_ZOOM, MAX_ZOOM)
    flyTo({ k, x: px - ((px - current.x) / current.k) * k, y: py - ((py - current.y) / current.k) * k })
  }

  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<Gesture | null>(null)
  const [dragging, setDragging] = useState(false)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as Element).closest("button, a, [data-minimap]")) return
    stopFlight()
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const points = [...pointers.current.values()]
    gesture.current =
      points.length === 2
        ? {
            x: (points[0]!.x + points[1]!.x) / 2,
            y: (points[0]!.y + points[1]!.y) / 2,
            view,
            distance: Math.hypot(points[0]!.x - points[1]!.x, points[0]!.y - points[1]!.y),
            moved: 99,
          }
        : { x: event.clientX, y: event.clientY, view, moved: 0, card: (event.target as Element).closest<HTMLElement>("[data-node-id]")?.dataset.nodeId ?? null }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const start = gesture.current
    const points = [...pointers.current.values()]
    if (points.length === 2 && start.distance) {
      const box = frameRef.current!.getBoundingClientRect()
      const cx = (points[0]!.x + points[1]!.x) / 2
      const cy = (points[0]!.y + points[1]!.y) / 2
      const k = clamp(start.view.k * (Math.hypot(points[0]!.x - points[1]!.x, points[0]!.y - points[1]!.y) / start.distance), MIN_ZOOM, MAX_ZOOM)
      const px = start.x - box.left
      const py = start.y - box.top
      setView({ k, x: px - ((px - start.view.x) / start.view.k) * k + (cx - start.x), y: py - ((py - start.view.y) / start.view.k) * k + (cy - start.y) })
      return
    }
    start.moved = Math.max(start.moved, Math.hypot(event.clientX - start.x, event.clientY - start.y))
    if (start.moved > 4) setDragging(true)
    setView({ ...start.view, x: start.view.x + event.clientX - start.x, y: start.view.y + event.clientY - start.y })
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current
    pointers.current.delete(event.pointerId)
    // A press that did not move is a tap: on a card it selects that card's line of command, on the sheet clears it.
    if (start && start.moved <= 4 && pointers.current.size === 0) on.tap(start.card ?? null)
    const rest = [...pointers.current.values()][0]
    gesture.current = rest ? { x: rest.x, y: rest.y, view: viewRef.current, moved: 99 } : null
    if (!rest) setDragging(false)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Keys typed in a button or link inside the sheet are theirs, not the camera's.
    if (event.target !== event.currentTarget) return
    const step = event.shiftKey ? 240 : 60
    const move = ({ ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] } as Record<string, [number, number]>)[event.key]
    if (move) {
      event.preventDefault()
      const current = viewRef.current
      flyTo({ ...current, x: current.x + move[0], y: current.y + move[1] })
    } else if (event.key === "+" || event.key === "=") zoomBy(ZOOM_STEP)
    else if (event.key === "-") zoomBy(1 / ZOOM_STEP)
    else if (event.key === "0") on.fit()
    else if (event.key === "Escape") on.tap(null)
  }

  return {
    view,
    setView,
    viewRef,
    flyTo,
    stopFlight,
    zoomBy,
    dragging,
    isGesturing: () => gesture.current !== null,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onKeyDown },
  }
}
