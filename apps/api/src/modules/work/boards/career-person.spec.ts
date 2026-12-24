import type { BoardOpeningDto, RoleKey } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import type { Ctx, Staff, Work } from "./boards"
import { careerBoard } from "./career-board"
import { type Levelled, careerPerson } from "./career-person"

const LEVELS = ["ปฏิบัติงาน", "ชำนาญงาน", "อาวุโส", "ปฏิบัติการ", "ชำนาญการ", "ชำนาญการพิเศษ", "เชี่ยวชาญ", "ทรงคุณวุฒิ", "บริหาร ระดับสูง"]
const joined = (level: string) => (level.startsWith("บริหาร") ? "ปลัดกระทรวงการคลัง" : `นิติกร${level}`)
const someone = (id: string, level: string): Staff => ({ id, name: `คน ${id}`, photo: null, post: joined(level), level, unitId: "sbc1", unit: "ส่วนวินัย", startedAt: "2015-06-01", retireAt: "2050-09-30", bornAt: "1990-01-01", education: "นิติศาสตรบัณฑิต" })
const staff = [someone("p05", "ชำนาญงาน"), ...Array.from({ length: 60 }, (_, i) => someone(`a${i}`, LEVELS[i % LEVELS.length]!))]
const request = (personId: string, w: Partial<Work>): Work => ({ no: "CP009", kind: "promote", personId, open: true, active: ["A07"], passed: ["A01", "A02", "A03", "A04", "A05"], startedAt: "2026-12-01", ...w })
const ctx = (role: RoleKey, c: Partial<Ctx> = {}): Ctx => ({
  role,
  now: { day: "2026-12-24", minute: 600 },
  self: staff[0]!,
  scope: staff,
  scopeName: "หน่วยทดสอบ",
  posts: staff.map((s, i) => ({ no: String(i), title: "นิติกร", fullTitle: s.post, level: s.level, unitId: s.unitId, unit: s.unit, holder: i % 5 ? s.id : null, vacancy: i % 5 ? null : "ready", blockKind: null, caseNo: null, note: null })),
  work: [],
  kindName: {},
  related: [],
  ...c,
})
const rows = (c: Ctx): BoardOpeningDto[] => {
  const b = careerBoard(c).blocks[0]!.block
  if (b.kind !== "openings") throw new Error("layout")
  return b.rows
}
const levels = (level: number, target: number): Levelled => ({ round: "รอบที่ 2/2569", rows: ["ก", "ข", "ค"].map((name, i) => ({ name, level: level + (i === 1 ? 1 : 0), target })), expected: { อาวุโส: 3, ชำนาญการ: 2, ทรงคุณวุฒิ: 5 } })

