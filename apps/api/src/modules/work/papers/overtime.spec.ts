import { describe, expect, it } from "vitest"
import { type PaperCtx, papersOf } from "./index"
import { otPlanOf, otTotals } from "../boards/ot"
import { bahtText } from "./overtime"

const person = { name: "นางสุภาวดี แก้วมณีโชติ", title: "เจ้าพนักงานธุรการชำนาญงาน", unit: "ฝ่ายสารบรรณ", level: "ชำนาญงาน", postNo: "205" }
const roster = Array.from({ length: 6 }, (_, i) => ({ id: `p${20 + i}`, name: `นายทดสอบ ${i}`, title: "นักทรัพยากรบุคคลปฏิบัติการ", unit: "ฝ่ายสารบรรณ", level: "ปฏิบัติการ", postNo: String(300 + i) }))
const ctx = (over: Partial<PaperCtx>): PaperCtx => ({
  no: "OT004", kind: "request", kindName: "คำขอ", person, roster, values: {}, today: "2026-12-22", done: false,
  day: () => "2026-12-22", passed: () => false, choice: () => undefined, ...over,
})

// The papers of ค่าล่วงเวลา (M4.3): the request ruled on, the report counted by the rules, the month's evidence adding up.
describe("overtime papers", () => {
  it("writes a sum in Thai words", () => {
    expect(bahtText(100)).toBe("หนึ่งร้อยบาทถ้วน")
    expect(bahtText(2_350)).toBe("สองพันสามร้อยห้าสิบบาทถ้วน")
    expect(bahtText(21)).toBe("ยี่สิบเอ็ดบาทถ้วน")
    expect(bahtText(11)).toBe("สิบเอ็ดบาทถ้วน")
    expect(bahtText(1_010_000)).toBe("หนึ่งล้านหนึ่งหมื่นบาทถ้วน")
  })

  it("asks for the next working day after the request, and shows the approver's ruling once it is made", () => {
    const [draft] = papersOf("overtime", "B02", ctx({}))
    expect(draft!.body.join(" ")).toContain("23 ธันวาคม 2569")
    expect(draft!.boxes![0]!.signed).toBe(false)
    const [ruled] = papersOf("overtime", "B09", ctx({ passed: (b) => ["B02", "B06"].includes(b), choice: (b) => (b === "B06" ? "ไม่อนุมัติ" : undefined) }))
    expect(ruled!.dir).toBe("in")
    expect(ruled!.boxes![0]!.lines[0]).toBe("☐ อนุมัติ   ☑ ไม่อนุมัติ")
  })

  it("reports the example of the rules: 16.30–19.30 approved, out at 19.15, two hours, 100 baht", () => {
    const [report] = papersOf("overtime", "B11", ctx({ values: { "ช่วงเวลา: เฉพาะช่วงที่จำเป็น เช่น 16.30–19.30 น. (ระเบียบข้อ 5)": "16.30–19.30 น." } }))
    expect(report!.table!.rows[0]!.slice(3)).toEqual(["2", "100"])
    expect(report!.body.join(" ")).toContain("ไม่นับเศษ 45 นาที")
  })

  it("adds up the month's evidence in figures and in words, to the same money as the board counts", () => {
    const staff = Array.from({ length: 80 }, (_, i) => ({ id: i ? `p${100 + i}` : "p05", name: `นางทดสอบ ${i}`, title: "นักทรัพยากรบุคคลปฏิบัติการ", unit: "ฝ่ายสารบรรณ", level: "ปฏิบัติการ", postNo: String(400 + i) }))
    const [claim] = papersOf("overtime", "C14", ctx({ kind: "claim", person: null, staff, passed: () => true, done: true }))
    const rows = claim!.annex!.rows
    const total = rows.at(-1)!
    const sum = rows.slice(0, -1).reduce((a, r) => a + Number(r[5]!.replace(/,/g, "")), 0)
    expect(Number(total[5]!.replace(/,/g, ""))).toBe(sum)
    expect(total[8]).toBe(`(${bahtText(sum)})`)
    expect(claim!.annex!.title).toContain("ธันวาคม 2569")
    const board = staff.reduce((a, p) => a + otTotals(otPlanOf(p.id, "2026-12", "2026-12-22")).pay, 0)
    expect(sum).toBe(board)
    expect(rows.length - 1).toBeGreaterThan(5)
    expect(claim!.boxes!.every((b) => b.signed)).toBe(true)
  })
})
