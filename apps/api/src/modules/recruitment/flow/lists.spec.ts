import { describe, expect, it } from "vitest"
import { addDays } from "../../../shared/dates"
import { best, judge, listProblem, searchLists } from "./lists"
import type { CaseState, EligibleList, LogEntry } from "./machine"

const D = "2026-12-24"
const line = (box: string, choice: string | null = null, data: Record<string, string> | null = null): LogEntry => ({ box, by: "hr", at: D, choice, side: [], data })
const found = (lists: EligibleList[], log: LogEntry[] = []): Pick<CaseState, "lists" | "log"> => ({ lists, log })
const [A, B, C, E] = ["กรม ก (สมมติ)", "กรม ข (สมมติ)", "กรม ค (สมมติ)", "กรม ง (สมมติ)"] as const

describe("the lists the search finds, against the six points of box A09", () => {
  it("says of each whether it may be used, and why not", () => {
    const all = judge(found(searchLists("นิติกรปฏิบัติการ", D)), D)
    expect(all.map((j) => [j.list.agency, j.usable])).toEqual([[A, true], [B, true], [C, false], [E, false]])
    expect(all.every((j) => j.points.length === 6)).toBe(true)
    expect(all[0]!.points.map((p) => p.label)).toEqual(["ชื่อตำแหน่ง", "คุณวุฒิที่รับสมัคร", "หลักสูตรและวิธีสอบ", "จำนวนคนที่เหลือ", "อายุบัญชี", "เจ้าของบัญชีตรวจคุณวุฒิ"])
    expect(all[0]!.points[1]!.value).toBe("ปริญญาตรี นิติศาสตร์")
    // one ran past its two years; the other asked for another degree and is not checked through
    expect(all[2]!.why).toBe("บัญชีหมดอายุแล้ว")
    expect(all[2]!.points.filter((p) => !p.ok).map((p) => p.label)).toEqual(["อายุบัญชี"])
    expect(all[3]!.why).toBe("คุณวุฒิไม่ตรงกับตำแหน่ง · เจ้าของบัญชียังตรวจคุณวุฒิไม่ครบ")
  })

  it("may be used on its last day and not the day after", () => {
    const one = searchLists("นิติกรปฏิบัติการ", D).slice(0, 1)
    expect(judge(found(one), one[0]!.expires)[0]!.usable).toBe(true)
    expect(judge(found(one), addDays(one[0]!.expires, 1))[0]!.why).toBe("บัญชีหมดอายุแล้ว")
  })

  it("cannot be used when nobody is left on it", () => {
    expect(judge(found([{ ...searchLists("นิติกรปฏิบัติการ", D)[0]!, remain: 0 }]), D)[0]!.why).toBe("ไม่มีคนเหลือในบัญชี")
  })

  it("does not offer again a list whose owner refused it", () => {
    const k = found(searchLists("นิติกรปฏิบัติการ", D), [line("A09", null, { list: B }), line("A14", "ไม่ให้ใช้")])
    const all = judge(k, D)
    expect(all[1]).toMatchObject({ refused: true, usable: false, why: "เจ้าของบัญชีไม่ให้ใช้" })
    expect(all[0]!.refused).toBe(false)
    expect(best(all)!.list.agency).toBe(A)
    // an owner who says yes keeps the list usable
    expect(judge(found(k.lists, [line("A09", null, { list: B }), line("A14", "ให้ใช้")]), D)[1]!.refused).toBe(false)
  })

  it("reads a case of before 24 Dec 2026, which took its lists in turn and wrote no name", () => {
    const old: EligibleList[] = [{ agency: A, title: "นิติกรปฏิบัติการ", remain: 42, expires: addDays(D, 300) }, { agency: B, title: "นิติกรปฏิบัติการ", remain: 18, expires: addDays(D, 140) }]
    const all = judge(found(old, [line("A09"), line("A14", "ไม่ให้ใช้"), line("A15", "มี"), line("A09")]), D)
    expect(all.map((j) => [j.refused, j.chosen, j.usable])).toEqual([[true, true, false], [false, true, true]])
    // it was stored without these points, so they are not held against it
    expect(all[1]!.points.every((p) => p.ok)).toBe(true)
  })

  it("takes the one with the most people left, one not tried before one that was used up", () => {
    const lists = searchLists("นักวิชาการคลังปฏิบัติการ", D)
    expect(best(judge(found(lists), D))!.list.agency).toBe(A)
    expect(best(judge(found(lists, [line("A09", null, { list: A }), line("A14", "ให้ใช้"), line("B35")]), D))!.list.agency).toBe(B)
    expect(best(judge(found(lists.slice(2)), D))).toBeNull()
  })

  it("refuses a list that is not in the table or may not be used, and says why", () => {
    const k = found(searchLists("นิติกรปฏิบัติการ", D), [line("A09", null, { list: A }), line("A14", "ไม่ให้ใช้")])
    expect(listProblem(k, D, undefined)).toBeNull()
    expect(listProblem(k, D, B)).toBeNull()
    expect(listProblem(k, D, "กรมสมมติ")!.code).toBe("list_unknown")
    expect(listProblem(k, D, C)).toMatchObject({ code: "list_unusable", title: expect.stringContaining("บัญชีหมดอายุแล้ว") })
    expect(listProblem(k, D, A)!.title).toContain("เจ้าของบัญชีไม่ให้ใช้")
  })
})
