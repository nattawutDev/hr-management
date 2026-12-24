import { hash } from "./board.data"

/** [mock] Between what a salary of each level is invented, baht a month, so nobody's reads out of place beside their post. */
const RANGE: Record<string, [number, number]> = {
  ปฏิบัติงาน: [12_000, 21_000],
  ชำนาญงาน: [15_000, 38_700],
  อาวุโส: [28_000, 54_800],
  ปฏิบัติการ: [18_000, 26_900],
  ชำนาญการ: [21_000, 43_600],
  ชำนาญการพิเศษ: [35_000, 58_300],
  เชี่ยวชาญ: [50_000, 69_000],
  ทรงคุณวุฒิ: [60_000, 76_800],
  "อำนวยการ ระดับต้น": [45_000, 59_500],
  "อำนวยการ ระดับสูง": [52_000, 70_300],
  "บริหาร ระดับต้น": [56_000, 74_300],
  "บริหาร ระดับสูง": [62_000, 76_800],
}
/**
 * [mock] A monthly salary in baht from a post's number and level, steady across reloads. The salary order's attached list
 * (`papers/develop.ts`) and the overview of บริหารวงเงินและค่าตอบแทน (`pay-board.ts`) both read it, so they agree. No
 * salary of a real person is kept in this prototype.
 */
export function salaryOf(postNo: string, level: string): number {
  const spread = (Number(postNo.replace(/\D/g, "")) * 2_731) % 32_000
  const plain = 18_000 + spread
  const [low, high] = RANGE[level] ?? [18_000, 50_000]
  return plain >= low && plain <= high ? plain : Math.round((low + (spread / 32_000) * (high - low)) / 10) * 10
}

/**
 * [mock] Who a round leaves out (A08B: a result too low, too few months at work, too many days of leave), about one in
 * fifty. The overview, the round's page and the order all count with it, so the order lists whom the stages say it does.
 */
export const leftOut = (id: string): boolean => hash(`raise|${id}`) % 100 < 2

/** The share of the salaries on the cut-off day that a round of raises may spend, as the flow's allocation names it ("ร้อยละ 3 หรือตามมติ ครม."). */
export const RAISE_SHARE = 0.03

/**
 * [mock] The allowance that goes with a post, baht a month, by the level the chart writes: the "other items" of a month's
 * pay. Only the levels where every post carries one; the lines of work that earn it below them are for สป.กค. to list.
 */
export const allowanceOf = (level: string): number =>
  ({ "บริหาร ระดับสูง": 14_500, "บริหาร ระดับต้น": 10_000, "อำนวยการ ระดับสูง": 10_000, "อำนวยการ ระดับต้น": 5_600, ทรงคุณวุฒิ: 13_000, เชี่ยวชาญ: 9_900 })[level] ?? 0

/**
 * [mock] Three people whose raise is in force while its money has not come, so the old salary is still what is paid:
 * the case the client worries about most (meetings of 14–22 Dec 2026). Baht a month, and how many months before this
 * fiscal year the raise took effect (raises take effect on 1 October and 1 April). How it is paid, at once or in parts,
 * and by which unit after a move, waits for the client, so nothing here pays it.
 */
const OWED: Record<string, { amount: number; before: number }> = {
  s084: { amount: 730, before: 0 },
  s115: { amount: 1_020, before: 0 },
  s025: { amount: 640, before: 6 },
}
/** What a person is owed by the month `at` of the fiscal year (0 for October), or null. */
export function owedOf(id: string, at: number): { before: number; months: number; amount: number; total: number } | null {
  const o = OWED[id]
  if (!o) return null
  const months = o.before + at + 1
  return { before: o.before, months, amount: o.amount, total: o.amount * months }
}
