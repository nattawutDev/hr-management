"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

/**
 * What was asked for, named. The gate answers at the address asked for by a rewrite (proxy.ts), so only the browser
 * knows which part of a system it was; until it has read the address the server's wording stands.
 */
export function AskedName({ parts, fallback }: { parts: { href: string; label: string }[]; fallback: string }) {
  const pathname = usePathname()
  const [asked, setAsked] = useState("")
  useEffect(() => setAsked(window.location.pathname), [pathname])
  const part = parts.find((p) => p.href === asked)
  return part ? `ส่วน “${part.label}”` : fallback
}
