import { describe, expect, it } from "vitest"
import { act, box, choicesOf, decidedWith, graphOf, isPerson, reach, start, usualOf, who } from "./engine"
import { SYSTEMS } from "./systems"

// Every kind of work of the seven systems walks to its end by the usual choices, and every box it can reach has a role.
describe("work engine", () => {
  for (const sys of Object.values(SYSTEMS)) {
    const g = graphOf(sys)
    it(`${sys.key}: every lane has a role`, () => {
      for (const id of g.order) expect(() => who(g, id)).not.toThrow()
    })
    for (const kind of sys.kinds) {
      it(`${sys.key}/${kind.key}: walks to its end`, () => {
        const starter = kind.starts[0]!
        let s = start(g, kind, starter, "2026-12-21", { values: {}, checks: {} })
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
