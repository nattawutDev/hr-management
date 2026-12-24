"use client"

import type { BoardPayeeDto } from "@mofhr/contracts"
import { Check, Download, Search, Users } from "lucide-react"
import { useMemo, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { downloadCsv } from "@/shared/lib/csv"
import { Avatar } from "@/shared/ui/avatar"
import { Button } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PersonName } from "@/shared/ui/person-name"
import { LINES, n, owedAt, type Payroll, PayrollTable, sumOf } from "./payroll-table"

/** How many cards show before "ดูทั้งหมด": four rows of three; on a phone, one card a row, six. */
const FIRST = 12
const FIRST_PHONE = 6

/**
 * People to pick as cards, by unit, and each one picked as the months of the fiscal year so far, opened into what the pay
 * is made of (`payroll-table.tsx`). After the lead's reference of 22 Dec 2026 for บริหารวงเงินและค่าตอบแทน, a resource
 * planner; since the meetings of that week the page starts with nobody picked, keeps to two blues, marks who is owed pay
 * and saves the rows picked as a file Excel opens. The picking stays in the browser: it changes nothing.
 */
export function PayrollBoard({ b }: { b: Payroll }) {
  const [picked, setPicked] = useState<string[]>([])
  const [folded, setFolded] = useState<string[]>([])
  const [unit, setUnit] = useState("all")
  const [q, setQ] = useState("")
  const [more, setMore] = useState(false)
  const byId = useMemo(() => new Map(b.people.map((p) => [p.id, p])), [b.people])

  // the civil servant's own page: their year, open, nothing to pick
  if (!b.pickable)
    return (
      <Card>
        <CardHeader title={b.title} subtitle={b.subtitle} />
        <PayrollTable b={b} people={b.people} folded={[]} />
      </Card>
    )

  const shown = b.people.filter((p) => (unit === "all" || p.unitId === unit) && (!q.trim() || `${p.name} ${p.title}`.includes(q.trim())))
  const cards = more ? shown : shown.slice(0, FIRST)
  const chosen = picked.flatMap((id) => byId.get(id) ?? [])
  const owing = b.people.filter((p) => p.owed)
  const toggle = (id: string) => {
    setPicked((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]))
    setFolded((x) => x.filter((y) => y !== id))
  }

  return (
    <Card>
      <CardHeader title={b.title} subtitle={b.subtitle} />
      <div className="bg-surface-muted border-line rounded-card border p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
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
                  "shrink-0 border-b-2 px-2.5 py-1.5 text-[13px] whitespace-nowrap transition-colors",
                  unit === u.id ? "text-primary border-primary font-semibold" : "text-muted hover:text-ink border-transparent",
                )}
              >
                {u.name}
                <span className="ml-1 font-normal tabular-nums">{n(u.count)}</span>
              </button>
            ))}
          </div>
          <label className="border-line bg-surface rounded-control flex h-10 w-full items-center gap-2 border px-3 sm:w-64">
            <Search className="text-muted size-4 shrink-0" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อหรือตำแหน่ง" aria-label="ค้นหาชื่อหรือตำแหน่ง" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none" />
          </label>
        </div>

        {owing.length ? <Owing people={owing} left={owing.filter((p) => !picked.includes(p.id)).map((p) => p.id)} onPick={(ids) => setPicked((x) => [...x, ...ids])} /> : null}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {cards.map((p, i) => {
            const on = picked.includes(p.id)
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(p.id)}
                className={cn("rounded-card relative flex min-w-0 items-center gap-3 border-2 px-3 py-2.5 text-left transition-colors", on ? "border-primary bg-selected" : "bg-surface border-surface hover:border-lavender-300", !more && i >= FIRST_PHONE && "max-sm:hidden")}
              >
                <Avatar name={p.name} src={p.photo} className="size-10" />
                <span className="min-w-0">
                  <span className="text-ink block text-[14px] leading-[1.45] font-medium">
                    <PersonName name={p.name} />
                  </span>
                  <span className="text-muted block truncate text-xs">
                    {p.owed ? <span className="text-warn font-semibold">ค้างจ่าย · </span> : null}
                    {p.post}
                  </span>
                </span>
                {on ? (
                  <span className="bg-primary text-primary-fg absolute -top-2 -right-2 grid size-6 place-items-center rounded-full shadow-sm" aria-hidden>
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
        {!cards.length ? <p className="text-muted py-4 text-center text-[13px]">ไม่พบบุคลากรที่ค้นหา</p> : null}
        {shown.length > FIRST_PHONE ? (
          <button type="button" onClick={() => setMore((x) => !x)} className={cn("text-primary mt-3 text-[13px] font-medium hover:underline", shown.length <= FIRST && "sm:hidden")}>
            {more ? "แสดงน้อยลง" : `ดูทั้งหมด ${n(shown.length)} คน`}
          </button>
        ) : null}
      </div>

      {chosen.length ? (
        <section className="mt-5" aria-label="ค่าตอบแทนของคนที่เลือก">
          <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-2">
            <h3 className="text-[16px]">เลือกไว้ {n(chosen.length)} คน</h3>
            <button type="button" onClick={() => setPicked([])} className="text-primary text-[13px] font-medium hover:underline">
              ล้างที่เลือก
            </button>
            <span className="ml-auto flex items-center gap-2">
              {chosen.length > 1 ? (
                <Button variant="quiet" size="sm" onClick={() => setFolded(folded.length ? [] : picked)}>
                  {folded.length ? "กางทั้งหมด" : "พับทั้งหมด"}
                </Button>
              ) : null}
              <Button variant="outline" size="sm" onClick={() => save(b, chosen)} data-tip="บันทึกคนที่เลือกไว้เป็นไฟล์ เปิดด้วย Excel ได้">
                <Download className="size-4" aria-hidden />
                ส่งออกไฟล์ตาราง
              </Button>
            </span>
          </div>
          <PayrollTable b={b} people={chosen} folded={folded} onFold={(id) => setFolded((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]))} onRemove={toggle} />
        </section>
      ) : (
        <div className="border-line-strong rounded-card mt-4 grid place-items-center border border-dashed px-4 py-9 text-center">
          <Users className="text-accent mb-2 size-7" aria-hidden />
          <p className="text-[15px] font-medium">ยังไม่ได้เลือกใคร</p>
          <p className="text-muted text-[13px]">กดชื่อด้านบนเพื่อดูเงินเดือน ค่าล่วงเวลา และรายการอื่นของแต่ละเดือน เลือกได้หลายคน</p>
        </div>
      )}
    </Card>
  )
}

/** Who is owed pay, said once above the cards, with one press that picks them all. */
function Owing({ people, left, onPick }: { people: BoardPayeeDto[]; left: string[]; onPick: (ids: string[]) => void }) {
  return (
    <div className="bg-surface border-line rounded-control mb-3 flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border px-3 py-2">
      <span className="bg-warn-dot ring-warn-bg size-2 shrink-0 rounded-full ring-4" aria-hidden />
      <p className="text-ink-2 min-w-0 flex-1 text-[14px]">
        เลื่อนเงินเดือนแล้วแต่ยังค้างจ่าย <b className="text-ink">{n(people.length)} คน</b> รวม <b className="text-ink">{n(people.reduce((a, p) => a + p.owed!.total, 0))} บาท</b>
      </p>
      {left.length ? (
        <Button variant="outline" size="sm" onClick={() => onPick(left)}>
          {people.length > 1 ? `เลือกทั้ง ${n(people.length)} คน` : "เลือกคนนี้"}
        </Button>
      ) : null}
    </div>
  )
}

/** The people picked as a table file: a row for each line of their pay, so a filter on รายการ gives one kind for everyone. */
function save(b: Payroll, people: BoardPayeeDto[]) {
  const head = ["ชื่อ-สกุล", "ตำแหน่ง", "สังกัด", "รายการ", ...b.months.map((m) => m.full), "รวม"]
  const body = people.flatMap((p) => {
    const cells = b.pay[p.id] ?? []
    const row = (label: string, xs: number[], total = xs.reduce((a, x) => a + x, 0)) => [p.name, p.post, p.unit, label, ...xs, total]
    return [
      ...LINES.map((l) => row(l.key === "other" && p.other ? `${l.label} (${p.other})` : l.label, cells.map((c) => c[l.key]))),
      row("รวมที่ได้รับ", cells.map(sumOf)),
      ...(p.owed ? [row(`ค้างจ่ายตั้งแต่ ${p.owed.since} (ยังไม่รวมในยอดที่ได้รับ)`, cells.map((_, i) => owedAt(p, i, cells.length)), p.owed.total)] : []),
    ]
  })
  downloadCsv(`ค่าตอบแทนรายบุคคล ปีงบประมาณ ${b.year}.csv`, [head, ...body])
}
