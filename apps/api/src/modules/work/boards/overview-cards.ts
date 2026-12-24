import type { AwayTodayDto, LastPaidDto } from "@mofhr/contracts"
import type { Ctx } from "./boards"
import { ROUND, type Stamp, isWorkday } from "./board.data"
import { payBoard } from "./pay-board"
import { rosterOrder } from "./person-month"

/**
 * What the executive dashboard shows of the time and pay pages (the meeting of 21 Dec 2026: how much was paid last, and
 * who is absent, on leave or late today). Taken from what those pages are drawn from, so that a card and its page give
 * the same figures; `overview-cards.spec.ts` holds them together. Pure.
 */

/** Who is not in or came late today, in the order of the time page's list. Null once the demo's own person has left. */
export function awayToday(c: Ctx): AwayTodayDto | null {
  if (c.gone) return null
  const order = rosterOrder(c.role === "emp" ? { ...c, scope: [c.self] } : c)
  const rows = (is: (s: Stamp) => boolean, note: (s: Stamp) => string = () => "") =>
    order.filter((x) => is(x.s)).map(({ p, s }) => ({ person: { id: p.id, name: p.name, photo: p.photo, title: `${p.post} · ${p.unit}` }, unit: p.unit, note: note(s) }))
  return {
    off: !isWorkday(c.now.day),
    people: order.length,
    came: order.filter((x) => x.s.in !== null).length,
    duty: order.filter((x) => x.s.code === "OD").length,
    groups: [
      // as on the time page: before the day's work begins nobody is missing yet
      { key: "absent", label: "ยังไม่ลงเวลาเข้า", rows: rows((s) => s.code === "MI" || (s.code === "WAIT" && c.now.minute > ROUND.from)) },
      { key: "leave", label: "ลา", rows: rows((s) => s.code === "LV", (s) => s.leave ?? "") },
      { key: "late", label: "มาสาย", rows: rows((s) => s.code === "PL", (s) => `สาย ${s.in! - ROUND.from} นาที`) },
    ],
  }
}

/**
 * The last month paid: the one before the month under way, whose overtime is still being counted. Null when the fiscal
 * year has none yet. [mock] That everyone's money went out in full; the figures are the pay page's, invented there.
 */
export function lastPaid(c: Ctx): LastPaidDto | null {
  if (c.gone) return null
  const block = payBoard(c).blocks.map((b) => b.block).find((b) => b.kind === "payroll")
  if (block?.kind !== "payroll") return null
  const at = block.months.findLastIndex((m) => !m.now)
  if (at < 0) return null
  const sum = (i: number, key: "salary" | "ot" | "other") => Object.values(block.pay).reduce((a, months) => a + months[i]![key], 0)
  const whole = (i: number) => sum(i, "salary") + sum(i, "ot") + sum(i, "other")
  const owed = block.people.flatMap((p) => (p.owed ? [p.owed.total] : []))
  return {
    month: block.months[at]!.full,
    people: block.people.length,
    total: whole(at),
    parts: [
      { label: "เงินเดือน", amount: sum(at, "salary") },
      { label: block.people.find((p) => p.other)?.other ?? "รายการอื่น", amount: sum(at, "other") },
      { label: "ค่าล่วงเวลา", amount: sum(at, "ot") },
    ].filter((p) => p.amount),
    before: at ? { month: block.months[at - 1]!.full, total: whole(at - 1) } : null,
    owed: owed.length ? { people: owed.length, amount: owed.reduce((a, x) => a + x, 0) } : null,
  }
}
