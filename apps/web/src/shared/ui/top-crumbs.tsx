"use client"

import { ChevronRight } from "lucide-react"
import { type ReactNode, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { TOP_CRUMBS_ID } from "@/shared/lib/slots"

/**
 * Puts a page's breadcrumb into the top bar, where the team's Figma (side layout B) shows it. The page keeps its
 * own copy for screens below 1280px, where the top bar has no room for it. Placed before paint, so moving between
 * pages does not flash the bar's fallback.
 *
 * A trail longer than the bar has room for folds from its top level down into one "…" that names what it holds, so the
 * page one is on is always read whole (24 Dec 2026: it used to run off the edge). The side menu shows the levels folded.
 */
export function TopCrumbs({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const line = useRef<HTMLDivElement>(null)
  const more = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => setSlot(document.getElementById(TOP_CRUMBS_ID)), [])
  useLayoutEffect(() => {
    const [at, mark] = [line.current, more.current]
    if (!slot || !at || !mark) return
    const fit = () => {
      const crumbs = [...at.querySelectorAll<HTMLElement>("nav > span")]
      const page = crumbs.at(-1)?.lastElementChild
      const over = () => at.scrollWidth > at.clientWidth || (!!page && page.scrollWidth > page.clientWidth)
      const from = (n: number) => {
        for (const [i, c] of crumbs.entries()) c.hidden = i < n
        mark.hidden = n === 0
      }
      let n = 0
      at.dataset.home = "word"
      from(n)
      while (n < crumbs.length - 1 && over()) from(++n)
      // still short of room: หน้าหลัก keeps its house alone
      if (over()) at.dataset.home = "house"
      mark.dataset.tip = crumbs.slice(0, n).map((c) => c.textContent).join(" › ")
    }
    fit()
    void document.fonts.ready.then(fit)
    const watch = new ResizeObserver(fit)
    watch.observe(slot)
    return () => watch.disconnect()
  }, [slot, children])
  return slot
    ? createPortal(
        <div ref={line} data-page-crumbs className="-my-2.5 flex min-w-0 flex-1 items-center gap-1 overflow-hidden py-2.5 [&>nav]:contents [&>nav>a]:order-1 data-[home=house]:[&>nav>a]:text-[0px] [&>nav>span]:order-3">
          {children}
          <span ref={more} hidden className="text-muted order-2 flex shrink-0 items-center gap-1 text-sm">
            <ChevronRight className="text-faint size-3.5" aria-hidden />
            <span className="px-1">…</span>
          </span>
        </div>,
        slot,
      )
    : null
}
