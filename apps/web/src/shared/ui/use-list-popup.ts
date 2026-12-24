"use client"

import { type RefObject, useCallback, useEffect, useLayoutEffect, useState } from "react"

/** Below this width a list opens as a sheet from the foot of the screen (`.picker` in globals.css). */
const PHONE = 640

/**
 * The list of a `Select` or a `SuggestInput`: a `popover="manual"` in the top layer, so no card, table or panel cuts
 * it off, hung under its field, or over it where it would not fit and there is more room. It is as wide as its longest row allows and keeps
 * that width while it is searched. A press outside closes it; it follows its field when the page scrolls. On a phone
 * it is a sheet from the foot of the screen, unless `sheet` is false. With `own` it is as wide as what it holds and no
 * wider (a calendar), however wide its field.
 */
export function useListPopup(anchor: RefObject<HTMLElement | null>, pop: RefObject<HTMLElement | null>, onOpen?: () => void, sheet = true, own = false) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  useLayoutEffect(() => {
    const el = pop.current
    const a = anchor.current
    if (!el || !a || !open) return
    el.showPopover()
    let [width, height] = [0, 0]
    const place = () => {
      const phone = sheet && window.innerWidth < PHONE
      el.toggleAttribute("data-sheet", phone)
      if (phone) {
        el.removeAttribute("style")
        width = 0
        return
      }
      const r = a.getBoundingClientRect()
      const [vw, vh] = [document.documentElement.clientWidth, window.innerHeight]
      if (!width) {
        el.style.width = "max-content"
        width = Math.min(Math.max(own ? 0 : Math.ceil(r.width), Math.min(Math.ceil(el.getBoundingClientRect().width), 520)), vw - 24)
        el.style.width = `${width}px`
        height = Math.min(420, el.offsetHeight)
      }
      const below = vh - r.bottom - 18
      const above = r.top - 18
      const up = below < height && above > below
      el.style.width = `${width}px`
      el.style.left = `${Math.round(Math.max(12, Math.min(r.left, vw - width - 12)))}px`
      el.style.maxHeight = `${Math.round(Math.min(420, up ? above : below))}px`
      el.style.top = up ? "auto" : `${Math.round(r.bottom + 6)}px`
      el.style.bottom = up ? `${Math.round(vh - r.top + 6)}px` : "auto"
    }
    place()
    onOpen?.()
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      // a press on the backdrop of the phone's sheet lands on the sheet itself, outside its box
      const box = el.getBoundingClientRect()
      if (el.contains(t) && e.clientY >= box.top) return
      const label = a.closest("label")
      if (a.contains(t) || (t !== el && label?.contains(t) && !el.contains(t))) return
      close()
    }
    const onScroll = (e: Event) => {
      if (!el.contains(e.target as Node)) place()
    }
    document.addEventListener("pointerdown", onDown, true)
    window.addEventListener("scroll", onScroll, true)
    window.addEventListener("resize", place)
    return () => {
      document.removeEventListener("pointerdown", onDown, true)
      window.removeEventListener("scroll", onScroll, true)
      window.removeEventListener("resize", place)
      if (el.isConnected && el.matches(":popover-open")) el.hidePopover()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- placed once each time it opens
  }, [open])

  // a page that goes away while the list is open leaves nothing behind
  useEffect(() => close, [close])
  return { open, setOpen, close }
}
