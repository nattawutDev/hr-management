"use client"

import type { BoardDayDto } from "@mofhr/contracts"
import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Pill } from "@/shared/ui/pill"
import { DayList } from "./day-list"
import { PART, type Span, dayNo, hh, hours, longDate, partsOf, weekday } from "./day-parts"

const HEAD = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"]
const HEAD_SHORT = ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."]

/** Every kind of day the month shows, each with its own look; a kind picked above the calendar keeps its days lit. */
const KINDS: { key: string; label: string; swatch: string; has: (d: BoardDayDto) => boolean }[] = [
  { key: "P", label: "มาปฏิบัติราชการ", swatch: "bg-primary", has: (d) => d.code === "P" || d.code === "NOW" },
  { key: "PL", label: "มาสาย", swatch: "bg-warn-dot", has: (d) => d.code === "PL" },
  { key: "PE", label: "ออกก่อนเวลา", swatch: "bg-warn-dot/50", has: (d) => d.code === "PE" },
  { key: "MX", label: "ลงเวลาไม่ครบ", swatch: "bg-danger-dot", has: (d) => d.code === "MI" || d.code === "MO" },
  { key: "LV", label: "ลา", swatch: "bg-info-bg border border-primary/30", has: (d) => d.code === "LV" },
  { key: "OD", label: "ไปราชการ", swatch: "day-duty-dot", has: (d) => d.code === "OD" },
  { key: "PH", label: "วันหยุดราชการ", swatch: "hatch bg-surface border border-line", has: (d) => d.code === "PH" },
  { key: "MK", label: "มีคำขอรอดำเนินการ", swatch: "bg-surface border-2 border-dashed border-primary/60", has: (d) => !!d.mark },
]

/** The look of a day's box, by what the day was. */
function boxOf(d: BoardDayDto): string {
  switch (d.code) {
    case "LV":
      return "bg-info-bg/70 border-transparent"
    case "OD":
      return "day-duty border-transparent"
    case "HD":
      return "bg-surface-muted/50 border-transparent"
    case "PH":
      return "hatch bg-surface-muted/30 border-transparent"
    case "FUT":
      return "bg-transparent border-line border-dashed"
    case "MI":
    case "MO":
      return "bg-surface border-danger-dot/45"
    default:
      return "bg-surface border-line"
  }
}

/** The phone's dot for a day, by what it was: too narrow a box for words or a bar. */
const DOT: Record<string, string> = {
  P: "bg-primary",
  NOW: "bg-primary",
  PL: "bg-warn-dot",
  PE: "bg-warn-dot",
  MI: "bg-danger-dot",
  MO: "bg-danger-dot",
  LV: "bg-primary/40",
  OD: "day-duty-dot",
}

const TONE_INK = { ok: "text-ok", warn: "text-warn", danger: "text-danger", info: "text-primary", neutral: "text-muted" } as const

/**
 * One person's month as a calendar (the lead, 22 Dec 2026: "ทำให้ view แบบเดือนได้ ให้ครอบคลุมหลายๆ แบบและอ่านง่าย
 * สบายตา ไม่อึดอัด"): weeks from Monday, the weekend narrower; each day says what it was in its own look (at work with
 * its times and a small bar of its parts, late, leaving early, a stamp missing, leave, duty away, a weekend, a public
 * holiday by name, today, the days ahead) and the work about it (a request to correct its time, a leave waiting). A
 * kind picked above keeps its days lit; a day picked opens below with its bar on the hours.
 */
