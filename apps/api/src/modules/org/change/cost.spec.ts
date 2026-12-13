import { describe, expect, it } from "vitest"
import { POSTS_SEED } from "../org.seed"
import { AVERAGE_PAY, PAY_SOURCE, costOf, coverage, levelOnForm, payOf, typeOf } from "./cost"

const post = (title: string, level: string) => ({ title, level })

describe("the cost of changing a post (ว 2/2558)", () => {
  it("holds the OCSC's table of average pay as printed: eighteen rows, four types", () => {
    expect(PAY_SOURCE).toContain("นร 1008/ว 2")
    expect(AVERAGE_PAY).toHaveLength(18)
    expect([...new Set(AVERAGE_PAY.map((r) => r.type))]).toEqual(["ทั่วไป", "วิชาการ", "อำนวยการ", "บริหาร"])
    // the two figures the form's own explanation quotes (คำอธิบายแบบ บอ. 1 ข้อ (5))
    expect(payOf("อำนวยการ ระดับต้น")).toBe(60_810)
    expect(payOf("ชำนาญการ")).toBe(33_960)
    // the marked rows are in the table but never the default
    expect(AVERAGE_PAY.filter((r) => r.mark).map((r) => r.pay)).toEqual([40_300, 37_460, 57_490, 100_530, 159_870])
    expect(payOf("อาวุโส")).toBe(33_100)
    expect(payOf("บริหาร ระดับสูง")).toBe(137_670)
  })

  it("has an average pay for every level the office's chart uses", () => {
    const levels = [...new Set(POSTS_SEED.map((p) => p.level))]
    expect(levels.length).toBeGreaterThan(8)
    for (const level of levels) expect(payOf(level), level).toBeGreaterThan(0)
    expect(typeOf("ไม่มีระดับนี้")).toBeNull()
    expect(payOf("ไม่มีระดับนี้")).toBeNull()
  })

  it("counts a post in a range at the top of its range, and writes the range on a form", () => {
    expect(payOf("ปฏิบัติการ")).toBe(33_960)
    expect(payOf("ปฏิบัติงาน")).toBe(28_400)
    expect(levelOnForm("ปฏิบัติการ")).toBe("ปฏิบัติการหรือชำนาญการ")
    expect(levelOnForm("ชำนาญงาน")).toBe("ปฏิบัติงานหรือชำนาญงาน")
    expect(levelOnForm("ชำนาญการพิเศษ")).toBe("ชำนาญการพิเศษ")
    expect(levelOnForm("อำนวยการ ระดับสูง")).toBe("สูง")
    // so a move inside the range costs nothing
    expect(costOf(post("นิติกร", "ปฏิบัติการ"), post("นิติกร", "ชำนาญการ"))).toMatchObject({ increase: 0, needsOffset: false, exempt: null })
  })

  it("asks for posts to be given up when the level rises out of the range (ข้อ 7)", () => {
    const c = costOf(post("นักวิเคราะห์นโยบายและแผน", "ชำนาญการ"), post("นักวิเคราะห์นโยบายและแผน", "ชำนาญการพิเศษ"))
    expect(c).toEqual({ fromPay: 33_960, toPay: 49_790, increase: 15_830, exempt: null, needsOffset: true })
    expect(costOf(post("เจ้าพนักงานธุรการ", "ชำนาญงาน"), post("เจ้าพนักงานธุรการ", "อาวุโส"))).toMatchObject({ increase: 4_700, needsOffset: true })
    // a lower level, or the same pay, needs nothing
    expect(costOf(post("นิติกร", "ชำนาญการพิเศษ"), post("นิติกร", "ชำนาญการ"))).toMatchObject({ increase: 0, needsOffset: false })
    // a change of line of work that changes the type is costed the same way (การเปลี่ยนชื่อตำแหน่งในสายงาน ข้อ 6)
    expect(costOf(post("เจ้าพนักงานธุรการ", "ชำนาญงาน"), post("นักจัดการงานทั่วไป", "ปฏิบัติการ"))).toMatchObject({ fromPay: 28_400, toPay: 33_960, increase: 5_560, needsOffset: true })
  })

  it("knows the definitions that need no post given up though they cost more (การยุบเลิกตำแหน่ง ข้อ 3, ข้อ 8)", () => {
    const auditor = costOf(post("นักวิชาการตรวจสอบภายใน", "ปฏิบัติการ"), post("นักวิชาการตรวจสอบภายใน", "ชำนาญการพิเศษ"))
    expect(auditor).toMatchObject({ increase: 15_830, needsOffset: false })
    expect(auditor.exempt).toContain("3.3.4")
    // the same rise for another line of work is not exempt, nor is an auditor's rise above the range
    expect(costOf(post("นิติกร", "ปฏิบัติการ"), post("นิติกร", "ชำนาญการพิเศษ")).needsOffset).toBe(true)
    expect(costOf(post("นักวิชาการตรวจสอบภายใน", "ชำนาญการพิเศษ"), post("นักวิชาการตรวจสอบภายใน", "เชี่ยวชาญ")).needsOffset).toBe(true)
    // ข้อ 8: a director at the first level who heads a division, made from a vacant post
    const head = costOf(post("นักวิเคราะห์นโยบายและแผน", "ชำนาญการพิเศษ"), post("ผู้อำนวยการกอง", "อำนวยการ ระดับต้น"), { headOfDivision: true })
    expect(head).toMatchObject({ increase: 11_020, needsOffset: false })
    expect(head.exempt).toContain("ข้อ 8")
    expect(costOf(post("นักวิเคราะห์นโยบายและแผน", "ชำนาญการพิเศษ"), post("ผู้อำนวยการกลุ่ม", "อำนวยการ ระดับต้น")).needsOffset).toBe(true)
    // an executive post, and a director at the upper level (which is not exempt)
    expect(costOf(post("ผู้อำนวยการ", "อำนวยการ ระดับสูง"), post("ผู้ช่วยปลัดกระทรวงการคลัง", "บริหาร ระดับต้น")).exempt).toContain("3.1")
    expect(costOf(post("ผู้อำนวยการ", "อำนวยการ ระดับต้น"), post("ผู้อำนวยการ", "อำนวยการ ระดับสูง"), { headOfDivision: true })).toMatchObject({ increase: 18_430, needsOffset: true })
  })

  it("adds up the posts given up against the rise", () => {
    expect(coverage(15_830, [33_960])).toEqual({ sum: 33_960, covered: true, short: 0, remainder: 18_130 })
    // อาวุโส → ทักษะพิเศษ costs 54,440: one post of the lower range does not cover it, two do
    expect(costOf(post("นายช่างศิลป์", "อาวุโส"), post("นายช่างศิลป์", "ทักษะพิเศษ")).increase).toBe(54_440)
    expect(coverage(54_440, [28_400])).toMatchObject({ covered: false, short: 26_040 })
    expect(coverage(54_440, [28_400, 33_960])).toMatchObject({ covered: true, remainder: 7_920 })
    expect(coverage(0, [])).toMatchObject({ covered: true, sum: 0 })
  })
})
