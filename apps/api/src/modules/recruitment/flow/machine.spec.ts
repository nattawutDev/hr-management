import { describe, expect, it } from "vitest"
import { FLOW } from "./flow"
import { type CaseState, autoStep, choiceBlocked, complete, hasNext, newCase, settle } from "./machine"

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
  it("holds the 61 boxes A01–A24 and B01–B37, and only A06 leads outside the POC", () => {
    expect(FLOW.steps).toHaveLength(61)
    const outside = FLOW.steps.flatMap((s) => [...s.main, ...s.side].filter((l) => !FLOW.byId.has(l.to)).map((l) => `${s.id}->${l.to}`))
    expect(outside).toEqual(["A06->A25", "A06->A35", "A06->A37"])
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
    expect(k).toMatchObject({ tokens: ["A07"], listIdx: 1 })
    runTo(k, "A14")
    complete(FLOW, k, "A14", 1, D)
    expect(choiceBlocked(FLOW, k, "A15", 0)).toBe("ไม่มีบัญชีอื่นแล้ว")
    complete(FLOW, k, "A15", 1, D)
    expect(k.tokens).toEqual(["A05"])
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
