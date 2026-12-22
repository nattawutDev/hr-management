import { describe, expect, it } from "vitest"
import { countDay, otPlanOf, otTotals, spanOf } from "./ot"

const t = (h: number, m = 0) => h * 60 + m

/**
 * The counting of M4.3C (C03–C09) against the examples of the questions and answers the SA attached to the flow
 * (เอกสารอ้างอิง of ค่าล่วงเวลา) and the rules table of the flow itself.
 */
describe("ค่าล่วงเวลา: counting the hours and the money", () => {
  it("a working day of 16.30–19.15 is 2 hours 45 minutes, paid as 2 hours: 100 baht (ข้อ 8.2)", () => {
    expect(countDay("workday", [{ from: t(16, 30), to: t(19, 30) }], { in: t(8, 10), out: t(19, 15) })).toEqual({ minutes: 165, hours: 2, paid: 2, pay: 100 })
  })

  it("two spans of a working day are added before the limit: 06.00–08.30 and 16.30–18.30 is 4 hours, 200 baht (ข้อ 7.4)", () => {
    const spans = [{ from: t(6), to: t(8, 30) }, { from: t(16, 30), to: t(18, 30) }]
    expect(countDay("workday", spans, { in: t(6), out: t(18, 30) })).toEqual({ minutes: 270, hours: 4, paid: 4, pay: 200 })
  })

  it("a holiday from 08.30 to 16.30 loses the lunch hour: 7 hours at 60 baht", () => {
    expect(countDay("holiday", [{ from: t(8, 30), to: t(16, 30) }], { in: t(8, 30), out: t(16, 30) })).toEqual({ minutes: 420, hours: 7, paid: 7, pay: 420 })
  })

  it("only the approved span that the stamps cover counts: coming early or staying late adds nothing", () => {
    expect(countDay("workday", [{ from: t(16, 30), to: t(18, 30) }], { in: t(7, 40), out: t(20) }).pay).toBe(100)
    expect(countDay("workday", [{ from: t(16, 30), to: t(18, 30) }], { in: t(7, 40), out: t(17, 10) }).paid).toBe(0)
  })

  it("a working day stops at 4 hours, a holiday at 7, an urgent task of ข้อ 7.3 at 7 an occasion", () => {
    expect(countDay("workday", [{ from: t(16, 30), to: t(21, 30) }], { in: t(8), out: t(21, 40) })).toEqual({ minutes: 300, hours: 5, paid: 4, pay: 200 })
    expect(countDay("holiday", [{ from: t(7), to: t(18) }], { in: t(7), out: t(18) }).paid).toBe(7)
    expect(countDay("urgent", [{ from: t(16, 30), to: t(23, 30) }, { from: t(5), to: t(8, 30) }], { in: t(5), out: t(23, 30) }).paid).toBe(7 + 3)
  })

  it("no stamp out, nothing to count", () => {
    expect(countDay("workday", [{ from: t(16, 30), to: t(19, 30) }], { in: t(8), out: null }).pay).toBe(0)
  })

  it("reads a span of time as the forms write it", () => {
    expect(spanOf("16.30–19.30 น.")).toEqual({ from: t(16, 30), to: t(19, 30) })
    expect(spanOf("16:30 - 20:00")).toEqual({ from: t(16, 30), to: t(20) })
    expect(spanOf("เย็นนี้")).toBeNull()
  })
})

describe("ค่าล่วงเวลา: the invented months", () => {
  it("the demo's person has a day cut short of the hour, a Saturday, a day over the limit and one approved ahead", () => {
    const lines = otPlanOf("p05", "2026-12", "2026-12-22")
    expect(lines.map((l) => l.state)).toEqual(["paid", "paid", "paid", "paid", "ahead"])
    expect(lines.some((l) => l.type === "holiday" && l.paid === 6)).toBe(true)
    expect(lines.some((l) => l.type === "workday" && l.hours === 5 && l.paid === 4)).toBe(true)
    const sum = otTotals(lines)
    expect(sum.pay).toBe(sum.workday * 50 + sum.holiday * 60 + sum.urgent * 60)
  })

  it("is the same on every call, and a cut entry pays nothing", () => {
    for (const id of Array.from({ length: 120 }, (_, i) => `p${i + 10}`)) {
      const lines = otPlanOf(id, "2026-11", "2026-12-22")
      expect(lines).toEqual(otPlanOf(id, "2026-11", "2026-12-22"))
      for (const l of lines) if (l.state !== "paid") expect(l.pay).toBe(0)
    }
  })
})
