// What a change of a post costs, and whether vacant posts must be given up for it: the OCSC's rules of ว 2/2558
// (หนังสือสำนักงาน ก.พ. ที่ นร 1008/ว 2 ลงวันที่ 19 กุมภาพันธ์ 2558, "หลักเกณฑ์และเงื่อนไขการกำหนดตำแหน่ง"), read from the
// four PDFs the SA team sent on 11 Dec 2569. Pure: no database.
//
// The rules used here, each with where it stands in that document:
//   · ข้อ 7 of the general conditions, and ข้อ 6 of "การเปลี่ยนชื่อตำแหน่งในสายงาน": when a definition raises the cost of
//     staff, vacant posts that have money are given up, and their average pay must cover the rise; the pay of a post
//     is read from the table in เอกสารแนบ 6.
//   · คำอธิบายแบบ บอ. 1 ข้อ (5): a post defined as a range of levels counts at the top level of its range
//     ("ปฏิบัติการหรือชำนาญการ" is 33,960).
//   · "หลักเกณฑ์การยุบเลิกตำแหน่ง" ข้อ 3.1–3.4, and ข้อ 8 of the general conditions: the definitions that need no post
//     given up though they cost more.
//
// Not modelled, and said so on the screen: the position allowance for special reasons (the table's "เงินเพิ่ม*"), the
// two marked rows of a line of work (** the level's top salary, *** entitled to a position allowance), a resolution
// of the OCSC that lifts the duty (ข้อ 3.5), and the review of posts defined at two upper levels (หน้า 85).
import type { PostShape } from "@mofhr/contracts"

export const PAY_SOURCE = "ตารางแสดงค่าตอบแทนเฉลี่ยของตำแหน่งข้าราชการพลเรือนสามัญ เอกสารแนบ 6 ของหนังสือสำนักงาน ก.พ. ที่ นร 1008/ว 2 ลงวันที่ 19 กุมภาพันธ์ 2558"

export type PostType = "ทั่วไป" | "วิชาการ" | "อำนวยการ" | "บริหาร"
/**
 * The table as printed: baht a month, the column "รวม (ปัดเศษ)". `mark` is the table's own footnote mark on a row:
 * ** a line of work that the standard gives the level's top salary, *** a line of work entitled to a position
 * allowance. The second row of บริหาร ระดับสูง carries the larger position allowance (21,000).
 */
export const AVERAGE_PAY: { type: PostType; level: string; pay: number; mark?: "**" | "***" | "2" }[] = [
  { type: "ทั่วไป", level: "ปฏิบัติงาน", pay: 15_540 },
  { type: "ทั่วไป", level: "ชำนาญงาน", pay: 28_400 },
  { type: "ทั่วไป", level: "อาวุโส", pay: 33_100 },
  { type: "ทั่วไป", level: "อาวุโส", pay: 40_300, mark: "**" },
  { type: "ทั่วไป", level: "ทักษะพิเศษ", pay: 87_540 },
  { type: "วิชาการ", level: "ปฏิบัติการ", pay: 20_830 },
  { type: "วิชาการ", level: "ชำนาญการ", pay: 33_960 },
  { type: "วิชาการ", level: "ชำนาญการ", pay: 37_460, mark: "***" },
  { type: "วิชาการ", level: "ชำนาญการพิเศษ", pay: 49_790 },
  { type: "วิชาการ", level: "ชำนาญการพิเศษ", pay: 57_490, mark: "***" },
  { type: "วิชาการ", level: "เชี่ยวชาญ", pay: 77_450 },
  { type: "วิชาการ", level: "ทรงคุณวุฒิ", pay: 99_180 },
  { type: "วิชาการ", level: "ทรงคุณวุฒิ", pay: 100_530, mark: "**" },
  { type: "อำนวยการ", level: "ต้น", pay: 60_810 },
  { type: "อำนวยการ", level: "สูง", pay: 79_240 },
  { type: "บริหาร", level: "ต้น", pay: 117_780 },
  { type: "บริหาร", level: "สูง", pay: 137_670 },
  { type: "บริหาร", level: "สูง", pay: 159_870, mark: "2" },
]

