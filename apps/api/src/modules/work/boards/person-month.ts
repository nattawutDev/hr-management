import type { BoardDayDto, BoardFigureDto, BoardPersonDto, BoardTone, PersonMonthDto } from "@mofhr/contracts"
import { addDays, thDate } from "../../../shared/dates"
import { CODES, LEAVE_TYPES, type LeaveType, ROUND, type Stamp, daysIn, fiscalOf, hash, holidayName, monthsBetween, shiftYears, stampOf } from "./board.data"
import type { Ctx, Staff, Work } from "./boards"

/**
 * One person's month of time and leave, after the lead's reference of 22 Dec 2026 (an attendance screen: a list whose
 * row opens a person beside it, six figures against the month before, then each day as a bar of its parts). Pure, like
 * `boards.ts`; the time board's roster and the leave board's rows open it, and the civil servant's own time board
 * draws its figures and days the same way. [mock] the stamps are `board.data.ts`'s.
 */

/** The lunch hour, drawn as a break in a day's bar. */
export const LUNCH = { from: 12 * 60, to: 13 * 60 }
/** The hours a day's bar spans. */
export const AXIS = { from: 7 * 60, to: 19 * 60 }
/** The months back a person's month may be opened. */
const MONTHS_BACK = 12
const MONTH_NAMES = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]
/** "ธันวาคม 2569" for "2026-12". */
export const monthLabel = (key: string) => `${MONTH_NAMES[Number(key.slice(5, 7)) - 1]} ${Number(key.slice(0, 4)) + 543}`

const n = (x: number) => x.toLocaleString("th-TH")
export const personOf = (s: Staff): BoardPersonDto => ({ id: s.id, name: s.name, photo: s.photo, title: `${s.post} · ${s.unit}` })

/** The days stamped as at work. */
export const PRESENT = ["P", "PL", "PE", "MI", "MO", "NOW"]
const count = (list: Stamp[], codes: string[]) => list.filter((s) => codes.includes(s.code)).length

/** Who needs looking at first today: a stamp missing, late, leaving early, then the rest. */
const SEVERITY = ["MI", "MO", "PL", "PE", "WAIT", "LV", "OD", "NOW", "P", "HD"]

/** Everyone the role looks after, with today's stamp, in the order the roster lists them and the panel steps through. */
export function rosterOrder(c: Ctx): { p: Staff; s: Stamp }[] {
  return c.scope
    .map((p) => ({ p, s: stampOf(p.id, c.now.day, c.now) }))
    .toSorted((a, b) => SEVERITY.indexOf(a.s.code) - SEVERITY.indexOf(b.s.code) || a.p.name.localeCompare(b.p.name, "th"))
}

/** [mock] The days of leave a person took this fiscal year: the days of leave of their time stamps. */
export function leaveTaken(id: string, c: Pick<Ctx, "now">): { day: string; type: LeaveType }[] {
  const fy = fiscalOf(c.now.day)
  return daysIn(fy.start, c.now.day)
    .map((d) => ({ d, s: stampOf(id, d, c.now) }))
    .filter((x) => x.s.code === "LV")
    .map((x) => ({ day: x.d, type: x.s.leave! }))
}
export const byType = (taken: { type: LeaveType }[]) => Object.fromEntries(LEAVE_TYPES.map((t) => [t, taken.filter((x) => x.type === t).length])) as Record<LeaveType, number>

/**
 * Vacation leave of the fiscal year. ระเบียบสำนักนายกรัฐมนตรีว่าด้วยการลาฯ 2555 ข้อ 23: 10 working days a year; what is
 * left carries over, up to 20 with this year's, or 30 after ten years of service. [mock] what was left last year.
 */
export function vacationOf(p: Pick<Staff, "id" | "startedAt">, c: Pick<Ctx, "now">): { total: number; used: number; carry: number; cap: number } {
  const cap = monthsBetween(p.startedAt, c.now.day) >= 120 ? 30 : 20
  const carry = Math.min(cap - 10, 4 + (hash(`carry|${p.id}`) % 9))
  return { total: 10 + carry, used: byType(leaveTaken(p.id, c)).ลาพักผ่อน, carry, cap }
}

/**
 * A day's stamp as the web draws it, with what the day came to as a chip. A public holiday is "PH" with its name; a
 * working day after `today` is "FUT", with no stamp (the month view shows the whole month).
 */
