"use client"

import type { DashboardDto } from "@mofhr/contracts"
import { Search } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"

type Row = DashboardDto["retiring"][number]
type Sort = "date" | "name" | "unit"

const SELECT = "border-line bg-surface text-ink-2 hover:border-line-strong focus-visible:border-primary h-10 rounded-control border px-3 text-[13px] outline-none"

/** Whole months from `today` to `at`, and how pressing that is. */
function left(today: string, at: string): { text: string; tone: "danger" | "warn" | "neutral" } {
  const a = new Date(today)
  const b = new Date(at)
  const months = Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()))
  const text = months < 12 ? `อีก ${months} เดือน` : `อีก ${Math.floor(months / 12)} ปี${months % 12 ? ` ${months % 12} เดือน` : ""}`
  return { text, tone: months < 12 ? "danger" : months < 24 ? "warn" : "neutral" }
}

const TONE = { danger: "bg-danger-bg text-danger", warn: "bg-warn-bg text-warn", neutral: "bg-surface-muted text-ink-2" }

/** The rows each size has room for before "แสดงทั้งหมด"; the smallest is the list alone, without the tools. */
const ROWS = { m: 5, l: 7, w: 4 }

/**
 * Who leaves on reaching 60 within the dashboard's horizon, as the reference's table of people: a search, a filter
 * and an order that all work on the rows the page already has. In a narrow card the date goes under the name.
 */
export function RetiringTable({ rows, withinBe, today, canOpen, size }: { rows: Row[]; withinBe: number; today: string; canOpen: boolean; size: keyof typeof ROWS }) {
  const [q, setQ] = useState("")
  const [year, setYear] = useState<number | "all">("all")
  const [sort, setSort] = useState<Sort>("date")
  const [all, setAll] = useState(false)
  const years = useMemo(() => [...new Set(rows.map((r) => r.yearBe))].sort(), [rows])
  const shown = useMemo(() => {
    const t = q.trim()
    const hit = rows.filter((r) => (year === "all" || r.yearBe === year) && (!t || `${r.name} ${r.title} ${r.unitName}`.includes(t)))
    const by: Record<Sort, (a: Row, b: Row) => number> = {
      date: (a, b) => a.retireAt.localeCompare(b.retireAt),
      name: (a, b) => a.name.localeCompare(b.name, "th"),
      unit: (a, b) => a.unitName.localeCompare(b.unitName, "th") || a.retireAt.localeCompare(b.retireAt),
    }
    return [...hit].sort(by[sort])
  }, [rows, q, year, sort])

  return (
    <>
      {size === "m" ? null : (
        <div className="mb-3 flex shrink-0 flex-wrap gap-2">
          <label className="relative min-w-[150px] flex-1 basis-full @[460px]:basis-0">
            <span className="sr-only">ค้นหาชื่อ ตำแหน่ง หรือหน่วยงาน</span>
            <Search className="text-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อ ตำแหน่ง หน่วยงาน…" className={cn(SELECT, "w-full pl-9")} />
          </label>
          <select aria-label="ปีที่ครบเกษียณ" value={String(year)} onChange={(e) => setYear(e.target.value === "all" ? "all" : Number(e.target.value))} className={cn(SELECT, "min-w-0 flex-1 @[460px]:flex-none")}>
            <option value="all">ทุกปีงบ</option>
            {years.map((y) => (
              <option key={y} value={y}>
                ปีงบ {y}
              </option>
            ))}
          </select>
          <select aria-label="เรียงตาม" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={cn(SELECT, "min-w-0 flex-1 @[460px]:flex-none")}>
            <option value="date">เรียง: วันที่ครบ</option>
            <option value="name">เรียง: ชื่อ</option>
            <option value="unit">เรียง: หน่วยงาน</option>
          </select>
        </div>
      )}
      <div className="pill-sheet min-h-0 overflow-auto overscroll-contain">
        <table className="pill-table pill-tight">
          <thead>
            <tr>
              <th className="font-medium">บุคลากร</th>
              <th className="hidden font-medium whitespace-nowrap @[460px]:table-cell">ครบเกษียณ</th>
              <th className="font-medium">สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {(all ? shown : shown.slice(0, ROWS[size])).map((r) => {
              const l = left(today, r.retireAt)
              return (
                <tr key={r.id} className={canOpen ? "row-link" : undefined}>
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2.5">
                      <Avatar name={r.name} src={r.avatarUrl} className="size-8" />
                      <span className="min-w-0">
                        {canOpen ? (
                          <Link href={`/people/${r.id}`} className="row-target line-clamp-1 font-medium">
                            {r.name}
                          </Link>
                        ) : (
                          <span className="line-clamp-1 font-medium">{r.name}</span>
                        )}
                        <span className="text-muted line-clamp-1 text-[12px]" data-tip={`${r.title} · ${r.unitName}`}>
                          <span className="@[460px]:hidden">{thDate(r.retireAt)} · </span>
                          {r.title} · {r.unitName}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className="hidden px-3 py-2.5 whitespace-nowrap tabular-nums @[460px]:table-cell">{thDate(r.retireAt)}</td>
                  <td className="px-3 py-2.5">
                    <span className={cn("rounded-[6px] px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap", TONE[l.tone])}>{l.text}</span>
                  </td>
                </tr>
              )
            })}
            {!shown.length ? (
              <tr>
                <td colSpan={3} className="text-muted px-3 py-6 text-center">
                  {rows.length ? "ไม่พบผู้ที่ตรงกับคำค้น" : `ไม่มีผู้ครบเกษียณภายใน พ.ศ. ${withinBe}`}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {shown.length > ROWS[size] ? (
        <button type="button" onClick={() => setAll((v) => !v)} className="text-primary mt-2.5 shrink-0 self-start text-[13px] font-semibold hover:underline">
          {all ? "แสดงน้อยลง" : `แสดงทั้งหมด ${shown.length} คน`}
        </button>
      ) : null}
    </>
  )
}
