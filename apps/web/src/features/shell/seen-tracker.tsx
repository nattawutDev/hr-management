"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect } from "react"
import { SEEN_COOKIE, SEEN_MAX_AGE, readSeen, seenValue } from "./seen"

function cookieValue(): string | undefined {
  const hit = document.cookie.split("; ").find((c) => c.startsWith(`${SEEN_COOKIE}=`))
  return hit === undefined ? undefined : decodeURIComponent(hit.slice(SEEN_COOKIE.length + 1))
}
function write(keys: Iterable<string>) {
  document.cookie = `${SEEN_COOKIE}=${seenValue(keys)}; path=/; max-age=${SEEN_MAX_AGE}; samesite=lax`
}

/**
 * Keeps the browser's list of seen steps (`seen.ts`): writes the starting point on a first visit, and marks the role's
 * waiting steps seen when their page is opened. When that takes a badge away, the page is read again so the menu says so.
 */
export function SeenTracker({ known, mine, fresh }: { known: string[]; mine: { key: string; path: string }[]; fresh: string[] }) {
  const path = usePathname()
  const router = useRouter()
  useEffect(() => {
    const seen = readSeen(cookieValue())
    const here = mine.filter((m) => m.path === path).map((m) => m.key)
    if (!seen) {
      write([...known, ...here])
      return
    }
    const add = here.filter((k) => !seen.has(k))
    if (!add.length) return
    write([...seen, ...add])
    if (add.some((k) => fresh.includes(k))) router.refresh()
  }, [path, known, mine, fresh, router])
  return null
}
