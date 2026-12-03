"use client"

import { useEffect, useRef } from "react"

/**
 * One tooltip for the whole app. Any element with `data-tip="..."` explains itself on hover (after a short
 * pause) or keyboard focus — server components only add the attribute. The bubble is a manual popover, so it
 * sits in the top layer above menus too. Touch does not trigger it; a new line in the text starts a new line.
 */
export function TooltipLayer() {
  const tip = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = tip.current
    if (!el) return
    let timer: ReturnType<typeof setTimeout> | undefined
    let current: HTMLElement | null = null
    let shownAt = 0

    const hide = () => {
      clearTimeout(timer)
      if (current) current.removeAttribute("aria-describedby")
      current = null
      if (el.matches(":popover-open")) {
        el.hidePopover()
        shownAt = Date.now()
      }
    }
    const show = (target: HTMLElement) => {
      const text = target.dataset.tip
      if (!text || !target.isConnected) return
      el.textContent = text
      el.dataset.side = "bottom"
      if (!el.matches(":popover-open")) el.showPopover()
      const r = target.getBoundingClientRect()
      const t = el.getBoundingClientRect()
      const below = r.bottom + 8 + t.height <= window.innerHeight - 8
      const top = below ? r.bottom + 8 : r.top - 8 - t.height
      const left = Math.min(Math.max(8, r.left + r.width / 2 - t.width / 2), window.innerWidth - t.width - 8)
      el.dataset.side = below ? "bottom" : "top"
      el.style.top = `${Math.round(top)}px`
      el.style.left = `${Math.round(left)}px`
      target.setAttribute("aria-describedby", el.id)
    }
    const arm = (target: HTMLElement | null) => {
      if (target === current) return
      hide()
      if (!target) return
      current = target
      // Moving from one tip straight to the next shows it at once, as macOS does.
      const wait = Date.now() - shownAt < 400 ? 0 : 380
      timer = setTimeout(() => show(target), wait)
    }

    const onOver = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      arm(e.target instanceof Element ? e.target.closest<HTMLElement>("[data-tip]") : null)
    }
    const onOut = (e: PointerEvent) => {
      if (current && !current.contains(e.relatedTarget as Node | null)) hide()
    }
    const onFocus = (e: FocusEvent) => {
      if (!(e.target instanceof Element)) return
      const t = e.target.closest<HTMLElement>("[data-tip]")
      if (t && e.target.matches(":focus-visible")) arm(t)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide()
    }
    document.addEventListener("pointerover", onOver)
    document.addEventListener("pointerout", onOut)
    document.addEventListener("pointerdown", hide, true)
    document.addEventListener("focusin", onFocus)
    document.addEventListener("focusout", hide)
    document.addEventListener("keydown", onKey)
    window.addEventListener("scroll", hide, true)
    window.addEventListener("resize", hide)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("pointerover", onOver)
      document.removeEventListener("pointerout", onOut)
      document.removeEventListener("pointerdown", hide, true)
      document.removeEventListener("focusin", onFocus)
      document.removeEventListener("focusout", hide)
      document.removeEventListener("keydown", onKey)
      window.removeEventListener("scroll", hide, true)
      window.removeEventListener("resize", hide)
    }
  }, [])

  return <div ref={tip} id="app-tooltip" popover="manual" role="tooltip" className="tip" />
}
