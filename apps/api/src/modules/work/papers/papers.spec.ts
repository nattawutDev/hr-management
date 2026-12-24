import { WORK_SYSTEMS, type WorkSystemKey } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { graphOf } from "../engine"
import { SYSTEMS } from "../systems"
import { type PaperCtx, paperBoxes, papersOf, postTitle } from "./index"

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

  it("writes a post with its level, but an executive's title alone", () => {
    expect(postTitle("นักวิเคราะห์นโยบายและแผน", "ชำนาญการ")).toBe("นักวิเคราะห์นโยบายและแผนชำนาญการ")
    expect(postTitle("รองปลัดกระทรวงการคลัง", "บริหาร ระดับสูง")).toBe("รองปลัดกระทรวงการคลัง")
  })
})
