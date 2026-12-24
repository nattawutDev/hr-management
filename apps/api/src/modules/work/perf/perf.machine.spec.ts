import type { RoleKey } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { type FormState, PerfError, type RoundState, SITTINGS, type Step, actForm, checkCompetencies, checkCriteria, criteriaOf, inputOf, newForm, openEnd, roundDates, roundStage, roundSteps, scores } from "./perf.machine"
import { DEFAULT_COMPETENCIES, DEFAULT_EXPECTED, DEFAULT_SCALE, defaultCriteria, newRound, seedRounds } from "./perf.seed"

const at = "2026-12-21"
const names = { hr: "hr", div: "div", head: "head", board: "board", emp: "emp", owner: "", cand: "", ocsc: "" } as Record<RoleKey, string>
const row = { name: "", target: "", weight: 0, progress: "", result: "", evidence: "", score: 0 }
const comp = { expected: 0, self: 0, selfNote: "", level: 0, note: "" }

function round(): RoundState {
  const { from, to } = roundDates(2570, 1)
  const r = newRound(2570, 1, defaultCriteria(from, to), null, "hr", at)
  r.units = ["u1"]
  r.done = { ...r.done, kpis: at, competencies: at, forms: at }
  return r
}
const act = (f: FormState, r: RoundState, step: Step, input: Parameters<typeof inputOf>[0] = {}) => actForm(f, r, step, SITTINGS[step].who, "x", at, inputOf(input), r.kpis)
const code = (f: () => unknown) => {
  try {
    f()
  } catch (e) {
    return e instanceof PerfError ? e.code : String(e)
  }
  return "none"
}

describe("evaluation round", () => {
  it("R1: round 1 runs 1 Oct–31 Mar, round 2 1 Apr–30 Sep of the fiscal year", () => {
    expect(roundDates(2570, 1)).toEqual({ from: "2026-10-01", to: "2027-03-31" })
    expect(roundDates(2570, 2)).toEqual({ from: "2027-04-01", to: "2027-09-30" })
  })
  it("R2: the result of work weighs 70 or more; R4: five levels, พอใช้ from 60", () => {
    const base = { agreeFrom: "2026-10-01", agreeTo: "2026-10-31", evalFrom: "2027-03-01", evalTo: "2027-04-15" }
    expect(code(() => checkCriteria(criteriaOf({ ...base, kpiShare: 60, mins: [90, 80, 70, 60] })))).toBe("share_rule")
    expect(code(() => checkCriteria(criteriaOf({ ...base, kpiShare: 70, mins: [90, 80, 70, 60] })))).toBe("none")
    expect(code(() => checkCriteria(criteriaOf({ ...base, kpiShare: 70, mins: [90, 80, 70, 55] })))).toBe("levels_rule")
    expect(code(() => checkCriteria(criteriaOf({ ...base, kpiShare: 70, mins: [90, 70, 80, 60] })))).toBe("levels_rule")
  })
  it("CMP R2: no form without a core competency", () => {
    expect(code(() => checkCompetencies(DEFAULT_COMPETENCIES.filter((c) => c.id === "c6"), DEFAULT_SCALE, DEFAULT_EXPECTED))).toBe("core_required")
    expect(code(() => checkCompetencies(DEFAULT_COMPETENCIES, DEFAULT_SCALE, DEFAULT_EXPECTED))).toBe("none")
  })
  it("the indicators and the competencies are set in either order; the forms wait for both", () => {
    const { from, to } = roundDates(2570, 1)
    const fresh = () => newRound(2570, 1, defaultCriteria(from, to), null, "hr", at)
    expect(roundSteps(fresh(), [])).toEqual(["kpis", "competencies"])
    const first = (key: "kpis" | "competencies") => {
      const r = fresh()
      r.done[key] = at
      return r
    }
    expect(roundSteps(first("competencies"), [])).toEqual(["kpis"])
    expect(roundSteps(first("kpis"), [])).toEqual(["competencies"])
    const both = first("competencies")
    both.done.kpis = at
    expect(roundSteps(both, [])).toEqual(["forms"])
    both.done.forms = at
    expect(roundSteps(both, [])).toEqual([])
  })
  it("scores: Σ score × weight ÷ 5, competencies against the level expected, 70:30, levels by their lowest score", () => {
    const s = scores({ rows: [{ score: 4, weight: 50 }, { score: 5, weight: 50 }] as FormState["rows"], comps: [{ level: 2, expected: 2 }, { level: 1, expected: 2 }] as FormState["comps"] }, defaultCriteria("2026-10-01", "2027-03-31"))
    expect(s).toEqual({ kpiPct: 90, cmpPct: 75, total: 85.5, level: "ดีมาก" })
  })
})

describe("a library carried into the next round", () => {
  it("an indicator worked the whole round is worked the whole of the next; every period stays inside it", () => {
    const base = round()
    const { from, to } = roundDates(2570, 2)
    const next = newRound(2570, 2, defaultCriteria(from, to), base, "hr", at)
    expect(next.kpis.map((k) => k.name)).toEqual(base.kpis.map((k) => k.name))
    base.kpis.forEach((k, i) => {
      const c = next.kpis[i]!
      if (k.from === base.from && k.to === base.to) expect([c.from, c.to]).toEqual([from, to])
      expect(from <= c.from && c.from <= c.to && c.to <= to).toBe(true)
    })
    expect(next.done).toEqual({ criteria: at })
  })
})

