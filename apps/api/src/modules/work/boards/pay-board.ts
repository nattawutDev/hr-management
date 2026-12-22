import type { BoardBlock, BoardDto, BoardPersonDto } from "@mofhr/contracts"
import { graphOf, type Graph, who } from "../engine"
import { SYSTEMS } from "../systems"
import type { Ctx, Staff, Work } from "./boards"
import { otPlanOf, otTotals } from "./ot"
import { allotted, change, fiscalMonths, fiscalOf, monthOf, MONTHS, n, sameDaysBefore, shortOf } from "./ot-board"
import { RAISE_SHARE, salaryOf } from "./pay"

/**
 * What บริหารวงเงินและค่าตอบแทน shows above its list (22 Dec 2026), laid out after the lead's reference of that day, a
 * Dribbble resource planner (the lead: "การบริหารวงเงินและค่าตอบแทน แรงบันดาลใจ จาก …mp4"): people as cards to pick, by
 * unit, and each one picked as a coloured row across the weeks, its total at the end and the sum at the foot. Here the
 * weeks are the fiscal year's months and a cell is what the person is paid that month: the salary and the overtime the
 * system ค่าล่วงเวลา counted (`ot.ts`). Above it the figures the flow M8A works with (the salaries the round's budget is
 * a share of, the budget itself at "ร้อยละ 3" by the allocation's own words, overtime against its allotment), the stage
 * of the newest round, and what waits for the role. Pure.
 *
 * [mock] The salary (`pay.ts`, a function of the post's number, as on the salary order's list), and that it stays the
 * same all year (no raise of a round is carried into the months); the overtime and its allotment as on ค่าล่วงเวลา.
 */

type Sized = BoardDto["blocks"][number]
const S = (size: 1 | 2 | 3, block: BoardBlock): Sized => ({ size, block })
type AlertRow = Extract<BoardBlock, { kind: "alerts" }>["rows"][number]
type Cell = { salary: number; ot: number } | null

/** The stages of a round of raises, by the boxes of M8A and then M8B it waits at. */
const ROUND_STAGES: { label: string; boxes: string[] }[] = [
  { label: "เปิดรอบและดึงข้อมูล", boxes: ["A01", "A02", "A03", "A04"] },
  { label: "ตั้งสูตรและตรวจสิทธิ", boxes: ["A05", "A06", "A07", "A08", "A08B"] },
  { label: "จัดสรรและทดสอบวงเงิน", boxes: ["A09", "A10", "A10B", "A11"] },
  { label: "จัดทำบัญชีแนบท้ายคำสั่ง", boxes: ["A12", "A13", "A14"] },
  { label: "ลงนามและแจ้งผล", boxes: ["A15", "A15B", "A16"] },
  { label: "เบิกจ่ายและส่งกรมบัญชีกลาง", boxes: ["B01", "B02", "B03", "B04", "B08", "B09", "B10", "B11", "B12", "B13", "B13A"] },
]
const stageOf = (w: Work) => (w.open ? Math.max(0, ROUND_STAGES.findIndex((s) => w.active.some((b) => s.boxes.includes(b)))) : ROUND_STAGES.length)

let graph: Graph | null = null
/** Whose turn a box is, by the system's lanes; null for a box the flows no longer have. */
function turnOf(box: string) {
  graph ??= graphOf(SYSTEMS.pay)
  return graph.boxes.has(box) ? who(graph, box) : null
}

/** The post a person holds, for their salary. */
const salaryFor = (c: Ctx, s: Staff) => salaryOf(c.posts.find((p) => p.holder === s.id)?.no ?? s.id)
const card = (s: Staff): BoardPersonDto & { post: string; unitId: string } => ({ id: s.id, name: s.name, photo: s.photo, title: `${s.post} · ${s.unit}`, post: s.post, unitId: divisionOf(s.unitId) })
/** A division is the units whose code begins as its own ("sbk" for "sbk4a"), as the board's scope reads a director's. */
const divisionOf = (unitId: string) => /^[a-z]+/.exec(unitId)?.[0] ?? unitId