export function dayOf(date: string, s: Stamp, today?: string): BoardDayDto {
  const holiday = holidayName(date)
  if (holiday) return { date, code: "PH", name: holiday, tone: "neutral", in: null, out: null, note: "วันหยุดราชการ" }
  if (today && date > today && s.code !== "HD") return { date, code: "FUT", name: "ยังไม่ถึง", tone: "neutral", in: null, out: null, note: "" }
  const code = CODES[s.code]!
  const tag: BoardDayDto["tag"] =
    s.code === "PL" && s.in !== null
      ? { text: `สาย ${n(s.in - ROUND.from)} นาที`, tone: "warn" }
      : s.code === "PE" && s.out !== null
        ? { text: `ออกก่อน ${n(ROUND.to - s.out)} นาที`, tone: "warn" }
        : s.code === "MI" || s.code === "MO"
          ? { text: code.name, tone: "danger" }
          : s.code === "LV"
            ? { text: "อนุญาตแล้ว", tone: "ok" }
            : s.code === "OD"
              ? { text: "มีคำสั่งไปราชการ", tone: "info" }
              : s.code === "NOW"
                ? { text: "กำลังปฏิบัติราชการ", tone: "ok" }
                : s.code === "WAIT"
                  ? { text: "ยังไม่ลงเวลา", tone: "neutral" }
                  : undefined
  return { date, code: s.code, name: s.code === "LV" && s.leave ? s.leave : code.name, tone: code.tone, in: s.in, out: s.out, note: s.leave ?? s.channel, ...(tag ? { tag } : {}) }
}

/** Short names of the kinds of leave, for a request shown on a day of the month. */
const LEAVE_SHORT: Record<string, string> = {
  sick: "ใบลา",
  maternity: "ลาคลอดบุตร",
  paternity: "ลาช่วยภริยาคลอดบุตร",
  spouse: "ลาติดตามคู่สมรส",
  ordain: "ลาอุปสมบท",
  military: "ลาตรวจเลือก",
  study: "ลาศึกษา ฝึกอบรม",
  intl: "ลาไปองค์การระหว่างประเทศ",
  rehab: "ลาฟื้นฟูสมรรถภาพ",
}

/** How far back a request to correct the time looks for its day. */
const FIX_LOOKBACK = 92

/**
 * Every day of a month, newest first, today cut at the present minute and the days after it without a stamp, with the
 * work about a day marked on it: a leave request on the days it asks for. [mock] A request to correct the time does not
 * record its day, so it sits on the person's latest day with a stamp missing up to today (in whichever month that is);
 * a leave request that recorded no days takes the next working day (a leave to cancel or a recall is about leave
 * already taken, and is left out).
 */
export function monthDays(p: Staff, c: Ctx, first: string): BoardDayDto[] {
  const last = addDays(shiftYears(first, 0, 1), -1)
  const days = daysIn(first, last).map((d) => dayOf(d, stampOf(p.id, d, c.now), c.now.day))
  // the newest request takes the latest day with a stamp missing up to today, whatever month is open, so a request
  // sits on one day only
  const fixes = c.work.filter((w) => w.open && w.personId === p.id && (w.kind === "fix" || w.kind === "proxy")).toSorted((a, b) => b.no.localeCompare(a.no))
  const missing = fixes.length ? daysIn(addDays(c.now.day, -FIX_LOOKBACK), c.now.day).filter((d) => ["MI", "MO"].includes(stampOf(p.id, d, c.now).code)).toReversed() : []
  fixes.forEach((w, i) => {
    const d = days.find((x) => x.date === missing[i])
    if (d) d.mark = { text: `ขอแก้ไขเวลาแล้ว · ${w.no}`, tone: "warn", href: `/work/time/${w.no}` }
  })
  // the request filed first takes the first day
  const leave = c.related.filter((w: Work) => w.open && w.personId === p.id && LEAVE_SHORT[w.kind]).toSorted((a, b) => a.no.localeCompare(b.no))
  const ahead = days.filter((d) => d.code === "FUT")
  const mark = (w: Work) => ({ text: `${w.leave?.name ?? LEAVE_SHORT[w.kind]} · ${w.leave?.allowed ? "อนุญาตแล้ว" : "รออนุญาต"}`, tone: "info" as const, href: `/work/leave/${w.no}` })
  for (const w of leave.filter((x) => x.leave?.from)) for (const d of ahead) if (!d.mark && d.date >= w.leave!.from! && d.date <= w.leave!.to!) d.mark = mark(w)
  // `days` runs from the first of the month: one that recorded no days takes the next working day still free
  for (const w of leave.filter((x) => !x.leave?.from)) {
    const d = ahead.find((x) => !x.mark)
    if (d) d.mark = mark(w)
  }
  return days.toReversed()
}

/** The legend of a day's bar. */
export const DAY_LEGEND: { code: string; name: string; tone: BoardTone }[] = [
  { code: "P", name: "เวลาปฏิบัติราชการ", tone: "ok" },
  { code: "BREAK", name: "พักกลางวัน", tone: "neutral" },
  { code: "PL", name: "มาสาย / ออกก่อนเวลา", tone: "warn" },
  { code: "EXTRA", name: "นอกเวลาราชการ", tone: "info" },
  { code: "LV", name: "ลา / ไปราชการ", tone: "info" },
]

/**
 * "▲ 2 จากเดือนก่อน" against the same days of the month before. `better` says which way is good: fewer late days are,
 * more days at work merely differ (a month has its own holidays), so those stay grey.
 */
function delta(now: number, before: number, better: "less" | "none"): BoardFigureDto["delta"] {
  const d = now - before
  if (!d) return { text: "เท่ากับเดือนก่อน", tone: "neutral" }
  const tone: BoardTone = better === "none" ? "neutral" : d < 0 ? "ok" : "danger"
  return { text: `${d > 0 ? "▲" : "▼"} ${n(Math.abs(d))} จากเดือนก่อน`, tone }
}

