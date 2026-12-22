import { addDays } from "../../../shared/dates"
import { ROUND, clock, hash, isWorkday, stampOf } from "./board.data"

/**
 * ค่าล่วงเวลา: how the hours and the money of work outside office hours are counted, as the SA's flow M4.3 states it
 * (its table "กติกาการคำนวณ", from ระเบียบกระทรวงการคลังว่าด้วยการเบิกจ่ายเงินตอบแทนการปฏิบัติงานนอกเวลาราชการ พ.ศ. 2550),
 * boxes C03–C09 of M4.3C; then [mock] the overtime each person was approved for in a month. The rules are pure and
 * tested against the examples of the questions and answers the SA attached (`ot.spec.ts`); the months are invented,
 * a function of the person and the month, as the time stamps are, so the board and the papers agree.
 */

export type OtType = "workday" | "holiday" | "urgent"

/** The rates and limits of A02, the regulation's ข้อ 7 (the SA asks สป.กค. to confirm no later rate exists). */
export const OT_KINDS: Record<OtType, { name: string; short: string; rate: number; cap: number; per: "วัน" | "ครั้ง"; clause: string }> = {
  workday: { name: "วันทำการ", short: "วันทำการ", rate: 50, cap: 4, per: "วัน", clause: "ข้อ 7.1" },
  holiday: { name: "วันหยุดราชการ", short: "วันหยุด", rate: 60, cap: 7, per: "วัน", clause: "ข้อ 7.2" },
  urgent: { name: "ภารกิจหลักเร่งด่วน (ข้อ 7.3)", short: "รายครั้ง", rate: 60, cap: 7, per: "ครั้ง", clause: "ข้อ 7.3" },
}
/** A07: the lunch hour taken off a holiday's work that spans it. [mock] The SA asks which hour; 12.00–13.00 until then. */
export const OT_LUNCH = { from: 12 * 60, to: 13 * 60 }

const overlap = (a: number, b: number, c: number, d: number) => Math.max(0, Math.min(b, d) - Math.max(a, c))

/**
 * One day's count (C03, C04, C06–C09): only the approved spans that the stamps in and out cover; outside office hours
 * on a working day; the lunch hour off on a holiday; several spans of a day added before the limit (ข้อ 7.4); a part of
 * an hour not counted (ข้อ 8.2); the day's limit, or each occasion's under ข้อ 7.3.
 */
export function countDay(type: OtType, spans: { from: number; to: number }[], stamp: { in: number | null; out: number | null }): { minutes: number; hours: number; paid: number; pay: number } {
  if (stamp.in === null || stamp.out === null) return { minutes: 0, hours: 0, paid: 0, pay: 0 }
  const k = OT_KINDS[type]
  const minutesOf = (s: { from: number; to: number }) => {
    let m = overlap(s.from, s.to, stamp.in!, stamp.out!)
    const from = Math.max(s.from, stamp.in!)
    const to = Math.min(s.to, stamp.out!)
    if (type !== "holiday") m -= overlap(from, to, ROUND.from, ROUND.to)
    else m -= overlap(from, to, OT_LUNCH.from, OT_LUNCH.to)
    return Math.max(0, m)
  }
  if (type === "urgent") {
    // ข้อ 7.3 is claimed by the occasion: each span is its own count and its own limit
    const each = spans.map((s) => Math.min(Math.floor(minutesOf(s) / 60), k.cap))
    const minutes = spans.reduce((a, s) => a + minutesOf(s), 0)
    const paid = each.reduce((a, h) => a + h, 0)
    return { minutes, hours: Math.floor(minutes / 60), paid, pay: paid * k.rate }
  }
  const minutes = spans.reduce((a, s) => a + minutesOf(s), 0)
  const hours = Math.floor(minutes / 60)
  const paid = Math.min(hours, k.cap)
  return { minutes, hours, paid, pay: paid * k.rate }
}

/** "16.30–19.30 น." or "16:30 - 19:30" → minutes after midnight; null when it is not a span of time. */
export function spanOf(text: string): { from: number; to: number } | null {
  const m = /(\d{1,2})[.:](\d{2})\s*[–-]\s*(\d{1,2})[.:](\d{2})/.exec(text)
  if (!m) return null
  const from = Number(m[1]) * 60 + Number(m[2])
  const to = Number(m[3]) * 60 + Number(m[4])
  return to > from ? { from, to } : null
}
/** "19.15 น." for minutes after midnight, as the papers and the board write a time. */
export const hhmm = (m: number | null) => (m === null ? "–" : `${clock(m).replace(":", ".")} น.`)

// ── [mock] the months ─────────────────────────────────────────────────────────────────────────────────────────

/** Why an entry was cut by the check of duplicates (C10, C11). */
export type OtCut = "duty" | "travel"
export const CUT_TEXT: Record<OtCut, string> = { duty: "ตรงกับตารางเวรรักษาการณ์", travel: "เดินทางไปราชการ ไม่ได้อนุมัติไว้ก่อน" }

/** One approved entry of a month, with the stamps of its day and what it came to. */
export interface OtLine {
  date: string
  type: OtType
  from: number
  to: number
  in: number | null
  out: number | null
  minutes: number
  hours: number
  paid: number
  pay: number
  /** paid: counted · cut: taken out at C11 · none: no stamp to count · ahead: approved, the day still to come */
  state: "paid" | "cut" | "none" | "ahead"
  cut?: OtCut
}