export function MonthCalendar({ days, axis, round, lunch, now, today }: { days: BoardDayDto[]; axis: Span; round: Span; lunch: Span; now?: number; today: string }) {
  const asc = useMemo(() => days.toSorted((a, b) => a.date.localeCompare(b.date)), [days])
  const [kind, setKind] = useState("")
  // the day open below: today when it has a stamp, else the latest day with one
  const [open, setOpen] = useState<string | null>(() => days.find((d) => d.date <= today && d.code !== "HD" && d.code !== "PH" && d.code !== "FUT")?.date ?? null)
  const lit = KINDS.find((k) => k.key === kind)
  const lead = asc[0] ? (weekday(asc[0].date) + 6) % 7 : 0
  const cells: (BoardDayDto | null)[] = [...Array<null>(lead).fill(null), ...asc]
  while (cells.length % 7) cells.push(null)
  const picked = asc.find((d) => d.date === open) ?? null
  const span = axis.to - axis.from
  const x = (m: number) => Math.max(0, Math.min(100, ((m - axis.from) / span) * 100))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="เน้นวันตามประเภท">
        {KINDS.map((k) => {
          const n = asc.filter(k.has).length
          return (
            <button
              key={k.key}
              type="button"
              disabled={!n}
              aria-pressed={kind === k.key}
              onClick={() => setKind(kind === k.key ? "" : k.key)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-[13px] font-medium transition-colors disabled:text-idle disabled:cursor-default disabled:border-dashed",
                kind === k.key ? "bg-highlight-bg text-highlight border-transparent" : "border-line text-ink-2 bg-surface enabled:hover:bg-surface-muted",
              )}
            >
              <span className={cn("h-2.5 w-3.5 shrink-0 rounded-[3px]", k.swatch)} aria-hidden />
              {k.label}
              <span className="font-normal tabular-nums">{n}</span>
            </button>
          )
        })}
      </div>

      <div role="grid" aria-label="ปฏิทินเวลาปฏิบัติราชการ" className="flex flex-col gap-2">
        <div role="row" className="text-muted grid grid-cols-7 gap-2 px-1 text-xs font-medium sm:grid-cols-[repeat(5,minmax(0,1fr))_repeat(2,minmax(0,0.6fr))]">
          {HEAD.map((h, i) => (
            <span key={h} role="columnheader" className={cn(i > 4 && "text-muted")}>
              <span className="max-md:hidden">{h}</span>
              <span className="md:hidden">{HEAD_SHORT[i]}</span>
            </span>
          ))}
        </div>
        {Array.from({ length: cells.length / 7 }, (_, w) => (
          <div key={w} role="row" className="grid grid-cols-7 gap-2 sm:grid-cols-[repeat(5,minmax(0,1fr))_repeat(2,minmax(0,0.6fr))]">
            {cells.slice(w * 7, w * 7 + 7).map((d, i) =>
              d ? (
                <Day key={d.date} d={d} today={today} now={d.date === today ? now : undefined} round={round} lunch={lunch} x={x} dim={!!lit && !lit.has(d)} picked={open === d.date} onPick={() => setOpen(open === d.date ? null : d.date)} />
              ) : (
                <span key={`blank-${w}-${i}`} role="gridcell" aria-hidden />
              ),
            )}
          </div>
        ))}
      </div>

      {picked ? <Detail d={picked} today={today} now={picked.date === today ? now : undefined} axis={axis} round={round} lunch={lunch} /> : <p className="text-muted text-center text-[13px]">คลิกวันในปฏิทินเพื่อดูช่วงเวลาของวันนั้น</p>}
    </div>
  )
}

