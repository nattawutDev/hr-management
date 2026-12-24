import { WORK_SYSTEMS, type WorkSystemKey } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { ACCUSATIONS, SUBJECT } from "../accusations"
import { RAISE_SHARE, leftOut, salaryOf } from "../boards/pay"
import { graphOf } from "../engine"
import { askedFor, leaveSample } from "../leave/leave"
import { SYSTEMS } from "../systems"
import { type PaperCtx, paperBoxes, papersOf, postTitle } from "./index"
import { longDate } from "./paper"

// Every paper of every system, drawn on each box it is listed on, for every kind of work, about a person and about no
// one, as a draft and as signed: none may carry a word the code failed to fill in, and each box it is listed on must be
// a box of the system's flows (a box id mistyped here would silently show nothing).
const person = { name: "นางสุภาวดี แก้วมณีโชติ", title: postTitle("เจ้าพนักงานธุรการ", "ชำนาญงาน"), unit: "ฝ่ายสารบรรณ", level: "ชำนาญงาน", postNo: "205" }
const roster = [{ name: "นายวรเมธ จันทร์ประเสริฐ", title: postTitle("นักทรัพยากรบุคคล", "ชำนาญการ"), unit: "กลุ่มงานสรรหา", level: "ชำนาญการ", postNo: "102" }]
const ctx = (kind: string, who: PaperCtx["person"], done: boolean, values: Record<string, string> = {}): PaperCtx => ({
  no: "LV007", kind, kindName: kind, person: who, roster, values, today: "2026-12-22", done,
  day: () => "2026-12-22", passed: () => done, choice: () => undefined,
})

