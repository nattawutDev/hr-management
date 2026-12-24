import { describe, expect, it } from "vitest"
import { addDays } from "../../../shared/dates"
import { backOf, findingOf, valueProblem } from "./findings"
import { FLOW } from "./flow"
import { searchLists } from "./lists"
import { type CaseState, autoStep, complete, current, newCase, settle } from "./machine"
import { LOST, rightsOf } from "./rights"

const D = "2026-12-24"
function fresh(lists = searchLists("นิติกรปฏิบัติการ", D)): CaseState {
  const k = newCase("R999", "502", D, lists)
  settle(FLOW, k, D)
  return k
}
function runTo(k: CaseState, box: string): CaseState {
  for (let i = 0; i < 300 && k.tokens.length && !k.tokens.includes(box); i += 1) if (!autoStep(FLOW, k, D)) break
  expect(k.tokens).toContain(box)
  return k
}
const at = (k: CaseState, box: string, day = D) => findingOf(FLOW, k, box, day)

describe("what the system finds among the lists", () => {
  it("says how many may be used and proposes that one was found; the person confirms", () => {
    expect(at(runTo(fresh(), "A08"), "A08")).toMatchObject({ title: "พบบัญชีที่ใช้ได้ 2 จาก 4 บัญชี", propose: 0 })
    expect(at(runTo(fresh(), "A09"), "A09")).toMatchObject({ title: "ระบบเสนอบัญชีของ กรม ก (สมมติ)", note: expect.stringContaining("เหลือคนมากที่สุด"), propose: null })
  })

  it("proposes that none was found when every list fails a point, and the way 'found' is then shut", () => {
    const k = fresh(searchLists("นิติกรปฏิบัติการ", D).slice(2))
    for (let i = 0; i < 20 && !k.tokens.includes("A08"); i += 1) autoStep(FLOW, k, D)
    expect(at(k, "A08")).toMatchObject({ title: "ไม่พบบัญชีที่ใช้ได้", propose: 1 })
    expect(() => complete(FLOW, k, "A08", 0, D)).toThrow()
    complete(FLOW, k, "A08", 1, D)
    expect(k.tokens).toEqual(["A05"])
    expect(backOf(k)).toContain("ไม่พบบัญชีที่ใช้ได้")
  })

  it("counts what is left after a refusal, one by one, until there is none", () => {
    const k = runTo(fresh(), "A14")
    complete(FLOW, k, "A14", 1, D)
    expect(at(k, "A15")).toMatchObject({ title: "ยังมีบัญชีที่ใช้ได้อีก 1 บัญชี", propose: 0 })
    complete(FLOW, k, "A15", 0, D)
    runTo(k, "A09")
    expect(at(k, "A09")).toMatchObject({ title: "ระบบเสนอบัญชีของ กรม ข (สมมติ)", note: "เป็นบัญชีเดียวที่ผ่านเกณฑ์ครบทั้ง 6 ข้อ" })
    // the refused list is not taken back, by name either
    expect(valueProblem(k, "A09", { list: "กรม ก (สมมติ)" }, D)!.code).toBe("list_unusable")
    runTo(k, "A14")
    complete(FLOW, k, "A14", 1, D)
    expect(at(k, "A15")).toMatchObject({ title: "ไม่มีบัญชีอื่นที่ใช้ได้แล้ว", propose: 1 })
    complete(FLOW, k, "A15", 1, D)
    expect(backOf(k)).toContain("ไม่ให้ใช้")
  })

  it("has nothing to say of the steps it does not work out", () => {
    const k = fresh()
    expect(at(k, "A02")).toBeNull()
    expect(backOf(k)).toBeNull()
  })
})