const OWN = "p05"

/**
 * [mock] The overtime a person was approved for in a month and the stamps of those days. About one person in four works
 * overtime in a month, one to four times, mostly after office hours on a working day of an ordinary stamp; some on a
 * weekend; now and then an urgent task of ข้อ 7.3. One entry in twelve has no stamp out; a holiday may meet a night of
 * guard duty and a working day a trip on duty, which the check cuts. The demo's own person has a month worth showing,
 * and two to four times in each month before it.
 */
export function otPlanOf(id: string, month: string, today: string): OtLine[] {
  const first = `${month}-01`
  const days: string[] = []
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) days.push(d)
  const workdays = days.filter((d) => isWorkday(d) && ["P", "PL"].includes(stampOf(id, d).code))
  const weekends = days.filter((d) => !isWorkday(d))
  type Plan = { date: string; type: OtType; from: number; to: number; in?: number | null; out?: number | null; cut?: OtCut }
  let plans: Plan[] = []
  if (id === OWN && month === today.slice(0, 7)) {
    // a day counted short of the hour, a day stayed past the approval, a Saturday across the lunch hour, a day over the
    // limit; the next working day after today approved and waiting (the seeded request)
    const at = (n: number) => workdays[Math.min(n, workdays.length - 1)]!
    plans = [
      { date: at(1), type: "workday", from: 16 * 60 + 30, to: 19 * 60 + 30, out: 19 * 60 + 15 },
      { date: at(4), type: "workday", from: 16 * 60 + 30, to: 20 * 60 + 30, out: 20 * 60 + 41 },
      { date: weekends[2] ?? weekends[0]!, type: "holiday", from: 8 * 60 + 30, to: 16 * 60 + 30, in: 8 * 60 + 41, out: 16 * 60 + 35 },
      { date: at(9), type: "workday", from: 16 * 60 + 30, to: 21 * 60 + 30, out: 21 * 60 + 40 },
    ]
    const next = days.find((d) => d > today && isWorkday(d))
    if (next) plans.push({ date: next, type: "workday", from: 16 * 60 + 30, to: 19 * 60 + 30 })
  } else if (id === OWN || hash(`ot|${id}|${month}`) % 100 < 26) {
    // the demo's own person worked overtime in every month before this one too, so their year has bars that differ
    const count = (id === OWN ? 2 : 1) + (hash(`otn|${id}|${month}`) % (id === OWN ? 3 : 4))
    for (let k = 0; k < count; k++) {
      const h = hash(`otd|${id}|${month}|${k}`)
      const weekend = h % 100 < 22 && weekends.length
      const pool = weekend ? weekends : workdays
      const date = pool[(h >>> 7) % pool.length]
      if (!date || plans.some((p) => p.date === date)) continue
      if (weekend) {
        const from = (h >>> 11) % 2 ? 8 * 60 + 30 : 9 * 60
        plans.push({ date, type: "holiday", from, to: from + (5 + ((h >>> 13) % 3)) * 60, cut: (h >>> 17) % 5 === 0 ? "duty" : undefined })
      } else {
        const urgent = (h >>> 9) % 25 === 0
        plans.push({ date, type: urgent ? "urgent" : "workday", from: 16 * 60 + 30, to: 16 * 60 + 30 + (urgent ? 7 : 2 + ((h >>> 13) % 3)) * 60, cut: (h >>> 17) % 15 === 0 ? "travel" : undefined })
      }
    }
  }
  return plans
    .toSorted((a, b) => a.date.localeCompare(b.date))
    .map((p) => {
      const h = hash(`ots|${id}|${p.date}`)
      if (p.date > today) return { ...p, in: null, out: null, minutes: 0, hours: 0, paid: 0, pay: 0, state: "ahead" as const }
      const tin = p.in !== undefined ? p.in : p.type === "holiday" ? p.from - 15 + (h % 25) : stampOf(id, p.date).in
      // one in twelve forgot to stamp out; else out a little before the end of the approval, or stayed past it
      const tout = p.out !== undefined ? p.out : (h >>> 5) % 12 === 0 ? null : (h >>> 9) % 3 === 0 ? p.to + ((h >>> 11) % 40) : p.to - ((h >>> 11) % 50)
      const c = countDay(p.type, [p], { in: tin, out: tout })
      const state = p.cut ? "cut" : tout === null ? "none" : "paid"
      return { ...p, in: tin, out: tout, ...c, ...(state === "paid" ? {} : { paid: 0, pay: 0 }), state }
    })
}

/** A month's lines added up by kind of day: the hours paid and the money. */
export function otTotals(lines: OtLine[]): { workday: number; holiday: number; urgent: number; hours: number; pay: number; cut: number; none: number; ahead: number } {
  const paid = lines.filter((l) => l.state === "paid")
  const of = (t: OtType) => paid.filter((l) => l.type === t).reduce((a, l) => a + l.paid, 0)
  return {
    workday: of("workday"),
    holiday: of("holiday"),
    urgent: of("urgent"),
    hours: paid.reduce((a, l) => a + l.paid, 0),
    pay: paid.reduce((a, l) => a + l.pay, 0),
    cut: lines.filter((l) => l.state === "cut").length,
    none: lines.filter((l) => l.state === "none").length,
    ahead: lines.filter((l) => l.state === "ahead").length,
  }
}
