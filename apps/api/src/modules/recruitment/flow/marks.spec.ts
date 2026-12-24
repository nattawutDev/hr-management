import { describe, expect, it } from "vitest"
import type { Candidate, CaseState, LogEntry } from "./machine"
import { MOST, SCORES, marksOf, marksProblem, ranking, rulesOf, rulesProblem, shareOf, sheetOf } from "./marks"

const line = (box: string, data: Record<string, string> | null): LogEntry => ({ box, by: "board", at: "2026-12-24", choice: null, side: [], data })
/** Fifteen names, of whom nine applied, with what the boxes recorded. */
const board = (...log: LogEntry[]): Pick<CaseState, "cands" | "log"> => ({ log, cands: Array.from({ length: 15 }, (_, i) => ({ no: i + 1, name: `คนที่ ${i + 1}`, status: i < 9 ? "สมัครแล้ว" : "ไม่สมัคร", score: null, rank: null })) })
const sum = (list: number[]) => list.reduce((a, n) => a + n, 0)
const full = (value: string) => Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`m${i + 1}`, value]))

describe("the criteria the board records at box A22", () => {
  it("opens with three that add up to 100 and a pass mark of 60, and keeps the board's own once recorded", () => {
    const start = rulesOf(board())
    expect(start.criteria).toHaveLength(3)
    expect(sum(start.criteria.map((c) => c.full))).toBe(100)
    expect(start.pass).toBe(60)
    expect(rulesOf(board(line("A22", { criteria: "สัมภาษณ์:60|ผลงาน:40", pass: "70" })))).toEqual({ criteria: [{ name: "สัมภาษณ์", full: 60 }, { name: "ผลงาน", full: 40 }], pass: 70 })
    // the later meeting counts, when a case came back to it
    expect(rulesOf(board(line("A22", { pass: "70" }), line("A22", { pass: "75" }))).pass).toBe(75)
  })

  it("reads what a case recorded before 24 Dec 2026, when the pass mark was a sentence", () => {
    const old = rulesOf(board(line("A22", { method: "สัมภาษณ์", pass: "ได้คะแนนไม่ต่ำกว่าร้อยละ 60" })))
    expect(old).toEqual(rulesOf(board()))
  })

  it("refuses criteria that cannot be marked by, and says what to put right", () => {
    expect(rulesProblem({})).toBeNull()
    expect(rulesProblem({ criteria: "ความรู้: กฎหมายปกครอง:60|ผลงาน:40", pass: "60" })).toBeNull()
    expect(rulesProblem({ criteria: "สัมภาษณ์:60|ผลงาน:30" })).toContain("ตอนนี้รวมได้ 90")
    expect(rulesProblem({ criteria: "สัมภาษณ์:60|:40" })).toContain("ใส่ชื่อ")
    expect(rulesProblem({ criteria: "สัมภาษณ์:60|ผลงาน:4.5" })).toContain("“ผลงาน”")
    expect(rulesProblem({ criteria: "สัมภาษณ์:50|สัมภาษณ์:50" })).toContain("ซ้ำ")
    expect(rulesProblem({ criteria: Array.from({ length: MOST.criteria + 1 }, (_, i) => `ข้อ ${i}:10`).join("|") })).toContain("ไม่เกิน")
    expect(rulesProblem({ criteria: `${"ก".repeat(MOST.name + 1)}:100` })).toContain("ตัวอักษร")
    for (const pass of ["0", "101", "หกสิบ"]) expect(rulesProblem({ pass })).toContain("คะแนนที่ผ่าน")
  })

  it("fits what the log may hold, at its longest", () => {
    expect(Array.from({ length: MOST.criteria }, () => `${"ก".repeat(MOST.name)}:20`).join("|").length).toBeLessThanOrEqual(240)
  })
})

describe("the sheet of marks (box B05)", () => {
  it("opens with the sample marks, shared among whatever criteria the board set", () => {
    for (const k of [board(), board(line("A22", { criteria: "ข้อเขียน:33|สัมภาษณ์:33|ผลงาน:34" })), board(line("A22", { criteria: "สัมภาษณ์:100" }))]) {
      const rules = rulesOf(k)
      const sheet = sheetOf(k)
      expect(sheet.map((r) => r.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
      expect(sheet.map((r) => sum(r.marks))).toEqual(SCORES)
      expect(sheet.every((r) => r.marks.length === rules.criteria.length && r.marks.every((m, i) => m >= 0 && m <= rules.criteria[i]!.full))).toBe(true)
    }
  })

  it("never gives a criterion more than its full mark", () => {
    const odd = [{ name: "ก", full: 1 }, { name: "ข", full: 98 }, { name: "ค", full: 1 }]
    for (let total = 0; total <= 100; total += 1) {
      const marks = shareOf(total, odd)
      expect(sum(marks)).toBe(total)
      expect(marks.every((m, i) => m <= odd[i]!.full)).toBe(true)
    }
  })

  it("takes the board's marks in place of the samples, for those who applied", () => {
    const k = board(line("A22", null), line("B05", { ...full("30,20,20"), m2: " 40, 30,30 " }))
    const marks = marksOf(k)
    expect([...marks.keys()]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(marks.get(1)).toEqual([30, 20, 20])
    expect(sum(marks.get(2)!)).toBe(100)
    expect(marksOf(board(line("B05", null))).get(1)).toEqual(sheetOf(board())[0]!.marks)
  })

  it("refuses a sheet with someone left out, a mark that is no number, or one above its criterion", () => {
    const k = board()
    expect(marksProblem(k, {})).toBeNull()
    expect(marksProblem(k, full("40,30,30"))).toBeNull()
    expect(marksProblem(k, { m1: "30,20,20" })).toContain("คนที่ 2")
    expect(marksProblem(k, { ...full("30,20,20"), m4: "30,,20" })).toContain("คนที่ 4")
    expect(marksProblem(k, { ...full("30,20,20"), m4: "30,-1,20" })).toContain("เลขจำนวนเต็ม")
    expect(marksProblem(k, { ...full("30,20,20"), m9: "41,20,20" })).toContain("เกินคะแนนเต็ม 40")
    expect(marksProblem(k, { ...full("30,20,20"), m1: "30,20,20,10" })).toContain("มีมากกว่า")
  })

  it("ranks those who passed by their total; on equal totals the one higher on the other agency's list comes first", () => {
    const c = (no: number, score: number, status = "ผ่านเกณฑ์"): Candidate => ({ no, name: "", status, score, rank: null })
    expect(ranking([c(1, 70), c(2, 85), c(3, 70), c(4, 99, "ไม่ผ่านเกณฑ์")]).map((x) => x.no)).toEqual([2, 1, 3])
  })
})