describe("ก้าวต่อไป on a profile", () => {
  it("says of everyone what the career page says of them to สบค.: the level, the three sides, the time left and the button", () => {
    const c = ctx("hr", { work: [request("a1", {}), request("a4", { no: "CP010", open: false, active: [], passed: ["A09", "A11", "A12", "A13"] })] })
    const list = rows(c)
    expect(list.length).toBeGreaterThan(30)
    for (const row of list) {
      const a = careerPerson(c, row.id, null)!
      expect(a.next!.level, row.id).toBe(row.group)
      expect(a.sides.map((x) => x.ok)).toEqual(row.asks.map((x) => x.ok))
      expect(a.sides[0]!.has).toBe(`ดำรงมา ${row.asks[0]!.has}`)
      expect(a.sides[1]!.has).toBe(row.asks[1]!.has)
      expect(a.action).toEqual(row.action ?? null)
      // the tab the page files them under, in the words of the profile
      if (row.id !== "a4") expect(a.tag!.text).toMatch(row.tab === "ready" ? /^คุณสมบัติครบ$/ : row.tab === "short" ? /^ยังขาดคุณสมบัติ$/ : /^อีก /)
      // the day the page gives in the button's place is the day said under the time
      if (row.note?.startsWith("ครบเกณฑ์")) expect(a.sides[0]!.lacks).toBe(row.note)
    }
    expect(careerPerson(c, "a1", null)!.note).toBe("คำขอ CP009 อยู่ขั้นยื่นคำขอรับการประเมิน")
    expect(careerPerson(c, "a4", null)!).toMatchObject({ tag: { text: "มีคำสั่งเลื่อนระดับแล้ว" }, note: null, action: { label: "ดูคำขอ", href: "/work/career/CP010" } })
  })

  it("says to the owner what their own career page says, whatever their request has come to", () => {
    const cases: Partial<Ctx>[] = [
      {},
      { work: [request("p05", {})] },
      { work: [request("p05", { active: ["A09"] })] },
      { work: [request("p05", { active: ["A06"], values: { จำนวนรอบติดต่อกัน: "3 รอบ" } })] },
      { work: [request("p05", { open: false, active: [], passed: ["A09", "A10"] })] },
      { work: [request("p05", { open: false, active: [], passed: ["A09", "A11", "A12", "A13"] })] },
    ]
    const notes = cases.map((x) => {
      const c = ctx("emp", x)
      const [row] = rows(c)
      const a = careerPerson(c, "p05", null)!
      expect([a.next!.post, a.tag, a.action]).toEqual([row!.title, row!.tag, row!.action ?? null])
      expect(a.sides.map((s) => [s.text, s.ok])).toEqual(row!.asks.map((s) => [s.text, s.ok]))
      return a.note
    })
    expect(notes).toEqual(["รอ สบค. เปิดการตรวจคุณสมบัติ", null, "คำขอ CP009 อยู่ขั้นพิจารณาเลื่อนระดับ", null, "คำขอ CP009 สิ้นสุดแล้ว", null])
  })

  it("says nothing of an order once the chart holds the level it gave", () => {
    const order = (to: string) => request("a4", { no: "CP010", open: false, active: [], passed: ["A09", "A11", "A12", "A13"], values: { ตำแหน่งที่ขอ: `นิติกร${to}` } })
    const at = (to: string) => ctx("hr", { work: [order(to)] })
    expect(staff[5]).toMatchObject({ id: "a4", level: "ชำนาญการ" })
    // the order of the level ahead, made before the chart followed it, and the one that gave the present level
    expect(careerPerson(at("ชำนาญการพิเศษ"), "a4", null)!.tag!.text).toBe("มีคำสั่งเลื่อนระดับแล้ว")
    const before = careerPerson(ctx("hr"), "a4", null)!
    const after = careerPerson(at("ชำนาญการ"), "a4", null)!
    expect(after).toEqual(before)
    expect(rows(at("ชำนาญการ")).find((r) => r.id === "a4")).toEqual(rows(ctx("hr")).find((r) => r.id === "a4"))
    // the owner's own page and profile too
    const mine = ctx("emp", { self: staff[5]!, work: [order("ชำนาญการ")] })
    expect(rows(mine)).toEqual(rows(ctx("emp", { self: staff[5]! })))
    expect(careerPerson(mine, "a4", null)).toEqual(careerPerson(ctx("emp", { self: staff[5]! }), "a4", null))
  })

  it("is given for the people the role looks after only", () => {
    expect(careerPerson(ctx("emp"), "a1", null)).toBeNull()
    expect(careerPerson(ctx("div", { scope: staff.slice(0, 3) }), "a1", null)).not.toBeNull()
    expect(careerPerson(ctx("div", { scope: staff.slice(0, 3) }), "a7", null)).toBeNull()
    expect(careerPerson(ctx("hr"), "nobody", null)).toBeNull()
    // the demo's own person after they left: the page they open is not somebody else's
    expect(careerPerson(ctx("emp", { self: staff[1]!, gone: { id: "p05", status: "ออกจากราชการ" } }), "a0", null)).toBeNull()
  })

  it("draws the line with where they are, and says so when no level follows", () => {
    const at = (level: string) => careerPerson(ctx("hr"), staff.find((s) => s.level === level && s.id !== "p05")!.id, null)!
    expect(at("ชำนาญการ").ladder.map((l) => l.at)).toEqual(["done", "now", "next", "later", "later"])
    // a level that is not reached by years alone: the post is named, with what it asks in one line
    expect(at("เชี่ยวชาญ")).toMatchObject({ next: { post: "นิติกรทรงคุณวุฒิ" }, sides: [{ ok: false }], action: null })
    expect(at("ทรงคุณวุฒิ")).toMatchObject({ next: null, sides: [], action: null, note: "ระดับนี้ไม่มีระดับถัดไปที่เลื่อนด้วยระยะเวลาดำรงตำแหน่ง" })
    expect(at("บริหาร ระดับสูง")).toMatchObject({ next: null, ladder: [] })
  })

  it("asks a person on trial to come through it first, whatever their level", () => {
    const a = careerPerson(ctx("hr"), "a3", null, true)!
    expect([a.sides.length, a.sides[0]!.ok, a.action]).toEqual([1, false, null])
    expect(a.sides[0]!.lacks).toBe("เริ่มทดลอง 1 มิ.ย. 2558")
  })

  it("holds the skills against the level ahead, the furthest short first, and against their own at the top", () => {
    const of = (id: string, l: Levelled) => careerPerson(ctx("hr"), id, l)!.skills!
    expect(of("p05", levels(2, 2))).toEqual({ level: "อาวุโส", round: "รอบที่ 2/2569", rows: [{ name: "ก", has: 2, need: 3 }, { name: "ค", has: 2, need: 3 }, { name: "ข", has: 3, need: 3 }] })
    // a competency already asked more of than the level ahead asks keeps what it is asked
    expect(of("p05", levels(2, 4)).rows[0]).toEqual({ name: "ก", has: 2, need: 4 })
    const top = staff.find((s) => s.level === "ทรงคุณวุฒิ")!.id
    expect(of(top, levels(4, 5))).toMatchObject({ level: "ทรงคุณวุฒิ", rows: [{ has: 4, need: 5 }, { has: 4, need: 5 }, { has: 5, need: 5 }] })
    expect(careerPerson(ctx("hr"), "p05", null)!.skills).toBeNull()
  })
})
