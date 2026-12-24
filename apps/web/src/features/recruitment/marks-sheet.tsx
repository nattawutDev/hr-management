"use client"

import type { MarkRulesDto, MarkSheetDto } from "@mofhr/contracts"
import { Plus, X } from "lucide-react"
import { type KeyboardEvent, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Button } from "@/shared/ui/button"
import { PersonName } from "@/shared/ui/person-name"
import { Pill } from "@/shared/ui/pill"
import { INPUT } from "./step-fields"

/** What the API allows (`flow/marks.ts` `MOST`, `FULL`); it refuses anything else and says why. */
const MOST = { criteria: 5, name: 40 }
const FULL = 100

/** Digits only, as typed: Thai numerals become the others, and nothing longer than three. */
const digits = (text: string): string => text.replace(/[๐-๙]/g, (d) => String("๐๑๒๓๔๕๖๗๘๙".indexOf(d))).replace(/\D/g, "").slice(0, 3)
const MARK = "border-line-strong bg-surface focus:border-accent focus:ring-selected h-9 w-16 rounded-control border px-2 text-center text-sm tabular-nums outline-none transition-shadow focus:ring-4"

/**
 * Box A22: the criteria the board marks by, how much each weighs, and the total that passes. The review of 16 Dec 2569
 * found what was recorded here used by nothing; the applicants are now marked and ranked by it (`MarksSheet`).
 */
