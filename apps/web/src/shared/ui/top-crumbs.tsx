"use client"

import { type ReactNode, useLayoutEffect, useState } from "react"
import { createPortal } from "react-dom"
import { TOP_CRUMBS_ID } from "@/shared/lib/slots"

/**
 * Puts a page's breadcrumb into the top bar, where the team's Figma (side layout B) shows it. The page keeps its
 * own copy for screens below 1280px, where the top bar has no room for it. Placed before paint, so moving between
 * pages does not flash the bar's fallback.
 */
export function TopCrumbs({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => setSlot(document.getElementById(TOP_CRUMBS_ID)), [])
  return slot
    ? createPortal(
        <div data-page-crumbs className="min-w-0">
          {children}
        </div>,
        slot,
      )
    : null
}
