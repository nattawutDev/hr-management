import { describe, expect, it } from "vitest"
import { leaveDays, leaveProblem, periodOf } from "@mofhr/contracts"
import { HOLIDAYS } from "../boards/board.data"
import { act, choicesOf, graphOf, start } from "../engine"
import { SYSTEMS } from "../systems"
import { plain, said } from "../work.service"
import { ALLOWED_AT, L, askedFor, leaveAsked, leaveChecks, leaveInput, leaveOrder, leaveSample, leaveStep, leaveTitle, lengthOf, rulesOf, yearOf } from "./leave"

const g = graphOf(SYSTEMS.leave)
const ME = { id: "p05", startedAt: "2004-04-01" }
const DAY = "2026-12-24"
const ask = (type: string, days: string, more: Record<string, string> = {}) => ({ [L.type]: type, [L.days]: days, [L.why]: "ทดสอบ", ...more })
const kindOf = (k: string) => SYSTEMS.leave.kinds.find((x) => x.key === k)!

describe("the leave forms stand on the flow's own fields", () => {
  it("every name a value is kept under is a field the flow's screens list", () => {
    const listed = new Set([...g.screens.values()].flatMap((s) => s.fields.map(plain)))
    expect(Object.values(L).filter((k) => !listed.has(k))).toEqual([])
  })

  it("each kind the person starts asks its own questions, and none of another type's", () => {
    for (const k of SYSTEMS.leave.kinds.filter((x) => x.starts[0] === "emp" && x.key !== "cancel")) {
      const s = leaveStep(k.key, k.entry, ME, {}, DAY)
      expect(s, k.key).toBeDefined()
      expect(new Set(s!.fields.map((f) => f.key)).size, k.key).toBe(s!.fields.length)
      if (k.key !== "maternity") expect(s!.fields.some((f) => f.key === L.maternity), k.key).toBe(false)
      if (k.key !== "paternity") expect(s!.fields.some((f) => f.key === L.born), k.key).toBe(false)
    }
  })

  it("answers the system's checks with the flow's own words", () => {
    expect(choicesOf(g, "A03")).toContain(leaveChecks("sick", ask("ลาป่วย", "2026-12-21/2026-12-23"), ME, DAY).A03)
    expect(choicesOf(g, "A03")).toContain(leaveChecks("sick", ask("ลาป่วย", "2026-12-21"), ME, DAY).A03)
    for (const born of ["2026-12-20", "2026-10-01"]) expect(choicesOf(g, "B14")).toContain(leaveChecks("paternity", { [L.born]: born, [L.paternity]: "2026-12-24/2026-12-28" }, ME, DAY).B14)
  })
})

describe("counting the days", () => {
  it("steps over weekends and public holidays where the rule counts working days", () => {
    // Mon 28 – Wed 30 Dec, then 31 Dec and 1 Jan are holidays, 2–3 Jan a weekend, Mon 4 Jan
    expect(leaveDays("2026-12-28", "2027-01-04", "work", HOLIDAYS)).toEqual({ days: 4, weekend: 2, holidays: ["วันสิ้นปี", "วันขึ้นปีใหม่"] })
    expect(leaveDays("2026-12-28", "2027-01-04", "all", HOLIDAYS).days).toBe(8)
    expect(leaveDays("2026-12-26", "2026-12-27", "work", HOLIDAYS).days).toBe(0)
  })

  it("reads a period, one day, or neither", () => {
    expect(periodOf("2026-12-28/2026-12-30")).toEqual({ from: "2026-12-28", to: "2026-12-30" })
    expect(periodOf("2026-12-28")).toEqual({ from: "2026-12-28", to: "2026-12-28" })
    expect(periodOf("ทดสอบ")).toBeNull()
    expect(periodOf(undefined)).toBeNull()
  })

  it("counts half a day only for a leave of one working day", () => {
    const half = { [L.half]: "ครึ่งวันเช้า" }
    expect(askedFor("sick", ask("ลาป่วย", "2026-12-23", half), ME, DAY)).toMatchObject({ days: 0.5, half: "ครึ่งวันเช้า" })
    expect(askedFor("sick", ask("ลาป่วย", "2026-12-22/2026-12-23", half), ME, DAY)).toMatchObject({ days: 2, half: null })
  })

  it("says how long a leave is as its form writes it", () => {
    expect(lengthOf("2026-12-24", "2027-03-23", 90)).toBe("90 วัน")
    expect(lengthOf("2027-01-04", "2029-01-03", 731)).toBe("2 ปี")
    expect(lengthOf("2027-01-04", "2027-07-03", 181)).toBe("6 เดือน")
  })

  it("shows recorded days in the Buddhist era", () => {
    expect(said("2026-12-24")).toBe("24 ธ.ค. 2569")
    expect(said("2026-12-28/2027-01-04")).toBe("28 ธ.ค. 2569 – 4 ม.ค. 2570")
    expect(said("2026-12-28/2026-12-28")).toBe("28 ธ.ค. 2569")
    expect(said("ลาป่วย")).toBe("ลาป่วย")
  })
})

