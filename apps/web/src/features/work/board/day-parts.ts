import type { BoardDayDto } from "@mofhr/contracts"

/**
 * What the two views of a person's month share (`day-list.tsx`, the days as bars on the hours, and
 * `month-calendar.tsx`, the month as a calendar): the names of days and months, and how a day's bar is cut into parts.
 * A plain module, read by both client components.
 */
export type Span = { from: number; to: number }
export type Part = { from: number; to: number; kind: "work" | "extra" | "late" | "early" | "break" | "away"; label?: string }

export const DAY_NAMES = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."]
export const DAY_FULL = ["วันอาทิตย์", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์"]
export const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
export const MONTHS_FULL = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]

export const hh = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
export const weekday = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay()
export const dayNo = (d: string) => Number(d.slice(8, 10))
/** "พฤ. 18 ธ.ค." */
export const short = (d: string) => `${DAY_NAMES[weekday(d)]} ${dayNo(d)} ${MONTHS[Number(d.slice(5, 7)) - 1]}`
/** "วันพฤหัสบดีที่ 18 ธันวาคม 2569" */
export const longDate = (d: string) => `${DAY_FULL[weekday(d)]}ที่ ${dayNo(d)} ${MONTHS_FULL[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(0, 4)) + 543}`
export const hours = (m: number) => `${Math.floor(m / 60)} ชม. ${String(m % 60).padStart(2, "0")} น.`

/** A day off: a weekend or a public holiday. */
export const isOff = (d: BoardDayDto) => d.code === "HD" || d.code === "PH"

/** How each part of a day's bar is drawn: work navy, outside the round a lighter navy, late or early amber. */
export const PART: Record<Part["kind"], string> = {
  work: "bg-primary text-primary-fg",
  extra: "bg-primary/45 text-primary-fg",
  late: "bg-warn-dot text-primary-fg",
  early: "bg-warn-dot text-primary-fg",
  break: "hatch bg-surface text-muted border-line border",
  away: "bg-info-bg text-primary",
}
/** The legend's swatches, by the codes the API names (`DAY_LEGEND`). */
export const SWATCH: Record<string, string> = { P: "bg-primary", BREAK: "hatch bg-surface border-line border", PL: "bg-warn-dot", EXTRA: "bg-primary/45", LV: "bg-info-bg" }
/** The shortest part, in minutes, that has room for its name. */
export const ROOM: Record<Part["kind"], number> = { work: 140, extra: 70, late: 30, early: 55, break: 45, away: 0 }

/**
 * A day's bar in parts, after the lead's reference of 22 Dec 2026: late from the start of the round to the stamp in,
 * the hours at work with the lunch hour as a break, leaving early from the stamp out to the end of the round, and the
 * time before or after the round lighter. A day of leave or duty fills the round. Without a stamp out the bar runs to
 * the present minute today, else to the end of the round with the missing end marked.
 */
export function partsOf(d: BoardDayDto, round: Span, lunch: Span, now: number | undefined): Part[] {
  if (d.code === "LV" || d.code === "OD") return [{ ...round, kind: "away", label: d.code === "LV" ? `${d.name} · ทั้งวัน` : "ไปราชการ · ทั้งวัน" }]
  if (d.in === null && d.out === null) return []
  const start = d.in ?? round.from
  const end = d.out ?? now ?? round.to
  const out: Part[] = []
  if (start < round.from) out.push({ from: start, to: round.from, kind: "extra" })
  if (d.in !== null && d.in > round.from) out.push({ from: round.from, to: Math.min(d.in, end), kind: "late", label: "สาย" })
  const a = Math.max(start, round.from)
  const b = Math.min(end, round.to)
  if (b > a) {
    // the hours of the round at work, cut where the lunch hour begins and ends
    const cuts = [a, ...[lunch.from, lunch.to].filter((m) => m > a && m < b), b]
    for (let i = 0; i + 1 < cuts.length; i++) {
      const lunchtime = cuts[i]! >= lunch.from && cuts[i + 1]! <= lunch.to
      out.push({ from: cuts[i]!, to: cuts[i + 1]!, kind: lunchtime ? "break" : "work", ...(lunchtime ? { label: "พัก" } : {}) })
    }
  }
  if (d.out !== null && d.out < round.to) out.push({ from: d.out, to: round.to, kind: "early", label: "ออกก่อน" })
  if (end > round.to) out.push({ from: round.to, to: end, kind: "extra", label: "นอกเวลา" })
  // the longest part of the hours at work carries the words
  const works = out.filter((p) => p.kind === "work")
  const longest = works.toSorted((x, y) => y.to - y.from - (x.to - x.from))[0]
  if (longest) longest.label = "ปฏิบัติราชการ"
  return out.toSorted((x, y) => x.from - y.from)
}
