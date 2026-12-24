"use client"

import { ChevronDown } from "lucide-react"
import { type ReactNode, useId, useState } from "react"
import { cn } from "@/shared/lib/cn"

/** The rows of a board's list after its first few, opened in place: nobody is on the list without a way to see them. */
export function MoreRows({ count, unit, children }: { count: number; unit: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <>
      <div id={id} hidden={!open} className="divide-line divide-y">
        {children}
      </div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="text-primary hover:bg-highlight-bg/60 flex min-h-10 w-full cursor-pointer items-center justify-center gap-1 rounded-control text-[13px] font-semibold transition-colors">
        {open ? "ย่อรายการ" : `ดูอีก ${count} ${unit}`}
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
    </>
  )
}
