import { describe, expect, it } from "vitest"
import { graphOf, start } from "./engine"
import { SYSTEMS } from "./systems"
import { fits } from "./work.service"

// Work stored under an earlier draft of a flow is read by nothing once the SA redraws it (22 Dec 2026, M9A 1.0.0 → 1.2.0
// and M10A 1.1.0 → 1.2.0-DRAFT-v5): its system is seeded again on start instead of failing on a box it no longer has.
describe("work of an earlier draft", () => {
  const row = (system: string, kind: string, data: unknown) => ({ system, kind, data })
  const log = (box: string, by: string, auto = false) => ({ box, by, at: "2026-12-22", ...(auto ? { auto } : {}) })

  it("a request of M10A 1.1.0, begun at T01, does not fit", () => {
    expect(fits(row("relocate", "request", { active: ["T02"], status: "open", values: {}, log: [log("T01", "emp")] }))).toBe(false)
  })
  it("a kind the system no longer has does not fit", () => {
    expect(fits(row("relocate", "outgoing", { active: ["T08"], status: "open", values: {}, log: [log("T07", "hr")] }))).toBe(false)
    expect(fits(row("workforce", "structure", { active: ["W02"], status: "open", values: {}, log: [log("W01", "hr")] }))).toBe(false)
  })
  it("a plan of M9A 1.0.0 waiting at W10, now the closing box, does not fit; nor a step taken by a role the box is no longer", () => {
    expect(fits(row("workforce", "plan", { active: ["W10"], status: "open", values: {}, log: [log("W07", "hr"), log("W08", "hr"), log("W09", "hr")] }))).toBe(false)
    // W07 is the executive's decision now; in 1.0.0 it was สบค.'s analysis
    expect(fits(row("workforce", "plan", { active: ["W08"], status: "open", values: {}, log: [log("W07", "hr")] }))).toBe(false)
  })
  it("a transfer in of M10A 1.1.0, begun at T04 with the other agency's consent passed by itself (T05), does not fit", () => {
    const s = { active: ["T12"], status: "open", values: {}, log: [log("T04", "hr"), log("T05", "out", true), log("T06", "hr")] }
    expect(fits(row("relocate", "incoming", s))).toBe(false)
    // begun at its entry as it is now, but with T05 still passed by itself: T05 is สบค.'s letter now
    expect(fits(row("relocate", "incoming", { ...s, log: [log("T01B", "hr"), log("T02", "hr"), log("T03", "hr"), log("T04", "hr"), log("T05", "out", true), log("T06", "hr")] }))).toBe(false)
  })
  it("work started by the flows as they stand fits", () => {
    for (const sys of Object.values(SYSTEMS)) {
      const g = graphOf(sys)
      for (const kind of sys.kinds) {
        const s = start(g, kind, kind.starts[0]!, "2026-12-22")
        expect(fits(row(sys.key, kind.key, { ...s, v: 1 })), `${sys.key}/${kind.key}`).toBe(true)
      }
    }
  })
})
