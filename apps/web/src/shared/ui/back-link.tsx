"use client"

import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

/**
 * "← back" that returns to the page the person came from (a page reached from several places), and falls back to
 * `href` when there is no earlier page of this site to go back to (a shared link opened in a new tab).
 */
export function BackLink({ href, label }: { href: string; label: string }) {
  const router = useRouter()
  return (
    <Link
      href={href}
      onClick={(e) => {
        const cameFromHere = typeof document !== "undefined" && document.referrer.startsWith(window.location.origin)
        if (cameFromHere && window.history.length > 1) {
          e.preventDefault()
          router.back()
        }
      }}
      className="text-primary hover:bg-selected group relative mt-2 -ml-2 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[13px] font-semibold transition-colors"
    >
      <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
      {label}
    </Link>
  )
}
