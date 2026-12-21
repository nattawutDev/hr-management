"use client"

import type { BoardDayDto } from "@mofhr/contracts"
import { useMemo, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Pill } from "@/shared/ui/pill"
import { DAY_FULL, DAY_NAMES, MONTHS, PART, ROOM, SWATCH, type Span, dayNo, hh, hours, isOff, partsOf, short, weekday } from "./day-parts"

type Shown = { kind: "day"; d: BoardDayDto } | { kind: "off"; from: string; to: string; names: string[] }
const FILTERS: { key: string; label: string; codes: string[] }[] = [
  { key: "PL", label: "มาสาย", codes: ["PL"] },
  { key: "PE", label: "ออกก่อนเวลา", codes: ["PE"] },
  { key: "MX", label: "ลงเวลาไม่ครบ", codes: ["MI", "MO"] },
  { key: "LV", label: "ลา / ไปราชการ", codes: ["LV", "OD"] },
]

/**
 * One person's days as rows of a clock-in, a bar of its parts on the hours, a clock-out, the time in between and what
 * the day came to (the lead's reference of 22 Dec 2026), newest first. Days off fold into one line; the pills above
 * keep the days of one kind. Used by the civil servant's own time board and by the panel of a person's month.
 */
export function DayList({ days: all, axis, round, lunch, now, legend, today, bare }: { days: BoardDayDto[]; axis: Span; round: Span; lunch: Span; now?: number; legend: { code: string; name: string }[]; today: string; bare?: boolean }) {
  const [pick, setPick] = useState("")
  // the days up to today: the month view shows the days ahead
  const days = useMemo(() => all.filter((d) => d.date <= today), [all, today])
  const span = axis.to - axis.from
  const x = (m: number) => Math.max(0, Math.min(100, ((m - axis.from) / span) * 100))
  // a line and a label every two hours inside the axis, none at its ends (a label there runs into the next column)
  const ticks: number[] = []
  for (let h = Math.floor(axis.from / 60) + 1; h * 60 < axis.to; h += 2) ticks.push(h)
  const counts = Object.fromEntries(FILTERS.map((f) => [f.key, days.filter((d) => f.codes.includes(d.code)).length]))

  const shown = useMemo(() => {
    const codes = FILTERS.find((f) => f.key === pick)?.codes
    const out: Shown[] = []
    for (const d of days) {
      if (codes) {
        if (codes.includes(d.code)) out.push({ kind: "day", d })
        continue
      }
      // a run of days off is one line, named by its public holidays
      const last = out.at(-1)
      const name = d.code === "PH" ? [d.name] : []
      if (isOff(d) && last?.kind === "off") {
        last.from = d.date
        last.names.unshift(...name)
      } else out.push(isOff(d) ? { kind: "off", from: d.date, to: d.date, names: name } : { kind: "day", d })
    }
    return out
  }, [days, pick])

  const grid = "grid grid-cols-[4.25rem_3.25rem_minmax(0,1fr)_3.25rem_5.75rem_8.25rem] items-center gap-x-3 max-lg:grid-cols-[4.25rem_minmax(0,1fr)_5.75rem]"
  return (
    <div className="flex flex-col gap-3">
      <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", bare && "hidden")}>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="เลือกวันตามผล">
          {[{ key: "", label: `ทุกวัน`, n: days.filter((d) => !isOff(d)).length }, ...FILTERS.map((f) => ({ key: f.key, label: f.label, n: counts[f.key]! }))]
            .filter((f) => f.key === "" || f.n > 0)
            .map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={pick === f.key}
                onClick={() => setPick(f.key)}
                className={cn("cursor-pointer rounded-full border px-3 py-1 text-[13px] font-medium transition-colors", pick === f.key ? "bg-highlight-bg text-highlight border-transparent" : "border-line text-ink-2 hover:bg-surface-muted")}
              >
                {f.label} <span className="tabular-nums opacity-70">{f.n}</span>
              </button>
            ))}
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {legend.map((l) => (
            <li key={l.code} className="text-ink-2 flex items-center gap-1.5">
              <span className={cn("h-2.5 w-4 rounded-[3px]", SWATCH[l.code] ?? "bg-faint")} aria-hidden />
              {l.name}
            </li>
          ))}
        </ul>
      </div>

      <div role="table" aria-label="เวลาเข้า–ออกรายวัน" className="flex flex-col gap-1.5">
        <div role="row" className={cn(grid, "text-muted px-3 text-xs font-medium")}>
          <span role="columnheader">วันที่</span>
          <span role="columnheader" className="max-lg:hidden">
            เข้า
          </span>
          <span role="columnheader" className="relative h-4">
            {ticks.map((h) => (
              // a narrow bar keeps every other label, and the hour without its minutes
              <span key={h} className={cn("absolute -translate-x-1/2 tabular-nums", (h - ticks[0]!) % 4 !== 0 && "max-lg:hidden")} style={{ left: `${x(h * 60)}%` }}>
                {String(h).padStart(2, "0")}
                <span className="max-sm:hidden">:00</span>
              </span>
            ))}
          </span>
          <span role="columnheader" className="max-lg:hidden">
            ออก
          </span>
          <span role="columnheader" className="text-right">
            รวมเวลา
          </span>
          <span role="columnheader" className="max-lg:hidden" />
        </div>

        {shown.length ? (
          shown.map((s) =>
            s.kind === "off" ? (
              <div key={s.from} role="row" className={cn(grid, "text-faint px-3 py-0.5 text-xs")}>
                <span role="cell" className="col-span-full flex items-center gap-2">
                  <span className="border-line w-6 border-t border-dashed" aria-hidden />
                  {s.from === s.to ? short(s.from) : `${short(s.from)} – ${short(s.to)}`} · {s.names.length ? [...new Set(s.names)].join(" · ") : "วันหยุด"}
                  <span className="border-line flex-1 border-t border-dashed" aria-hidden />
                </span>
              </div>
            ) : (
              <DayRow key={s.d.date} d={s.d} grid={grid} x={x} ticks={ticks} round={round} lunch={lunch} now={s.d.date === today ? now : undefined} isToday={s.d.date === today} />
            ),
          )
        ) : (
          <p className="text-muted py-6 text-center text-[13px]">ไม่มีวันตามที่เลือก</p>
        )}
      </div>
    </div>
  )
}