describe("whether the person being called still has the right to the appointment", () => {
  it("compares five conditions before the call and six on the day, and the first in rank passes both", () => {
    const k = runTo(fresh(), "B10")
    expect(current(k)!.no).toBe(3)
    const first = at(k, "B10")!
    expect(first).toMatchObject({ propose: 0, note: "ผ่านครบทั้ง 5 ข้อ" })
    expect(first.title).toContain("ยังมีสิทธิ")
    runTo(k, "B16")
    expect(at(k, "B16")).toMatchObject({ propose: 0, note: "ผ่านครบทั้ง 6 ข้อ" })
    // the check itself shows the same lines, with nothing to answer yet
    expect(at(k, "B15")!.propose).toBeNull()
    expect(at(k, "B15")!.lines[0]!.label).toBe("มารายงานตัวตามกำหนด")
  })

  it("finds at the first check who has said yes to another agency, and at the second who was appointed in between", () => {
    const k = runTo(fresh(), "B10")
    complete(FLOW, k, "B10", 1, D)
    complete(FLOW, k, "B11", 0, D)
    runTo(k, "B10")
    expect(current(k)!.no).toBe(1)
    expect(rightsOf(k, 1, D).cause).toBe(LOST[0])
    expect(at(k, "B10")).toMatchObject({ propose: 1, note: "ไม่ผ่าน 1 จาก 5 ข้อ" })
    expect(at(k, "B10")!.lines.filter((l) => !l.ok).map((l) => l.label)).toEqual(["ไม่ได้แจ้งรับการบรรจุที่อื่นหรือสละสิทธิ"])
    complete(FLOW, k, "B10", 1, D)
    expect(at(k, "B11")).toMatchObject({ propose: 0, title: expect.stringContaining("ลำดับที่ 3") })
    complete(FLOW, k, "B11", 0, D)
    runTo(k, "B10")
    expect(current(k)!.no).toBe(7)
    // nothing yet at the first check: this is what the second is for
    expect(at(k, "B10")!.propose).toBe(0)
    complete(FLOW, k, "B10", 0, D)
    runTo(k, "B16")
    expect(rightsOf(k, 2, D).cause).toBe(LOST[1])
    expect(at(k, "B16")!.propose).toBe(1)
  })

  it("finds the right gone once the list itself has run out", () => {
    const k = runTo(fresh(), "B10")
    const last = k.lists[k.listIdx!]!.expires
    expect(at(k, "B10", last)!.propose).toBe(0)
    expect(rightsOf(k, 1, addDays(last, 1)).cause).toBe(LOST[3])
    expect(at(k, "B10", addDays(last, 1))!.propose).toBe(1)
  })

  it("says there is nobody to ask about when no one reached the pass mark, and why the case is back", () => {
    const k = runTo(fresh(), "A22")
    complete(FLOW, k, "A22", null, D, { pass: "99" })
    runTo(k, "B08")
    expect(at(k, "B08")!.title).toContain("ไม่มีผู้ผ่านเกณฑ์")
    runTo(k, "B10")
    expect(at(k, "B10")).toMatchObject({ propose: 1, lines: [] })
    complete(FLOW, k, "B10", 1, D)
    expect(at(k, "B11")).toMatchObject({ propose: 1, title: "ไม่มีผู้ผ่านเกณฑ์" })
    complete(FLOW, k, "B11", 1, D)
    expect(backOf(k)).toBe("คัดเลือกจากบัญชี: ไม่มีผู้ผ่านเกณฑ์")
  })
})

describe("what a person recorded and cannot stand", () => {
  it("has a stable code for each step, and nothing to say when nothing was given", () => {
    const k = runTo(fresh(), "A22")
    expect(valueProblem(k, "A22", { criteria: "สัมภาษณ์:60" }, D)!.code).toBe("criteria_rule")
    runTo(k, "B05")
    expect(valueProblem(k, "B05", { m1: "x" }, D)!.code).toBe("marks_rule")
    for (const box of ["A09", "A22", "B05", "A10"]) expect(valueProblem(k, box, {}, D)).toBeNull()
  })
})
