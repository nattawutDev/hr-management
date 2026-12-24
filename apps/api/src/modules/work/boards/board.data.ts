import type { BoardTone } from "@mofhr/contracts"
import { addDays, toDate } from "../../../shared/dates"

/**
 * [mock] The invented records the boards of 21 Dec 2026 night read: a person's time stamps, the classes of their
 * decorations, how long they have held their level. None of it is stored: each is a pure function of the person's id
 * and the day, so every reset and every server shows the same figures, and the time board and the leave board agree
 * (a day of leave on one is a day of leave on the other). Replaced by the time clocks' data, the leave module and the
 * record when those exist.
 */

/** FNV-1a: a fixed spread of a string over 32 bits. */
export function hash(s: string): number {
  let h = 2166136261
  for (const c of s) {
    h ^= c.codePointAt(0)!
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const WEEKDAYS = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."]
export const weekday = (s: string) => toDate(s).getUTCDay()
export const weekdayName = (s: string) => WEEKDAYS[weekday(s)]!

/**
 * [mock] The public holidays of the months a person's month may be opened at (a year back), by name, the month view
 * shows them. The holidays fixed by the calendar only: those set by the moon (มาฆบูชา, วิสาขบูชา, อาสาฬหบูชา and
 * เข้าพรรษา) and any extra day the cabinet declares are left out. The real calendar is CFG-14 of the time system.
 */
export const HOLIDAYS: Record<string, string> = {
  "2025-12-05": "วันพ่อแห่งชาติ",
  "2025-12-10": "วันรัฐธรรมนูญ",
  "2025-12-31": "วันสิ้นปี",
  "2026-01-01": "วันขึ้นปีใหม่",
  "2026-04-06": "วันจักรี",
  "2026-04-13": "วันสงกรานต์",
  "2026-04-14": "วันสงกรานต์",
  "2026-04-15": "วันสงกรานต์",
  "2026-05-04": "วันฉัตรมงคล",
  "2026-06-03": "วันเฉลิมพระชนมพรรษาสมเด็จพระราชินี",
  "2026-07-28": "วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว",
  "2026-08-12": "วันแม่แห่งชาติ",
  "2026-10-13": "วันนวมินทรมหาราช",
  "2026-10-23": "วันปิยมหาราช",
  // 5 Dec 2026 is a Saturday
  "2026-12-07": "วันหยุดชดเชยวันพ่อแห่งชาติ",
  "2026-12-10": "วันรัฐธรรมนูญ",
  "2026-12-31": "วันสิ้นปี",
  "2027-01-01": "วันขึ้นปีใหม่",
  // ahead of today, for leave asked for in advance
  "2027-04-06": "วันจักรี",
  "2027-04-13": "วันสงกรานต์",
  "2027-04-14": "วันสงกรานต์",
  "2027-04-15": "วันสงกรานต์",
  "2027-05-04": "วันฉัตรมงคล",
  "2027-06-03": "วันเฉลิมพระชนมพรรษาสมเด็จพระราชินี",
  "2027-07-28": "วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว",
  "2027-08-12": "วันแม่แห่งชาติ",
}
/** The name of a public holiday, or null on any other day. */
export const holidayName = (s: string): string | null => HOLIDAYS[s] ?? null
export const isWorkday = (s: string) => weekday(s) !== 0 && weekday(s) !== 6 && !HOLIDAYS[s]

/** Today and the minute of the day in Thailand, whatever the server's own zone. */
export function bangkokNow(at = Date.now()): { day: string; minute: number } {
  const d = new Date(at + 7 * 3_600_000)
  return { day: d.toISOString().slice(0, 10), minute: d.getUTCHours() * 60 + d.getUTCMinutes() }
}

/** "08:12" for minutes after midnight. */
export const clock = (m: number | null) => (m === null ? "–" : `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`)

/** The round of hours the time system uses by default (CFG of the timekeeping file: 08.30–16.30). */
export const ROUND = { from: 8 * 60 + 30, to: 16 * 60 + 30 }

/** The result of a day, in this system's words. */
export const CODES: Record<string, { name: string; short: string; tone: BoardTone }> = {
  P: { name: "มาปฏิบัติราชการ", short: "ปกติ", tone: "ok" },
  PL: { name: "มาสาย", short: "มาสาย", tone: "warn" },
  PE: { name: "ออกก่อนเวลา", short: "ออกก่อนเวลา", tone: "warn" },
  MI: { name: "ไม่ลงเวลาเข้า", short: "ไม่ลงเวลาเข้า", tone: "danger" },
  MO: { name: "ไม่ลงเวลาออก", short: "ไม่ลงเวลาออก", tone: "danger" },
  LV: { name: "ลา", short: "ลา", tone: "info" },
  OD: { name: "ไปราชการ", short: "ไปราชการ", tone: "info" },
  HD: { name: "วันหยุด", short: "วันหยุด", tone: "neutral" },
  NOW: { name: "กำลังปฏิบัติราชการ", short: "อยู่ปฏิบัติราชการ", tone: "ok" },
  WAIT: { name: "ยังไม่ลงเวลา", short: "ยังไม่ลงเวลา", tone: "neutral" },
}
const CHANNELS = ["สแกนใบหน้า", "สแกนลายนิ้วมือ", "แอปพลิเคชัน (พิกัด)", "บัตรพนักงาน"]
export const LEAVE_TYPES = ["ลาป่วย", "ลาพักผ่อน", "ลากิจส่วนตัว"] as const
export type LeaveType = (typeof LEAVE_TYPES)[number]

export interface Stamp {
  code: string
  in: number | null
  out: number | null
  channel: string
  /** On a day of leave, which leave. */
  leave?: LeaveType
}

/**
 * [mock] One person's day: about 3 days in 100 a leave, 3 away on duty, 8 late, 3 leaving early, 3 with a stamp
 * missing; the rest in between 07.35 and 08.29 and out between 16.31 and 18.05. Today is cut at the present minute.
 */
export function stampOf(id: string, day: string, now?: { day: string; minute: number }): Stamp {
  if (!isWorkday(day)) return { code: "HD", in: null, out: null, channel: "" }
  const h = hash(`${id}|${day}`)
  const story = storyOf(id, day)
  if (story && (!now || day < now.day)) return story
  const r = h % 100
  const v = (h >>> 8) % 1000
  const channel = CHANNELS[(h >>> 20) % CHANNELS.length]!
  if (r < 3) return { code: "LV", in: null, out: null, channel: "", leave: LEAVE_TYPES[[0, 0, 0, 1, 1, 2][(h >>> 12) % 6]!] }
  if (r < 6) return { code: "OD", in: null, out: null, channel: "" }
  let code = "P"
  let tin: number | null = 7 * 60 + 35 + (v % 55)
  let tout: number | null = 16 * 60 + 31 + ((h >>> 12) % 95)
  if (r < 14) {
    code = "PL"
    tin = 8 * 60 + 31 + (v % 45)
  } else if (r < 17) {
    code = "PE"
    tout = 15 * 60 + 20 + (v % 60)
  } else if (r < 19) {
    code = "MO"
    tout = null
  } else if (r < 20) {
    code = "MI"
    tin = null
  }
  if (now && day === now.day) {
    if (tin !== null && now.minute < tin) return { code: "WAIT", in: null, out: null, channel: "" }
    if (tout === null || now.minute < tout) return { code: code === "PL" ? "PL" : tin === null ? "MI" : "NOW", in: tin, out: null, channel }
  }
  if (now && day > now.day) return { code: "WAIT", in: null, out: null, channel: "" }
  return { code, in: tin, out: tout, channel }
}

/** [mock] The demo's own person (the work engine's `EMP_PERSON`). */
const OWN = "p05"
/**
 * [mock] The demo's own person has a month worth showing whatever the hash gives: late on the 3rd and the 12th
 * working day, a day of sick leave on the 6th, and on the 9th no stamp going out, which their request to correct
 * the time (seeded as TM001) is about.
 */
function storyOf(id: string, day: string): Stamp | null {
  if (id !== OWN) return null
  let nth = 0
  for (let d = `${day.slice(0, 8)}01`; d <= day; d = addDays(d, 1)) if (isWorkday(d)) nth++
  if (nth === 3) return { code: "PL", in: 8 * 60 + 47, out: 17 * 60 + 12, channel: "สแกนลายนิ้วมือ" }
  if (nth === 6) return { code: "LV", in: null, out: null, channel: "", leave: "ลาป่วย" }
  if (nth === 9) return { code: "MO", in: 8 * 60 + 5, out: null, channel: "สแกนลายนิ้วมือ" }
  if (nth === 12) return { code: "PL", in: 8 * 60 + 39, out: 17 * 60 + 2, channel: "แอปพลิเคชัน (พิกัด)" }
  return null
}

/** The days from `from` to `to`, both counted. */
export function daysIn(from: string, to: string): string[] {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

/** The first day of the fiscal year a day falls in, and that year in the Buddhist era. */
export function fiscalOf(day: string): { start: string; year: number } {
  const y = Number(day.slice(0, 4))
  const m = Number(day.slice(5, 7))
  const startYear = m >= 10 ? y : y - 1
  return { start: `${startYear}-10-01`, year: startYear + 1 + 543 }
}

/** The day `years` whole years and `months` months before or after a day. */
export function shiftYears(day: string, years: number, months = 0): string {
  const d = toDate(day)
  d.setUTCMonth(d.getUTCMonth() + years * 12 + months)
  return d.toISOString().slice(0, 10)
}

/** Whole months from `a` to `b`. */
export function monthsBetween(a: string, b: string): number {
  const [ya, ma, da] = a.split("-").map(Number) as [number, number, number]
  const [yb, mb, db] = b.split("-").map(Number) as [number, number, number]
  return (yb - ya) * 12 + (mb - ma) - (db < da ? 1 : 0)
}

/** "3 ปี 4 เดือน" */
export function span(months: number): string {
  const y = Math.floor(Math.abs(months) / 12)
  const m = Math.abs(months) % 12
  return [y ? `${y} ปี` : "", m ? `${m} เดือน` : "", !y && !m ? "ไม่ถึงเดือน" : ""].filter(Boolean).join(" ")
}

/**
 * The levels a post climbs, and the years a level must be held before the next (มาตรฐานกำหนดตำแหน่งของ ก.พ.).
 * [mock] The years of the general line are the common case; those of ปฏิบัติการ go by the degree (`YEARS_BY_DEGREE`).
 */
export const TRACKS: { name: string; levels: string[]; years: Record<string, number> }[] = [
  { name: "ประเภททั่วไป", levels: ["ปฏิบัติงาน", "ชำนาญงาน", "อาวุโส", "ทักษะพิเศษ"], years: { ปฏิบัติงาน: 6, ชำนาญงาน: 6 } },
  { name: "ประเภทวิชาการ", levels: ["ปฏิบัติการ", "ชำนาญการ", "ชำนาญการพิเศษ", "เชี่ยวชาญ", "ทรงคุณวุฒิ"], years: { ปฏิบัติการ: 6, ชำนาญการ: 4, ชำนาญการพิเศษ: 3 } },
]
/** How long ปฏิบัติการ is held before ชำนาญการ, by the degree (step A01 of the SA's prototype of M7A, 23 Dec 2026). */
export const YEARS_BY_DEGREE: Record<string, number> = { ปริญญาตรี: 6, ปริญญาโท: 4, ปริญญาเอก: 2 }
/** The degree a qualification is, by its name: "เศรษฐศาสตรมหาบัณฑิต" → ปริญญาโท; "" when it is none. */
export const degreeOf = (education: string): string =>
  /ดุษฎีบัณฑิต|ปริญญาเอก/.test(education) ? "ปริญญาเอก" : /มหาบัณฑิต|ปริญญาโท/.test(education) ? "ปริญญาโท" : /บัณฑิต|ปริญญาตรี/.test(education) ? "ปริญญาตรี" : ""
export const trackOf = (level: string) => TRACKS.find((t) => t.levels.includes(level))
/** The level after a level in its line of work; none after the last, or for a post outside the two lines. */
export const levelAfter = (level: string): string | undefined => {
  const levels = trackOf(level)?.levels
  return levels?.[levels.indexOf(level) + 1]
}

/**
 * [mock] Since when a person has held their level: from six months to a year and a half past what the level asks
 * before the next, so some have qualified and most are on their way; the demo's own person six years from the start
 * of this fiscal year (qualified, with a request of their own seeded).
 */
export function levelSince(id: string, today: string, own: string, need: number): string {
  const fy = fiscalOf(today).start
  if (id === own) return shiftYears(fy, -need)
  return shiftYears(today, 0, -(6 + (hash(`level|${id}`) % (need * 12 + 13))))
}

/**
 * Where a person stands on the way to the next level: what it asks, since when they have held theirs, the day they
 * qualify; null for a level with none after it by time served. The overview of เส้นทางความก้าวหน้าทางอาชีพ and its
 * paper แบบตรวจสอบคุณสมบัติ both read it, so they say the same.
 */
export function climbOf(id: string, level: string, today: string, own: string = OWN, education = "") {
  const track = trackOf(level)
  const need = (level === "ปฏิบัติการ" ? YEARS_BY_DEGREE[degreeOf(education)] : undefined) ?? track?.years[level]
  if (!track || !need) return null
  const since = levelSince(id, today, own, need)
  const due = shiftYears(since, need)
  return { track, need, since, due, held: monthsBetween(since, today), next: track.levels[track.levels.indexOf(level) + 1]!, ready: due <= today }
}
/** The last rounds of evaluation closed by a day, newest first: round 1 ends on 31 March, round 2 on 30 September. */
export function closedRounds(today: string, n = 4): { key: string; label: string }[] {
  const { year } = fiscalOf(today)
  const m = Number(today.slice(5, 7))
  let [y, r] = m >= 4 && m <= 9 ? [year, 1] : [year - 1, 2]
  return Array.from({ length: n }, () => {
    const x = { key: `${y}-${r}`, label: `รอบที่ ${r}/${y}` }
    ;[y, r] = r === 2 ? [y, 1] : [y - 1, 2]
    return x
  })
}
/** [mock] The result of a round the evaluation system holds no form of; `i` counts back from the newest. */
export function resultOf(id: string, i: number, key: string, own: string = OWN): string {
  if (id === own) return ["ดีมาก", "ดีเด่น", "ดี", "ดีมาก"][i] ?? "ดีมาก"
  const h = hash(`result|${id}|${key}`) % 100
  return h < 22 ? "ดีเด่น" : h < 84 ? "ดีมาก" : h < 98 ? "ดี" : "พอใช้"
}

/** [mock] The classes of decoration, lowest first, with their full names. */
export const CLASSES: { short: string; name: string }[] = [
  { short: "บ.ม.", name: "เบญจมาภรณ์มงกุฎไทย" },
  { short: "บ.ช.", name: "เบญจมาภรณ์ช้างเผือก" },
  { short: "จ.ม.", name: "จัตุรถาภรณ์มงกุฎไทย" },
  { short: "จ.ช.", name: "จัตุรถาภรณ์ช้างเผือก" },
  { short: "ต.ม.", name: "ตริตาภรณ์มงกุฎไทย" },
  { short: "ต.ช.", name: "ตริตาภรณ์ช้างเผือก" },
  { short: "ท.ม.", name: "ทวีติยาภรณ์มงกุฎไทย" },
  { short: "ท.ช.", name: "ทวีติยาภรณ์ช้างเผือก" },
]
