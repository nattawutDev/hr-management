"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"

/**
 * A native `popover="auto"` menu hung under its button. The browser gives light dismiss, Escape and the
 * top layer (so the menu's own frosted glass blurs the page, not the header it opens from); this hook
 * places it under the button (its right edge, or its left edge with align "start") and reports whether it is open.
 */
export function useAnchoredPopover<P extends HTMLElement = HTMLDivElement>(gap = 10, align: "start" | "end" = "end") {
  const id = useId()
  const anchor = useRef<HTMLButtonElement>(null)
  const pop = useRef<P>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const el = pop.current
    if (!el) return
    const place = () => {
      const a = anchor.current
      if (!a) return
      const r = a.getBoundingClientRect()
      el.style.position = "fixed"
      el.style.top = `${Math.round(r.bottom + gap)}px`
      if (align === "start") {
        el.style.left = `${Math.max(12, Math.round(r.left))}px`
        el.style.right = "auto"
        el.style.transformOrigin = "top left"
      } else {
        el.style.right = `${Math.max(12, Math.round(window.innerWidth - r.right))}px`
        el.style.left = "auto"
      }
    }
    const onBefore = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") place()
    }
    const onToggle = (e: Event) => setOpen((e as ToggleEvent).newState === "open")
    const onResize = () => {
      if (el.matches(":popover-open")) place()
    }
    el.addEventListener("beforetoggle", onBefore)
    el.addEventListener("toggle", onToggle)
    window.addEventListener("resize", onResize)
    return () => {
      el.removeEventListener("beforetoggle", onBefore)
      el.removeEventListener("toggle", onToggle)
      window.removeEventListener("resize", onResize)
    }
  }, [gap, align])

  const close = useCallback(() => {
    if (pop.current?.matches(":popover-open")) pop.current.hidePopover()
  }, [])

  return { id, anchor, pop, open, close }
}