/**
 * The six figures of a person's month (the reference's day off · late in · late out · no clock-out · off-time quota ·
 * absent, in the words and rules of this office), each against the month before over the same days.
 */
export function monthFigures(p: Staff, c: Ctx, first: string, last: string): BoardFigureDto[] {
  const stamps = daysIn(first, last).map((d) => stampOf(p.id, d, c.now))
  const prevFirst = shiftYears(first, 0, -1)
  const prevEnd = addDays(first, -1)
  const sameDay = `${prevFirst.slice(0, 8)}${last.slice(8, 10)}`
  const before = daysIn(prevFirst, sameDay < prevEnd ? sameDay : prevEnd).map((d) => stampOf(p.id, d, c.now))
  const vac = vacationOf(p, c)
  const fig = (label: string, codes: string[], unit: string, bad: BoardTone, better: "less" | "none", tip?: string): BoardFigureDto => {
    const v = count(stamps, codes)
    return { label, value: n(v), unit, tone: v ? bad : "ok", delta: delta(v, count(before, codes), better), ...(tip ? { tip } : {}) }
  }
  return [
    fig("มาปฏิบัติราชการ", PRESENT, "วัน", "ok", "none"),
    fig("มาสาย", ["PL"], "ครั้ง", "warn", "less", "ลงเวลาเข้าหลัง 08:30 น."),
    fig("ออกก่อนเวลา", ["PE"], "ครั้ง", "warn", "less", "ลงเวลาออกก่อน 16:30 น."),
    fig("ลงเวลาไม่ครบ", ["MI", "MO"], "วัน", "danger", "less", "วันที่ไม่มีเวลาเข้าหรือเวลาออก ยื่นคำขอแก้ไขเวลาได้"),
    fig("ลา / ไปราชการ", ["LV", "OD"], "วัน", "ok", "none"),
    {
      label: "ลาพักผ่อนคงเหลือ",
      value: n(vac.total - vac.used),
      unit: "วันทำการ",
      tone: "info",
      caption: `จากสิทธิ์ ${n(vac.total)} วัน`,
      tip: `ปีงบประมาณ ${fiscalOf(c.now.day).year}: ปีนี้ 10 วัน สะสมจากปีก่อน ${vac.carry} วัน (สะสมรวมได้ไม่เกิน ${vac.cap} วัน)`,
    },
  ]
}

/**
 * The month of one person the role looks after (the civil servant only their own), or null when the role does not
 * look after them. `month` is "2026-12"; anything else, a month ahead or more than a year back, is this month.
 */
export function personMonth(c: Ctx, id: string, month?: string): PersonMonthDto | null {
  const order = c.role === "emp" ? [{ p: c.self, s: stampOf(c.self.id, c.now.day, c.now) }] : rosterOrder(c)
  const at = order.findIndex((x) => x.p.id === id)
  if (at < 0) return null
  const p = order[at]!.p
  const current = c.now.day.slice(0, 7)
  const earliest = shiftYears(`${current}-01`, 0, -MONTHS_BACK).slice(0, 7)
  const key = month && /^\d{4}-\d{2}$/.test(month) && month <= current && month >= earliest ? month : current
  const first = `${key}-01`
  const last = key === current ? c.now.day : addDays(shiftYears(first, 0, 1), -1)
  const prev = shiftYears(first, 0, -1).slice(0, 7)
  const next = shiftYears(first, 0, 1).slice(0, 7)
  const days = monthDays(p, c, first)
  const today = stampOf(p.id, c.now.day, c.now)
  // the time system's kinds about a person: the owner's own request, and สบค.'s on their behalf
  const fixes = c.work.filter((w) => w.open && w.personId === p.id && (w.kind === "fix" || w.kind === "proxy"))
  const self = p.id === c.self.id && c.role === "emp"
  const start = self ? { label: "ขอแก้ไขเวลา", href: "/work/time/new/fix" } : c.role === "hr" ? { label: "ยื่นแก้ไขเวลาแทน", href: `/work/time/new/proxy?person=${p.id}` } : null
  return {
    person: { ...personOf(p), post: p.post, unit: p.unit },
    at: { index: at + 1, total: order.length, prev: order[at - 1]?.p.id ?? null, next: order[at + 1]?.p.id ?? null },
    month: { key, label: monthLabel(key), prev: prev >= earliest ? prev : null, next: next <= current ? next : null, upTo: thDate(last) },
    figures: monthFigures(p, c, first, last),
    axis: AXIS,
    round: ROUND,
    lunch: LUNCH,
    days,
    today: c.now.day,
    ...(key === current && today.in !== null && today.out === null ? { now: c.now.minute } : {}),
    legend: DAY_LEGEND,
    fixes: fixes.map((w) => ({ no: w.no, title: c.kindName[w.kind] ?? w.kind, href: `/work/time/${w.no}` })),
    start,
    self,
  }
}