describe("what a leave is held to", () => {
  const send = (v: Record<string, string>) => leaveInput("sick", "A02", v, ME, DAY)
  const vacation = rulesOf("sick", ME, DAY).find((r) => r.type === "ลาพักผ่อน")!

  it("records the days and what is left, worked out here and not taken from what was sent", () => {
    const v = send(ask("ลาพักผ่อน", "2026-12-28/2026-12-30", { [L.count]: "99", [L.left]: "999" }))
    expect(v[L.count]).toBe("3 วันทำการ")
    expect(v[L.left]).toBe(`ลาพักผ่อนเหลือ ${vacation.most! - vacation.used! - 3} จาก ${vacation.most} วันทำการ`)
    expect(yearOf(ME, DAY).total).toBe(vacation.most)
  })

  it("refuses no days, an end before the start, a holiday, and vacation gone by or past the year's right", () => {
    expect(() => send({ [L.type]: "ลาป่วย" })).toThrow("เลือกวันเริ่มลา")
    expect(() => send(ask("ลาป่วย", "2026-12-23/2026-12-21"))).toThrow("วันสิ้นสุดต้องไม่มาก่อน")
    expect(() => send(ask("ลาป่วย", "2026-12-26/2026-12-27"))).toThrow("เป็นวันหยุดทั้งหมด")
    expect(() => send(ask("ลาพักผ่อน", "2026-12-21"))).toThrow("ต้องได้รับอนุญาตก่อน")
    expect(() => send(ask("ลาพักผ่อน", "2027-01-04/2027-03-31"))).toThrow(/ลาพักผ่อนเหลือ \d+ วันทำการ/)
  })

  it("asks why someone left for a personal matter before being allowed to, and no one else", () => {
    expect(() => send(ask("ลากิจส่วนตัว", "2026-12-22"))).toThrow("เหตุจำเป็น")
    expect(send(ask("ลากิจส่วนตัว", "2026-12-22", { [L.urgent]: "บิดาเข้าโรงพยาบาลกะทันหัน" }))[L.count]).toBe("1 วันทำการ")
    expect(send(ask("ลากิจส่วนตัว", "2026-12-28"))[L.count]).toBe("1 วันทำการ")
    expect(send(ask("ลาป่วย", "2026-12-22"))[L.count]).toBe("1 วันทำการ")
  })

  it("lets sick leave pass the days with pay, and says none are left", () => {
    expect(send(ask("ลาป่วย", "2026-12-24/2027-06-30"))[L.left]).toContain("เหลือ 0 จาก 60")
  })

  it("holds the other kinds to their own limits, and records the type the form does not ask", () => {
    expect(() => leaveInput("maternity", "B05", { [L.maternity]: "2027-01-04/2027-04-30" }, ME, DAY)).toThrow("ไม่เกิน 90 วัน")
    expect(leaveInput("maternity", "B05", { [L.maternity]: "2027-01-04/2027-04-03" }, ME, DAY)[L.typeB]).toBe("ลาคลอดบุตร")
    expect(() => leaveInput("paternity", "B12", { [L.paternity]: "2027-01-04/2027-02-04", [L.born]: "2027-01-01" }, ME, DAY)).toThrow("ไม่เกิน 15 วันทำการ")
    expect(leaveChecks("paternity", { [L.paternity]: "2027-03-01/2027-03-05", [L.born]: "2027-01-04" }, ME, DAY).B14).toBe("ไม่")
  })

  it("says the same as the form does while the days are picked", () => {
    expect(leaveProblem(vacation, "2026-12-28", "2026-12-30", 3, DAY)).toBeNull()
    expect(leaveProblem(vacation, "", "", 0, DAY)).toContain("เลือกวันเริ่มลา")
  })
})

