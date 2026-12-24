import { describe, expect, it } from "vitest"
import { FLOW, stageOf } from "./flow"
import { type CaseState, MARK_SETS, autoStep, calledAt, channelOf, choiceBlocked, complete, current, examPassed, hasNext, newCase, partsOf, settle, skipToList } from "./machine"

const D = "2026-12-03"
const LISTS = [
  { agency: "กรม ก (สมมติ)", title: "นิติกรปฏิบัติการ", remain: 42, expires: "2027-09-30" },
  { agency: "กรม ข (สมมติ)", title: "นิติกรปฏิบัติการ", remain: 18, expires: "2027-04-22" },
]
function fresh(): CaseState {
  const k = newCase("R999", "502", D, LISTS)
  settle(FLOW, k, D)
  return k
}
function runTo(k: CaseState, box: string): void {
  for (let i = 0; i < 300 && k.tokens.length && !k.tokens.includes(box); i += 1) if (!autoStep(FLOW, k, D)) break
  expect(k.tokens).toContain(box)
}
function finish(k: CaseState): void {
  for (let i = 0; i < 300 && k.tokens.length; i += 1) if (!autoStep(FLOW, k, D)) break
}

describe("SA flow, channel (ก)", () => {
  it("holds 76 boxes: channel (ก) A01–A24 and B01–B37, and the competitive exam A25–A34 and B38–B42; only A06 leads outside", () => {
    expect(FLOW.steps).toHaveLength(76)
    const outside = FLOW.steps.flatMap((s) => [...s.main, ...s.side].filter((l) => !FLOW.byId.has(l.to)).map((l) => `${s.id}->${l.to}`))
    expect(outside).toEqual(["A06->A35", "A06->A37"])
    // the boxes of the earlier flow carry the SA's mark as a flag, not in their text
    expect(FLOW.steps.filter((s) => s.legacy).map((s) => s.id)).toEqual(["A25", "A26", "A27", "A28", "A29", "A30", "A31", "A32", "A33", "A34"])
    expect(FLOW.steps.every((s) => !s.text.includes("Flow เดิม") || s.id.startsWith("B") || s.id === "A34")).toBe(true)
    // A34 ends Phase A and says in its text where the flow goes on; its route column is empty
    expect(FLOW.byId.get("A34")!.next).toBe("—")
    expect(FLOW.byId.get("A34")!.main.map((l) => l.to)).toEqual(["B38"])
  })

  it("passes A01 by itself and waits at A02", () => {
    expect(fresh().tokens).toEqual(["A02"])
  })

  it("walks the main line to B21, forks into three branches, and closes", () => {
    const k = fresh()
    runTo(k, "B21")
    const effects = complete(FLOW, k, "B21", null, D)
    expect(effects).toEqual([{ type: "appoint", name: expect.any(String), at: D }])
    expect([...k.tokens].sort()).toEqual(["B22", "B24", "B29"])
    finish(k)
    expect(k.status).toBe("closed")
    expect(new Set(k.log.map((e) => e.box)).size).toBe(51)
  })

  it("ends at A04 when there is no budget", () => {
    const k = fresh()
    runTo(k, "A03")
    complete(FLOW, k, "A03", 1, D)
    expect(k).toMatchObject({ status: "closed", outcome: "A04" })
  })

  it("returns to A05 when no usable list is found", () => {
    const k = fresh()
    runTo(k, "A08")
    complete(FLOW, k, "A08", 1, D)
    expect(k.tokens).toEqual(["A05"])
  })

  it("moves to the next list when the owner refuses, then back to A05 when lists run out", () => {
    const k = fresh()
    runTo(k, "A14")
    complete(FLOW, k, "A14", 1, D)
    complete(FLOW, k, "A15", 0, D)
    // none is in use while the case looks for one; the system then takes the other
    expect(k).toMatchObject({ tokens: ["A07"], listIdx: null })
    runTo(k, "A10")
    expect(k.listIdx).toBe(1)
    expect(k.log.at(-1)).toMatchObject({ box: "A09", data: { list: "กรม ข (สมมติ)" } })
    runTo(k, "A14")
    complete(FLOW, k, "A14", 1, D)
    expect(choiceBlocked(FLOW, k, "A15", 0)).toBe("ไม่มีบัญชีอื่นแล้ว")
    complete(FLOW, k, "A15", 1, D)
    expect(k.tokens).toEqual(["A05"])
  })

  it("uses the list the person chose at A09, and the one the system would take when they chose none", () => {
    const own = fresh()
    runTo(own, "A09")
    complete(FLOW, own, "A09", null, D, { list: "กรม ข (สมมติ)" })
    expect(own).toMatchObject({ listIdx: 1, tokens: ["A10"] })
    const system = fresh()
    runTo(system, "A09")
    complete(FLOW, system, "A09", null, D)
    expect(system.listIdx).toBe(0)
  })

  it("ranks by the marks the board gave, against its own pass mark", () => {
    const k = fresh()
    runTo(k, "A22")
    complete(FLOW, k, "A22", null, D, { criteria: "สัมภาษณ์:60|ผลงาน:40", pass: "70" })
    runTo(k, "B05")
    // the ninth is best, the first reaches exactly the pass mark, the rest fall short of it by one
    complete(FLOW, k, "B05", null, D, Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`m${i + 1}`, i === 8 ? "58,39" : i === 0 ? "40,30" : "39,30"])))
    expect(k.cands.slice(0, 9).map((c) => c.score)).toEqual([70, 69, 69, 69, 69, 69, 69, 69, 97])
    expect(k.cands.map((c) => c.status).slice(0, 10)).toEqual(["ผ่านเกณฑ์", ...Array(7).fill("ไม่ผ่านเกณฑ์"), "ผ่านเกณฑ์", "ไม่สมัคร"])
    complete(FLOW, k, "B06", null, D)
    expect(k.cands.filter((c) => c.rank).map((c) => [c.no, c.rank])).toEqual([[1, 2], [9, 1]])
    expect(current(k)!.no).toBe(9)
  })

  it("leads back to the choice of a channel when nobody reaches the pass mark", () => {
    const k = fresh()
    runTo(k, "A22")
    complete(FLOW, k, "A22", null, D, { pass: "95" })
    runTo(k, "B10")
    expect(current(k)).toBeNull()
    expect(k.cands.every((c) => c.rank === null)).toBe(true)
    expect(choiceBlocked(FLOW, k, "B10", 0)).toBe("ไม่มีผู้ผ่านเกณฑ์")
    complete(FLOW, k, "B10", 1, D)
    expect(choiceBlocked(FLOW, k, "B11", 0)).toBe("ไม่มีผู้ผ่านเกณฑ์")
    complete(FLOW, k, "B11", 1, D)
    expect(k.tokens).toEqual(["A05"])
    // the shortcut passes the same way by itself
    const auto = fresh()
    runTo(auto, "A22")
    complete(FLOW, auto, "A22", null, D, { pass: "95" })
    runTo(auto, "B10")
    for (let i = 0; i < 3 && !auto.tokens.includes("A05"); i += 1) autoStep(FLOW, auto, D)
    expect(auto.tokens).toEqual(["A05"])
  })

  it("remembers who was being called at each line of the history", () => {
    const k = fresh()
    runTo(k, "B12")
    const first = current(k)!.name
    complete(FLOW, k, "B12", null, D)
    complete(FLOW, k, "B13", 1, D)
    complete(FLOW, k, "B11", 0, D)
    runTo(k, "B13")
    const second = current(k)!.name
    expect(second).not.toBe(first)
    const names = calledAt(k).map((c, i) => `${k.log[i]!.box}:${c?.name ?? ""}`)
    expect(names.filter((x) => x.startsWith("B12"))).toEqual([`B12:${first}`, `B12:${second}`])
    expect(names).toContain(`B13:${first}`)
    // nobody is being called before there is a ranked list
    expect(names.slice(0, k.log.findIndex((e) => e.box === "B06") + 1).every((x) => x.endsWith(":"))).toBe(true)
  })

  it("calls the next rank until the list is used up, then goes back to choose a channel", () => {
    const k = fresh()
    runTo(k, "B10")
    let rounds = 0
    while (k.tokens.includes("B10") && rounds < 20) {
      complete(FLOW, k, "B10", 1, D)
      if (hasNext(k)) {
        expect(choiceBlocked(FLOW, k, "B11", 1)).not.toBeNull()
        complete(FLOW, k, "B11", 0, D)
        runTo(k, "B10")
      } else {
        expect(choiceBlocked(FLOW, k, "B11", 0)).not.toBeNull()
        complete(FLOW, k, "B11", 1, D)
      }
      rounds += 1
    }
    expect(rounds).toBe(8)
    expect(k.tokens).toEqual(["A05"])
    expect(k.log.some((e) => e.box === "B35")).toBe(true)
  })

  it("ends every branch when the qualification check fails (B26)", () => {
    const k = fresh()
    runTo(k, "B21")
    complete(FLOW, k, "B21", null, D)
    complete(FLOW, k, "B24", null, D)
    const effects = complete(FLOW, k, "B25", 1, D)
    expect(k.status).toBe("closed")
    expect(effects).toEqual([expect.objectContaining({ type: "status", status: "left", vacate: true })])
  })

  it("extends probation or orders the appointee out (B32, B33)", () => {
    const k = fresh()
    runTo(k, "B21")
    complete(FLOW, k, "B21", null, D)
    complete(FLOW, k, "B29", null, D)
    complete(FLOW, k, "B30", 1, D)
    complete(FLOW, k, "B32", 0, D)
    expect(k.tokens).toContain("B29")
    complete(FLOW, k, "B29", null, D)
    complete(FLOW, k, "B30", 1, D)
    const effects = complete(FLOW, k, "B32", 1, D)
    expect(effects).toEqual([expect.objectContaining({ type: "status", status: "left" })])
  })
})