function Day({ d, today, now, round, lunch, x, dim, picked, onPick }: { d: BoardDayDto; today: string; now?: number; round: Span; lunch: Span; x: (m: number) => number; dim: boolean; picked: boolean; onPick: () => void }) {
  const isToday = d.date === today
  const worked = d.in !== null || d.out !== null
  const end = d.out ?? now ?? null
  const parts = worked ? partsOf(d, round, lunch, now) : []
  const quiet = d.code === "HD" || d.code === "FUT"
  return (
    <button
      type="button"
      role="gridcell"
      aria-selected={picked}
      aria-label={`${longDate(d.date)} · ${d.code === "FUT" ? "ยังไม่ถึง" : d.name}${d.tag ? ` · ${d.tag.text}` : ""}${d.mark ? ` · ${d.mark.text}` : ""}`}
      onClick={onPick}
      className={cn(
        "group flex min-h-[4.25rem] min-w-0 cursor-pointer flex-col gap-1 rounded-[14px] border p-2 text-left transition-[opacity,box-shadow,background-color] sm:min-h-[7.5rem] sm:gap-1.5 sm:p-3",
        boxOf(d),
        picked ? "ring-primary ring-offset-bg ring-2 ring-offset-2" : "hover:shadow-sm",
        isToday && !picked && "ring-primary/45 ring-2",
        dim && "opacity-30",
      )}
    >
      <span className="flex items-center gap-1.5">
        <span className={cn("text-[15px] leading-none font-semibold tabular-nums", quiet ? "text-idle" : isToday ? "text-primary" : "text-ink")}>{dayNo(d.date)}</span>
        {isToday ? <span className="bg-primary text-primary-fg rounded-full px-1.5 py-px text-[12px] leading-tight font-semibold max-sm:hidden">วันนี้</span> : null}
        {/* on a phone a dot stands for the words and the bar */}
        <span className={cn("ml-auto size-2 shrink-0 rounded-full sm:hidden", DOT[d.code] ?? "hidden")} aria-hidden />
      </span>

      {/* what the day was */}
      <span className="flex min-w-0 flex-col gap-0.5 max-sm:hidden">
        {worked ? (
          <span className="text-ink-2 text-[13px] tabular-nums">
            <span className={cn(d.code === "PL" && "text-warn font-semibold", d.code === "MI" && "text-danger font-semibold")}>{d.in !== null ? hh(d.in) : "ไม่มี"}</span>
            <span className="text-muted"> – </span>
            <span className={cn(d.code === "PE" && "text-warn font-semibold", d.code === "MO" && "text-danger font-semibold")}>{d.out !== null ? hh(d.out) : now !== undefined ? "…" : "ไม่มี"}</span>
          </span>
        ) : d.code === "LV" ? (
          <span className="text-primary truncate text-[13px] font-semibold">{d.name}</span>
        ) : d.code === "OD" ? (
          <span className="day-duty-ink truncate text-[13px] font-semibold">ไปราชการ</span>
        ) : d.code === "PH" ? (
          <span className="text-ink-2 line-clamp-2 text-[12px] leading-snug">{d.name}</span>
        ) : d.code === "WAIT" ? (
          <span className="text-muted text-[12.5px]">ยังไม่ลงเวลา</span>
        ) : null}
        {d.tag && d.code !== "WAIT" ? (
          <span className={cn("truncate text-[12px]", TONE_INK[d.tag.tone])}>{d.code === "LV" ? "ทั้งวัน · อนุญาตแล้ว" : d.tag.text}</span>
        ) : worked && end !== null && d.in !== null ? (
          <span className="text-muted text-[12px] tabular-nums">{hours(end - d.in)}</span>
        ) : null}
      </span>

      <span className="mt-auto flex flex-col gap-1.5">
        {d.mark ? (
          <span className={cn("flex min-w-0 items-start gap-1 text-[12px] leading-snug font-medium max-sm:hidden", TONE_INK[d.mark.tone])}>
            <span className="mt-[0.4em] size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
            <span className="line-clamp-2">{d.mark.text}</span>
          </span>
        ) : null}
        {/* the day's parts, small: where the day began and ended against the round */}
        {parts.length && d.code !== "LV" && d.code !== "OD" ? (
          <span className="bg-surface-muted relative block h-[5px] overflow-hidden rounded-full max-sm:hidden" aria-hidden>
            {parts
              .filter((p) => p.kind !== "break")
              .map((p, i) => (
                <span key={i} className={cn("absolute inset-y-0 rounded-full", PART[p.kind])} style={{ left: `${x(p.from)}%`, width: `${x(p.to) - x(p.from)}%` }} />
              ))}
          </span>
        ) : null}
      </span>
    </button>
  )
}

/** The day picked, below the calendar: what it was, its bar on the hours, and the work about it. */
function Detail({ d, today, now, axis, round, lunch }: { d: BoardDayDto; today: string; now?: number; axis: Span; round: Span; lunch: Span }) {
  const worked = d.in !== null || d.out !== null || d.code === "LV" || d.code === "OD" || d.code === "WAIT"
  return (
    <div className="border-line bg-surface flex flex-col gap-3 rounded-card border p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h4 className="text-[16px] font-semibold">{longDate(d.date)}</h4>
        {d.tag ? <Pill tone={d.tag.tone}>{d.tag.text}</Pill> : null}
        {d.code === "PH" ? <Pill tone="neutral">วันหยุดราชการ · {d.name}</Pill> : d.code === "HD" ? <Pill tone="neutral">วันหยุด</Pill> : d.code === "FUT" ? <Pill tone="neutral">ยังไม่ถึงวันนี้</Pill> : null}
        {d.note && d.code !== "LV" && d.code !== "PH" ? <span className="text-muted text-[13px]">ลงเวลาผ่าน {d.note}</span> : null}
      </div>
      {worked && d.date <= today ? <DayList days={[d]} axis={axis} round={round} lunch={lunch} now={now} legend={[]} today={today} bare /> : null}
      {d.mark ? (
        <Link href={d.mark.href} className="text-primary inline-flex items-center gap-1 self-start text-[13.5px] font-semibold underline-offset-2 hover:underline">
          {d.mark.text}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : null}
    </div>
  )
}