/** Each person's months of the fiscal year: their salary and the overtime counted, null for a month ahead. */
function yearOf(c: Ctx, people: Staff[]) {
  const today = c.now.day
  const month = today.slice(0, 7)
  const months = fiscalMonths(today)
  const pay: Record<string, Cell[]> = {}
  for (const p of people) {
    const salary = salaryFor(c, p)
    pay[p.id] = months.map((m) => (m <= month ? { salary, ot: otTotals(otPlanOf(p.id, m, today)).pay } : null))
  }
  return {
    months: months.map((m) => ({ label: shortOf(m), full: monthOf(`${m}-01`), ...(m === month ? { now: true } : {}) })),
    pay,
    index: months.indexOf(month),
  }
}
const ytdOf = (cells: Cell[]) => cells.reduce((a, x) => a + (x ? x.salary + x.ot : 0), 0)
const otOf = (cells: Cell[]) => cells.reduce((a, x) => a + (x?.ot ?? 0), 0)

export function payBoard(c: Ctx): BoardDto {
  return c.role === "emp" ? payMine(c) : payUnit(c)
}

function payMine(c: Ctx): BoardDto {
  const today = c.now.day
  const month = today.slice(0, 7)
  const y = yearOf(c, [c.self])
  const cells = y.pay[c.self.id]!
  const now = cells[y.index]!
  const before = otTotals(sameDaysBefore(c.self.id, today)).pay
  const own = c.work.filter((w) => w.personId === c.self.id)
  const alerts: AlertRow[] = own
    .filter((w) => w.open)
    .map((w) => {
      const mine = w.active.some((b) => turnOf(b) === "emp")
      return { tone: mine ? "warn" : "info", text: `${c.kindName[w.kind] ?? "เรื่อง"} ${w.no} ${mine ? "รอคุณดำเนินการ" : "อยู่ระหว่างการเงินตรวจสอบ"}`, strong: w.no, action: { label: mine ? "เปิดเรื่อง" : "ติดตามเรื่อง", href: `/work/pay/${w.no}` } }
    })
  return {
    blocks: [
      S(3, {
        kind: "stats",
        items: [
          { icon: "money", label: "เงินเดือน", value: n(now.salary), unit: "บาท", caption: "ต่อเดือน" },
          { icon: "clock", label: `ค่าล่วงเวลาเดือน${MONTHS[Number(month.slice(5, 7)) - 1]}`, value: n(now.ot), unit: "บาท", delta: change(now.ot, before), tip: "เทียบกับวันเดียวกันของเดือนก่อน" },
          { icon: "calendar", label: `รับแล้วปีงบประมาณ ${fiscalOf(today)}`, value: n(ytdOf(cells)), unit: "บาท", caption: `${y.index + 1} เดือน · เงินเดือนและค่าล่วงเวลา` },
          { icon: "check", label: "เรื่องของคุณที่ดำเนินการอยู่", value: n(own.filter((w) => w.open).length), unit: "เรื่อง", caption: "เบิกเงินสำรองจ่าย · พักชำระหนี้" },
        ],
      }),
      S(3, {
        kind: "payroll",
        title: `ค่าตอบแทนของคุณ · ปีงบประมาณ ${fiscalOf(today)}`,
        subtitle: "เงินเดือนและค่าล่วงเวลาที่ระบบนับได้ในแต่ละเดือน",
        units: [],
        people: [card(c.self)],
        picked: [c.self.id],
        pickable: false,
        months: y.months,
        pay: y.pay,
      }),
      S(3, { kind: "alerts", title: "เรื่องที่ควรดู", rows: alerts, empty: "ไม่มีเรื่องที่รอคุณ · ยื่นเบิกเงินสำรองจ่ายหรือหนังสือพักชำระหนี้ได้จากรายการด้านล่าง" }),
    ],
  }
}