describe("SA flow, channel (ข): the competitive exam, by the boxes the SA marks Flow เดิม", () => {
  /** A case whose executive chose the competitive exam at A06. */
  function exam(): CaseState {
    const k = fresh()
    runTo(k, "A06")
    expect(channelOf(k)).toBe("list")
    complete(FLOW, k, "A06", 1, D)
    return k
  }

  it("enters at A25 when the executive chooses (ข), and is a case of that channel from then on", () => {
    const k = exam()
    expect(k.tokens).toEqual(["A25"])
    expect(channelOf(k)).toBe("exam")
    expect(k.log.at(-1)).toMatchObject({ box: "A06", choice: "(ข)" })
  })

  it("takes applications, marks parts ข and ค, and lists those who reach 60% of both, best first", () => {
    const k = exam()
    complete(FLOW, k, "A25", null, D)
    expect(k.tokens).toEqual(["A27"])
    complete(FLOW, k, "A27", null, D)
    expect(k.cands).toHaveLength(12)
    expect(k.cands.every((c) => c.status === "สมัครแล้ว" && c.score === null && partsOf(c, k) === null)).toBe(true)
    // a candidate's row keeps only what the table has columns for
    expect(Object.keys(k.cands[0]!).sort()).toEqual(["name", "no", "rank", "score", "status"])
    // the system's side box A26 is noted beside the application, never waited for
    expect(k.log.at(-1)).toMatchObject({ box: "A27", side: ["A26"] })
    complete(FLOW, k, "A28", null, D)
    expect(k.cands.every((c) => partsOf(c, k)!.b <= 200 && partsOf(c, k)!.c <= 100 && c.score === partsOf(c, k)!.b + partsOf(c, k)!.c)).toBe(true)
    expect(k.cands.filter((c) => examPassed(c, k))).toHaveLength(9)
    // A29 is answered once for the case: someone passed, so "ไม่ผ่าน" cannot be taken
    expect(choiceBlocked(FLOW, k, "A29", 0)).toBeNull()
    expect(choiceBlocked(FLOW, k, "A29", 1)).toBe("มีผู้ผ่านเกณฑ์")
    expect(() => complete(FLOW, k, "A29", 1, D)).toThrow()
    complete(FLOW, k, "A29", 0, D)
    expect(k.cands.filter((c) => c.status === "ไม่ผ่านเกณฑ์")).toHaveLength(3)
    complete(FLOW, k, "A30", null, D)
    const listed = k.cands.filter((c) => c.rank !== null).sort((a, b) => a.rank! - b.rank!)
    expect(listed).toHaveLength(9)
    expect(listed.every((c, i) => i === 0 || listed[i - 1]!.score! >= c.score!)).toBe(true)
    expect(current(k)).toMatchObject({ rank: 1, score: 264 })
    expect(k.cands.filter((c) => c.status === "ไม่ผ่านเกณฑ์").every((c) => c.rank === null)).toBe(true)
  })

  it("reports the result to the OCSC while the call to report goes on, then appoints and forks into three branches", () => {
    const k = exam()
    runTo(k, "A32")
    complete(FLOW, k, "A32", null, D)
    // two things at once: the OCSC receives the report (A33), and Phase B begins (A34 → B38 → B39, passed by themselves)
    expect([...k.tokens].sort()).toEqual(["A33", "B39"])
    expect(k.log.map((e) => e.box).slice(-3)).toEqual(["A32", "A34", "B38"])
    complete(FLOW, k, "A33", null, D)
    complete(FLOW, k, "B39", null, D)
    expect(current(k)!.status).toBe("เรียกรายงานตัว")
    complete(FLOW, k, "B40", 0, D)
    complete(FLOW, k, "B42", null, D)
    expect(current(k)!.status).toBe("รายงานตัวแล้ว")
    expect(k.tokens).toEqual(["B21"])
    const top = current(k)!.name
    expect(complete(FLOW, k, "B21", null, D)).toEqual([{ type: "appoint", name: top, at: D }])
    expect([...k.tokens].sort()).toEqual(["B22", "B24", "B29"])
    finish(k)
    expect(k.status).toBe("closed")
    // every box of the channel on this route is in the history; the ends for those not listed or not reporting are not
    const passed = new Set(k.log.map((e) => e.box))
    for (const box of ["A25", "A27", "A28", "A29", "A30", "A32", "A33", "A34", "B38", "B39", "B40", "B42", "B21"]) expect(passed.has(box)).toBe(true)
    expect(passed.has("A31") || passed.has("B41") || passed.has("A07")).toBe(false)
  })

  it("drops the names of a list that was tried first, when the executive then turns to the exam", () => {
    const k = fresh()
    runTo(k, "B10")
    expect(k.cands.length).toBeGreaterThan(0)
    // every ranked name loses their right, the list is used up, and the case is back at the choice of a channel
    for (let i = 0; i < 40 && !k.tokens.includes("A05"); i += 1) {
      const box = k.tokens[0]!
      if (box === "B10") complete(FLOW, k, box, 1, D)
      else if (box === "B11") complete(FLOW, k, box, hasNext(k) ? 0 : 1, D)
      else autoStep(FLOW, k, D)
    }
    expect(k.tokens).toEqual(["A05"])
    complete(FLOW, k, "A05", null, D)
    complete(FLOW, k, "A06", 1, D)
    expect(k.tokens).toEqual(["A25"])
    expect(k.cands).toEqual([])
    expect(channelOf(k)).toBe("exam")
  })

  it("ends at A31 when nobody reaches 60% of both parts: nothing is listed, nobody is called, and the post is free again", () => {
    const k = exam()
    runTo(k, "A28")
    // the board records the set of invented marks in which nobody passes
    complete(FLOW, k, "A28", null, D, { marks: MARK_SETS[1]! })
    expect(k.cands).toHaveLength(12)
    expect(k.cands.every((c) => partsOf(c, k)!.b <= 200 && partsOf(c, k)!.c <= 100 && c.score === partsOf(c, k)!.b + partsOf(c, k)!.c)).toBe(true)
    // some reach the mark of one part, nobody that of both
    expect(k.cands.some((c) => partsOf(c, k)!.b >= 120)).toBe(true)
    expect(k.cands.some((c) => partsOf(c, k)!.c >= 60)).toBe(true)
    expect(k.cands.filter((c) => examPassed(c, k))).toHaveLength(0)
    // A29 now allows only "ไม่ผ่าน"
    expect(choiceBlocked(FLOW, k, "A29", 0)).toBe("ไม่มีผู้ผ่านเกณฑ์")
    expect(choiceBlocked(FLOW, k, "A29", 1)).toBeNull()
    expect(() => complete(FLOW, k, "A29", 0, D)).toThrow()
    expect(complete(FLOW, k, "A29", 1, D)).toEqual([])
    expect(k.status).toBe("closed")
    expect(k.outcome).toBe("A31")
    expect(k.tokens).toEqual([])
    expect(k.cands.every((c) => c.status === "ไม่ผ่านเกณฑ์" && c.rank === null)).toBe(true)
    // the boxes after the pass mark were never reached
    const passed = new Set(k.log.map((e) => e.box))
    expect(["A30", "A32", "A33", "A34", "B38", "B39"].some((box) => passed.has(box))).toBe(false)
    expect(k.log.map((e) => e.box).slice(-2)).toEqual(["A29", "A31"])
    // the progress bar stops at the exam: the stage of the list was never reached
    expect(Math.max(...k.log.map((e) => stageOf(e.box)))).toBe(2)
    expect(stageOf("A30")).toBe(3)
  })

  it("marks with the first set when box A28 recorded none, as cases marked before 13 Dec 2026 did", () => {
    const k = exam()
    runTo(k, "A28")
    complete(FLOW, k, "A28", null, D, { maker: "จ้างหน่วยงานภายนอก" })
    expect(k.cands.filter((c) => examPassed(c, k))).toHaveLength(9)
  })

  it("ends at B41 when the one called does not report: they are no longer in line for the appointment", () => {
    const k = exam()
    runTo(k, "A32")
    complete(FLOW, k, "A32", null, D)
    complete(FLOW, k, "A33", null, D)
    complete(FLOW, k, "B39", null, D)
    expect(complete(FLOW, k, "B40", 1, D)).toEqual([])
    expect(k.status).toBe("closed")
    expect(k.outcome).toBe("B41")
    expect(k.cands.find((c) => c.rank === 1)!.status).toBe("ไม่มารายงานตัว")
  })
})

// The SA team, 22 Dec 2569: a case started from channel (ก)'s page begins at stage 3, the system passing stages 1–2.
describe("a case of channel (ก) begins at stage 3", () => {
  it("passes A02–A06 with a budget and channel (ก), in their own lanes, and waits at A07", () => {
    const k = fresh()
    skipToList(FLOW, k, D, (box) => (box === "A03" ? { budget: "งบบุคลากร ปีงบประมาณ 2570" } : null))
    expect(k.tokens).toEqual(["A07"])
    expect(k.log.map((e) => `${e.box}:${e.by}:${e.choice ?? ""}`)).toEqual(["A01:auto:", "A02:hr:", "A03:hr:มี", "A05:hr:", "A06:head:(ก)"])
    expect(k.log.find((e) => e.box === "A03")!.data).toEqual({ budget: "งบบุคลากร ปีงบประมาณ 2570" })
    expect(channelOf(k)).toBe("list")
    expect(stageOf(k.tokens[0]!)).toBe(2)
    // and it runs to its end like any other
    finish(k)
    expect(k.status).toBe("closed")
  })
})