/** The type of post and the level within it, from a level as this system writes it ("ชำนาญการ", "อำนวยการ ระดับสูง"). */
export function typeOf(level: string): { type: PostType; level: string } | null {
  const managed = /^(อำนวยการ|บริหาร) ระดับ(ต้น|สูง)$/.exec(level)
  if (managed) return { type: managed[1] as PostType, level: managed[2]! }
  const row = AVERAGE_PAY.find((r) => r.level === level && (r.type === "ทั่วไป" || r.type === "วิชาการ"))
  return row ? { type: row.type, level } : null
}

/** The ranges of levels the office's posts are defined in: the entry level and the one above it. */
const RANGES: string[][] = [
  ["ปฏิบัติการ", "ชำนาญการ"],
  ["ปฏิบัติงาน", "ชำนาญงาน"],
]
/** The level as a report form writes it: a range for a post defined as one ("ปฏิบัติการหรือชำนาญการ"). */
export function levelOnForm(level: string): string {
  const range = RANGES.find((r) => r.includes(level))
  return range ? range.join("หรือ") : (typeOf(level)?.level ?? level)
}
/**
 * The average pay of a post at this level, in baht a month, or null for a level the table does not have. A post in a
 * range counts at the top of its range; the unmarked row is used.
 */
export function payOf(level: string): number | null {
  const t = typeOf(level)
  if (!t) return null
  const top = RANGES.find((r) => r.includes(level))?.at(-1) ?? t.level
  return AVERAGE_PAY.find((r) => r.type === t.type && r.level === top && !r.mark)?.pay ?? null
}

export interface CostCheck {
  fromPay: number
  toPay: number
  /** Baht a month the change adds; 0 when it adds nothing or saves. */
  increase: number
  /** Why no post need be given up though the cost rises, with its clause; null when there is no such reason. */
  exempt: string | null
  /** Vacant posts must be given up, and their average pay must reach `increase`. */
  needsOffset: boolean
}

const AUDITOR = "นักวิชาการตรวจสอบภายใน"
const AUDITOR_RANGE = ["ปฏิบัติการ", "ชำนาญการ", "ชำนาญการพิเศษ"]

/**
 * The cost of taking a post from one shape to another. `headOfDivision`: the post is the head of a unit that the
 * ministerial regulation names as a division or its equal (ข้อ 8).
 */
export function costOf(from: Pick<PostShape, "title" | "level">, to: Pick<PostShape, "title" | "level">, ctx: { headOfDivision?: boolean } = {}): CostCheck {
  const fromPay = payOf(from.level)
  const toPay = payOf(to.level)
  if (fromPay === null || toPay === null) throw new Error(`no average pay for level "${fromPay === null ? from.level : to.level}"`)
  const increase = Math.max(0, toPay - fromPay)
  let exempt: string | null = null
  if (increase > 0) {
    const t = typeOf(to.level)!
    if (t.type === "บริหาร") exempt = "เป็นการกำหนดตำแหน่งประเภทบริหาร (หลักเกณฑ์การยุบเลิกตำแหน่ง ข้อ 3.1)"
    else if (t.type === "อำนวยการ" && t.level === "ต้น" && ctx.headOfDivision) exempt = "เป็นตำแหน่งประเภทอำนวยการ ระดับต้น ซึ่งเป็นหัวหน้าส่วนราชการที่มีฐานะเป็นกองหรือเทียบกองตามกฎกระทรวงแบ่งส่วนราชการ (หลักเกณฑ์และเงื่อนไขการกำหนดตำแหน่ง ข้อ 8 และหลักเกณฑ์การยุบเลิกตำแหน่ง ข้อ 3.2)"
    else if (to.title === AUDITOR && AUDITOR_RANGE.includes(to.level) && AUDITOR_RANGE.includes(from.level)) exempt = "เป็นตำแหน่งนักวิชาการตรวจสอบภายใน ในกรอบระดับปฏิบัติการหรือชำนาญการหรือชำนาญการพิเศษ (หลักเกณฑ์การยุบเลิกตำแหน่ง ข้อ 3.3.4)"
  }
  return { fromPay, toPay, increase, exempt, needsOffset: increase > 0 && !exempt }
}

/** What the posts given up are worth against the rise: the sum, whether it covers, and what is left over. */
export function coverage(increase: number, pays: number[]): { sum: number; covered: boolean; short: number; remainder: number } {
  const sum = pays.reduce((a, b) => a + b, 0)
  return { sum, covered: sum >= increase, short: Math.max(0, increase - sum), remainder: Math.max(0, sum - increase) }
}

/** 33960 → "33,960" */
export const baht = (n: number): string => n.toLocaleString("en-US")
