// The time limits the SA's boxes state, worked out for one case. Box B34 of M3B asks the system to keep each person's
// status and to remind of four limits, "(≥5 วัน · ≥3 วันทำการ · ≤5 วันทำการ · ≥5 วัน)": those of boxes B02, B03, B07
// and B12, in that order. The boxes of the competitive exam state limits of the same kinds (A25, A32, B39), and they
// are kept here too. Each rule stands beside the box that words it; the box's own text still comes from sa-flow.json.
//
// Two kinds of rule:
//  · a gap between two dates typed on one form ("at least 5 days before"): checked when the form is recorded;
//  · a day a waiting step looks to (a limit to finish by, or the day set for reporting): shown on the task, with how
//    long is left or how far it has passed. Nothing is sent by e-mail in the prototype: the task says it.
// Pure: no clock (today is passed in), no database. [mock] Public holidays are not known, only Saturdays and Sundays.
import type { StepDueDto } from "@mofhr/contracts"
import { addDays, addWorkingDays, daysBetween, thDate, workingDaysBetween, workingDaysIn } from "../../../shared/dates"
import type { CaseState } from "./machine"

const ISO = /^\d{4}-\d{2}-\d{2}$/
const day = (v: string | undefined): string | null => (v && ISO.test(v) ? v : null)
/** What a box recorded the last time it was completed (a case may call several people in turn), and on which day. */
function last(k: CaseState, box: string): { at: string; data: Record<string, string> } | null {
  for (let i = k.log.length - 1; i >= 0; i -= 1) {
    const e = k.log[i]!
    if (e.box === box) return { at: e.at, data: e.data ?? {} }
  }
  return null
}
/** The last day of a period of `n` working days that begins on `from`, both ends counted. */
function periodEnd(from: string, n: number): string {
  let d = from
  while (workingDaysIn(from, d) < n) d = addDays(d, 1)
  return d
}

/**
 * Why the dates typed on a box's form cannot stand, in words for the person recording them; null when they can.
 * Only dates that were given are checked: a step recorded without them is not refused for it.
 */
export function dateProblem(box: string, data: Record<string, string> | null): string | null {
  if (!data) return null
  const d = (key: string): string | null => day(data[key])
  /** `to` is at least `min` calendar days after `from`. */
  const apart = (from: string | null, to: string | null, min: number, what: string, since: string): string | null =>
    from && to && daysBetween(from, to) < min ? `${what}ต้องห่างจาก${since}อย่างน้อย ${min} วัน เร็วที่สุดคือ ${thDate(addDays(from, min))}` : null
  /** Applications stay open for at least `n` working days. */
  const open = (from: string | null, to: string | null, n: number): string | null =>
    from && to && workingDaysIn(from, to) < n ? `ต้องเปิดรับสมัครไม่น้อยกว่า ${n} วันทำการ วันสุดท้ายของการรับสมัครเร็วที่สุดคือ ${thDate(periodEnd(from, n))}` : null
  switch (box) {
    // B02: "ก่อนวันรับสมัครไม่น้อยกว่า 5 วัน" · B03: "รับสมัคร ≥ 3 วันทำการ" (the period is set where the notice goes out)
    case "B02":
      return apart(d("sentAt"), d("applyFrom"), 5, "วันเริ่มรับสมัคร", "วันที่ส่งหนังสือแจ้ง") ?? open(d("applyFrom"), d("applyTo"), 3)
    // B12: "ก่อนวันรายงานตัวไม่น้อยกว่า 5 วัน"
    case "B12":
      return apart(d("sentAt"), d("reportAt"), 5, "วันรายงานตัว", "วันที่ส่งหนังสือเรียก")
    // B39: "EMS ≥ 5 วัน / ลงทะเบียน ≥ 10 วัน"
    case "B39":
      return apart(d("sentAt"), d("reportAt"), data.by === "ไปรษณีย์ลงทะเบียน" ? 10 : 5, "วันรายงานตัว", `วันที่ส่งหนังสือเรียก${data.by === "ไปรษณีย์ลงทะเบียน" ? "ทางไปรษณีย์ลงทะเบียน" : ""}`)
    // A25: "ประกาศ 9 รายการ ล่วงหน้า ≥5 วันทำการ · รับสมัคร ≥15 วันทำการ"
    case "A25": {
      const told = d("announceAt")
      const from = d("applyFrom")
      if (told && from && workingDaysBetween(told, from) < 5) return `วันเริ่มรับสมัครต้องหลังวันที่ประกาศรับสมัครอย่างน้อย 5 วันทำการ เร็วที่สุดคือ ${thDate(addWorkingDays(told, 5))}`
      return open(from, d("applyTo"), 15)
    }
    default:
      return null
  }
}

