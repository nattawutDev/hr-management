"use client"

import { type LeaveRuleDto, type LeaveSumsDto, type WorkFieldDto, type WorkTaskDto, leaveDays, leaveProblem, periodOf } from "@mofhr/contracts"
import { CalendarCheck2, CircleAlert } from "lucide-react"
import { useState } from "react"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { DateField } from "@/shared/ui/date-field"
import { SubmitButton } from "@/shared/ui/submit-button"
import { FieldInput } from "./field-input"
import { INPUT, isWide } from "./input"

const n = (x: number) => x.toLocaleString("th-TH")
/** A day some days from another. */
const shift = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * A leave form (M4.1A–E). It asks what the leave at hand needs and no more: the certificate appears from three days of
 * sick leave, the reason for having gone already only when the day is past. As the days are picked the system counts
 * them and says what is left of the year's right, with the very rule the API holds the request to (`leaveDays` and
 * `leaveProblem` of contracts), so nothing is refused after it is sent.
 */
export function LeaveForm({ t, send }: { t: WorkTaskDto; send?: string }) {
  const sums = t.leave
  const [held, setHeld] = useState<Record<string, string>>(() => Object.fromEntries(t.fields.map((f) => [f.key, f.value])))
  const hold = (key: string) => (v: string) => setHeld((h) => ({ ...h, [key]: v }))

  const span = t.fields.find((f) => f.kind === "period")
  const [first = "", last = ""] = (span ? (held[span.key] ?? "") : "").split("/")
  const type = t.fields.find((f) => f.label === "ประเภทการลา")
  const rule = sums?.rules.find((r) => r.type === (type ? held[type.key] : "")) ?? sums?.rules[0]
  const count = sums && rule && first && last && first <= last ? leaveDays(first, last, rule.count, sums.holidays) : null
  const half = t.fields.find((f) => f.label === "ช่วงเวลา")
  const oneDay = !!count && count.days === 1 && first === last
  const days = count ? (oneDay && half && held[half.key]?.startsWith("ครึ่งวัน") ? 0.5 : count.days) : 0
  // nothing picked yet is not a mistake; the empty fields say so when the form is sent
  const problem = sums && rule && first && last ? leaveProblem(rule, first, last, days, sums.today) : null

  const holds = (f: WorkFieldDto) =>
    (f.when ?? []).every((w) => {
      const v = held[w.key] ?? ""
      const day = periodOf(v)?.from ?? v.split("/")[0] ?? ""
      if (w.in && !w.in.includes(v)) return false
      if (w.days !== undefined && days < w.days) return false
      return w.before === undefined || (!!day && !!sums && day < shift(sums.today, w.before))
    })

  return (
    <>
      <section aria-label="สิ่งที่ต้องบันทึก" className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
        {t.fields.filter(holds).map((f) =>
          f.kind === "period" && sums && rule ? (
            <div key={f.key} className="grid gap-x-3 gap-y-2 sm:col-span-2 sm:grid-cols-2">
              <Day label="เริ่มลาวันที่" value={first} min={rule.ahead ? sums.today : undefined} max={sums.until} onChange={(v) => hold(f.key)(`${v}/${!last || last < v ? v : last}`)} />
              <Day label="ถึงวันที่" value={last} min={first || (rule.ahead ? sums.today : undefined)} max={sums.until} onChange={(v) => hold(f.key)(`${first || v}/${v}`)} />
              <input type="hidden" name={`f.${f.key}`} value={first && last ? `${first}/${last}` : ""} />
              <Sums rule={rule} days={days} from={first} to={last} off={count} problem={problem} year={sums.fiscalYear} />
            </div>
          ) : (
            <div key={f.key} className={isWide(f) ? "sm:col-span-2" : undefined}>
              {f === half && !oneDay ? <Whole f={f} /> : <FieldInput f={{ ...f, value: held[f.key] ?? f.value }} onChange={hold(f.key)} />}
            </div>
          ),
        )}
      </section>
      <label className="flex flex-col gap-1.5 text-[13.5px]">
        <span className="text-ink-2 font-medium">หมายเหตุ (ถ้ามี)</span>
        <input name="note" className={INPUT} placeholder="ข้อความถึงผู้ทำขั้นถัดไป" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton disabled={!!problem}>{send ?? t.send}</SubmitButton>
        {problem ? <span className="text-danger text-[13px] font-medium">แก้วันลาก่อนส่ง</span> : null}
      </div>
    </>
  )
}

