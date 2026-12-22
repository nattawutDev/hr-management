"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { type ReactNode, useEffect, useRef } from "react"
import { cn } from "@/shared/lib/cn"

/**
 * A panel that slides in over the right of the page, as the lead's reference of 22 Dec 2026 opens a person beside the
 * list. Its content comes from the address (`?person=`), so a link opens it and the back button closes it; Esc and a
 * click outside go to `close`. The page under it keeps its place and does not scroll while it is open.
 */
export function SheetFrame({ close, label, narrow = false, children }: { close: string; label: string; narrow?: boolean; children: ReactNode }) {
  const router = useRouter()
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const was = document.body.style.overflow
    document.body.style.overflow = "hidden"
    panel.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.push(close, { scroll: false })
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = was
      window.removeEventListener("keydown", onKey)
    }
  }, [close, router])
  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <Link href={close} scroll={false} aria-label="ปิดแผง" tabIndex={-1} className="sheet-backdrop bg-ink/35 absolute inset-0 backdrop-blur-[2px]" />
      <div ref={panel} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={cn("sheet-panel bg-surface relative flex h-full w-full flex-col overflow-y-auto shadow-2xl outline-none sm:rounded-l-[22px]", narrow ? "max-w-[46rem]" : "max-w-[66rem]")}>
        {children}
      </div>
    </div>
  )
}
