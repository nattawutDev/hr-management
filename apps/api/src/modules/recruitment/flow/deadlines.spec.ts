import { describe, expect, it } from "vitest"
import { addDays, addWorkingDays, workingDaysBetween, workingDaysIn } from "../../../shared/dates"
import { dateProblem, dueOf } from "./deadlines"
import { FLOW } from "./flow"
import { type CaseState, autoStep, complete, newCase, settle } from "./machine"

// Thursday 3 Dec 2026: the days after it cross a weekend
const D = "2026-12-03"
const LISTS = [{ agency: "กรม ก (สมมติ)", title: "นิติกรปฏิบัติการ", remain: 42, expires: "2027-09-30" }]
function caseAt(box: string, at = D): CaseState {
  const k = newCase("R998", "502", at, LISTS)
  settle(FLOW, k, at)
  for (let i = 0; i < 300 && k.tokens.length && !k.tokens.includes(box); i += 1) if (!autoStep(FLOW, k, at)) break
  expect(k.tokens).toContain(box)
  return k
}
function examAt(box: string): CaseState {
  const k = caseAt("A06")
  complete(FLOW, k, "A06", 1, D)
  for (let i = 0; i < 300 && k.tokens.length && !k.tokens.includes(box); i += 1) if (!autoStep(FLOW, k, D)) break
  expect(k.tokens).toContain(box)
  return k
}

describe("working days", () => {
  it("counts from one day to another over a weekend, and backwards", () => {
    expect(workingDaysBetween(D, D)).toBe(0)
    expect(workingDaysBetween(D, "2026-12-04")).toBe(1)
    expect(workingDaysBetween(D, "2026-12-07")).toBe(2) // Friday, then Monday
    expect(workingDaysBetween(D, addWorkingDays(D, 5))).toBe(5)
    expect(workingDaysBetween("2026-12-07", D)).toBe(-2)
    expect(workingDaysBetween("2026-12-05", "2026-12-06")).toBe(0) // Saturday to Sunday
  })
  it("counts the working days of a period with both its ends", () => {
    expect(workingDaysIn(D, D)).toBe(1)
    expect(workingDaysIn("2026-12-04", "2026-12-08")).toBe(3) // Fri, Mon, Tue
    expect(workingDaysIn("2026-12-05", "2026-12-06")).toBe(0)
    expect(workingDaysIn("2026-12-08", "2026-12-04")).toBe(0)
  })
})

