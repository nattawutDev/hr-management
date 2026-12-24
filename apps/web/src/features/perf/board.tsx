import type { PerfBoardCardDto, PerfBoardDto, PerfBoardKpiDto, PerfBoardUnitDto, PerfCriteriaDto } from "@mofhr/contracts"
import Link from "next/link"
import type { CSSProperties } from "react"
import { cn } from "@/shared/lib/cn"
import { thDate, thRange } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { PersonName } from "@/shared/ui/person-name"
import { Pill } from "@/shared/ui/pill"

/**
 * The evaluation's display, after the lead's picture and meeting of 21 Dec 2026: the master indicators on a timeline of
 * the round (Gantt-like, each bar filled to the share of its target reached), the forms in four columns by where they are,
 * and beside them the round's dates, how each unit is doing and how many each has evaluated. Everything opens its detail.
 */

const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
const day = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)))
/** A colour of the series, by place in the library. */
export const seriesOf = (i: number) => `var(--series-${(i % 6) + 1})`
const tint = (c: string, p: number) => `color-mix(in oklab, ${c} ${p}%, transparent)`

/** Words for "met" and "did not" before and after the forms are scored. */
export function metWords(scored: boolean): { met: string; missed: string; pending: string } {
  return scored ? { met: "ผ่านเกณฑ์", missed: "ไม่ผ่าน", pending: "ยังไม่ประเมิน" } : { met: "ตามแผน", missed: "ช้ากว่าแผน", pending: "ยังไม่รายงาน" }
}

/** The round's months as columns of the timeline, and where a day falls on it (0–100). */
function scaleOf(from: string, to: string) {
  const a = day(from)
  const span = day(to) + 86_400_000 - a
  const at = (s: string) => Math.max(0, Math.min(100, ((day(s) - a) / span) * 100))
  const months: { label: string; left: number }[] = []
  for (let y = Number(from.slice(0, 4)), m = Number(from.slice(5, 7)); ; m === 12 ? ((m = 1), y++) : m++) {
    const s = `${y}-${String(m).padStart(2, "0")}-01`
    if (s > to) break
    months.push({ label: `${MONTHS[m - 1]} ${String((y + 543) % 100).padStart(2, "0")}`, left: at(s) })
  }
  return { at, months, end: (s: string) => Math.max(0, Math.min(100, ((day(s) + 86_400_000 - a) / span) * 100)) }
}

