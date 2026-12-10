"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState } from "react"
import { cn } from "@/shared/lib/cn"

/** Rows a page at a time, for a list held whole in the browser. The page falls back to the first when the list shrinks. */
export function usePaged<T>(rows: T[], size: number): { shown: T[]; page: number; pages: number; setPage: (n: number) => void; from: number; to: number } {
  const [wanted, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const page = Math.min(wanted, pages)
  const from = (page - 1) * size
  return { shown: rows.slice(from, from + size), page, pages, setPage, from: rows.length ? from + 1 : 0, to: Math.min(from + size, rows.length) }
}

export function Pager({ page, pages, from, to, total, setPage, unit = "รายการ" }: { page: number; pages: number; from: number; to: number; total: number; setPage: (n: number) => void; unit?: string }) {
  if (pages <= 1) return null
  const BTN = "border-line-strong hover:bg-surface-muted grid size-8 place-items-center rounded-control border transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
  return (
    <nav aria-label="เปลี่ยนหน้า" className="text-muted mt-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
      <span className="tabular-nums">
        {from}–{to} จาก {total} {unit}
      </span>
      <span className="flex items-center gap-2">
        <button type="button" className={BTN} disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="หน้าก่อน">
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <span className={cn("text-ink-2 font-semibold tabular-nums")}>
          หน้า {page} / {pages}
        </span>
        <button type="button" className={BTN} disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="หน้าถัดไป">
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </span>
    </nav>
  )
}