describe("work papers", () => {
  const systems = WORK_SYSTEMS.filter((k: WorkSystemKey) => paperBoxes(k).length)

  it("covers the sixteen systems of the engine", () => {
    expect(systems.length).toBe(16)
  })

  for (const sys of systems) {
    it(`${sys}: lists its papers on boxes of its own flows`, () => {
      const g = graphOf(SYSTEMS[sys])
      expect(paperBoxes(sys).filter((b) => !g.boxes.has(b))).toEqual([])
    })

    it(`${sys}: fills in every word, about a person or no one, as a draft and as signed`, () => {
      for (const kind of SYSTEMS[sys].kinds.map((k) => k.key))
        for (const who of [person, null])
          for (const done of [false, true])
            for (const values of [{}, { วันลา: "2026-12-24", เหตุผล: "ไปราชการต่างจังหวัด", ประเภทการลา: "ลากิจส่วนตัว" }] as Record<string, string>[])
              for (const box of paperBoxes(sys))
                for (const d of papersOf(sys, box, ctx(kind, who, done, values))) {
                  const text = JSON.stringify(d)
                  expect(text, `${sys} ${kind} ${box} ${d.label}`).not.toMatch(/undefined|NaN|\[object|\{[a-z]+\}/)
                  expect(d.subject && d.date && d.signerName, `${sys} ${kind} ${box} ${d.label}`).toBeTruthy()
                }
    })
  }

  it("raises everyone the round does not leave out, within its budget, and lists the first twenty with the sum of all", () => {
    const staff = Array.from({ length: 218 }, (_, i) => ({ id: `s${String(i).padStart(3, "0")}`, name: `นายทดสอบ ${i}`, title: "นักทรัพยากรบุคคลปฏิบัติการ", unit: "กลุ่มงานสรรหา", level: i < 6 ? "บริหาร ระดับสูง" : "ปฏิบัติการ", postNo: String(1 + i) }))
    const [order] = papersOf("pay", "A15", { ...ctx("round", null, false), staff })
    const raised = staff.filter((p) => !leftOut(p.id))
    expect(order!.body[0]).toContain(`จำนวน ${raised.length} ราย`)
    const rows = order!.annex!.rows
    expect(rows).toHaveLength(22)
    expect(rows[20]![1]).toBe(`และอีก ${raised.length - 20} ราย ตามบัญชีฉบับเต็ม`)
    expect(rows[21]![1]).toBe(`รวม ${raised.length} ราย`)
    // the executives, whose own the signer's is, are not the first names on it
    expect(staff.slice(0, 6).some((p) => rows.slice(0, 20).some((r) => r[1] === p.name))).toBe(false)
    const money = (t: string) => Number(t.replace(/\D/g, ""))
    const salaries = staff.reduce((a, p) => a + salaryOf(p.postNo, p.level), 0)
    expect(money(rows[21]![4]!)).toBe(raised.reduce((a, p) => a + salaryOf(p.postNo, p.level), 0))
    expect(money(rows[21]![6]!)).toBeLessThanOrEqual(salaries * RAISE_SHARE)
    expect(money(rows[21]![4]!) + money(rows[21]![6]!)).toBe(money(rows[21]![7]!))
  })

  it("writes what a leave form asked for on its paper, days in words", () => {
    for (const kind of SYSTEMS.leave.kinds) {
      const sample = leaveSample(kind.key, kind.entry, { id: "p05", startedAt: "1993-08-02" }, "2026-12-22")
      if (!sample) continue
      const text = papersOf("leave", kind.entry, ctx(kind.key, person, false, sample.values)).map((d) => JSON.stringify(d)).join()
      expect(text, kind.key).not.toMatch(/\d{4}-\d{2}-\d{2}/)
      const asked = askedFor(kind.key, sample.values, {}, "2026-12-22")
      if (asked && text) expect(text, kind.key).toContain(longDate(asked.from))
    }
  })

  it("draws a leave form as received on the superior's step, and its order signed once allowed", () => {
    const [draft] = papersOf("leave", "A02", ctx("sick", person, false))
    const [taken] = papersOf("leave", "A08", { ...ctx("sick", person, false), passed: (b) => b !== "A08" })
    const [allowed] = papersOf("leave", "A08", ctx("sick", person, true))
    expect(draft!.dir).toBe("out")
    expect(taken!.dir).toBe("in")
    expect(taken!.boxes!.at(-1)!.signed).toBe(false)
    expect(allowed!.boxes!.at(-1)!.signed).toBe(true)
    expect(draft!.signerName).toBe(person.name)
  })

  it("checks a promotion against the person's own level, time and degree, as the overview does", () => {
    const [sheet] = papersOf("career", "A05", ctx("promote", { ...person, id: "p05", education: "ประกาศนียบัตรวิชาชีพชั้นสูง" }, false))
    const rows = sheet!.table!.rows
    expect(rows[0]![2]).toBe("ประกาศนียบัตรวิชาชีพชั้นสูง")
    expect(rows[1]).toEqual(["ระยะเวลาดำรงตำแหน่ง", "ดำรงระดับชำนาญงานไม่น้อยกว่า 6 ปี", "6 ปี 2 เดือน", "ครบ"])
    expect(rows[2]!.slice(1)).toEqual(["ไม่ต่ำกว่าระดับดีมาก 2 รอบติดต่อกัน", "ดีมาก · ดีเด่น", "ครบ"])
  })

  it("writes each complaint by its own subject: the facts, the section broken, and a penalty the Act allows for it", () => {
    for (const a of ACCUSATIONS) {
      const values = { [SUBJECT]: a.name }
      const day = "2026-12-22"
      const of = (box: string, serious: boolean) => papersOf("discipline", box, { ...ctx("case", person, false, values), day: () => day, choice: (b) => (b === "B15" && serious ? "มีมูลร้ายแรง" : undefined) })
      const [memo] = of("A05", false)
      const fact = a.deed(() => "").slice(0, 12)
      expect(memo!.body.join(" "), a.name).toContain(fact)
      expect(memo!.body.join(" "), a.name).toContain(`ได้แก่ ${a.proof}`)
      const [mild] = of("A15", false)
      const mildText = mild!.body.join(" ")
      expect(mildText, a.name).toContain(`ไม่ร้ายแรง ตาม${a.law} แห่ง`)
      // section 96: a reprimand is for a slight breach only; otherwise a cut in pay
      expect(mild!.subject, a.name).toContain(a.slight ? "ลงโทษภาคทัณฑ์" : "ลงโทษตัดเงินเดือน")
      const [grave] = of("B17", true)
      const graveText = grave!.body.join(" ")
      // section 97: a serious breach ends in discharge or dismissal
      expect(graveText, a.name).toContain(`ร้ายแรง ตาม${a.grave} แห่ง`)
      expect(graveText, a.name).toContain("มาตรา 97")
      expect(grave!.subject, a.name).toContain("ลงโทษปลดออก")
      // section 100 is about those who have left the service, never the ground of a penalty here
      expect(mildText + graveText, a.name).not.toContain("มาตรา 100")
    }
  })

  it("quotes the evidence the unit wrote down, not the name of the file it attached", () => {
    const values = { [SUBJECT]: ACCUSATIONS[0]!.name, "แนบไฟล์คำกล่าวหาและพยานหลักฐาน": "แนบไฟล์คำกล่าวหาและพยานหลักฐาน.pdf" }
    const [memo] = papersOf("discipline", "A05", ctx("case", person, false, values))
    expect(memo!.body.join(" ")).not.toContain(".pdf")
  })

  it("writes a post with its level, but an executive's title alone", () => {
    expect(postTitle("นักวิเคราะห์นโยบายและแผน", "ชำนาญการ")).toBe("นักวิเคราะห์นโยบายและแผนชำนาญการ")
    expect(postTitle("รองปลัดกระทรวงการคลัง", "บริหาร ระดับสูง")).toBe("รองปลัดกระทรวงการคลัง")
  })
})
