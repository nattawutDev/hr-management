import { Pill } from "@/shared/ui/pill"
import { Stars } from "./stars"

/** Score of a form at a glance: the total with its level at the left, the two parts it is made of at the right. */
export function ScoreBox({ total, level, kpiPct, cmpPct, kpiShare, note }: { total: number | null; level: string | null; kpiPct: number | null; cmpPct: number | null; kpiShare: number; note?: string }) {
  const parts = [
    { name: "ผลสัมฤทธิ์ของงาน", share: kpiShare, pct: kpiPct },
    { name: "สมรรถนะ", share: 100 - kpiShare, pct: cmpPct },
  ]
  return (
    <div className="border-line bg-surface rounded-card grid items-center gap-x-6 gap-y-4 border p-5 sm:grid-cols-[auto_minmax(0,1fr)]">
      <div className="sm:border-line flex flex-col items-center gap-1.5 sm:border-r sm:pr-6">
        <p className="flex items-baseline gap-0.5">
          <span className="text-[38px] leading-none font-semibold tabular-nums">{total === null ? "–" : total.toLocaleString("th-TH", { maximumFractionDigits: 2 })}</span>
          <span className="text-muted text-[14px]">/100</span>
        </p>
        <Stars value={(total ?? 0) / 20} />
        {level && total !== null ? <Pill tone="ok">{level}</Pill> : <span className="text-muted text-[13px]">{note ?? "ยังไม่มีคะแนน"}</span>}
      </div>
      <dl className="flex flex-col gap-3">
        {parts.map((p) => (
          <div key={p.name} className="grid grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)_3.5rem] items-center gap-3 text-[13.5px]">
            <dt>
              {p.name}
              <span className="text-muted block text-xs">สัดส่วน {p.share} คะแนน</span>
            </dt>
            <dd className="bg-surface-muted h-2 overflow-hidden rounded-full" aria-hidden>
              <span className="bg-warn-dot block h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.min(100, p.pct ?? 0)}%` }} />
            </dd>
            <dd className="text-right font-semibold tabular-nums">{p.pct === null ? "–" : p.pct.toLocaleString("th-TH", { maximumFractionDigits: 1 })}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