export function RulesEditor({ rules }: { rules: MarkRulesDto }) {
  const [rows, setRows] = useState(rules.criteria.map((c, id) => ({ id, name: c.name, full: String(c.full) })))
  const [pass, setPass] = useState(String(rules.pass))
  const id = useRef(rows.length)
  const sum = rows.reduce((a, r) => a + Number(r.full), 0)
  const change = (at: number, part: { name?: string; full?: string }) => setRows((now) => now.map((r) => (r.id === at ? { ...r, ...part } : r)))
  return (
    <section aria-label="เกณฑ์ประเมินและคะแนนที่ผ่าน" className="text-[13px]">
      <input type="hidden" name="f.criteria" value={rows.map((r) => `${r.name.trim()}:${r.full}`).join("|")} />
      <div className="text-ink-2 mb-1 grid grid-cols-[minmax(0,1fr)_88px_32px] gap-x-2 font-medium">
        <span>เกณฑ์ประเมิน</span>
        <span className="text-center">คะแนนเต็ม</span>
      </div>
      <ul className="flex flex-col gap-2">
        {rows.map((r, i) => (
          <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_88px_32px] items-center gap-x-2">
            <input aria-label={`ชื่อเกณฑ์ข้อที่ ${i + 1}`} value={r.name} maxLength={MOST.name} onChange={(e) => change(r.id, { name: e.target.value.replaceAll("|", "") })} className={INPUT} />
            <input aria-label={`คะแนนเต็มของเกณฑ์ข้อที่ ${i + 1}`} inputMode="numeric" value={r.full} onChange={(e) => change(r.id, { full: digits(e.target.value) })} className={cn(INPUT, "text-center tabular-nums")} />
            {rows.length > 1 ? (
              <button type="button" onClick={() => setRows((now) => now.filter((x) => x.id !== r.id))} aria-label={`ลบเกณฑ์ข้อที่ ${i + 1}`} data-tip="ลบเกณฑ์ข้อนี้" className="text-muted hover:bg-surface-muted hover:text-danger grid size-8 cursor-pointer place-items-center rounded-control">
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_88px_32px] items-center gap-x-2">
        <span>
          {rows.length < MOST.criteria ? (
            <Button variant="quiet" size="sm" className="-ml-3" onClick={() => setRows((now) => [...now, { id: id.current++, name: "", full: "" }])}>
              <Plus className="size-4" aria-hidden />
              เพิ่มเกณฑ์
            </Button>
          ) : null}
        </span>
        <span className={cn("text-center font-semibold tabular-nums", sum === FULL ? "text-ok" : "text-danger")}>รวม {sum}</span>
      </div>
      {sum === FULL ? null : <p className="text-danger mt-1 text-right text-xs font-medium">คะแนนเต็มรวมกันต้องได้ {FULL}</p>}
      <label className="border-line mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3">
        <span className="text-ink-2 font-medium">คะแนนรวมที่ผ่าน</span>
        <input name="f.pass" inputMode="numeric" value={pass} onChange={(e) => setPass(digits(e.target.value))} className={MARK} />
        <span className="text-muted">จาก {FULL}</span>
      </label>
    </section>
  )
}

/**
 * Box B05: a mark for every applicant by each of the board's criteria, the total counted and passed or not by its pass
 * mark as one types. [mock] It opens with sample marks, so a demonstration needs only the button.
 */
export function MarksSheet({ sheet }: { sheet: MarkSheetDto }) {
  const [marks, setMarks] = useState(() => new Map(sheet.rows.map((r) => [r.no, r.marks.map(String)])))
  const table = useRef<HTMLTableElement>(null)
  const good = (mark: string, full: number) => mark !== "" && Number(mark) <= full
  const rows = sheet.rows.map((r) => {
    const own = marks.get(r.no)!
    const whole = own.every((m, i) => good(m, sheet.criteria[i]!.full))
    const over = own.some((m, i) => Number(m) > sheet.criteria[i]!.full)
    return { ...r, own, whole, over, total: own.reduce((a, m) => a + Number(m), 0) }
  })
  const passed = rows.filter((r) => r.whole && r.total >= sheet.pass).length
  const left = rows.filter((r) => !r.whole).length
  /** Enter and the arrows go up and down a column, as in a sheet; Enter would otherwise send the form half marked. */
  const move = (e: KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
    const step = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = table.current?.querySelector<HTMLInputElement>(`[data-cell="${row + step}-${col}"]`)
    next?.focus()
    next?.select()
  }
  return (
    <section aria-label="คะแนนของผู้สมัคร">
      <p className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px]">
        <span className="text-[15px] font-semibold tabular-nums">
          ผ่านเกณฑ์ {passed} จาก {rows.length} คน
        </span>
        <span className="text-muted">
          คะแนนรวมที่ผ่าน {sheet.pass} จาก {FULL}
          {sheet.method ? ` · วิธีประเมิน: ${sheet.method}` : ""}
        </span>
        {left ? <span className="text-danger font-medium">คะแนนยังไม่ครบหรือเกินคะแนนเต็ม {left} คน</span> : null}
      </p>
      <div className="pill-sheet overflow-x-auto max-sm:rounded-none! max-sm:border-0! max-sm:p-0!">
        <table ref={table} className="pill-table pill-tight pill-stack min-w-[760px]">
          <thead>
            <tr>
              <th>ผู้สมัคร</th>
              {sheet.criteria.map((c) => (
                <th key={c.name} className="max-w-[170px] text-center! whitespace-normal!">
                  {c.name}
                  <span className="block text-xs">เต็ม {c.full}</span>
                </th>
              ))}
              <th className="text-center!">รวม</th>
              <th>ผล</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, row) => (
              <tr key={r.no}>
                <td className="text-[14px] font-medium sm:whitespace-nowrap">
                  <span className="text-muted mr-2.5 inline-block w-4 text-right text-xs font-normal tabular-nums">{r.no}</span>
                  <PersonName name={r.name} />
                  <input type="hidden" name={`f.m${r.no}`} value={r.own.join(",")} />
                </td>
                {sheet.criteria.map((c, col) => (
                  <td key={c.name} data-label={c.name} className="sm:text-center!">
                    <input
                      data-cell={`${row}-${col}`}
                      inputMode="numeric"
                      aria-label={`${c.name} ของ ${r.name} เต็ม ${c.full}`}
                      aria-invalid={!good(r.own[col]!, c.full) || undefined}
                      value={r.own[col]}
                      onChange={(e) => {
                        const typed = digits(e.target.value)
                        setMarks((now) => new Map(now).set(r.no, now.get(r.no)!.map((m, i) => (i === col ? typed : m))))
                      }}
                      onKeyDown={(e) => move(e, row, col)}
                      onFocus={(e) => e.target.select()}
                      className={cn(MARK, !good(r.own[col]!, c.full) && "border-danger! bg-danger-bg!")}
                    />
                    <span className="text-muted ml-1.5 text-xs sm:hidden">เต็ม {c.full}</span>
                  </td>
                ))}
                <td data-label="รวม" className="text-[15px] font-semibold tabular-nums sm:text-center!">
                  {r.whole ? r.total : "–"}
                </td>
                <td data-label="ผล">{r.whole ? <Pill tone={r.total >= sheet.pass ? "ok" : "danger"}>{r.total >= sheet.pass ? "ผ่านเกณฑ์" : "ไม่ผ่านเกณฑ์"}</Pill> : <Pill tone="warn">{r.over ? "เกินคะแนนเต็ม" : "ยังไม่ครบ"}</Pill>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
