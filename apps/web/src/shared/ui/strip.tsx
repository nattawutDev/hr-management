"use client"

import { type ReactNode, useEffect, useRef } from "react"

/** A row of links that scrolls sideways, with the current one (`aria-current`) brought into its middle. */
export function Strip({ at, label, children }: { at: string; label: string; children: ReactNode }) {
  const row = useRef<HTMLElement>(null)
  useEffect(() => {
    const r = row.current
    const card = r?.querySelector<HTMLElement>("[aria-current]")
    if (r && card) r.scrollLeft = card.offsetLeft - (r.clientWidth - card.offsetWidth) / 2
  }, [at])
  return (
    <nav ref={row} aria-label={label} className="relative flex gap-2 overflow-x-auto pb-1">
      {children}
    </nav>
  )
}