interface Limit {
  kind: StepDueDto["kind"]
  date: string
  /** Counted in working days. */
  working: boolean
  /** What the day is, for an event: "วันรายงานตัว". */
  what: string
  basis: string
}
/** The day a waiting box looks to, from what the case has recorded; null when the box has none, or nothing was recorded. */
function limitOf(k: CaseState, box: string): Limit | null {
  switch (box) {
    // B03: the applicant applies inside the period the notice gave (B02)
    case "B03": {
      const b = last(k, "B02")
      const to = day(b?.data.applyTo)
      const from = day(b?.data.applyFrom)
      return to ? { kind: "due", date: to, working: false, what: "วันสุดท้ายของการรับสมัคร", basis: `ช่วงรับสมัครตามหนังสือแจ้ง: ${from ? `${thDate(from)} ถึง ` : "ถึง "}${thDate(to)} (เปิดรับไม่น้อยกว่า 3 วันทำการ)` } : null
    }
    // B07: "ภายใน 5 วันทำการ นับแต่วันประกาศการขึ้นบัญชี" (B06 is the announcement)
    case "B07": {
      const b = last(k, "B06")
      return b ? { kind: "due", date: addWorkingDays(b.at, 5), working: true, what: "ส่งประกาศขึ้นบัญชี", basis: `ภายใน 5 วันทำการนับแต่วันประกาศขึ้นบัญชี (${thDate(b.at)})` } : null
    }
    // B13, B14: the day the call letter set for reporting (B12)
    case "B13":
    case "B14": {
      const b = last(k, "B12")
      const on = day(b?.data.reportAt)
      return on ? { kind: "event", date: on, working: false, what: "วันรายงานตัว", basis: `วันรายงานตัวตามหนังสือเรียก ส่งเมื่อ ${thDate(day(b!.data.sentAt) ?? b!.at)}` } : null
    }
    // ── the competitive exam ──
    // A27: applications close on the day the announcement gave (A25)
    case "A27": {
      const b = last(k, "A25")
      const to = day(b?.data.applyTo)
      const from = day(b?.data.applyFrom)
      return to ? { kind: "due", date: to, working: false, what: "วันสุดท้ายของการรับสมัคร", basis: `ช่วงรับสมัครตามประกาศ: ${from ? `${thDate(from)} ถึง ` : "ถึง "}${thDate(to)} (รับสมัครไม่น้อยกว่า 15 วันทำการ)` } : null
    }
    // A32: "ภายใน 5 วันทำการนับแต่วันประกาศบัญชี" (A30)
    case "A32": {
      const b = last(k, "A30")
      const listed = b ? (day(b.data.listedAt) ?? b.at) : null
      return listed ? { kind: "due", date: addWorkingDays(listed, 5), working: true, what: "รายงานผลการสอบแข่งขัน", basis: `ภายใน 5 วันทำการนับแต่วันประกาศขึ้นบัญชี (${thDate(listed)})` } : null
    }
    // B40, B42: the day the call letter set for reporting (B39)
    case "B40":
    case "B42": {
      const b = last(k, "B39")
      const on = day(b?.data.reportAt)
      return on ? { kind: "event", date: on, working: false, what: "วันรายงานตัว", basis: `วันรายงานตัวตามหนังสือเรียก ส่งเมื่อ ${thDate(day(b!.data.sentAt) ?? b!.at)}` } : null
    }
    default:
      return null
  }
}

/** The time limit of a waiting box as the task shows it: the day, how long is left on `today`, and whether it has passed. */
export function dueOf(k: CaseState, box: string, today: string): StepDueDto | null {
  const l = limitOf(k, box)
  if (!l) return null
  // late is said of the calendar: on the weekend after a limit, no working day has gone by yet, and it has still passed
  const late = today > l.date
  const left = l.working ? workingDaysBetween(today, l.date) : daysBetween(today, l.date)
  const unit = l.working ? "วันทำการ" : "วัน"
  const state: StepDueDto["state"] = late ? "late" : left <= 1 ? "soon" : "ok"
  const on = thDate(l.date)
  const text =
    l.kind === "due"
      ? late ? (left < 0 ? `เกินกำหนด ${-left} ${unit} · ครบกำหนดเมื่อ ${on}` : `เกินกำหนดแล้ว · ครบกำหนดเมื่อ ${on}`) : today === l.date ? `ครบกำหนดวันนี้ (${on})` : `ครบกำหนด ${on} · เหลือ ${left} ${unit}`
      : late ? `เลย${l.what}มาแล้ว ${-left} วัน (${on})` : today === l.date ? `${l.what}คือวันนี้ (${on})` : `${l.what} ${on} · อีก ${left} วัน`
  return { kind: l.kind, date: l.date, basis: l.basis, state, left, text }
}
