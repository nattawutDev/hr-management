// Whether the person about to be appointed still has the right to it, asked of the agency that owns the list twice:
// before the letter that calls them to report (boxes B08–B10), and again on the day they report (B14–B16), because in
// the days between they may have been appointed elsewhere or the list may have run out. The conditions are compared one
// by one and the answer proposed with its reasons; the review of 16 Dec 2569 found the person answering "has / has not"
// from nowhere. Pure: the day is passed in.
//
// The conditions: the list lives two years and ends when a newer one of the same post is announced (ว 17/2556 ข้อ 5.5);
// a person loses the right when struck off it, when they have told its owner they will take a post from it, or when they
// have already been appointed from it (ว 27/2566 ข้อ 4.7.1–4.7.3). These are data the owner holds, as the SA's M3B says.
import { thDate } from "../../../shared/dates"
import { type Line, expired, listedOn } from "./lists"
import { type CaseState, current } from "./machine"

/** Why someone no longer has the right, as the owner's answer records it. */
export const LOST = ["แจ้งรับการบรรจุที่ส่วนราชการอื่นจากบัญชีนี้แล้ว", "ได้รับการบรรจุจากบัญชีนี้แล้ว", "ถูกยกเลิกการขึ้นบัญชี", "บัญชีหมดอายุหรือถูกยกเลิก"] as const
type Cause = (typeof LOST)[number]

/**
 * [mock] What the owner's register holds of two of the fifteen names, so that the check can be seen finding something:
 * the first had already said yes to another agency; the seventh is appointed elsewhere between the two checks, which is
 * what the second one is for. With the marks the sheet opens with they stand second and third, so the first called
 * keeps their right and the main line runs on.
 */
const REGISTER: Record<number, { from: 1 | 2; cause: Cause }> = { 1: { from: 1, cause: LOST[0] }, 7: { from: 2, cause: LOST[1] } }

/** The conditions of one round, compared for the person being called; none when nobody is. */
export function rightsOf(k: CaseState, round: 1 | 2, day: string): { lines: Line[]; cause: Cause | null } {
  const who = current(k)
  const list = k.lists[k.listIdx ?? -1]
  if (!who) return { lines: [], cause: null }
  const known = REGISTER[who.no]
  const found = known && known.from <= round ? known.cause : null
  const over = !!list && expired(list, day)
  const report = [...k.log].reverse().find((e) => e.box === "B12")?.data?.reportAt
  const lines: Line[] = [
    // the day on the call letter, which box B13 has just answered to
    ...(round === 2 ? [{ label: "มารายงานตัวตามกำหนด", value: report ? `นัดไว้วันที่ ${thDate(report)}` : "มารายงานตัวแล้ว", ok: true }] : []),
    { label: "บัญชียังไม่หมดอายุ (ไม่เกิน 2 ปี)", value: list ? `ขึ้นบัญชี ${thDate(listedOn(list))} ${over ? "หมดอายุ" : "ใช้ได้ถึง"} ${thDate(list.expires)}` : "ไม่มีข้อมูลบัญชี", ok: !over },
    { label: "บัญชียังไม่ถูกยกเลิก", value: "ไม่มีการขึ้นบัญชีใหม่ในตำแหน่งเดียวกัน", ok: true },
    { label: "ยังมีชื่ออยู่ในบัญชี", value: found === LOST[2] ? LOST[2] : "ไม่ถูกยกเลิกการขึ้นบัญชี", ok: found !== LOST[2] },
    { label: "ไม่ได้แจ้งรับการบรรจุที่อื่นหรือสละสิทธิ", value: found === LOST[0] ? LOST[0] : "ไม่พบการแจ้ง", ok: found !== LOST[0] },
    { label: "ยังไม่ได้รับการบรรจุจากบัญชีนี้", value: found === LOST[1] ? LOST[1] : "ไม่พบคำสั่งบรรจุ", ok: found !== LOST[1] },
  ]
  return { lines, cause: found ?? (over ? LOST[3] : null) }
}
