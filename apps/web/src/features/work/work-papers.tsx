"use client"

import type { WorkDetailDto } from "@mofhr/contracts"
import { FileText } from "lucide-react"
import { useState } from "react"
import { thDate } from "@/shared/lib/format"
import { cn } from "@/shared/lib/cn"
import { DocSamples } from "@/shared/ui/doc-sample"

/**
 * The papers of a piece of work issued or taken in so far, as signed (the lead, 22 Dec 2026: "เอกสารต้องเป็นเอกสาร
 * เหมือนจริง ทุกจุดที่เป็นเอกสารราชการ"): a list by step, newest first, and the one picked drawn as its A4 sheet.
 */
export function WorkPapers({ papers }: { papers: WorkDetailDto["papers"] }) {
  const all = papers.toReversed().flatMap((p) => p.docs.map((d) => ({ ...d, step: p.title, at: p.at })))
  const [at, setAt] = useState(0)
  const doc = all[at] ?? all[0]
  if (!doc) return null
  return (
    <section aria-label="เอกสารในเรื่องนี้" className="bg-surface border-line shadow-soft rounded-card flex flex-col gap-3 border p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-semibold">เอกสารในเรื่องนี้</h2>
        <span className="text-muted text-xs">{all.length} ฉบับ ตามที่ลงนามแล้ว</span>
      </header>
      <ul className="flex flex-wrap gap-2">
        {all.map((d, i) => (
          <li key={`${d.step}${d.label}${i}`}>
            <button
              type="button"
              aria-pressed={i === at}
              onClick={() => setAt(i)}
              data-tip={`${d.step} · ${thDate(d.at)}`}
              className={cn(
                "rounded-control inline-flex items-center gap-1.5 border px-3 py-1.5 text-[13px] transition-colors",
                i === at ? "bg-selected border-lavender-300 text-primary font-semibold" : "border-line text-ink-2 hover:bg-surface-muted",
              )}
            >
              <FileText className="size-3.5 shrink-0" aria-hidden />
              {d.label}
            </button>
          </li>
        ))}
      </ul>
      <DocSamples key={at} docs={[doc]} title={`${doc.step} · ${thDate(doc.at)}`} />
    </section>
  )
}