describe("the time limits the flow's boxes state (the SA's M3B box B34)", () => {
  it("B34 names four limits, and each of the four boxes still words its own", () => {
    expect(FLOW.byId.get("B34")!.text).toContain("แจ้งเตือนกำหนดเวลา (≥5 วัน · ≥3 วันทำการ · ≤5 วันทำการ · ≥5 วัน)")
    expect(FLOW.byId.get("B02")!.text).toContain("ไม่น้อยกว่า 5 วัน")
    expect(FLOW.byId.get("B03")!.text).toContain("≥ 3 วันทำการ")
    expect(FLOW.byId.get("B07")!.text).toContain("ภายใน 5 วันทำการ")
    expect(FLOW.byId.get("B12")!.text).toContain("ไม่น้อยกว่า 5 วัน")
    // the exam's boxes state limits of the same kinds
    expect(FLOW.byId.get("A25")!.text).toContain("≥5 วันทำการ")
    expect(FLOW.byId.get("A32")!.text).toContain("ภายใน 5 วันทำการ")
    expect(FLOW.byId.get("B39")!.text).toContain("EMS ≥ 5 วัน / ลงทะเบียน ≥ 10 วัน")
  })

  it("B02: the notice goes out at least 5 days before applications open, and they stay open 3 working days", () => {
    expect(dateProblem("B02", { sentAt: D, applyFrom: addDays(D, 4), applyTo: addDays(D, 11) })).toContain("อย่างน้อย 5 วัน")
    expect(dateProblem("B02", { sentAt: D, applyFrom: addDays(D, 4) })).toContain("8 ธ.ค. 2569")
    expect(dateProblem("B02", { sentAt: D, applyFrom: addDays(D, 5), applyTo: addDays(D, 11) })).toBeNull()
    // open Friday 11 to Monday 14 is two working days; the earliest last day is Tuesday 15
    const short = dateProblem("B02", { sentAt: D, applyFrom: "2026-12-11", applyTo: "2026-12-14" })
    expect(short).toContain("ไม่น้อยกว่า 3 วันทำการ")
    expect(short).toContain("15 ธ.ค. 2569")
    expect(dateProblem("B02", { sentAt: D, applyFrom: "2026-12-11", applyTo: "2026-12-15" })).toBeNull()
    // only what was typed is checked
    expect(dateProblem("B02", { sentAt: D })).toBeNull()
    expect(dateProblem("B02", null)).toBeNull()
  })

  it("B12 and B39: the call letter goes out at least 5 days before the day to report, 10 by registered post", () => {
    expect(dateProblem("B12", { sentAt: D, reportAt: addDays(D, 4) })).toContain("วันรายงานตัว")
    expect(dateProblem("B12", { sentAt: D, reportAt: addDays(D, 5) })).toBeNull()
    expect(dateProblem("B39", { by: "EMS", sentAt: D, reportAt: addDays(D, 5) })).toBeNull()
    expect(dateProblem("B39", { by: "ไปรษณีย์ลงทะเบียน", sentAt: D, reportAt: addDays(D, 7) })).toContain("อย่างน้อย 10 วัน")
    expect(dateProblem("B39", { by: "ไปรษณีย์ลงทะเบียน", sentAt: D, reportAt: addDays(D, 10) })).toBeNull()
  })

  it("A25: the announcement is 5 working days ahead, and applications stay open 15 working days", () => {
    const ok = { announceAt: D, applyFrom: addWorkingDays(D, 5), applyTo: addDays(D, 30) }
    expect(dateProblem("A25", ok)).toBeNull()
    expect(dateProblem("A25", { ...ok, applyFrom: addWorkingDays(D, 4) })).toContain("อย่างน้อย 5 วันทำการ")
    expect(dateProblem("A25", { ...ok, applyTo: addDays(ok.applyFrom, 14) })).toContain("ไม่น้อยกว่า 15 วันทำการ")
    // the sample dates every form opens with pass their own rules
    expect(dateProblem("A25", { announceAt: D, applyFrom: addDays(D, 8), applyTo: addDays(D, 30) })).toBeNull()
    expect(dateProblem("B02", { sentAt: D, applyFrom: addDays(D, 7), applyTo: addDays(D, 11) })).toBeNull()
    expect(dateProblem("B12", { sentAt: D, reportAt: addDays(D, 7) })).toBeNull()
  })

  it("B07: the announcement of the list is due at its owner within 5 working days, then late", () => {
    const k = caseAt("B07")
    const due = addWorkingDays(D, 5) // Thursday 10 Dec
    expect(dueOf(k, "B07", D)).toMatchObject({ kind: "due", date: due, state: "ok", left: 5 })
    expect(dueOf(k, "B07", D)!.text).toBe("ครบกำหนด 10 ธ.ค. 2569 · เหลือ 5 วันทำการ")
    expect(dueOf(k, "B07", D)!.basis).toContain("ภายใน 5 วันทำการนับแต่วันประกาศขึ้นบัญชี (3 ธ.ค. 2569)")
    expect(dueOf(k, "B07", "2026-12-09")).toMatchObject({ state: "soon", left: 1 })
    expect(dueOf(k, "B07", due)).toMatchObject({ state: "soon", left: 0, text: "ครบกำหนดวันนี้ (10 ธ.ค. 2569)" })
    // the weekend does not count: Monday 14 is two working days past Thursday 10
    expect(dueOf(k, "B07", "2026-12-14")).toMatchObject({ state: "late", left: -2, text: "เกินกำหนด 2 วันทำการ · ครบกำหนดเมื่อ 10 ธ.ค. 2569" })
    expect(dueOf(k, "B07", "2026-12-12")).toMatchObject({ state: "late", left: -1 })
    // a list announced on Friday 4 is due on Friday 11: on the Saturday no working day has gone by, and it is late all the same
    const fri = caseAt("B07", "2026-12-04")
    expect(dueOf(fri, "B07", "2026-12-12")).toMatchObject({ state: "late", left: 0, text: "เกินกำหนดแล้ว · ครบกำหนดเมื่อ 11 ธ.ค. 2569" })
    // a box without a limit has none
    expect(dueOf(k, "B08", D)).toBeNull()
  })

  it("B03: the applicant sees the last day of applications the notice gave; nothing when it gave none", () => {
    const k = caseAt("B02")
    complete(FLOW, k, "B02", null, D, { sentAt: D, applyFrom: addDays(D, 7), applyTo: addDays(D, 11) })
    expect(dueOf(k, "B03", D)).toMatchObject({ kind: "due", date: "2026-12-14", state: "ok", left: 11 })
    expect(dueOf(k, "B03", D)!.basis).toContain("10 ธ.ค. 2569 ถึง 14 ธ.ค. 2569")
    expect(dueOf(k, "B03", "2026-12-16")).toMatchObject({ state: "late", left: -2 })
    const bare = caseAt("B03")
    expect(dueOf(bare, "B03", D)).toBeNull()
  })

  it("the demo's first case is past the limit of B07 whatever the day it is seeded on", () => {
    // as RecruitmentService.seed runs it: opened 22 days before, a day gone by every two steps
    for (let shift = 0; shift < 7; shift += 1) {
      const t = addDays(D, shift)
      const k = newCase("R001", "104", addDays(t, -22), LISTS)
      settle(FLOW, k, addDays(t, -22))
      for (let i = 0; i < 300 && !k.tokens.includes("B07"); i += 1) autoStep(FLOW, k, addDays(addDays(t, -21), Math.floor(i / 2)))
      const due = dueOf(k, "B07", t)!
      expect(due.state).toBe("late")
      expect(due.left).toBeLessThanOrEqual(-1)
      expect(due.left).toBeGreaterThanOrEqual(-4)
    }
  })

  it("B13 and B14: the day to report is the one the last call letter set, for whoever is being called", () => {
    const k = caseAt("B12")
    complete(FLOW, k, "B12", null, D, { sentAt: D, reportAt: addDays(D, 7) })
    expect(dueOf(k, "B13", D)).toMatchObject({ kind: "event", date: "2026-12-10", state: "ok", left: 7, text: "วันรายงานตัว 10 ธ.ค. 2569 · อีก 7 วัน" })
    expect(dueOf(k, "B13", "2026-12-10")!.text).toBe("วันรายงานตัวคือวันนี้ (10 ธ.ค. 2569)")
    expect(dueOf(k, "B13", "2026-12-12")).toMatchObject({ state: "late", text: "เลยวันรายงานตัวมาแล้ว 2 วัน (10 ธ.ค. 2569)" })
    // the one called does not come; the next is called with a letter of their own
    complete(FLOW, k, "B13", 1, D)
    complete(FLOW, k, "B11", 0, D)
    for (let i = 0; i < 20 && !k.tokens.includes("B12"); i += 1) autoStep(FLOW, k, D)
    complete(FLOW, k, "B12", null, "2026-12-11", { sentAt: "2026-12-11", reportAt: "2026-12-18" })
    expect(dueOf(k, "B13", "2026-12-11")).toMatchObject({ date: "2026-12-18", left: 7 })
  })

  it("the competitive exam: applications close on the announced day, the report to the OCSC is due in 5 working days, and the day to report is kept", () => {
    const k = examAt("A25")
    complete(FLOW, k, "A25", null, D, { announceAt: D, applyFrom: addDays(D, 8), applyTo: addDays(D, 30) })
    expect(dueOf(k, "A27", D)).toMatchObject({ kind: "due", date: "2027-01-02", state: "ok" })
    for (let i = 0; i < 20 && !k.tokens.includes("A30"); i += 1) autoStep(FLOW, k, D)
    complete(FLOW, k, "A30", null, D, { listedAt: "2026-12-04", expiresAt: "2028-12-03" })
    // counted from the day the list was announced, as recorded, not from the day the step was pressed
    expect(dueOf(k, "A32", D)).toMatchObject({ kind: "due", date: "2026-12-11", left: 6 })
    complete(FLOW, k, "A32", null, D)
    complete(FLOW, k, "B39", null, D, { by: "EMS", sentAt: D, reportAt: addDays(D, 7) })
    expect(dueOf(k, "B40", D)).toMatchObject({ kind: "event", date: "2026-12-10" })
  })
})
