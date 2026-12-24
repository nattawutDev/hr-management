import type { BoardBlock, RoleKey } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { BOARDS, type Ctx, type Staff } from "./boards"
import { awayToday, lastPaid } from "./overview-cards"

const LEVELS = ["ปฏิบัติงาน", "ชำนาญงาน", "อาวุโส", "ปฏิบัติการ", "ชำนาญการ", "ชำนาญการพิเศษ", "เชี่ยวชาญ", "บริหาร ระดับสูง"]
const staff: Staff[] = ["p05", ...Array.from({ length: 160 }, (_, i) => `s${String(i).padStart(3, "0")}`)].map((id, i) => ({
  id, name: `คน ${id}`, photo: null, post: `นิติกร${LEVELS[i % LEVELS.length]}`, level: LEVELS[i % LEVELS.length]!, unitId: i % 3 ? "sbc1" : "kkm", unit: i % 3 ? "ส่วนวินัย" : "กลุ่มกฎหมาย", startedAt: "2015-06-01", retireAt: "2050-09-30", bornAt: "1990-01-01", education: "นิติศาสตรบัณฑิต",
}))
const ctx = (role: RoleKey, day: string, minute: number, c: Partial<Ctx> = {}): Ctx => ({
  role, now: { day, minute }, self: staff[0]!, scope: role === "div" ? staff.filter((s) => s.unitId === "sbc1") : staff, scopeName: "หน่วยทดสอบ",
  posts: staff.map((s, i) => ({ no: String(i + 1), title: "นิติกร", fullTitle: s.post, level: s.level, unitId: s.unitId, unit: s.unit, holder: s.id, vacancy: null, blockKind: null, caseNo: null, note: null })),
  work: [], kindName: {}, related: [], ...c,
})
const block = <K extends BoardBlock["kind"]>(system: string, c: Ctx, kind: K) => BOARDS[system]!(c).blocks.map((b) => b.block).find((b): b is Extract<BoardBlock, { kind: K }> => b.kind === kind)!
/** The figure of a page by its name, as a number. */
const figure = (system: string, c: Ctx, label: string) => Number(block(system, c, "figures").items.find((i) => i.label === label)!.value.replaceAll(",", ""))

describe("the dashboard's cards of other pages", () => {
  it("count today as the time and leave pages do, at any hour, for the whole office and for a division", () => {
    let seen = 0
    for (const role of ["hr", "head", "div"] as const)
      for (const day of ["2026-12-21", "2026-12-24", "2026-12-25"])
        for (const minute of [7 * 60, 8 * 60 + 30, 8 * 60 + 45, 12 * 60, 19 * 60]) {
          const c = ctx(role, day, minute)
          const a = awayToday(c)!
          const [absent, leave, late] = a.groups.map((g) => g.rows.length)
          expect([absent, late, leave! + a.duty, a.came]).toEqual(["ยังไม่ลงเวลาเข้า", "มาสายวันนี้", "ลา / ไปราชการ", "ลงเวลาเข้าแล้ว"].map((x) => figure("time", c, x)))
          expect(leave).toBe(figure("leave", c, "ลาวันนี้"))
          // once the day has begun everyone is in one place or another
          if (minute > 8 * 60 + 30) expect(a.came + absent! + leave! + a.duty).toBe(a.people)
          // the names are those the page's list gives the same result to
          const listed = block("time", c, "roster").rows.filter((r) => r.facets.result === "มาสาย")
          expect(a.groups[2]!.rows.map((r) => [r.person.id, r.note])).toEqual(listed.map((r) => [r.person.id, r.cells[0]!.tip]))
          seen += absent! + leave! + late!
        }
    expect(seen).toBeGreaterThan(200)
  })

  it("says a day off is one, and gives the civil servant only themself", () => {
    expect(awayToday(ctx("hr", "2026-12-26", 600))).toMatchObject({ off: true, came: 0, groups: [{ rows: [] }, { rows: [] }, { rows: [] }] })
    expect(awayToday(ctx("emp", "2026-12-24", 600))!.people).toBe(1)
    expect(awayToday(ctx("emp", "2026-12-24", 600, { gone: { id: "p05", status: "ออกจากราชการ" } }))).toBeNull()
  })

  it("add up the last whole month of the pay page, what it was made of and what is still owed", () => {
    for (const role of ["hr", "div", "emp"] as const) {
      const c = ctx(role, "2026-12-24", 600)
      const page = block("pay", c, "payroll")
      const paid = lastPaid(c)!
      expect(page.months.map((m) => m.full)).toEqual(["ตุลาคม 2569", "พฤศจิกายน 2569", "ธันวาคม 2569"])
      expect([paid.month, paid.before!.month]).toEqual(["พฤศจิกายน 2569", "ตุลาคม 2569"])
      const month = (i: number) => page.people.reduce((a, p) => a + page.pay[p.id]![i]!.salary + page.pay[p.id]![i]!.ot + page.pay[p.id]![i]!.other, 0)
      expect([paid.total, paid.before!.total, paid.people]).toEqual([month(1), month(0), page.people.length])
      expect(paid.parts.reduce((a, p) => a + p.amount, 0)).toBe(paid.total)
      expect(paid.owed?.amount ?? 0).toBe(page.people.reduce((a, p) => a + (p.owed?.total ?? 0), 0))
    }
    const hr = ctx("hr", "2026-12-24", 600)
    expect(lastPaid(hr)!.parts[0]).toEqual({ label: "เงินเดือน", amount: Number(block("pay", hr, "stats").items[0]!.value.replaceAll(",", "")) })
  })

  it("has no month to show in the fiscal year's first", () => {
    expect(lastPaid(ctx("hr", "2026-10-15", 600))).toBeNull()
    expect(lastPaid(ctx("hr", "2026-11-02", 600))).toMatchObject({ month: "ตุลาคม 2569", before: null })
  })
})