export function DayRow({ d, grid, x, ticks, round, lunch, now, isToday }: { d: BoardDayDto; grid: string; x: (m: number) => number; ticks: number[]; round: Span; lunch: Span; now?: number; isToday: boolean }) {
  const parts = partsOf(d, round, lunch, now)
  const missingIn = d.code === "MI"
  const missingOut = d.code === "MO"
  const end = d.out ?? now ?? null
  const total = d.in !== null && end !== null ? end - d.in : null
  const tip = `${DAY_FULL[weekday(d.date)]}ที่ ${dayNo(d.date)} · ${d.name}${d.in !== null ? ` · เข้า ${hh(d.in)}` : ""}${d.out !== null ? ` · ออก ${hh(d.out)}` : ""}${d.note && d.code !== "LV" ? ` · ${d.note}` : ""}`
  return (
    <div role="row" className={cn(grid, "border-line bg-surface rounded-control border px-3 py-2.5", isToday && "border-primary/40 bg-selected/60")}>
      <span role="cell" className="flex flex-col leading-tight">
        <span className={cn("text-[15px] font-semibold tabular-nums", isToday && "text-primary")}>
          {DAY_NAMES[weekday(d.date)]} {dayNo(d.date)}
        </span>
        <span className={cn("text-[11.5px]", isToday ? "text-primary font-semibold" : "text-muted")}>{isToday ? "วันนี้" : MONTHS[Number(d.date.slice(5, 7)) - 1]}</span>
      </span>
      <span role="cell" className={cn("text-[13.5px] tabular-nums max-lg:hidden", d.code === "PL" ? "text-warn font-semibold" : missingIn ? "text-danger font-semibold" : "text-ink")}>
        {d.in !== null ? hh(d.in) : missingIn ? "ไม่มี" : "–"}
      </span>
      <span role="cell" className="relative block h-7" data-tip={tip}>
        {/* the hour lines and the round behind the bar */}
        {ticks.map((h) => (
          <span key={h} className="border-line/70 absolute inset-y-0 border-l border-dashed" style={{ left: `${x(h * 60)}%` }} aria-hidden />
        ))}
        <span className="bg-surface-muted absolute inset-y-1 rounded-[5px]" style={{ left: `${x(round.from)}%`, width: `${x(round.to) - x(round.from)}%` }} aria-hidden />
        {parts.map((p, i) => (
          <span
            key={i}
            className={cn("absolute inset-y-1 flex items-center justify-center overflow-hidden rounded-[5px] text-[11px] font-semibold whitespace-nowrap", PART[p.kind])}
            style={{ left: `calc(${x(p.from)}% + 1px)`, width: `calc(${x(p.to) - x(p.from)}% - 2px)` }}
          >
            {p.label && p.to - p.from >= ROOM[p.kind] ? <span className="truncate px-1.5 max-sm:hidden">{p.label}</span> : null}
          </span>
        ))}
        {/* the stamps in and out as handles, as in the reference; a missing one in red */}
        {d.in !== null || missingIn ? <span className={cn("absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full", missingIn ? "bg-danger-dot" : "bg-ink")} style={{ left: `${x(d.in ?? round.from)}%` }} aria-hidden /> : null}
        {d.out !== null || missingOut ? <span className={cn("absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full", missingOut ? "bg-danger-dot" : "bg-ink")} style={{ left: `${x(d.out ?? round.to)}%` }} aria-hidden /> : null}
        {now !== undefined && d.out === null && d.in !== null ? <span className="bg-primary absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full ring-2 ring-white" style={{ left: `${x(now)}%` }} aria-hidden /> : null}
        {!parts.length && !d.tag ? <span className="text-muted absolute inset-y-0 left-2 flex items-center text-[12px]">{d.name}</span> : null}
      </span>
      <span role="cell" className={cn("text-[13.5px] tabular-nums max-lg:hidden", d.code === "PE" ? "text-warn font-semibold" : missingOut ? "text-danger font-semibold" : "text-ink")}>
        {d.out !== null ? hh(d.out) : missingOut ? "ไม่มี" : "–"}
      </span>
      <span role="cell" className="text-right text-[13px] tabular-nums">
        {total !== null ? <span className={cn(d.out === null ? "text-muted" : "text-ink font-medium")}>{hours(total)}</span> : <span className="text-faint">–</span>}
      </span>
      <span role="cell" className="flex justify-end max-lg:hidden">
        {d.tag ? (
          <Pill tone={d.tag.tone} className="max-w-full">
            <span className="truncate">{d.tag.text}</span>
          </Pill>
        ) : null}
      </span>
    </div>
  )
}
