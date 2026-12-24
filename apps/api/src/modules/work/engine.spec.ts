import { describe, expect, it } from "vitest"
import { act, box, choicesFor, choicesOf, decidedWith, graphOf, isPerson, reach, start, usualFor, who } from "./engine"
import { ACCUSATIONS, SUBJECT } from "./accusations"
import { SYSTEMS } from "./systems"

// Every kind of work of the thirteen systems walks to its end by the usual choices, and every box it can reach has a role.
describe("work engine", () => {
  for (const sys of Object.values(SYSTEMS)) {
    const g = graphOf(sys)
    // the side menu's third level (the SA's sheet "Side Bar"): a box that belongs to no part, or to two, would hide work
    const byBox = (sys.parts ?? []).filter((p) => p.at)
    if (byBox.length)
      it(`${sys.key}: every box is in exactly one part of the menu`, () => {
        for (const id of g.order) expect([id, byBox.filter((p) => p.at!(id)).length]).toEqual([id, 1])
      })
    it(`${sys.key}: every lane has a role`, () => {
      for (const id of g.order) expect(() => who(g, id)).not.toThrow()
    })
    it(`${sys.key}: every part starts kinds the system has, and every usual choice names a real label`, () => {
      for (const p of sys.parts ?? []) for (const k of p.starts) expect(sys.kinds.map((x) => x.key)).toContain(k)
      for (const [id, label] of Object.entries(sys.usual ?? {})) if (g.boxes.has(id) && choicesOf(g, id).length) expect(choicesOf(g, id), id).toContain(label)
      // a kind's own way names a choice of a box it can reach
      for (const kind of sys.kinds) for (const [id, label] of Object.entries(kind.way ?? {})) {
        expect(reach(g, kind.entry).has(id), `${kind.key}: ${id}`).toBe(true)
        expect(choicesOf(g, id), `${kind.key}: ${id}`).toContain(label)
      }
    })
    for (const kind of sys.kinds) {
      it(`${sys.key}/${kind.key}: walks to its end`, () => {
        const starter = kind.starts[0]!
        // a start that is the starter's own step answers the decision taken with it, as its form does
        const first = isPerson(who(g, kind.entry)) ? decidedWith(g, kind.entry) : null
        let s = start(g, kind, starter, "2026-12-21", { values: {}, checks: {}, choice: first ? usualFor(g, kind, first) : undefined })
        let n = 0
        while (s.status === "open" && n++ < 300) {
          const b = s.active[0]!
          const r = who(g, b)
          if (!isPerson(r)) throw new Error(`active box ${b} is not a person's`)
          const d = decidedWith(g, b)
          s = act(g, s, r, "2026-12-21", { box: b, choice: d ? usualFor(g, kind, d) : undefined }, kind)
        }
        expect(s.status, `${kind.key} stuck at ${s.active.join(",")} after ${n}`).toBe("done")
      })
      it(`${sys.key}/${kind.key}: choices are labelled`, () => {
        for (const id of reach(g, kind.entry)) for (const c of choicesOf(g, id)) expect(c, `${id} in ${box(g, id).flow}`).not.toBe("")
      })
      if (kind.way)
        it(`${sys.key}/${kind.key}: is offered its own way only, and refuses another`, () => {
          const [id, way] = Object.entries(kind.way!)[0]!
          expect(choicesFor(g, kind, id)).toEqual([way])
          const other = choicesOf(g, id).find((c) => c !== way)!
          const starter = kind.starts[0]!
          const first = isPerson(who(g, kind.entry)) ? decidedWith(g, kind.entry) : null
          const s0 = { active: [kind.entry], status: "open" as const, log: [], values: {} }
          // the kind's way is taken at the start, or at the first step that asks for it
          if (first === id) expect(() => act(g, s0, starter, "2026-12-21", { box: kind.entry, choice: other }, kind)).toThrow()
          else expect(choicesFor(g, undefined, id)).toContain(other)
        })
    }
  }
})

// การดำเนินการทางวินัย, asked of on 22 Dec 2026 ("เดินงานถูกต้องตาม flow หรือไม่"): what its dashed links bring, and the steps
// an officer may record for the accused.
describe("a disciplinary case", () => {
  const g = graphOf(SYSTEMS.discipline)
  const day = "2026-12-22"
  const at = (...active: string[]) => ({ active, status: "open" as const, log: [], values: {} })
  it("signing the appointment also asks the head about measures during the inquiry, which end nothing", () => {
    const s = act(g, at("B05"), "head", day, { box: "B05" })
    expect(s.active).toEqual(["B07", "B08", "B06"])
    const last = act(g, { ...at("B06"), ended: "C13" }, "head", day, { box: "B06", choice: "ไม่มีเหตุต้องสั่ง" })
    expect([last.status, last.ended]).toEqual(["done", "C13"])
  })
  it("telling the order writes the register and passes the result to the other systems", () => {
    const s = act(g, at("C02"), "hr", day, { box: "C02" })
    expect(s.active).toEqual(["C03", "C07"])
    expect(s.log.filter((l) => l.auto).map((l) => l.box)).toEqual(["C04", "C05", "C06"])
  })
  it("every step of the accused may be recorded by the officer who told them, and by no other role", () => {
    for (const id of g.order.filter((x) => who(g, x) === "emp")) {
      const by = SYSTEMS.discipline.records![id]!.by
      expect(act(g, at(id), by, day, { box: id }).log[0]).toMatchObject({ box: id, by })
      for (const other of ["hr", "div", "head", "board", "ocsc"] as const) if (other !== by) expect(() => act(g, at(id), other, day, { box: id }), `${id} by ${other}`).toThrow()
    }
  })
  it("keeps the subject picked as it starts, whichever role starts it, and no later step names a field so", () => {
    const kind = SYSTEMS.discipline.kinds[0]!
    expect(kind.about!.key).toBe(SUBJECT)
    for (const by of kind.starts) expect(start(g, kind, by, day, { values: { [SUBJECT]: ACCUSATIONS[3]!.name } }).values[SUBJECT], by).toBe(ACCUSATIONS[3]!.name)
    // a value of the same name asked further on would write over it
    for (const sc of g.screens.values()) for (const f of sc.fields) expect(f).not.toContain(SUBJECT)
  })
  it("no two steps in a row carry the same headline", () => {
    const names = Object.values(SYSTEMS.discipline.titles!)
    expect(new Set(names).size).toBe(names.length)
  })
})
