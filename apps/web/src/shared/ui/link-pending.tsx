"use client"

import { useLinkStatus } from "next/link"
import { cn } from "@/shared/lib/cn"

/**
 * Put inside a <Link>: while the page it opens is on its way, a thin bar runs along the link's bottom edge,
 * so a click on a slow page is answered at once. Always rendered, only its opacity changes (no layout shift).
 * The link needs `relative` and rounded corners clip it with `overflow-hidden` when wanted.
 */
export function LinkPending({ className }: { className?: string }) {
  const { pending } = useLinkStatus()
  return (
    <span aria-hidden className={cn("pointer-events-none absolute inset-x-3 bottom-0 h-0.5 overflow-hidden rounded-full transition-opacity duration-200", pending ? "opacity-100 delay-100" : "opacity-0", className)}>
      <span className="bg-primary block h-full w-1/3 animate-[link-run_0.9s_ease-in-out_infinite] rounded-full" />
    </span>
  )
}
