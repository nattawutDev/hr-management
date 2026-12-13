import { describe, expect, it } from "vitest"
import { PF, SETUP_LANE, SETUP_TASKS, actSetup, newSetup, setupLine } from "./profile-setup"

const D = "2026-12-13"

describe("the profile after an e-record is complete (M1A-PF)", () => {
  it("reads all twelve boxes from the SA's file", () => {
    expect(PF.source).toContain("MOF-HR-BPF-M1A-PF")
    expect(PF.boxes).toEqual(["P01", "P02", "P03", "P04", "P05", "P06", "P07", "P08", "P09", "P10", "P11", "P12"])
    expect(PF.text("P09")).toContain("ถูกต้อง?")
    expect(PF.text("P10")).toContain("Active")
  })

  it("has a task for the two boxes that wait, and a plain line of history for every box", () => {
    expect(Object.keys(SETUP_TASKS)).toEqual(["P09", "P10"])
    expect(SETUP_LANE).toEqual({ P09: "cand", P10: "hr" })
    for (const b of PF.boxes) expect(setupLine({ step: b, note: null }).title).not.toBe(PF.text(b))
  })

  it("makes a new profile ready: P01–P04, P06–P08 are passed, the owner confirms (P09), the registrar opens it (P10 → P11)", () => {
    const s = newSetup(D, false)
    expect(s.step).toBe("P09")
    expect(s.log.map((e) => e.step)).toEqual(["P01", "P02", "P03", "P04", "P06", "P07", "P08"])
    expect(setupLine(s.log[2]!).title).toContain("ยังไม่มีโปรไฟล์")
    expect(() => actSetup(s, "P10", 0, D)).toThrow("step_not_waiting")
    expect(actSetup(s, "P09", 0, D)).toBeNull()
    expect(s.step).toBe("P10")
    expect(() => actSetup(s, "P10", 1, D)).toThrow("choice_required")
    expect(actSetup(s, "P10", 0, D)).toBeNull()
    expect(s.step).toBeNull()
    expect(s.activeAt).toBe(D)
    expect(s.log.map((e) => e.step).slice(-4)).toEqual(["P08", "P09", "P10", "P11"])
  })

  it("joins the profile a returning person already has (P03 มี → P05)", () => {
    const s = newSetup(D, true)
    expect(s.log.map((e) => e.step)).toEqual(["P01", "P02", "P03", "P05", "P06", "P07", "P08"])
    expect(setupLine(s.log[2]!).title).toContain("พบโปรไฟล์เดิม")
  })

  it("sends the owner to ask for a change when the data is not right (P09 → P12), and waits for them to confirm afterwards", () => {
    const s = newSetup(D, false)
    expect(actSetup(s, "P09", 1, D)).toBe("edit")
    expect(s.step).toBe("P09")
    expect(s.log.map((e) => e.step).slice(-2)).toEqual(["P09", "P12"])
    expect(setupLine(s.log.at(-2)!).title).toContain("ไม่ถูกต้อง")
    expect(actSetup(s, "P09", 0, D)).toBeNull()
    expect(s.step).toBe("P10")
  })
})
