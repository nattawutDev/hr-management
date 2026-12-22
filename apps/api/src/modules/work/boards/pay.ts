/**
 * [mock] A monthly salary in baht from a post number, steady across reloads. The salary order's attached list
 * (`papers/develop.ts`) and the overview of บริหารวงเงินและค่าตอบแทน (`pay-board.ts`) both read it, so they agree. No
 * salary of a real person is kept in this prototype.
 */
export const salaryOf = (postNo: string): number => 18_000 + ((Number(postNo.replace(/\D/g, "")) * 2_731) % 32_000)

/** The share of the salaries on the cut-off day that a round of raises may spend, as the flow's allocation names it ("ร้อยละ 3 หรือตามมติ ครม."). */
export const RAISE_SHARE = 0.03
