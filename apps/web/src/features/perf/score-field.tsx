"use client"

import { useState } from "react"
import { cn } from "@/shared/lib/cn"

/** A score out of 100 of a trial (PRB-11, PRB-12), with a bar that shows it against the pass mark of 60. */
export function ScoreField({ name, label, value }: { name: string; label: string; value: string }) {
  const [v, setV] = useState(value)
  const n = v.trim() === "" ? null : Math.max(0, Math.min(100, Number(v)))
  const pass = n !== null && n >= 60
  return (
    <span className="border-line rounded-control flex flex-col gap-2.5 border p-3">
      <span className="flex items-baseline gap-2">
        <input name={name} type="number" min={0} max={100} value={v} onChange={(e) => setV(e.target.value)} aria-label={label} className="border-line focus:border-primary focus:ring-selected rounded-control w-24 border px-3 py-1.5 text-[18px] font-semibold tabular-nums outline-none focus:ring-4" />
        <span className="text-muted text-[13px]">/100</span>
        {n === null ? null : <span className={cn("ml-auto text-[13px] font-semibold", pass ? "text-ok" : "text-danger")}>{pass ? "ผ่านเกณฑ์" : "ต่ำกว่าเกณฑ์"}</span>}
      </span>
      <span className="bg-surface-muted relative h-2 rounded-full" aria-hidden>
        <span className={cn("block h-full rounded-full transition-[width]", pass ? "bg-ok-dot" : "bg-warn-dot")} style={{ width: `${n ?? 0}%` }} />
        <span className="bg-ink absolute -inset-y-0.5 left-[60%] w-0.5 rounded-full" />
      </span>
      <span className="text-muted text-xs">เกณฑ์ผ่านไม่ต่ำกว่าร้อยละ 60</span>
    </span>
  )
}
