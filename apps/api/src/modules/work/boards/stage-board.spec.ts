import type { BoardBlock, RoleKey } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { graphOf, isPerson, who } from "../engine"
import { SYSTEMS } from "../systems"
import type { Ctx, Staff, Work } from "./boards"
import { PATHS, type PathKey, hippsBoard, hippsOf, stageBoard, stageOfBox } from "./stage-board"

const someone = (id: string, level: string, startedAt = "2020-06-01"): Staff => ({ id, name: `คน ${id}`, photo: null, post: `นิติกร${level}`, level, unitId: "sbc1", unit: "ส่วนวินัย", startedAt, retireAt: "2050-09-30", bornAt: "1990-01-01", education: "ปริญญาตรี" })
const work = (no: string, w: Partial<Work>): Work => ({ no, kind: "case", personId: null, open: true, active: [], passed: [], startedAt: "2026-12-01", ...w })
const ctx = (role: RoleKey, c: Partial<Ctx> = {}): Ctx => ({ role, now: { day: "2026-12-24", minute: 600 }, self: someone("p05", "ชำนาญงาน"), scope: [], scopeName: "หน่วยทดสอบ", posts: [], work: [], kindName: {}, related: [], ...c })
const block = <K extends BoardBlock["kind"]>(bs: { block: BoardBlock }[], kind: K) => bs.map((x) => x.block).find((b) => b.kind === kind) as Extract<BoardBlock, { kind: K }>
/** Results of the two rounds that count on the day of the tests. */
const good = { "2569-2": "ดีมาก", "2569-1": "ดีเด่น" }

describe("the stages of the long paths", () => {
  for (const system of Object.keys(PATHS) as PathKey[])
    it(`${system}: every step a person can wait at is in one stage`, () => {
      const g = graphOf(SYSTEMS[system])
      for (const [id, b] of g.boxes) {
        if (!isPerson(who(g, id)) || g.flows.find((f) => f.id === b.flow) === undefined) continue
        const at = PATHS[system].stages.map((s, i) => (s.at(id, b.flow) ? i : -1)).filter((i) => i >= 0)
        expect(at, `${system} ${id} on ${b.flow}`).toHaveLength(1)
      }
    })

  it("วินัย: an inquiry, an investigation and an order stand in their own stages", () => {
    expect(["A02", "A05", "A08"].map((b) => stageOfBox("discipline", b))).toEqual([0, 0, 0])
    expect(["A10", "A11", "A14", "B03", "B12", "B15"].map((b) => stageOfBox("discipline", b))).toEqual([1, 1, 1, 1, 1, 1])
    expect(["A09", "A15", "B17", "C02", "C07"].map((b) => stageOfBox("discipline", b))).toEqual([2, 2, 2, 2, 2])
  })

  it("วินัย: every role is told how many, the names only where its part of the menu holds them, or the step is its own", () => {
    const at = (box: string, mine = false): Partial<Work> => ({ active: [box], personId: box, who: { id: box, name: `ผู้ถูกกล่าวหา ${box}`, photo: null, title: "" }, waits: [{ box, title: "ขั้นนี้", lane: "head", laneName: "ผู้มีอำนาจ", to: "", mine }] })
    const cases = [work("DS001", at("A05")), work("DS002", at("B09")), work("DS003", at("A15"))]
    const names = (role: RoleKey, w = cases) => block(stageBoard("discipline")(ctx(role, { work: w })).blocks, "stages").items.map((i) => [i.count, i.rows.length])
    expect(names("hr")).toEqual([[1, 1], [1, 1], [1, 1]])
    expect(names("board")).toEqual([[1, 1], [1, 1], [1, 0]])
    expect(names("head")).toEqual([[1, 0], [1, 0], [1, 1]])
    expect(names("head", [work("DS001", at("A06", true))])).toEqual([[1, 1], [0, 0], [0, 0]])
    // the civil servant is told of their own only, numbers too
    expect(names("emp")).toEqual([[0, 0], [0, 0], [0, 0]])
  })
})

describe("HiPPS: who meets the first criteria", () => {
  const p = someone("a1", "ปฏิบัติการ")
  const c = ctx("hr", { scope: [p], results: new Map([["a1", good]]) })

  it("reads the level, the service, two rounds of results and discipline, each with what it found", () => {
    const h = hippsOf(p, c)!
    expect(h.lacks).toEqual([])
    expect(h.asks.map((a) => a.has)).toEqual([undefined, "6 ปี 6 เดือน", "ดีมาก · ดีเด่น", "ไม่มีเรื่อง"])
  })

  it("says what is short: under a year, a result under ดีมาก, a case of discipline", () => {
    expect(hippsOf({ ...p, startedAt: "2026-03-01" }, c)!.lacks.map((a) => a.text)).toEqual(["อายุงาน"])
    expect(hippsOf(p, { ...c, results: new Map([["a1", { ...good, "2569-1": "ดี" }]]) })!.lacks[0]!.lacks).toBe("รอบที่ 1/2569 ยังไม่ถึงดีมาก")
    expect(hippsOf(p, { ...c, related: [work("DS001", { personId: "a1" })] })!.lacks.map((a) => a.text)).toEqual(["วินัย"])
    // a case put an end to without an order is nothing against them
    expect(hippsOf(p, { ...c, related: [work("DS001", { personId: "a1", open: false, passed: ["A08", "A09", "C13"] })] })!.lacks).toEqual([])
    expect(hippsOf(p, { ...c, related: [work("DS001", { personId: "a1", open: false, passed: ["A08", "A15", "C13"] })] })!.lacks).toHaveLength(1)
  })

  it("is for ปฏิบัติการ, and for ชำนาญการ only by a scholarship or นปร. and no more than two years", () => {
    expect(hippsOf(someone("a1", "ชำนาญงาน"), c)).toBeNull()
    const all = Array.from({ length: 300 }, (_, i) => hippsOf(someone(`x${i}`, "ชำนาญการ"), c))
    const in_ = all.filter((h) => h !== null)
    expect(in_.length).toBeGreaterThan(20)
    expect(in_.length).toBeLessThan(100)
    for (const h of in_) expect(h.asks[0]!.has).toMatch(/^ชำนาญการ .+ · (นักเรียนทุนรัฐบาล|นปร\.)$/)
    expect(in_.some((h) => h.asks[0]!.ok) && in_.some((h) => !h.asks[0]!.ok)).toBe(true)
  })

  it("offers the nomination to those who may start it, and leaves out whoever is in the system already", () => {
    const rows = (role: RoleKey, more: Partial<Ctx> = {}) => block(hippsBoard({ ...c, role, ...more }).blocks, "openings").rows
    expect(rows("hr")[0]).toMatchObject({ id: "a1", tab: "ready", action: { label: "เสนอชื่อ", href: "/work/hipps/new/join?person=a1" } })
    expect(rows("board")[0]?.action).toBeDefined()
    expect(rows("head")[0]?.action).toBeUndefined()
    expect(rows("hr", { work: [work("HP001", { kind: "join", personId: "a1", active: ["A02"] })] })).toEqual([])
    // a case of discipline is told to สบค. alone
    const related = [work("DS001", { personId: "a1" })]
    expect(rows("hr", { related })[0]).toMatchObject({ tab: "short", note: "มีเรื่องทางวินัย" })
    expect(rows("head", { related })).toEqual([])
  })
})
