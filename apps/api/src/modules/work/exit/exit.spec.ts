import { describe, expect, it } from "vitest"
import { endOf } from "../effects"
import { graphOf, reach, who } from "../engine"
import { type PaperCtx, papersOf, postTitle } from "../papers"
import { SYSTEMS } from "../systems"
import { fieldOf } from "../work.service"
import { A06_WAYS, EXIT_ASKS, X, askedDay, byLaw, exitDay, exitProblem, exitSample } from "./exit"

const DAY = "2026-12-24"
const g = graphOf(SYSTEMS.exit)
const paper = (values: Record<string, string>, passed: string[], kind = "resign"): PaperCtx => ({
  no: "EX001", kind, kindName: "", roster: [], values, today: DAY, done: true,
  person: { id: "p05", name: "นางสุภาวดี แก้วมณีโชติ", title: postTitle("เจ้าพนักงานธุรการ", "ชำนาญงาน"), unit: "ฝ่ายสารบรรณ", level: "ชำนาญงาน", postNo: "211" },
  day: () => DAY, passed: (b) => passed.includes(b), choice: () => undefined,
})
const WALKED = ["A01", "A04", "A07", "A08", "A11", "A13", "F01", "F02", "F03", "F09"]
const HELD = ["A01", "A04", "A07", "A08", "A10", "A13", "F01", "F02", "F03", "F09"]
const read = (c: PaperCtx, box: string) => papersOf("exit", box, c).map((d) => JSON.stringify(d)).join()

describe("what each step of a leaving asks", () => {
  it("every step of a person that a kind of leaving can reach says what it writes down", () => {
    for (const kind of SYSTEMS.exit.kinds)
      for (const id of reach(g, kind.entry)) {
        const w = who(g, id)
        if (w === "sys" || w === "out") continue
        expect(EXIT_ASKS[id], `${kind.key} ${id}`).toBeDefined()
      }
  })
  it("no question is a part of a page, none is asked twice, and each is short enough to read as a label", () => {
    for (const [box, list] of Object.entries(EXIT_ASKS)) {
      const f = list.map((a) => ({ ...fieldOf(typeof a === "string" ? a : a.key), ...(typeof a === "string" ? {} : a) }))
      expect(new Set(f.map((x) => x.key)).size, box).toBe(f.length)
      for (const x of f) {
        expect(x.label, `${box} ${x.label}`).not.toMatch(/^(การ์ด|แผง|แท็บ|หน้า|ตาราง|กล่อง|รายการ|บัตร|คิว|ตัวคำนวณ|ฟอร์ม)/)
        expect(x.label.length, `${box} ${x.label}`).toBeLessThanOrEqual(45)
        expect(x.kind, `${box} ${x.label}`).not.toBe("auto")
      }
    }
  })
  it("the boxes it names are boxes of the flow", () => {
    expect(Object.keys(EXIT_ASKS).filter((b) => !g.boxes.has(b))).toEqual([])
    for (const kind of SYSTEMS.exit.kinds) for (const key of Object.keys(exitSample(kind.key, kind.entry, DAY))) expect((EXIT_ASKS[kind.entry] ?? []).some((a) => (typeof a === "string" ? a : a.key) === key), `${kind.key} ${key}`).toBe(true)
  })
})