describe("the flow after the form", () => {
  const begin = (v: Record<string, string>) => {
    const values = leaveInput("sick", "A02", v, ME, DAY)
    return start(g, kindOf("sick"), "emp", DAY, { values, checks: leaveChecks("sick", values, ME, DAY) })
  }

  it("a sick leave of three days waits for its certificate, a shorter one goes to the superior", () => {
    const long = begin(ask("ลาป่วย", "2026-12-21/2026-12-23"))
    expect(long.active).toEqual(["A04"])
    expect(act(g, long, "emp", DAY, { box: "A04", values: { [L.proof]: "ใบรับรองแพทย์.pdf" } }, kindOf("sick")).active).toEqual(["A06"])
    expect(begin(ask("ลาป่วย", "2026-12-21/2026-12-22")).active).toEqual(["A06"])
    expect(begin(ask("ลาพักผ่อน", "2026-12-28/2026-12-30")).active).toEqual(["A06"])
  })

  it("asks for one thing at the steps that share the form's page", () => {
    expect(leaveStep("sick", "A04", ME, {}, DAY)!.fields.map((f) => f.key)).toEqual([L.proof])
    expect(leaveStep("ordain", "C07", ME, {}, DAY)!.fields.map((f) => f.key)).toEqual([L.soon])
    expect(leaveStep("sick", "A06", ME, {}, DAY)).toBeUndefined()
  })

  it("reads the type first, then the days", () => {
    expect([L.contact, L.left, L.days, L.why, L.type].toSorted(leaveOrder)).toEqual([L.type, L.days, L.left, L.why, L.contact])
  })
})

describe("a request as the lists tell it", () => {
  it("is named by the leave picked, with its days, and is allowed once its box is passed", () => {
    const values = leaveInput("sick", "A02", ask("ลาพักผ่อน", "2026-12-28/2027-01-04"), ME, DAY)
    expect(leaveAsked("sick", values, DAY, ["A02", "A05", "A06"])).toEqual({ name: "ลาพักผ่อน", from: "2026-12-28", to: "2027-01-04", days: "4 วันทำการ", allowed: false })
    expect(leaveAsked("sick", values, DAY, ["A02", "A05", "A06", "A08"]).allowed).toBe(true)
    expect(leaveAsked("cancel", {}, DAY, [])).toEqual({ allowed: false })
    expect(leaveTitle("sick")).toBe("ใบลา")
    for (const b of Object.values(ALLOWED_AT)) expect(g.boxes.has(b), b).toBe(true)
  })

  it("the seeded requests are ones the form itself would send, on any day of a year", () => {
    const kinds = SYSTEMS.leave.kinds.filter((k) => !["cancel", "recall"].includes(k.key))
    for (let i = 0; i < 366; i += 5) {
      const day = new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10)
      for (const k of kinds) {
        const s = leaveSample(k.key, k.entry, ME, day)
        expect(s, `${k.key} ${day}`).not.toBeNull()
        const form = leaveStep(k.key, k.entry, ME, s!.values, day)!.fields
        for (const f of form.filter((x) => x.required && !x.when)) expect(s!.values[f.key], `${k.key} ${f.label}`).toBeTruthy()
      }
    }
  })
})