function Day({ label, value, min, max, onChange }: { label: string; value: string; min?: string; max: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13.5px]">
      <span className="text-ink-2 font-medium">{label}</span>
      <DateField value={value} min={min} max={max} onChange={onChange} required label={label} className={INPUT} />
    </label>
  )
}

/** A leave of several days is counted in whole days: the choice of half a day waits, and says when it opens. */
function Whole({ f }: { f: WorkFieldDto }) {
  return (
    <div className="flex flex-col gap-1.5 text-[13.5px]">
      <span className="text-ink-2 font-medium">{f.label}</span>
      <span className="bg-surface-muted text-ink-2 rounded-control flex min-h-10.5 items-center px-3 text-[14px]">เต็มวัน</span>
      <span className="text-muted text-xs leading-[1.5]">{f.hint}</span>
    </div>
  )
}

/** "a", "a และb", "a b และc" */
const listed = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(" ")} และ${xs.at(-1)}`)

/** What the leave comes to: its days and what was stepped over, then the year's right with this leave in it. */
function Sums({ rule, days, from, to, off, problem, year }: { rule: LeaveRuleDto; days: number; from: string; to: string; off: { weekend: number; holidays: string[] } | null; problem: string | null; year: number }) {
  const unit = rule.count === "work" ? "วันทำการ" : "วัน"
  const used = rule.used ?? 0
  const most = rule.most
  const left = most === null ? null : most - used - days
  const skipped = off ? listed([off.weekend ? `เสาร์ อาทิตย์ ${off.weekend} วัน` : "", ...new Set(off.holidays)].filter(Boolean)) : ""
  if (problem)
    return (
      <p role="alert" className="bg-danger-bg text-danger rounded-control flex items-start gap-2 px-3.5 py-3 text-[13.5px] font-medium sm:col-span-2">
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        {problem}
      </p>
    )
  return (
    <div className="bg-surface-muted rounded-control flex flex-col gap-3 px-3.5 py-3 text-[13.5px] sm:col-span-2 sm:flex-row sm:items-center sm:gap-6" aria-live="polite">
      <div className="flex min-w-0 items-start gap-2.5 sm:w-1/2">
        <CalendarCheck2 className="text-primary mt-1 size-4 shrink-0" aria-hidden />
        <div className="min-w-0">
          {days ? (
            <>
              <p>
                ลาครั้งนี้ <b className="text-primary text-[17px] font-semibold tabular-nums">{n(days)}</b> {unit}
              </p>
              <p className="text-muted text-xs leading-[1.6]">
                {thDate(from)}
                {from === to ? "" : ` – ${thDate(to)}`}
                {skipped ? ` · ไม่นับ${skipped}` : ""}
              </p>
            </>
          ) : (
            <p className="text-muted">เลือกวันลาแล้ว ระบบนับวันให้ที่นี่</p>
          )}
        </div>
      </div>
      {most !== null ? (
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline justify-between gap-3">
            <span className="text-ink-2">
              {rule.used === null ? `ลาได้ไม่เกิน ${n(most)} ${unit}` : `สิทธิปีงบประมาณ ${year}: ${n(most)} ${unit}`}
            </span>
            {rule.used === null ? null : (
              <span className="shrink-0 font-semibold tabular-nums">
                {left! >= 0 ? `${days ? "จะเหลือ" : "เหลือ"} ${n(left!)}` : `เกิน ${n(-left!)}`}
              </span>
            )}
          </p>
          <span className="bg-surface mt-1.5 flex h-2 overflow-hidden rounded-full" aria-hidden>
            <span className="bg-primary h-full" style={{ width: `${Math.min(100, (used / most) * 100)}%` }} />
            <span className={cn("h-full", left! < 0 ? "bg-warn-dot" : "bg-lavender-300")} style={{ width: `${Math.max(0, Math.min(100 - (used / most) * 100, (days / most) * 100))}%` }} />
          </span>
          <p className="text-muted mt-1 text-xs leading-[1.6]">
            {rule.used === null ? "" : `ใช้ไปแล้ว ${n(used)} · `}
            {rule.note}
          </p>
        </div>
      ) : (
        <p className="text-muted flex-1 text-xs leading-[1.6]">{rule.note}</p>
      )}
    </div>
  )
}