describe("the day a person leaves", () => {
  it("is the day asked, on the letter, the order, the record and the matter's page alike", () => {
    const c = paper({ [X.day]: "2027-03-01", [X.why]: "จะไปดูแลบิดามารดา" }, WALKED)
    expect(exitDay(c)).toBe("2027-03-01")
    for (const box of ["A04", "A13"]) expect(read(c, box), box).toContain("1 มีนาคม 2570")
    expect(read(c, "A04")).toContain("เนื่องจากจะไปดูแลบิดามารดา")
    const e = endOf("exit", { no: "EX001", kind: "resign", fresh: ["F09"], line: "move", paper: c, posts: [] })
    expect(JSON.stringify(e.effects)).toContain("ลาออกจากราชการตั้งแต่วันที่ 1 มีนาคม 2570 ตามคำสั่ง ที่ ")
    expect(e.outcome?.title).toContain("1 มีนาคม 2570")
  })
  it("with none given is the day after the thirtieth, and the letter leaves it out for the superior to see", () => {
    const c = paper({}, WALKED)
    expect([askedDay({}, DAY), exitDay(c)]).toEqual(["2027-01-24", "2027-01-24"])
    expect(read(c, "A04")).toContain("จึงขอลาออกจากราชการ\"")
    expect(read(c, "A13")).toContain("24 มกราคม 2570")
  })
  it("withheld is the day after the hold ends, told by a memorandum and not allowed by an order", () => {
    const c = paper({ [X.day]: "2027-03-01", [X.until]: "2027-04-30", [X.whyHold]: "ต้องส่งมอบงานโครงการ" }, HELD)
    expect([byLaw(c), exitDay(c)]).toEqual([true, "2027-05-01"])
    expect(read(c, "A13")).toContain("แจ้งวันที่การลาออกจากราชการมีผล")
    expect(read(c, "A13")).toContain("1 พฤษภาคม 2570")
    expect(read(c, "A04")).toContain("ถึงวันที่ 30 เมษายน 2570")
    expect(JSON.stringify(endOf("exit", { no: "EX001", kind: "resign", fresh: ["F09"], line: "move", paper: c, posts: [] }).effects)).toContain("โดยผลของกฎหมายเมื่อครบกำหนดยับยั้ง")
  })
  it("any other way is the day after its order", () => {
    for (const kind of ["sick", "perf", "second", "abolish"]) {
      expect(exitDay(paper({}, WALKED, kind)), kind).toBe("2026-12-25")
      expect(read(paper({}, WALKED, kind), "F01"), kind).toContain("25 ธันวาคม 2569")
    }
  })
})

describe("what the regulation refuses", () => {
  const send = (box: string, sent: Record<string, string>, values: Record<string, string> = {}) => exitProblem(box, sent, { values, sentAt: DAY }, DAY)?.code ?? null
  it("a day already gone, and short notice without its reason", () => {
    expect(send("A01", {})).toBeNull()
    expect(send("A01", { [X.day]: DAY })).toBe("exit_day")
    expect(send("A01", { [X.day]: "2027-01-10" })).toBe("exit_notice")
    expect(send("A01", { [X.day]: "2027-01-10", [X.soon]: "บิดาป่วยหนัก" })).toBeNull()
    expect(send("A01", { [X.day]: "2027-01-23" })).toBeNull()
    expect(send("A06", { [X.day]: "2026-12-01" })).toBe("exit_day")
  })
  it("an officer's note of the letter whose wording and day disagree", () => {
    const [dated, left] = A06_WAYS as [string, string]
    expect(send("A06", { ผลการแจ้ง: dated })).toBe("exit_day")
    expect(send("A06", { ผลการแจ้ง: dated, [X.day]: "2027-03-01" })).toBeNull()
    expect(send("A06", { ผลการแจ้ง: left, [X.day]: "2027-03-01" })).toBe("exit_day")
    expect(send("A06", { ผลการแจ้ง: left })).toBeNull()
  })
  it("a hold with no day, no reason, or past ninety days from the day asked", () => {
    const asked = { [X.day]: "2027-03-01" }
    expect(send("A10", {}, asked)).toBe("hold_day")
    expect(send("A10", { [X.until]: "2027-05-31", [X.whyHold]: "ก" }, asked)).toBe("hold_limit")
    expect(send("A10", { [X.until]: "2027-02-01", [X.whyHold]: "ก" }, asked)).toBe("hold_limit")
    expect(send("A10", { [X.until]: "2027-05-30" }, asked)).toBe("hold_reason")
    expect(send("A10", { [X.until]: "2027-05-30", [X.whyHold]: "ก" }, asked)).toBeNull()
  })
})
