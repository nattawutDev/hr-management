"use client"

import type { BoardBlock } from "@mofhr/contracts"
import { CalendarDays, Check, Clock, Search, Users, X } from "lucide-react"
import { useMemo, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Card, CardHeader } from "@/shared/ui/card"

type Payroll = Extract<BoardBlock, { kind: "payroll" }>

/** The colour of the n-th person picked: the series of the evaluation's charts, in turn. */
const colourOf = (i: number) => `var(--series-${(i % 6) + 1})`
const tintOf = (i: number) => `color-mix(in oklab, ${colourOf(i)} 9%, var(--surface))`
const n = (x: number) => x.toLocaleString("th-TH")
/** How many cards show before "ดูทั้งหมด": four rows of three; on a phone, one card a row, six. */
const FIRST = 12
const FIRST_PHONE = 6

/**
 * People to pick as cards, by unit, and each one picked as a coloured row of the fiscal year's months: what they were
 * paid (salary and overtime), their year so far at the end, the sum of the rows at the foot. After the lead's reference
 * of 22 Dec 2026 for บริหารวงเงินและค่าตอบแทน, a resource planner (cards ticked in a colour, the same colour on the row).
 * The picking stays in the browser: it changes nothing.
 */
export function PayrollBoard({ b }: { b: Payroll }) {
  const [picked, setPicked] = useState<string[]>(b.picked)
  const [unit, setUnit] = useState("all")
  const [q, setQ] = useState("")
  const [more, setMore] = useState(false)
  const byId = useMemo(() => new Map(b.people.map((p) => [p.id, p])), [b.people])
  const order = useMemo(() => [...b.picked.flatMap((id) => b.people.filter((p) => p.id === id)), ...b.people.filter((p) => !b.picked.includes(p.id))], [b.people, b.picked])

  // the people picked when the page opened come first, so their cards show among the first; picking later moves nothing
  const shown = order.filter((p) => (unit === "all" || p.unitId === unit) && (!q.trim() || `${p.name} ${p.title}`.includes(q.trim())))
  const cards = more ? shown : shown.slice(0, FIRST)
  const toggle = (id: string) => setPicked((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]))

  const rows = picked.flatMap((id) => (byId.get(id) && b.pay[id] ? [{ p: byId.get(id)!, cells: b.pay[id]! }] : []))
  const monthSum = b.months.map((_, i) => rows.reduce<number | null>((a, r) => (r.cells[i] ? (a ?? 0) + r.cells[i]!.salary + r.cells[i]!.ot : a), null))
  const total = monthSum.reduce<number>((a, x) => a + (x ?? 0), 0)
  const ot = rows.reduce((a, r) => a + r.cells.reduce((s, c) => s + (c?.ot ?? 0), 0), 0)

  return (
    <Card>
      <CardHeader title={b.title} subtitle={b.subtitle} aside={b.pickable ? <span className="text-muted text-[13px] tabular-nums">เลือกแล้ว {n(rows.length)} คน</span> : undefined} />

      {b.pickable ? (
        <div className="bg-surface-muted border-line rounded-card border p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <p className="text-ink-2 flex items-center gap-2 text-[14px] font-medium">
              <Users className="text-muted size-5" aria-hidden />
              บุคลากร
            </p>
            <div className="-mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto px-1" role="tablist" aria-label="สังกัด">
              {[{ id: "all", name: "ทั้งหมด", count: b.people.length }, ...b.units].map((u) => (
                <button
                  key={u.id}
                  type="button"
                  role="tab"
                  aria-selected={unit === u.id}
                  onClick={() => {
                    setUnit(u.id)
                    setMore(false)
                  }}
                  className={cn(
                    "rounded-control shrink-0 px-2.5 py-1.5 text-[13px] whitespace-nowrap transition-colors",
                    unit === u.id ? "text-primary font-semibold underline decoration-2 underline-offset-[6px]" : "text-muted hover:text-ink",
                  )}
                >
                  {u.name}
                  <span className="text-faint ml-1 tabular-nums">{n(u.count)}</span>
                </button>
              ))}
            </div>
            <label className="border-line bg-surface rounded-control flex h-9 w-full items-center gap-2 border px-3 sm:w-56">
              <Search className="text-muted size-4 shrink-0" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อหรือตำแหน่ง" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none" />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {cards.map((p, i) => {
              const at = picked.indexOf(p.id)
              const on = at >= 0
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(p.id)}
                  style={on ? { borderColor: colourOf(at) } : undefined}
                  className={cn("bg-surface rounded-card relative flex min-w-0 items-center gap-3 border-2 px-3 py-2.5 text-left transition-colors", on ? "" : "border-surface hover:border-line-strong", !more && i >= FIRST_PHONE && "max-sm:hidden")}
                >
                  <Avatar name={p.name} src={p.photo} className="size-10" />
                  <span className="min-w-0">
                    <span className="text-ink block truncate text-[14px] font-medium">{p.name}</span>
                    <span className="text-muted block truncate text-xs">{p.post}</span>
                  </span>
                  {on ? (
                    <span className="text-primary-fg absolute -top-2 -right-2 grid size-6 place-items-center rounded-full shadow-sm" style={{ background: colourOf(at) }} aria-hidden>
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
          {!cards.length ? <p className="text-muted py-4 text-center text-[13px]">ไม่พบบุคลากรที่ค้นหา</p> : null}
          {shown.length > FIRST_PHONE ? (
            <button type="button" onClick={() => setMore((x) => !x)} className={cn("text-primary mt-3 text-[13px] font-medium hover:underline", shown.length <= FIRST && !more && "sm:hidden", shown.length <= FIRST && more && "sm:hidden")}>
              {more ? "แสดงน้อยลง" : `ดูทั้งหมด ${n(shown.length)} คน`}
            </button>
          ) : null}
        </div>
      ) : null}

      <div className={cn("bg-surface-muted border-line rounded-card border p-3 sm:p-4", b.pickable && "mt-4")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] table-fixed border-separate border-spacing-y-2 text-[13px]">
            <caption className="sr-only">ค่าตอบแทนรายเดือนของบุคลากรที่เลือก (บาท)</caption>
            <thead>
              <tr>
                <th scope="col" className="w-[220px] pr-2 text-left font-normal">
                  <span className="text-ink-2 flex items-center gap-2 text-[14px]">
                    <CalendarDays className="text-muted size-5" aria-hidden />
                    ค่าตอบแทน (บาท)
                  </span>
                </th>
                {b.months.map((m) => {
                  const [mon, yy] = m.label.split(" ")
                  return (
                    <th key={m.label} scope="col" className="px-1 text-center font-normal" title={m.full}>
                      <span className="text-faint block text-[10px] tracking-wide">{yy}</span>
                      <span className={cn("block text-[14px]", m.now ? "text-primary font-bold" : "text-ink-2 font-medium")}>{mon}</span>
                    </th>
                  )
                })}
                <th scope="col" className="w-[120px] pl-3 text-center font-normal">
                  <span className="text-faint block text-[10px] tracking-wide">ปีงบประมาณ</span>
                  <span className="text-ink-2 block text-[14px] font-medium">รวม</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ p, cells }, i) => {
                const at = picked.indexOf(p.id)
                const sum = cells.reduce((a, c) => a + (c ? c.salary + c.ot : 0), 0)
                const bg = { background: tintOf(at) }
                return (
                  <tr key={p.id}>
                    <th scope="row" className="rounded-l-control py-2 pr-2 pl-2 text-left font-normal" style={bg}>
                      <span className="flex items-center gap-2.5">
                        <span className="rounded-full p-0.5" style={{ boxShadow: `0 0 0 2px ${colourOf(at)}` }}>
                          <Avatar name={p.name} src={p.photo} className="size-8" />
                        </span>
                        <span className="min-w-0">
                          <span className="text-ink block truncate text-[13px] font-medium">{p.name}</span>
                          <span className="text-muted block truncate text-[11px]">{p.post}</span>
                        </span>
                      </span>
                    </th>
                    {cells.map((c, m) => (
                      <td
                        key={m}
                        className={cn("px-1 py-2 text-center tabular-nums", m === cells.length - 1 && "rounded-r-control", b.months[m]?.now && "font-semibold")}
                        style={bg}
                        title={c ? `${b.months[m]!.full} · เงินเดือน ${n(c.salary)} บาท${c.ot ? ` · ค่าล่วงเวลา ${n(c.ot)} บาท` : ""}` : `${b.months[m]!.full} · ยังไม่ถึง`}
                      >
                        {c ? (
                          <>
                            <span className="text-ink block">{n(c.salary + c.ot)}</span>
                            {c.ot ? (
                              <span className="block text-[10px] font-medium" style={{ color: colourOf(at) }}>
                                OT {n(c.ot)}
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <span className="text-faint">–</span>
                        )}
                      </td>
                    ))}
                    <td className="pl-3">
                      <span className="bg-surface rounded-control relative flex h-full min-h-11 items-center justify-center px-2 font-semibold tabular-nums">
                        {n(sum)}
                        {b.pickable ? (
                          <button type="button" onClick={() => toggle(p.id)} className="text-faint hover:text-ink absolute top-1 right-1 rounded-full" aria-label={`เอา ${p.name} ออก`}>
                            <X className="size-3.5" />
                          </button>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {!rows.length ? (
                <tr>
                  <td colSpan={b.months.length + 2} className="text-muted py-8 text-center">
                    เลือกบุคลากรจากด้านบนเพื่อดูค่าตอบแทนรายเดือน
                  </td>
                </tr>
              ) : null}
            </tbody>
            {rows.length ? (
              <tfoot>
                <tr>
                  <th scope="row" className="text-muted pr-2 text-left text-[12px] font-normal">
                    {rows.length > 1 ? `รวม ${n(rows.length)} คน` : ""}
                  </th>
                  {monthSum.map((x, i) => (
                    <td key={i} className="text-muted px-1 pt-2 text-center text-[12px] tabular-nums">
                      {rows.length > 1 ? (x === null ? "–" : n(x)) : ""}
                    </td>
                  ))}
                  <td />
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
        {rows.length ? (
          <div className="flex flex-wrap items-center justify-end gap-x-8 gap-y-1 pt-3">
            <span className="text-muted flex items-center gap-2" title="ค่าล่วงเวลาที่ระบบนับได้ รวมทุกเดือนถึงเดือนนี้">
              <Clock className="text-accent size-5" aria-hidden />
              ค่าล่วงเวลา <b className="text-ink text-[16px] tabular-nums">{n(ot)}</b> บาท
            </span>
            <span className="text-muted flex items-baseline gap-2">
              รวมทั้งสิ้น <b className="text-ink text-[22px] font-bold tabular-nums">{n(total)}</b> บาท
            </span>
          </div>
        ) : null}
      </div>
    </Card>
  )
}