describe("one person's form", () => {
  it("walks from KPI-04 to KPI-16, the round's own steps follow once every form is through", () => {
    const r = round()
    let f = newForm("PR2570-1", r, { unit: "u1", postLevel: "ชำนาญงาน" }, at)
    expect(f.active).toEqual(["KPI-04"])
    expect(roundSteps(r, [f])).toEqual([])
    f = act(f, r, "assign", { kpiIds: ["k1", "k3"] })
    expect(f.active.sort()).toEqual(["CMP-04", "KPI-05"])
    // R3: the weights add up to 100
    expect(code(() => act(f, r, "agree", { rows: [{ ...row, name: "a", target: "1", weight: 50 }, { ...row, name: "b", target: "2", weight: 40 }], choice: "ถูกต้อง" }))).toBe("weight_rule")
    f = act(f, r, "agree", { rows: [{ ...row, name: "a", target: "1", weight: 60 }, { ...row, name: "b", target: "2", weight: 40 }], choice: "ถูกต้อง" })
    expect(f.active).toEqual(["KPI-05-D"])
    expect(code(() => act(f, r, "approve", { choice: "ไม่เห็นชอบ" }))).toBe("reason_required")
    f = act(f, r, "approve", { choice: "ไม่เห็นชอบ", note: "เป้าหมายต่ำไป" })
    expect(f.active).toEqual(["KPI-05"])
    f = act(f, r, "agree", { rows: [{ ...row, name: "a", target: "2", weight: 60 }, { ...row, name: "b", target: "3", weight: 40 }] })
    f = act(f, r, "approve", { choice: "เห็นชอบ" })
    expect(f.active).toEqual(["KPI-07"])
    f = act(f, r, "progress", { rows: [{ ...row, progress: "ครึ่งทาง" }, { ...row }] })
    f = act(f, r, "follow", { choice: "ไม่เปลี่ยน" })
    // waits for KPI-09
    expect(f.active).toEqual([])
    expect(f.waitEnd).toBe(true)
    r.closingOpen = true
    f = openEnd(f, true, at)
    expect(f.active.sort()).toEqual(["CMP-06", "KPI-10"])
    f = act(f, r, "report", { rows: [{ ...row, result: "ได้" }, { ...row, result: "ได้" }], comps: f.comps.map(() => ({ ...comp, self: 3 })) })
    expect(f.active.sort()).toEqual(["CMP-07", "KPI-11"])
    // CMP R3: below the level expected, the behaviour seen is recorded
    const low = f.comps.map(() => ({ ...comp, level: 1 }))
    expect(code(() => act(f, r, "evaluate", { rows: [{ ...row, score: 5 }, { ...row, score: 4 }], comps: low, idp: "อบรม" }))).toBe("behaviour_required")
    f = act(f, r, "evaluate", { rows: [{ ...row, score: 5 }, { ...row, score: 4 }], comps: f.comps.map(() => ({ ...comp, level: 2 })), idp: "อบรม" })
    // KPI-12: 92 × 0.7 + 100 × 0.3
    expect(f.total).toBe(94.4)
    expect(f.level).toBe("ดีเด่น")
    expect(f.active).toEqual(["KPI-13"])
    f = act(f, r, "notify")
    // R5: not signed → a witness first
    f = act(f, r, "ack", { choice: "ไม่ลงชื่อ", review: "ขอทบทวน" })
    expect(f.active).toEqual(["KPI-15"])
    expect(code(() => act(f, r, "witness"))).toBe("witness_required")
    f = act(f, r, "witness", { witness: "นาย ก" })
    expect(code(() => act(f, r, "confirm"))).toBe("reason_required")
    f = act(f, r, "confirm", { note: "คงผลเดิม" })
    expect(f.status).toBe("done")
    expect(roundStage(r, [f])).toBe("screening")
    expect(roundSteps(r, [f])).toEqual(["screen"])
  })
  it("a wrong role is refused, and the competency check goes to สบค. when it is wrong", () => {
    const r = round()
    let f = newForm("PR2570-1", r, { unit: "u1", postLevel: "ชำนาญงาน" }, at)
    expect(code(() => actForm(f, r, "assign", "emp", "x", at, inputOf({ kpiIds: ["k1"] }), r.kpis))).toBe("not_your_turn")
    f = act(f, r, "assign", { kpiIds: ["k1"] })
    f = act(f, r, "agree", { rows: [{ ...row, name: "a", target: "1", weight: 100 }], choice: "ไม่ถูกต้อง", comment: "ระดับสูงไป" })
    expect(f.active.sort()).toEqual(["CMP-05", "KPI-05-D"])
    f = act(f, r, "fixcmp", { comps: f.comps.map(() => ({ ...comp, expected: 1 })) })
    expect(f.active.sort()).toEqual(["CMP-04", "KPI-05-D"])
    expect(f.comps.every((c) => c.expected === 1)).toBe(true)
  })
})

describe("the demo's rounds", () => {
  it("round 2/2569 waits for the committee; round 1/2570 has a step waiting on the evaluator, the person and สบค.", () => {
    const people = ["p05", "p06", "p07", "p08"].map((id, i) => ({ id, unit: "u1", postLevel: i % 2 ? "ปฏิบัติงาน" : "ชำนาญงาน" }))
    const [old, now] = seedRounds(people, "u1", names, "p05")
    expect(roundSteps(old!.round, old!.forms.map((x) => x.form))).toEqual(["screen"])
    expect(old!.forms.map((x) => x.form.level).sort()).toEqual(["ดีมาก", "ดีมาก", "ดีเด่น", "พอใช้"].sort())
    const waits = now!.forms.flatMap((x) => x.form.active)
    expect(now!.forms[0]!.personId).toBe("p05")
    expect(now!.forms[0]!.form.active.sort()).toEqual(["CMP-04", "KPI-05"])
    expect(waits).toEqual(expect.arrayContaining(["KPI-04", "KPI-05-D", "CMP-05", "KPI-08"]))
  })
})