function payUnit(c: Ctx): BoardDto {
  const today = c.now.day
  const month = today.slice(0, 7)
  const y = yearOf(c, c.scope)
  const salaries = c.scope.reduce((a, p) => a + y.pay[p.id]![y.index]!.salary, 0)
  const budget = Math.round((salaries * RAISE_SHARE) / 10) * 10
  const otNow = c.scope.reduce((a, p) => a + y.pay[p.id]![y.index]!.ot, 0)
  const otBefore = otTotals(c.scope.flatMap((p) => sameDaysBefore(p.id, today))).pay
  const limit = allotted(c.scope.length)
  const otMonths = y.months.map((_, i) => (i <= y.index ? c.scope.reduce((a, p) => a + (y.pay[p.id]![i]?.ot ?? 0), 0) : null))
  const otYear = otMonths.reduce<number>((a, x) => a + (x ?? 0), 0)

  const rounds = c.work.filter((w) => w.kind === "round")
  const openRounds = rounds.filter((w) => w.open)
  const latest = openRounds[0] ?? rounds[0]
  const at = latest ? stageOf(latest) : -1

  // the units to pick by, in the order of the chart, and the rows shown first: those paid most overtime this year
  const units = new Map<string, { id: string; name: string; count: number }>()
  for (const p of c.scope) {
    const id = divisionOf(p.unitId)
    const u = units.get(id) ?? { id, name: c.posts.find((x) => x.unitId === id)?.unit ?? p.unit, count: 0 }
    u.count++
    units.set(id, u)
  }
  const picked = c.scope
    .map((p) => ({ id: p.id, ot: otOf(y.pay[p.id]!) }))
    .toSorted((a, b) => b.ot - a.ot)
    .slice(0, 4)
    .map((x) => x.id)

  const alerts: AlertRow[] = []
  for (const w of c.work.filter((x) => x.open && x.active.some((b) => turnOf(b) === c.role))) {
    const who = w.personId ? c.scope.find((p) => p.id === w.personId)?.name : undefined
    alerts.push({ tone: "warn", text: `${c.kindName[w.kind] ?? "เรื่อง"} ${w.no}${who ? ` ของ${who}` : ""} รอคุณดำเนินการ${w.kind === "round" ? ` · ขั้น${ROUND_STAGES[stageOf(w)]?.label ?? ""}` : ""}`, strong: w.no, action: { label: "เปิดงาน", href: `/work/pay/${w.no}` } })
  }
  otMonths.forEach((v, i) => {
    if (v !== null && v > limit) alerts.push({ tone: "danger", text: `ค่าล่วงเวลาเดือน${y.months[i]!.full} ${n(v)} บาท เกินวงเงินที่จัดสรร ${n(v - limit)} บาท`, strong: `เกินวงเงินที่จัดสรร ${n(v - limit)} บาท`, action: { label: "ดูค่าล่วงเวลา", href: "/work/overtime" } })
  })

  return {
    blocks: [
      S(3, {
        kind: "stats",
        items: [
          { icon: "money", label: "เงินเดือนรวมต่อเดือน", value: n(salaries), unit: "บาท", caption: `${n(c.scope.length)} คน · ${c.scopeName}` },
          { icon: "check", label: "วงเงินเลื่อนเงินเดือนรอบนี้", value: n(budget), unit: "บาท", caption: `ร้อยละ ${RAISE_SHARE * 100} ของเงินเดือนรวม` },
          { icon: "clock", label: `ค่าล่วงเวลาเดือน${MONTHS[Number(month.slice(5, 7)) - 1]}`, value: n(otNow), unit: "บาท", delta: change(otNow, otBefore, true), tip: "เทียบกับวันเดียวกันของเดือนก่อน" },
          { icon: "calendar", label: "ค่าล่วงเวลาสะสม", value: n(otYear), unit: "บาท", caption: `ปีงบประมาณ ${fiscalOf(today)} · วงเงิน ${n(limit * 12)} บาท` },
        ],
      }),
      S(3, {
        kind: "payroll",
        title: "ค่าตอบแทนรายบุคคล",
        subtitle: `เลือกบุคลากรเพื่อดูเงินเดือนและค่าล่วงเวลาแต่ละเดือนของปีงบประมาณ ${fiscalOf(today)}`,
        units: [...units.values()],
        people: c.scope.map(card),
        picked,
        pickable: true,
        months: y.months,
        pay: y.pay,
      }),
      S(2, { kind: "alerts", title: "เรื่องที่ควรดู", rows: alerts, empty: "ไม่มีเรื่องที่รอคุณ และค่าล่วงเวลาทุกเดือนอยู่ในวงเงิน" }),
      S(1, {
        kind: "steps",
        title: "รอบเลื่อนเงินเดือน",
        subtitle: latest ? `${latest.no}${latest.open ? "" : " · ปิดรอบแล้ว"}` : "เปิดรอบได้ปีละ 2 รอบ",
        items: ROUND_STAGES.map((s, i) => ({ label: s.label, state: (!latest ? "next" : i < at ? "done" : i === at ? "now" : "next") as "done" | "now" | "next" })),
      }),
    ],
  }
}
