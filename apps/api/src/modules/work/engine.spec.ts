import { describe, expect, it } from "vitest"
import { act, box, choicesOf, decidedWith, graphOf, isPerson, reach, start, usualOf, who } from "./engine"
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
    })
    for (const kind of sys.kinds) {
      it(`${sys.key}/${kind.key}: walks to its end`, () => {
        const starter = kind.starts[0]!
        // a start that is the starter's own step answers the decision taken with it, as its form does
        const first = isPerson(who(g, kind.entry)) ? decidedWith(g, kind.entry) : null
        let s = start(g, kind, starter, "2026-12-21", { values: {}, checks: {}, choice: first ? usualOf(g, first) : undefined })
        let n = 0
        while (s.status === "open" && n++ < 300) {
          const b = s.active[0]!
          const r = who(g, b)
          if (!isPerson(r)) throw new Error(`active box ${b} is not a person's`)
          const d = decidedWith(g, b)
          s = act(g, s, r, "2026-12-21", { box: b, choice: d ? usualOf(g, d) : undefined })
        }
        expect(s.status, `${kind.key} stuck at ${s.active.join(",")} after ${n}`).toBe("done")
      })
      it(`${sys.key}/${kind.key}: choices are labelled`, () => {
        for (const id of reach(g, kind.entry)) for (const c of choicesOf(g, id)) expect(c, `${id} in ${box(g, id).flow}`).not.toBe("")
      })
    }
  }
})