export function KpiTimeline({ no, from, to, board, unitQuery }: { no: string; from: string; to: string; board: PerfBoardDto; unitQuery: string }) {
  const { at, end, months } = scaleOf(from, to)
  const words = metWords(board.scored)
  const today = board.today >= from && board.today <= to ? at(board.today) : null
  return (
    <div className="flex flex-col">
      {/* the months along the top, as in the picture's dates */}
      <div className="grid grid-cols-[minmax(0,15rem)_minmax(0,1fr)] gap-x-4 max-md:grid-cols-1">
        <span className="text-muted text-xs max-md:hidden">ตัวชี้วัด</span>
        <div className="relative h-5">
          {months.map((m) => (
            <span key={m.label} className="text-muted absolute top-0 -translate-x-0 pl-1 text-xs whitespace-nowrap" style={{ left: `${m.left}%` }}>
              {m.label}
            </span>
          ))}
        </div>
      </div>
      <ul className="flex flex-col">
        {board.kpis.map((k, i) => (
          <li key={k.id}>
            <Link href={`/perf/${no}/kpi/${k.id}${unitQuery}`} className="hover:bg-surface-muted/70 group grid grid-cols-[minmax(0,15rem)_minmax(0,1fr)] items-center gap-x-4 gap-y-2 rounded-control py-2.5 max-md:grid-cols-1" data-tip={`${k.name}\nเป้าหมาย ${k.target} · ${thRange(k.from, k.to)}`}>
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white" style={{ background: seriesOf(i) }} aria-hidden>
                  {k.letter}
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-[13px] leading-[1.35] font-semibold">{k.name}</span>
                  <span className="text-muted block truncate text-xs">
                    เป้าหมาย {k.target} · {k.people} คน
                  </span>
                  <span className="mt-0.5 flex flex-wrap gap-x-2 text-[12px]">
                    {k.people ? (
                      <>
                        <span className="text-ok">{words.met} {k.reached}</span>
                        <span className="text-warn">{words.missed} {k.missed}</span>
                        <span className="text-muted">{words.pending} {k.pending}</span>
                      </>
                    ) : (
                      <span className="text-muted">ยังไม่มีผู้ใช้ตัวชี้วัดนี้</span>
                    )}
                  </span>
                </span>
              </span>
              <span className="relative block h-9">
                {/* month lines, and today */}
                {months.map((m) => (
                  <span key={m.label} className="border-line absolute inset-y-0 border-l border-dashed" style={{ left: `${m.left}%` }} aria-hidden />
                ))}
                {today !== null ? <span className="bg-danger-dot/70 absolute inset-y-0 w-0.5" style={{ left: `${today}%` }} aria-hidden /> : null}
                <Bar k={k} color={seriesOf(i)} left={at(k.from)} width={Math.max(4, end(k.to) - at(k.from))} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {today !== null ? (
        <p className="text-muted mt-1 flex items-center gap-1.5 self-end text-xs">
          <span className="bg-danger-dot/70 inline-block h-3 w-0.5" aria-hidden />
          วันนี้ {thDate(board.today)} · แถบเข้มคือร้อยละของค่าเป้าหมายที่ทำได้ เส้นขาวคือจุดที่ควรถึงตามแผน
        </p>
      ) : null}
    </div>
  )
}

/** One indicator's bar: its period, filled to the share of the target reached; a white tick where it should be by now. */
function Bar({ k, color, left, width }: { k: PerfBoardKpiDto; color: string; left: number; width: number }) {
  const fill = Math.min(100, k.pct ?? 0)
  return (
    <span className="absolute top-1 flex h-7 items-center overflow-hidden rounded-full shadow-sm transition-transform group-hover:-translate-y-px" style={{ left: `${left}%`, width: `${width}%`, background: tint(color, 24) }}>
      <span className="flex h-full items-center justify-end rounded-full pr-2.5" style={{ width: `${Math.max(fill, k.pct === null ? 0 : 14)}%`, background: color }}>
        {k.pct !== null ? <span className="text-[12px] font-bold text-white">{k.pct}%</span> : null}
      </span>
      {k.pct === null ? <span className="text-ink-2 pl-3 text-[12px] font-medium">ยังไม่เริ่ม</span> : null}
      {k.planned > 0 && k.planned < 100 ? <span className="absolute inset-y-1 w-0.5 rounded-full bg-white/90" style={{ left: `${k.planned}%` }} aria-hidden /> : null}
    </span>
  )
}

/** The forms in four columns, by where they are: per unit for the whole round, per person for one unit. */
export function StatusBoard({ no, board, unitQuery }: { no: string; board: PerfBoardDto; unitQuery: string }) {
  // a column with nothing in it is a narrow strip; twelve cards show before the rest are asked for
  const narrowed = board.columns.some((c) => !c.cards.length) && board.columns.some((c) => c.cards.length)
  const tracks = board.columns.map((c) => (c.cards.length ? "minmax(0,1fr)" : "6.5rem")).join(" ")
  const card = (x: PerfBoardCardDto) => <BoardCard key={x.kind === "unit" ? x.id : x.no} no={no} x={x} unitQuery={unitQuery} />
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2", narrowed ? "lg:grid-cols-(--tracks)" : "min-[1400px]:grid-cols-4")} style={{ "--tracks": tracks } as CSSProperties}>
      {board.columns.map((c) => {
        const count = c.cards.reduce((a, x) => a + (x.kind === "unit" ? x.count : 1), 0)
        return (
          <section key={c.key} className="bg-surface-muted/60 rounded-card flex min-w-0 flex-col gap-2 p-2.5">
            <h3 className="text-muted flex items-start justify-between gap-1.5 px-1 text-xs leading-[1.5] font-semibold">
              {c.name}
              <span className="bg-surface text-ink-2 rounded-full px-2 py-0.5 text-[12px]">{count}</span>
            </h3>
            {c.cards.length ? c.cards.slice(0, 12).map(card) : narrowed ? null : <p className="text-muted px-1 py-3 text-center text-xs">ไม่มีใบประเมิน</p>}
            {c.cards.length > 12 ? (
              <details className="group">
                <summary className="pill-control bg-surface text-primary flex cursor-pointer list-none items-center justify-center px-4 text-[13.5px] font-semibold [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">ดูทั้งหมด {count} คน</span>
                  <span className="hidden group-open:inline">แสดงน้อยลง</span>
                </summary>
                <div className="mt-2 flex flex-col gap-2">{c.cards.slice(12).map(card)}</div>
              </details>
            ) : null}
          </section>
        )
      })}
    </div>
  )
}

function Progress({ pct }: { pct: number | null }) {
  if (pct === null) return null
  return (
    <span className="flex items-center gap-2">
      <span className="bg-line h-1.5 flex-1 overflow-hidden rounded-full">
        <span className="bg-primary block h-full rounded-full" style={{ width: `${Math.min(100, pct)}%` }} />
      </span>
      <span className="text-ink-2 text-[12px] font-semibold">{pct}%</span>
    </span>
  )
}

function BoardCard({ no, x, unitQuery }: { no: string; x: PerfBoardCardDto; unitQuery: string }) {
  if (x.kind === "unit")
    return (
      <Link href={`/perf/${no}?unit=${x.id}`} className="bg-surface border-line hover:border-lavender-300 shadow-soft flex flex-col gap-1.5 rounded-control border px-3 py-2.5 transition-colors">
        <span className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate text-[13px] font-semibold">{x.name}</span>
          <span className="text-muted shrink-0 text-xs">{x.count} คน</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="flex shrink-0 -space-x-1.5">
            {x.photos.map((p) => (
              <Avatar key={p} name="" src={p} className="ring-surface size-5 ring-2" />
            ))}
          </span>
          <span className="min-w-0 flex-1">
            <Progress pct={x.pct} />
          </span>
        </span>
      </Link>
    )
  return (
    <Link href={`/perf/${no}/${x.personId}${unitQuery}`} className={cn("bg-surface shadow-soft @container flex flex-col gap-2 rounded-control border p-3 transition-colors", x.mine ? "border-lavender-300 ring-selected ring-2" : "border-line hover:border-lavender-300")}>
      <span className="flex flex-col items-start gap-1.5 @min-[190px]:flex-row @min-[190px]:items-center @min-[190px]:gap-2.5">
        <Avatar name={x.name} src={x.photo} className="size-8" />
        <span className="w-full min-w-0">
          <span className="block text-[13px] leading-[1.4] font-semibold">
            <PersonName name={x.name} />
          </span>
          <span className="text-muted block text-xs leading-[1.5] wrap-anywhere">{x.title}</span>
        </span>
      </span>
      <span className="text-ink-2 text-xs leading-[1.45]">{x.step}</span>
      <Progress pct={x.pct} />
      {x.mine || x.level ? <span className="flex gap-1.5">{x.mine ? <Pill tone="info">รอคุณ</Pill> : null}{x.level ? <Pill tone="ok">{x.level}</Pill> : null}</span> : null}
    </Link>
  )
}

/** The units to narrow the display to, as chips. */
export function UnitChips({ no, units, unit }: { no: string; units: PerfBoardUnitDto[]; unit: string | null }) {
  const chip = (active: boolean) => cn("rounded-full border px-3 py-1 text-[13px] font-medium whitespace-nowrap transition-colors", active ? "bg-highlight-bg text-highlight border-transparent" : "border-line text-ink-2 hover:bg-surface-muted bg-surface")
  return (
    <nav aria-label="เลือกหน่วยงาน" className="flex flex-wrap gap-1.5">
      <Link href={`/perf/${no}?view=kpis`} scroll={false} className={chip(!unit)} aria-current={!unit ? "page" : undefined}>
        ทุกหน่วยงาน
      </Link>
      {units.map((u) => (
        <Link key={u.id} href={`/perf/${no}?view=kpis&unit=${u.id}`} scroll={false} className={chip(unit === u.id)} aria-current={unit === u.id ? "page" : undefined}>
          {u.name}
        </Link>
      ))}
    </nav>
  )
}

/** The round's dates, as the picture's "Plan": the period in which today falls is marked. */
export function RoundPlan({ from, to, c, today }: { from: string; to: string; c: PerfCriteriaDto; today: string }) {
  const slots = [
    { name: "จัดทำข้อตกลง", from: c.agreeFrom, to: c.agreeTo },
    { name: "ปฏิบัติงานและติดตามผล", from: c.agreeTo, to: c.evalFrom },
    { name: "ประเมินสิ้นรอบ", from: c.evalFrom, to: c.evalTo },
    { name: "กลั่นกรอง เห็นชอบ ประกาศผล", from: c.evalTo, to: c.evalTo },
  ]
  const at = today < c.agreeTo ? 0 : today < c.evalFrom ? 1 : today <= c.evalTo ? 2 : 3
  return (
    <ul className="flex flex-col gap-2">
      {slots.map((s, i) => {
        const now = i === at
        return (
          <li key={s.name} className={cn("flex items-center justify-between gap-3 rounded-control border-r-4 px-3 py-2", now ? "bg-highlight-bg border-highlight" : "bg-surface-muted/70 border-line-strong")}>
            <span className="min-w-0">
              <span className={cn("block text-[13px]", now ? "text-highlight font-semibold" : "text-ink-2 font-medium")}>{s.name}</span>
              <span className="text-muted block text-xs">{i === slots.length - 1 ? `หลัง ${thDate(s.from)}` : thRange(s.from, s.to)}</span>
            </span>
            {now ? <Pill tone="info">ตอนนี้</Pill> : null}
          </li>
        )
      })}
      <li className="text-muted px-1 text-xs">รอบ {thRange(from, to)}</li>
    </ul>
  )
}

/** How each unit is doing: the share of the lines that met (on plan, or passed once scored), as rings. */
export function UnitRings({ no, units, unit, scored }: { no: string; units: PerfBoardUnitDto[]; unit: string | null; scored: boolean }) {
  return (
    <ul className="grid grid-cols-4 gap-x-2 gap-y-3">
      {units.map((u, i) => {
        const all = u.reached + u.missed
        const pct = all ? Math.round((u.reached / all) * 100) : null
        const r = 15.5
        const len = 2 * Math.PI * r
        return (
          <li key={u.id}>
            <Link href={`/perf/${no}?unit=${u.id}`} className={cn("hover:bg-surface-muted flex flex-col items-center gap-1 rounded-control px-1 py-1.5 text-center", unit === u.id && "bg-highlight-bg")} data-tip={`${u.name}\n${metWords(scored).met} ${u.reached} จาก ${all} รายการ`}>
              <span className="relative grid size-12 place-items-center">
                <svg viewBox="0 0 36 36" className="absolute inset-0 size-12 -rotate-90" aria-hidden>
                  <circle cx="18" cy="18" r={r} fill="none" stroke="var(--line)" strokeWidth="3.5" />
                  {pct !== null ? <circle cx="18" cy="18" r={r} fill="none" stroke={seriesOf(i)} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${(pct / 100) * len} ${len}`} /> : null}
                </svg>
                <span className="relative text-[12px] font-bold">{pct ?? "–"}</span>
              </span>
              <span className="text-ink-2 line-clamp-2 text-[12px] leading-[1.3]">{u.name}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** How many each unit has evaluated (or, during the round, followed up), as bars: the picture's "Completed tasks". */
export function UnitBars({ no, units, scored }: { no: string; units: PerfBoardUnitDto[]; scored: boolean }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {units.map((u, i) => {
        const done = scored ? u.evaluated : u.followed
        return (
          <li key={u.id}>
            <Link href={`/perf/${no}?unit=${u.id}`} className="hover:bg-surface-muted -mx-1.5 flex flex-col gap-1 rounded-control px-1.5 py-1">
              <span className="flex items-baseline justify-between gap-2 text-[12.5px]">
                <span className="text-ink-2 min-w-0 truncate">{u.name}</span>
                <span className="shrink-0 font-semibold">
                  {done}
                  <span className="text-muted font-normal">/{u.forms}</span>
                </span>
              </span>
              <span className="block h-2 overflow-hidden rounded-full" style={{ background: tint(seriesOf(i), 22) }}>
                <span className="block h-full rounded-full" style={{ width: `${u.forms ? (done / u.forms) * 100 : 0}%`, background: seriesOf(i) }} />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
