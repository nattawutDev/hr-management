import { type BoardBlock, type BoardDto, type BoardPersonDto, type BoardTone, type PostBlockKind, type RoleKey, type VacancyState, type WorkSummaryDto, holdLabel } from "@mofhr/contracts"
import { addDays, thDate, thDates } from "../../../shared/dates"
import type { LeaveAsked } from "../leave/leave"
import { OPEN, SWAP, type Target } from "../move/move"
import {
  CLASSES, CODES, LEAVE_TYPES, type LeaveType, ROUND, type Stamp, clock, daysIn, fiscalOf, hash, isWorkday, monthsBetween, shiftYears, span, stampOf, trackOf, weekdayName,
} from "./board.data"
import { careerBoard } from "./career-board"
import { overtimeBoard } from "./ot-board"
import { payBoard } from "./pay-board"
import { AXIS, DAY_LEGEND, LUNCH, byType, leaveTaken, monthDays, monthFigures, rosterOrder, vacationOf } from "./person-month"
import { hippsBoard, stageBoard } from "./stage-board"

/**
 * What the six systems built on 21 Dec 2026 night show above their list (the lead: "เน้น UX ที่ดี เพื่อใช้งาน present
 * เป็นหลัก"; the pictures they sent: a month of one person's time as bars on a day, a table of who came in today, leave
 * left as figures, people against a criterion as a bar). Pure: the service reads the people and the work and passes
 * them in. The civil servant (`emp`) sees their own; every other role the people it looks after. Which figures are the
 * system's own work and which are invented is said beside each ([mock] reads `board.data.ts`).
 */

export interface Staff {
  id: string
  name: string
  photo: string | null
  post: string
  level: string
  unitId: string
  unit: string
  startedAt: string
  retireAt: string
  bornAt: string | null
  education: string
}

export interface Work {
  no: string
  kind: string
  personId: string | null
  open: boolean
  active: string[]
  /** The boxes the work has passed, in order (its log). */
  passed: string[]
  startedAt: string
  /** What its steps recorded, for the career path's own criteria. */
  values?: Record<string, string>
  /** Whom it is about, in service or not, what of, and the steps it waits at, for the stages of `stage-board.ts`. */
  who?: BoardPersonDto
  about?: string
  waits?: WorkSummaryDto["waiting"]
  /** A request for leave: which, its days and whether it is allowed (`leave.ts`). */
  leave?: LeaveAsked
}

/** A post of the chart, held or vacant, in the scope of the board. */
export interface Post {
  no: string
  /** The line of work without the level ("นักทรัพยากรบุคคล"). */
  title: string
  /** As written on an order, with the level where it is joined on. */
  fullTitle: string
  level: string
  unitId: string
  unit: string
  holder: string | null
  /** null when the post is held. */
  vacancy: VacancyState | null
  blockKind: PostBlockKind | null
  /** What recruits for it (R…, E…, S…, G…), when something does. */
  caseNo: string | null
  /** Why nothing can be started on it, in words, when it is blocked. */
  note: string | null
}

export interface Ctx {
  role: RoleKey
  now: { day: string; minute: number }
  self: Staff
  /** The people the role looks after: the division of the demo's person for a director, everyone for the rest. */
  scope: Staff[]
  scopeName: string
  /** The chart's posts in the same scope, held and vacant. */
  posts: Post[]
  /** The system's work, newest first. */
  work: Work[]
  kindName: Record<string, string>
  /** Work of another system a board points at (the cases of illness of `exit` for the leave board, the leave for the time board's month, the cases of discipline for HiPPS). */
  related: Work[]
  /** Results in the evaluation system, by person and round, for the career path and HiPPS. */
  results?: Map<string, Record<string, string>>
  /** Where the civil servant could move to, as the form of การโอนย้าย offers it. */
  targets?: Target[]
  /** The demo's own person once they hold no post here (they left, or were transferred): `goneBoard`. */
  gone?: { id: string; status: string }
}

type Sized = BoardDto["blocks"][number]
const S = (size: 1 | 2 | 3, block: BoardBlock): Sized => ({ size, block })
const person = (s: Staff): BoardPersonDto => ({ id: s.id, name: s.name, photo: s.photo, title: `${s.post} · ${s.unit}` })
const n = (x: number) => x.toLocaleString("th-TH")
const waitsAt = (w: Work, boxes: string[]) => w.open && w.active.some((b) => boxes.includes(b))
const boxNo = (b: string) => Number(/\d+/.exec(b)?.[0] ?? 0)

export const BOARDS: Record<string, (c: Ctx) => BoardDto> = {
  time: (c) => (c.role === "emp" ? timeMine(c) : timeUnit(c)),
  leave: (c) => (c.role === "emp" ? leaveMine(c) : leaveUnit(c)),
  // drawn in its own file since 22 Dec 2026 (the lead's reference of a careers page)
  career: (c) => careerBoard(c),
  qual: (c) => (c.role === "emp" ? qualMine(c) : qualUnit(c)),
  decor: (c) => (c.role === "emp" ? decorMine(c) : decorUnit(c)),
  exit: (c) => (c.role === "emp" ? exitMine(c) : exitUnit(c)),
  // the two of 22 Dec 2026: the workforce is the office's whatever the role (only สบค. and the executive open it)
  workforce: (c) => workforceBoard(c),
  relocate: (c) => (c.role === "emp" ? relocateMine(c) : relocateUnit(c)),
  // ค่าล่วงเวลา (22 Dec 2026) is drawn in its own file
  overtime: (c) => overtimeBoard(c),
  // บริหารวงเงินและค่าตอบแทน (22 Dec 2026, the lead's reference of a resource planner) is drawn in its own file
  pay: (c) => payBoard(c),
  // who is at which stage of the long paths about one person (24 Dec 2026), in their own file
  hipps: (c) => hippsBoard(c),
  discipline: stageBoard("discipline"),
  develop: stageBoard("develop"),
  grievance: stageBoard("grievance"),
  appeal: stageBoard("appeal"),
}

/** The civil servant's page of any system after they have gone: it says so, instead of drawing somebody else's figures. */
export const goneBoard = (who: { id: string; status: string }): BoardDto => ({
  blocks: [
    S(3, {
      kind: "spot",
      eyebrow: "บัญชีผู้ใช้ปิดแล้ว",
      title: "สถานะของคุณในสำนักงาน",
      value: who.status,
      caption: "เริ่มเรื่องใหม่ไม่ได้ แต่ยังเปิดดูทะเบียนประวัติและเรื่องเดิมได้",
      tone: "neutral",
      facts: [],
      action: { label: "ดูทะเบียนประวัติ", href: `/people/${who.id}` },
    }),
  ],
})

// ── ระบบบันทึกเวลา ─────────────────────────────────────────────────────────────────────────────────────

/** "ธ.ค. 2569": the month of a day, to follow the word เดือน with a space. */
const monthName = (day: string) => thDate(day).split(" ").slice(1).join(" ")
/** The page that opens a person's month beside a system's page (`person-month.ts`). */
const openPerson = (system: string, id: string, month?: string) => `/work/${system}?person=${id}${month ? `&month=${month}` : ""}`

function timeMine(c: Ctx): BoardDto {
  const me = c.self
  const first = `${c.now.day.slice(0, 8)}01`
  const days = daysIn(first, c.now.day).map((d) => ({ d, s: stampOf(me.id, d, c.now) }))
  const t = days.at(-1)!.s
  const fixes = c.work.filter((w) => w.open && w.personId === me.id && w.kind === "fix").length
  return {
    blocks: [
      S(1, {
        kind: "spot",
        eyebrow: `วันนี้ · ${weekdayName(c.now.day)} ${thDate(c.now.day)}`,
        title: "เวลาปฏิบัติราชการวันนี้",
        value: t.in !== null ? clock(t.in) : CODES[t.code]!.name,
        ...(t.in !== null ? { unit: "น." } : {}),
        caption: t.code === "HD" ? "วันหยุดราชการ" : t.in !== null ? `ลงเวลาเข้าแล้ว · ${t.channel}` : t.code === "LV" ? `${t.leave} · อนุญาตแล้ว` : "รอบเวลา 08:30–16:30 น.",
        tone: CODES[t.code]!.tone,
        facts: [
          { label: "รอบเวลาปฏิบัติราชการ", value: `${clock(ROUND.from)}–${clock(ROUND.to)} น.` },
          { label: "เวลาออก", value: t.out !== null ? `${clock(t.out)} น.` : t.in !== null ? "ยังไม่ลงเวลาออก" : "–" },
          { label: "คำขอแก้ไขเวลาที่รอพิจารณา", value: `${n(fixes)} รายการ` },
        ],
        action: { label: "ขอแก้ไขเวลา", href: "/work/time/new/fix" },
      }),
      // the six figures of the lead's reference of 22 Dec 2026, each against the same days of the month before
      S(2, { kind: "figures", title: `สรุปเดือน ${monthName(c.now.day)} ถึงวันนี้`, items: monthFigures(me, c, first, c.now.day) }),
      S(3, {
        kind: "days",
        title: "เวลาเข้า–ออกรายวัน",
        subtitle: `เดือน ${monthName(c.now.day)} · ดูเป็นปฏิทินทั้งเดือน หรือเป็นแถบเวลารายวัน`,
        axis: AXIS,
        round: ROUND,
        lunch: LUNCH,
        days: monthDays(me, c, first),
        today: c.now.day,
        legend: DAY_LEGEND,
        ...(t.in !== null && t.out === null ? { now: c.now.minute } : {}),
        more: { label: "ดูเดือนก่อนหน้า", href: openPerson("time", me.id, shiftYears(first, 0, -1).slice(0, 7)) },
      }),
    ],
  }
}

function timeUnit(c: Ctx): BoardDto {
  const order = rosterOrder(c)
  const workday = isWorkday(c.now.day)
  const inNow = order.filter((x) => x.s.in !== null).length
  const away = order.filter((x) => x.s.code === "LV" || x.s.code === "OD").length
  const notIn = order.filter((x) => x.s.code === "MI" || (x.s.code === "WAIT" && c.now.minute > ROUND.from)).length
  const pending = c.work.filter((w) => waitsAt(w, ["C06", "C07"])).length
  // the month's close: where the period's piece of work waits (E01 is opened on the first working day)
  const close = c.work.find((w) => w.kind === "close")
  const at = close?.open ? Math.max(...close.active.map(boxNo)) : close ? 99 : 0
  const stages: { label: string; caption: string; upTo: number }[] = [
    { label: "ตรวจความพร้อม", caption: "ชุดข้อมูลกระดาษและคิวข้อผิดพลาด", upTo: 4 },
    { label: "สรุปรายเดือน", caption: "ระบบจัดทำสรุปรายบุคคล", upTo: 5 },
    { label: "เจ้าของเวลารับทราบ", caption: "แต่ละคนตรวจสรุปของตน", upTo: 6 },
    { label: "ผู้บังคับบัญชารับรอง", caption: "รับรองสรุปของผู้ใต้บังคับบัญชา", upTo: 7 },
    { label: "ปิดงวด", caption: "HR Admin ปิดงวด แก้ไขไม่ได้", upTo: 8 },
    { label: "ส่งข้อมูลและรายงาน", caption: "ค่าล่วงเวลา ประเมินผล เลื่อนเงินเดือน", upTo: 11 },
  ]
  // [mock] late arrivals of the month so far, by unit for the office and by person for a division
  const first = `${c.now.day.slice(0, 8)}01`
  const month = daysIn(first, c.now.day)
  const lateOf = new Map(c.scope.map((p) => [p.id, month.filter((d) => stampOf(p.id, d, c.now).code === "PL").length]))
  const byUnit = new Map<string, number>()
  if (c.role === "div") for (const p of c.scope) byUnit.set(p.name, lateOf.get(p.id)!)
  else for (const p of c.scope) byUnit.set(p.unit, (byUnit.get(p.unit) ?? 0) + lateOf.get(p.id)!)
  const late = [...byUnit.entries()].filter(([, v]) => v > 0).toSorted((a, b) => b[1] - a[1]).slice(0, 6)
  const minute = (m: number | null) => m ?? 24 * 60
  return {
    blocks: [
      S(3, {
        kind: "figures",
        title: `วันนี้ · ${weekdayName(c.now.day)} ${thDate(c.now.day)} · ${c.scopeName} ${n(c.scope.length)} คน`,
        items: workday
          ? [
              { label: "ลงเวลาเข้าแล้ว", value: n(inNow), unit: `/ ${n(c.scope.length)} คน`, caption: `ร้อยละ ${Math.round((inNow / Math.max(1, c.scope.length)) * 100)}`, tone: "ok" },
              { label: "มาสายวันนี้", value: n(order.filter((x) => x.s.code === "PL").length), unit: "คน", tone: "warn", tip: "ลงเวลาเข้าหลัง 08:30 น." },
              { label: "ยังไม่ลงเวลาเข้า", value: n(notIn), unit: "คน", tone: notIn ? "danger" : "ok", tip: "ไม่มีเวลาเข้า และไม่มีใบลาหรือคำสั่งไปราชการ" },
              { label: "ลา / ไปราชการ", value: n(away), unit: "คน", tone: "info" },
              { label: "คำขอแก้ไขเวลารอพิจารณา", value: n(pending), unit: "รายการ", tone: pending ? "warn" : "ok" },
            ]
          : [{ label: "วันนี้", value: "วันหยุดราชการ", tone: "neutral" }],
      }),
      // everyone, not the first eight: the reference's list of clock-ins, a row opening the person's month beside it
      S(3, {
        kind: "roster",
        title: "เวลาเข้า–ออกวันนี้",
        subtitle: "รายการที่ต้องดูแลอยู่บนสุด: ไม่ลงเวลา มาสาย และออกก่อนเวลา · คลิกชื่อเพื่อดูเวลาทั้งเดือนของคนนั้น",
        columns: [
          { key: "in", label: "เวลาเข้า", sort: true },
          { key: "out", label: "เวลาออก", sort: true },
          { key: "channel", label: "ช่องทาง" },
          { key: "late", label: "มาสายเดือนนี้", sort: true },
          { key: "result", label: "ผลวันนี้" },
        ],
        rows: order.map(({ p, s }) => {
          const code = CODES[s.code]!
          const lateN = lateOf.get(p.id)!
          return {
            person: person(p),
            href: openPerson("time", p.id),
            cells: [
              { text: clock(s.in), ...(s.code === "PL" ? { tone: "warn" as BoardTone, tip: `สาย ${n(s.in! - ROUND.from)} นาที` } : {}) },
              { text: clock(s.out), ...(s.code === "PE" ? { tone: "warn" as BoardTone } : {}) },
              { text: s.channel || "–" },
              { text: lateN ? `${n(lateN)} ครั้ง` : "–", ...(lateN >= 3 ? { tone: "warn" as BoardTone } : {}) },
              { text: code.short, tone: code.tone, tip: code.name, pill: true },
            ],
            facets: { result: code.short, unit: p.unit },
            sort: { in: minute(s.in), out: minute(s.out), late: lateN },
          }
        }),
        filters: [
          { key: "result", label: "ทุกผลวันนี้", order: SEVERITY_SHORT },
          { key: "unit", label: "ทุกหน่วยงาน" },
        ],
        search: "ค้นหาชื่อ ตำแหน่ง หรือหน่วยงาน",
        unit: "คน",
      }),
      S(1, {
        kind: "steps",
        title: `ปิดงวดเวลาเดือน ${monthName(shiftYears(first, 0, -1))}`,
        subtitle: close ? `งาน ${close.no}` : "ยังไม่เปิดงวด",
        items: stages.map((x, i) => {
          const from = i ? stages[i - 1]!.upTo + 1 : 1
          return { label: x.label, caption: x.caption, state: at > x.upTo ? "done" : at >= from ? "now" : "next" }
        }),
      }),
      S(2, {
        kind: "bars",
        title: c.role === "div" ? "มาสายเดือนนี้ รายบุคคล" : "มาสายเดือนนี้ แยกตามหน่วยงาน",
        subtitle: `${thDate(first)} – ${thDate(c.now.day)}`,
        unit: "ครั้ง",
        items: late.map(([label, value]) => ({ label, value, tone: "warn" as BoardTone })),
      }),
    ],
  }
}
/** The roster's filter of today's result, most urgent first. */
const SEVERITY_SHORT = ["MI", "MO", "PL", "PE", "WAIT", "LV", "OD", "NOW", "P", "HD"].map((k) => CODES[k]!.short)

// ── การลา ────────────────────────────────────────────────────────────────────────────────────────────

function leaveMine(c: Ctx): BoardDto {
  const me = c.self
  const fy = fiscalOf(c.now.day)
  const taken = leaveTaken(me.id, c)
  const used = byType(taken)
  const { total: vac, carry, cap } = vacationOf(me, c)
  const open = c.work.filter((w) => w.open && w.personId === me.id)
  const pending = open.filter((w) => !w.leave?.allowed)
  return {
    blocks: [
      S(1, {
        kind: "spot",
        eyebrow: `ปีงบประมาณ ${fy.year}`,
        title: "วันลาพักผ่อนคงเหลือ",
        value: n(vac - used.ลาพักผ่อน),
        unit: "วันทำการ",
        caption: `จากสิทธิ์ ${vac} วัน ใช้ไปแล้ว ${used.ลาพักผ่อน} วัน`,
        tone: "info",
        facts: [
          { label: "ลาป่วยใช้ไป", value: `${used.ลาป่วย} วันทำการ` },
          { label: "ลากิจส่วนตัวใช้ไป", value: `${used.ลากิจส่วนตัว} วันทำการ` },
          { label: "ใบลาระหว่างพิจารณา", value: `${pending.length} ใบ` },
        ],
        action: { label: "ยื่นใบลา", href: "/work/leave/new/sick" },
      }),
      S(2, {
        kind: "meters",
        title: "สิทธิการลาของคุณ",
        subtitle: `ปีงบประมาณ ${fy.year} (1 ต.ค. ${fy.year - 1} – 30 ก.ย. ${fy.year}) นับเฉพาะวันทำการ`,
        items: [
          { label: "ลาพักผ่อน", used: used.ลาพักผ่อน, total: vac, unit: "วันทำการ", caption: `ปีนี้ 10 วัน สะสมจากปีก่อน ${carry} วัน (สะสมรวมได้ไม่เกิน ${cap} วัน)`, tone: "info" },
          // [mock] the limits with pay of the royal decree on the payment of salaries (พ.ศ. 2535), as commonly applied
          { label: "ลาป่วย", used: used.ลาป่วย, total: 60, unit: "วันทำการ", caption: "ได้รับเงินเดือนระหว่างลาไม่เกิน 60 วันทำการต่อปี", tone: "ok" },
          { label: "ลากิจส่วนตัว", used: used.ลากิจส่วนตัว, total: 45, unit: "วันทำการ", caption: "ได้รับเงินเดือนระหว่างลาไม่เกิน 45 วันทำการต่อปี", tone: "ok" },
        ],
      }),
      S(3, {
        kind: "list",
        title: "การลาของคุณในปีงบประมาณนี้",
        rows: [
          ...open.map((w) => ({
            title: w.leave?.name ?? c.kindName[w.kind] ?? w.kind,
            sub: `${w.leave?.from ? [thDates(w.leave.from, w.leave.to!), w.leave.days].filter(Boolean).join(" · ") : `ยื่นเมื่อ ${thDate(w.startedAt)}`} · ${w.no}`,
            tag: w.leave?.allowed ? { text: "อนุญาตแล้ว", tone: "ok" as BoardTone } : { text: "ระหว่างพิจารณา", tone: "warn" as BoardTone },
            href: `/work/leave/${w.no}`,
          })),
          ...taken
            .toReversed()
            .map((x) => ({ title: x.type, sub: `${weekdayName(x.day)} ${thDate(x.day)} · 1 วันทำการ`, tag: { text: "อนุญาตแล้ว", tone: "ok" as BoardTone } })),
        ],
        first: open.length + 6,
        empty: "ยังไม่มีการลาในปีงบประมาณนี้",
      }),
    ],
  }
}

function leaveUnit(c: Ctx): BoardDto {
  const fy = fiscalOf(c.now.day)
  const today = c.scope.map((p) => ({ p, s: stampOf(p.id, c.now.day, c.now) }))
  let next = addDays(c.now.day, 1)
  while (!isWorkday(next)) next = addDays(next, 1)
  const tomorrow = c.scope.map((p) => ({ p, s: stampOf(p.id, next) })).filter((x) => x.s.code === "LV")
  const all = c.scope.flatMap((p) => leaveTaken(p.id, c))
  const total = byType(all)
  const pending = c.work.filter((w) => w.open && !w.leave?.allowed).length
  // [mock] sick leave of the year before; the person of a case of illness of `exit` is the one over the line
  // (B04 of the exit flow: more than 60 working days in two fiscal years running)
  const ill = new Set(c.related.filter((w) => w.kind === "sick" && w.personId).map((w) => w.personId!))
  const sick = c.scope
    .map((p) => {
      const now = leaveTaken(p.id, c).filter((x) => x.type === "ลาป่วย").length + (ill.has(p.id) ? 61 : 0)
      const before = ill.has(p.id) ? 74 : hash(`sick|${p.id}`) % 19
      return { p, now, before }
    })
    .toSorted((a, b) => b.before + b.now - (a.before + a.now))
    .slice(0, 6)
  return {
    blocks: [
      S(3, {
        kind: "figures",
        title: `${c.scopeName} · ปีงบประมาณ ${fy.year}`,
        items: [
          { label: "ใบลาระหว่างพิจารณา", value: n(pending), unit: "ใบ", tone: pending ? "warn" : "ok", tip: "รอความเห็นผู้บังคับบัญชา หรือรอผู้มีอำนาจอนุญาต" },
          { label: "ลาวันนี้", value: n(today.filter((x) => x.s.code === "LV").length), unit: "คน", caption: `ไปราชการ ${n(today.filter((x) => x.s.code === "OD").length)} คน`, tone: "info" },
          { label: "ลาป่วยปีนี้ รวม", value: n(total.ลาป่วย), unit: "วันทำการ", tone: "neutral" },
          { label: "ลาพักผ่อนปีนี้ รวม", value: n(total.ลาพักผ่อน), unit: "วันทำการ", tone: "neutral" },
          { label: "ลากิจส่วนตัวปีนี้ รวม", value: n(total.ลากิจส่วนตัว), unit: "วันทำการ", tone: "neutral" },
        ],
      }),
      S(1, {
        kind: "list",
        title: "ผู้ลาและไปราชการ",
        subtitle: `วันนี้ และวันทำการถัดไป (${weekdayName(next)} ${thDate(next)})`,
        rows: [
          ...today.filter((x) => x.s.code === "LV" || x.s.code === "OD").map((x) => ({ person: person(x.p), href: openPerson("leave", x.p.id), title: x.p.name, sub: x.p.unit, tag: { text: x.s.code === "LV" ? `${x.s.leave} · วันนี้` : "ไปราชการ · วันนี้", tone: "info" as BoardTone } })),
          ...tomorrow.map((x) => ({ person: person(x.p), href: openPerson("leave", x.p.id), title: x.p.name, sub: x.p.unit, tag: { text: `${x.s.leave} · ${weekdayName(next)}`, tone: "neutral" as BoardTone } })),
        ].slice(0, 7),
        empty: "ไม่มีผู้ลาในวันนี้และวันทำการถัดไป",
      }),
      S(2, {
        kind: "people",
        title: "ลาป่วยสะสม 2 ปีงบประมาณ",
        subtitle: "ลาป่วยเกิน 60 วันทำการ 2 ปีงบประมาณติดต่อกัน ต้องพิจารณาตามระบบการออกจากราชการกรณีเจ็บป่วย",
        columns: [`ปี ${fy.year - 1}`, `ปี ${fy.year}`, "สถานะ"],
        rows: sick.map(({ p, now, before }) => {
          const over = before > 60 && now > 60
          return {
            person: person(p),
            href: openPerson("leave", p.id),
            cells: [
              { text: `${n(before)} วัน` },
              { text: `${n(now)} วัน` },
              { text: over ? "เข้าเกณฑ์" : before > 30 || now > 30 ? "ควรติดตาม" : "ปกติ", tone: (over ? "danger" : before > 30 || now > 30 ? "warn" : "ok") as BoardTone, ...(over ? { tip: "ลาป่วยเกิน 60 วันทำการ 2 ปีงบประมาณติดต่อกัน" } : {}) },
            ],
            progress: { pct: Math.min(100, Math.round((Math.max(before, now) / 60) * 100)), label: "เทียบ 60 วัน", tone: (over ? "danger" : "info") as BoardTone },
          }
        }),
      }),
    ],
  }
}

// ── รับรองคุณวุฒิ ──────────────────────────────────────────────────────────────────────────────────────

const QUAL_STAGES: { label: string; boxes: string[] }[] = [
  { label: "ยื่นคำขอ", boxes: ["A01"] },
  { label: "ต้นสังกัดรับรอง", boxes: ["A02", "A03"] },
  { label: "ตรวจเอกสารหลักฐาน", boxes: ["A04"] },
  { label: "สืบค้นและเทียบคุณวุฒิ", boxes: ["A05", "A05-OPT", "A06", "A07", "A08", "A09", "A10", "A11", "A12", "A13"] },
  { label: "ออกคำสั่ง", boxes: ["A15", "A16", "A17"] },
  { label: "ปรับเงินเดือนและทะเบียนประวัติ", boxes: ["A18", "A19", "A20"] },
]
const qualStage = (w: Work) => (w.open ? Math.max(0, QUAL_STAGES.findIndex((s) => w.active.some((b) => s.boxes.includes(b)))) : QUAL_STAGES.length)
/** [mock] The degree a person asks to be certified: the demo's own person a bachelor's, after their diploma. */
const degreeOf = (id: string, own: string) => (id === own ? DEGREES[0]! : DEGREES[1 + (hash(`deg|${id}`) % (DEGREES.length - 1))]!)
const DEGREES = ["ปริญญาตรี บริหารธุรกิจบัณฑิต (การจัดการทั่วไป)", "ปริญญาโท รัฐประศาสนศาสตรมหาบัณฑิต", "ปริญญาตรี บัญชีบัณฑิต", "ปริญญาโท บริหารธุรกิจมหาบัณฑิต", "ปริญญาตรี นิติศาสตรบัณฑิต", "ปริญญาโท เศรษฐศาสตรมหาบัณฑิต (ต่างประเทศ)", "ปริญญาเอก ปรัชญาดุษฎีบัณฑิต (การบริหาร)"]

function qualMine(c: Ctx): BoardDto {
  const own = c.work.find((w) => w.personId === c.self.id)
  const at = own ? qualStage(own) : -1
  const done = at >= QUAL_STAGES.length
  return {
    blocks: [
      S(1, {
        kind: "spot",
        eyebrow: own ? `คำขอ ${own.no} · ยื่นเมื่อ ${thDate(own.startedAt)}` : "รับรองคุณวุฒิ",
        title: "คำขอรับรองคุณวุฒิของคุณ",
        value: !own ? "ยังไม่มีคำขอ" : done ? "รับรองแล้ว" : QUAL_STAGES[at]!.label,
        caption: !own ? "ยื่นขอเมื่อสำเร็จการศึกษาในคุณวุฒิที่สูงขึ้น" : done ? "ปรับฐานเงินเดือนและทะเบียนประวัติแล้ว" : `ขั้นที่ ${at + 1} จาก ${QUAL_STAGES.length}`,
        tone: !own ? "neutral" : done ? "ok" : "info",
        facts: [
          { label: "คุณวุฒิในทะเบียนประวัติ", value: c.self.education },
          // [mock] the degree of the demo's request
          ...(own ? [{ label: "คุณวุฒิที่ขอรับรอง", value: degreeOf(c.self.id, c.self.id) }] : []),
        ],
        action: own ? { label: "เปิดคำขอ", href: `/work/qual/${own.no}` } : { label: "ยื่นคำขอรับรองคุณวุฒิ", href: "/work/qual/new/cert" },
      }),
      S(2, {
        kind: "steps",
        title: "ขั้นตอนของคำขอ",
        subtitle: "สืบค้นผลการรับรองจากระบบ e-Accreditation ของ ก.พ. ก่อน ถ้าไม่พบจึงหารือ ก.พ.",
        items: QUAL_STAGES.map((s, i) => ({ label: s.label, state: !own ? "next" : i < at ? "done" : i === at ? "now" : "next" })),
      }),
    ],
  }
}

function qualUnit(c: Ctx): BoardDto {
  const byId = new Map(c.scope.map((p) => [p.id, p]))
  const real = c.work.flatMap((w) => {
    const p = w.personId ? byId.get(w.personId) : undefined
    return p ? [{ p, at: qualStage(w), degree: degreeOf(p.id, c.self.id), since: w.startedAt }] : []
  })
  // [mock] the year's other requests, spread over the steps
  const taken = new Set(real.map((x) => x.p.id))
  const invented = c.scope
    .filter((p) => !taken.has(p.id) && hash(`qual|${p.id}`) % 100 < 6)
    .slice(0, 9)
    .map((p) => ({ p, at: hash(`qualat|${p.id}`) % (QUAL_STAGES.length + 1), degree: degreeOf(p.id, c.self.id), since: addDays(c.now.day, -(5 + (hash(`qd|${p.id}`) % 70))) }))
  const all = [...real, ...invented].toSorted((a, b) => a.at - b.at)
  const fy = fiscalOf(c.now.day)
  return {
    blocks: [
      S(3, {
        kind: "figures",
        title: `คำขอรับรองคุณวุฒิ ปีงบประมาณ ${fy.year}`,
        items: [
          { label: "คำขอทั้งหมด", value: n(all.length), unit: "คำขอ", tone: "neutral" },
          { label: "รอตรวจเอกสาร", value: n(all.filter((x) => x.at <= 2).length), unit: "คำขอ", tone: "warn" },
          { label: "ระหว่างสืบค้นและเทียบคุณวุฒิ", value: n(all.filter((x) => x.at === 3).length), unit: "คำขอ", tone: "info", tip: "สืบค้น e-Accreditation หรือรอผลหารือ ก.พ." },
          { label: "รอคำสั่งและปรับเงินเดือน", value: n(all.filter((x) => x.at === 4 || x.at === 5).length), unit: "คำขอ", tone: "info" },
          { label: "รับรองแล้ว", value: n(all.filter((x) => x.at >= QUAL_STAGES.length).length), unit: "คำขอ", tone: "ok" },
        ],
      }),
      S(3, {
        kind: "steps",
        title: "คำขอในแต่ละขั้น",
        items: QUAL_STAGES.map((s, i) => {
          const v = all.filter((x) => x.at === i).length
          return { label: s.label, value: n(v), state: v ? "now" : "next" }
        }),
      }),
      S(3, {
        kind: "people",
        title: "คำขอที่อยู่ระหว่างดำเนินการ",
        columns: ["คุณวุฒิที่ขอรับรอง", "ยื่นเมื่อ", "ขั้นตอน"],
        rows: all
          .filter((x) => x.at < QUAL_STAGES.length)
          .map((x) => ({
            person: person(x.p),
            cells: [{ text: x.degree }, { text: thDate(x.since) }, { text: QUAL_STAGES[x.at]!.label, tone: "info" as BoardTone }],
            progress: { pct: Math.round(((x.at + 1) / QUAL_STAGES.length) * 100), label: `ขั้น ${x.at + 1}/${QUAL_STAGES.length}`, tone: "info" as BoardTone },
          })),
        first: 8,
      }),
    ],
  }
}

// ── เครื่องราชอิสริยาภรณ์ ───────────────────────────────────────────────────────────────────────────────

/** Where a nomination stands, by the box it waits at. */
const DECOR_STAGES: { label: string; boxes: string[] }[] = [
  { label: "ระบบคัดกรองสิทธิ์", boxes: ["A3", "A3b", "A4", "A5"] },
  { label: "รับรองคุณสมบัติตนเอง", boxes: ["A6"] },
  { label: "ตรวจและรับรองระดับกรม", boxes: ["A7", "A8"] },
  { label: "คณะกรรมการระดับกระทรวง", boxes: ["A9"] },
  { label: "ปลัดกระทรวงรับรอง", boxes: ["A10", "A11", "A11b"] },
  { label: "ส่ง สลค. และรอประกาศ", boxes: ["A12", "A12b", "A13"] },
]
const decorStage = (w: Work) => (w.open ? Math.max(0, DECOR_STAGES.findIndex((s) => w.active.some((b) => s.boxes.includes(b)))) : DECOR_STAGES.length)

/** [mock] The classes a person has received: one every five years from their fifth year of service, the general line up to ต.ช. */
function classesOf(p: Staff, today: string): { at: number; years: number[] } {
  const startBe = Number(p.startedAt.slice(0, 4)) + 543
  const nowBe = fiscalOf(today).year
  const cap = trackOf(p.level)?.name === "ประเภททั่วไป" ? 5 : 7
  const years: number[] = []
  for (let i = 0; i <= cap && startBe + 5 + 5 * i < nowBe; i++) years.push(startBe + 5 + 5 * i)
  return { at: years.length - 1, years }
}

function decorMine(c: Ctx): BoardDto {
  const me = c.self
  const { at, years } = classesOf(me, c.now.day)
  const fy = fiscalOf(c.now.day)
  const own = c.work.find((w) => w.personId === me.id && w.kind === "nominate")
  const stage = own ? decorStage(own) : -1
  const asked = CLASSES[at + 1]
  return {
    blocks: [
      S(1, {
        kind: "spot",
        eyebrow: `รอบเสนอขอปี ${fy.year}`,
        title: "การเสนอขอพระราชทานของคุณ",
        value: asked ? asked.short : "ชั้นสูงสุดของตำแหน่ง",
        caption: asked ? asked.name : "",
        tone: "info",
        facts: [
          { label: "ชั้นล่าสุดที่ได้รับ", value: at >= 0 ? `${CLASSES[at]!.short} (${years[at]})` : "ยังไม่เคยได้รับ" },
          { label: "ขั้นตอนตอนนี้", value: !own ? "ยังไม่เข้ารอบ" : stage >= DECOR_STAGES.length ? "เสร็จสิ้น" : DECOR_STAGES[stage]!.label },
        ],
        ...(own?.open && own.active.includes("A6") ? { action: { label: "รับรองคุณสมบัติของคุณ", href: `/work/decor/${own.no}` } } : own ? { action: { label: "เปิดเรื่องเสนอขอ", href: `/work/decor/${own.no}` } } : {}),
      }),
      S(2, {
        kind: "steps",
        title: "เครื่องราชอิสริยาภรณ์ที่ได้รับ",
        subtitle: "ชั้นที่ได้รับพระราชทานตามลำดับ และชั้นที่เสนอขอในรอบนี้",
        items: [
          ...years.map((y, i) => ({ label: CLASSES[i]!.short, caption: `${CLASSES[i]!.name} · ${y}`, state: "done" as const })),
          ...(asked ? [{ label: asked.short, caption: `${asked.name} · เสนอขอปี ${fy.year}`, state: "now" as const }] : []),
        ],
      }),
      S(3, {
        kind: "steps",
        title: `ขั้นตอนรอบปี ${fy.year}`,
        items: DECOR_STAGES.map((s, i) => ({ label: s.label, state: stage < 0 ? "next" : i < stage ? "done" : i === stage ? "now" : "next" })),
      }),
    ],
  }
}

function decorUnit(c: Ctx): BoardDto {
  const fy = fiscalOf(c.now.day)
  // [mock] who may be nominated this round: five years of service and the round of their next class
  const eligible = c.scope.filter((p) => monthsBetween(p.startedAt, c.now.day) >= 60 && hash(`decor|${p.id}`) % 100 < 42)
  const certified = Math.round(eligible.length * 0.72)
  const byClass = new Map<string, number>()
  for (const p of eligible) {
    const next = CLASSES[classesOf(p, c.now.day).at + 1]
    if (next) byClass.set(next.short, (byClass.get(next.short) ?? 0) + 1)
  }
  const byId = new Map(c.scope.map((p) => [p.id, p]))
  const results = c.work.filter((w) => w.kind === "result" && w.personId && byId.has(w.personId))
  // [mock] last year's register: those given a class, whether the insignia was handed out
  const given = c.scope.filter((p) => hash(`given|${p.id}`) % 100 < 5).slice(0, 6)
  return {
    blocks: [
      S(3, {
        kind: "steps",
        title: `รอบเสนอขอพระราชทานปี ${fy.year}`,
        subtitle: `${c.scopeName} · ตอนนี้อยู่ที่ขั้นเจ้าของประวัติรับรองคุณสมบัติตนเอง`,
        items: [
          { label: "ผู้มีสิทธิ์ตามเกณฑ์", value: n(eligible.length), caption: "ระบบคัดกรองจากทะเบียนประวัติ", state: "done" },
          { label: "รับรองคุณสมบัติตนเอง", value: `${n(certified)}/${n(eligible.length)}`, caption: "เจ้าของประวัติรับรองแล้ว", state: "now" },
          { label: "ตรวจและรับรองระดับกรม", caption: "เจ้าหน้าที่และคณะกรรมการระดับกรม", state: "next" },
          { label: "คณะกรรมการระดับกระทรวง", caption: "และปลัดกระทรวงรับรอง", state: "next" },
          { label: "ส่ง สลค.", caption: "ก่อนวันพระราชพิธีไม่น้อยกว่า 90 วัน", state: "next" },
          { label: "ประกาศราชกิจจานุเบกษา", caption: "บันทึกผลและจ่ายดวงตรา", state: "next" },
        ],
      }),
      S(1, {
        kind: "bars",
        title: "ผู้มีสิทธิ์แยกตามชั้นที่เสนอขอ",
        unit: "คน",
        items: CLASSES.map((k) => ({ label: `${k.short} ${k.name}`, value: byClass.get(k.short) ?? 0 })).filter((x) => x.value > 0),
      }),
      S(2, {
        kind: "list",
        title: `ทะเบียนผู้ได้รับพระราชทาน ปี ${fy.year - 1}`,
        subtitle: "จ่ายดวงตราและประกาศนียบัตร และการส่งคืนชั้นรอง",
        rows: [
          ...results.map((w) => {
            const p = byId.get(w.personId!)!
            return { person: person(p), title: p.name, sub: `${p.post} · ${p.unit}`, tag: { text: w.open && w.active.includes("B8") ? "รอส่งคืนชั้นรอง" : w.open ? "ระหว่างบันทึกผล" : "บันทึกผลแล้ว", tone: (w.open ? "warn" : "ok") as BoardTone } }
          }),
          ...given.map((p, i) => {
            const k = CLASSES[Math.min(CLASSES.length - 1, classesOf(p, c.now.day).at + 1)]!
            return { person: person(p), title: p.name, sub: `${k.short} ${k.name}`, tag: i % 3 === 0 ? { text: "รอจ่ายดวงตรา", tone: "warn" as BoardTone } : { text: "จ่ายแล้ว", tone: "ok" as BoardTone } }
          }),
        ].slice(0, 7),
        empty: "ยังไม่มีผู้ได้รับพระราชทาน",
      }),
    ],
  }
}

// ── การออกจากราชการ ────────────────────────────────────────────────────────────────────────────────────

function exitMine(c: Ctx): BoardDto {
  const me = c.self
  const left = monthsBetween(c.now.day, me.retireAt)
  const service = monthsBetween(me.startedAt, c.now.day)
  const pension = shiftYears(me.startedAt, 25)
  return {
    blocks: [
      S(1, {
        kind: "spot",
        eyebrow: "เกษียณอายุราชการ",
        title: "วันเกษียณอายุราชการของคุณ",
        value: thDate(me.retireAt),
        caption: `อีก ${span(left)} · ปีงบประมาณ ${fiscalOf(me.retireAt).year}`,
        tone: left <= 12 ? "warn" : "info",
        facts: [
          { label: "อายุราชการ", value: span(service) },
          ...(me.bornAt ? [{ label: "วันเกิด", value: thDate(me.bornAt) }] : []),
          { label: "ตำแหน่ง", value: me.post },
        ],
      }),
      S(2, {
        kind: "steps",
        title: "เส้นเวลาการรับราชการ",
        items: [
          { label: "บรรจุเข้ารับราชการ", caption: thDate(me.startedAt), state: "done" },
          { label: "อายุราชการครบ 25 ปี", caption: `${thDate(pension)} · ลาออกโดยมีสิทธิรับบำนาญได้`, state: pension <= c.now.day ? "done" : "next" },
          { label: "วันนี้", caption: `อายุราชการ ${span(service)}`, state: "now" },
          { label: "เกษียณอายุราชการ", caption: thDate(me.retireAt), state: "next" },
        ],
      }),
    ],
  }
}

function exitUnit(c: Ctx): BoardDto {
  const fy = fiscalOf(c.now.day)
  const retireIn = (y: number) => c.scope.filter((p) => p.retireAt === `${y - 543}-09-30`)
  const now = retireIn(fy.year)
  const coming = [...now, ...retireIn(fy.year + 1)].toSorted((a, b) => a.retireAt.localeCompare(b.retireAt) || (a.bornAt ?? "").localeCompare(b.bornAt ?? ""))
  const open = c.work.filter((w) => w.open)
  return {
    blocks: [
      S(3, {
        kind: "figures",
        title: `${c.scopeName} · ปีงบประมาณ ${fy.year}`,
        items: [
          { label: `เกษียณอายุราชการ 30 ก.ย. ${fy.year}`, value: n(now.length), unit: "คน", tone: "warn" },
          { label: `เกษียณอายุราชการ 30 ก.ย. ${fy.year + 1}`, value: n(retireIn(fy.year + 1).length), unit: "คน", tone: "info" },
          { label: "ขอลาออกระหว่างดำเนินการ", value: n(open.filter((w) => w.kind === "resign").length), unit: "เรื่อง", tone: "neutral" },
          { label: "สั่งให้ออกระหว่างดำเนินการ", value: n(open.filter((w) => w.kind !== "resign").length), unit: "เรื่อง", tone: "neutral", tip: "กรณีเจ็บป่วย ไม่มีประสิทธิภาพ สมัครไปปฏิบัติงาน และเลิกหรือยุบตำแหน่ง" },
        ],
      }),
      S(2, {
        kind: "people",
        title: `ผู้เกษียณอายุราชการ ปีงบประมาณ ${fy.year} – ${fy.year + 1}`,
        subtitle: "จากวันเกิดในทะเบียนประวัติ: พ้นจากราชการเมื่อสิ้นปีงบประมาณที่อายุครบ 60 ปี",
        columns: ["วันเกษียณ", "วันเกิด", "อายุราชการเมื่อเกษียณ"],
        // everyone who retires in the two years, each leading to their record for whoever keeps it (`MENU_ROLES.people`)
        rows: coming.map((p) => ({ person: person(p), ...(c.role === "hr" ? { href: `/people/${p.id}` } : {}), cells: [{ text: thDate(p.retireAt), tone: (p.retireAt === `${fy.year - 543}-09-30` ? "warn" : "info") as BoardTone }, { text: p.bornAt ? thDate(p.bornAt) : "–" }, { text: span(monthsBetween(p.startedAt, p.retireAt)) }] })),
        first: 8,
        foot: `ทั้งหมด ${n(coming.length)} คน`,
      }),
      S(1, {
        kind: "bars",
        title: "ผู้เกษียณอายุราชการ 5 ปีข้างหน้า",
        subtitle: "สิ้นปีงบประมาณ (30 ก.ย.)",
        unit: "คน",
        items: [0, 1, 2, 3, 4].map((i) => ({ label: `ปีงบประมาณ ${fy.year + i}`, value: retireIn(fy.year + i).length, tone: (i === 0 ? "warn" : "info") as BoardTone })),
      }),
    ],
  }
}

// ── บริหารกำลังคน ──────────────────────────────────────────────────────────────────────────────────────

/** Where a plan of the workforce stands, by the box it waits at (M9A 1.2.0). */
const WF_STAGES: { label: string; boxes: string[] }[] = [
  { label: "ดูโครงสร้างและดึงข้อมูลตำแหน่ง", boxes: ["W01", "W02"] },
  { label: "วิเคราะห์อัตรากำลัง", boxes: ["W03"] },
  { label: "จัดทำแผนและคำขอใช้อัตรากำลัง", boxes: ["W04"] },
  { label: "ออกคำสั่งและบัญชีแนบท้าย", boxes: ["W05"] },
  { label: "เสนอผู้มีอำนาจพิจารณา", boxes: ["W06"] },
  { label: "อนุมัติกรอบอัตรากำลัง", boxes: ["W07"] },
  { label: "ส่งต่อสรรหาและบรรจุ", boxes: ["W08", "W09"] },
]
const stageIn = (stages: { boxes: string[] }[], w: Work) => (w.open ? Math.max(0, stages.findIndex((s) => w.active.some((b) => s.boxes.includes(b)))) : stages.length)
/** [mock] Why a post fell vacant, the three causes W03 and W04 sort them by; the chart does not keep it. */
const CAUSES = ["เกษียณอายุราชการ", "โอนหรือย้ายออก", "ลาออก"] as const
const causeOf = (no: string) => CAUSES[hash(`cause|${no}`) % CAUSES.length]!
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

function workforceBoard(c: Ctx): BoardDto {
  const vacant = c.posts.filter((p) => p.vacancy)
  const ready = vacant.filter((p) => p.vacancy === "ready")
  const recruiting = vacant.filter((p) => p.vacancy === "recruiting")
  const blocked = vacant.filter((p) => p.vacancy === "blocked")
  // whoever may report a vacancy starts it from here (box A01's lane, and สบค.); the rest read where each post stands
  const starts = c.role === "hr" || c.role === "div"
  // the office by its divisions (the unit codes' letters); a director's own division by its units
  const names = new Map(c.posts.map((p) => [p.unitId, p.unit]))
  const groupOf = (p: Post) => (c.role === "div" ? p.unitId : (/^[a-z]+/.exec(p.unitId)?.[0] ?? p.unitId))
  const groups = [...new Set(c.posts.map(groupOf))].map((g) => {
    const in_ = c.posts.filter((p) => groupOf(p) === g)
    const v = in_.filter((p) => p.vacancy).length
    return { id: g, name: names.get(g) ?? in_[0]!.unit, total: in_.length, vacant: v }
  })
  const fy = fiscalOf(c.now.day)
  // the plan of the year: the request for posts furthest on that is still under way, else the newest done
  const open = c.work.filter((w) => w.open)
  const plan = open.length ? open.reduce((a, b) => (stageIn(WF_STAGES, b) > stageIn(WF_STAGES, a) ? b : a)) : c.work[0]
  const at = plan ? stageIn(WF_STAGES, plan) : -1
  const retireIn = (y: number) => c.scope.filter((p) => p.retireAt === `${y - 543}-09-30`).length
  const where = (p: Post) => `เลขที่ ${p.no} · ${p.unit}`
  return {
    blocks: [
      S(3, {
        kind: "figures",
        title: `${c.scopeName} · อัตรากำลัง ณ ${thDate(c.now.day)}`,
        items: [
          { label: "ตำแหน่งตามกรอบ", value: n(c.posts.length), unit: "ตำแหน่ง", tone: "neutral", link: { label: "ดูผังองค์กร", href: "/org" } },
          { label: "มีผู้ครอง", value: n(c.posts.length - vacant.length), unit: "ตำแหน่ง", caption: `ร้อยละ ${pct(c.posts.length - vacant.length, c.posts.length)}`, tone: "ok" },
          { label: "ตำแหน่งว่าง", value: n(vacant.length), unit: "ตำแหน่ง", caption: `ร้อยละ ${pct(vacant.length, c.posts.length)}`, tone: "warn" },
          { label: "ว่างพร้อมสรรหา", value: n(ready.length), unit: "ตำแหน่ง", tone: "info", tip: "ตำแหน่งว่างที่ไม่ติดสงวนตำแหน่ง ไม่ติดงบประมาณ และไม่มีคำขอเปลี่ยนตำแหน่ง", link: { label: starts ? "เริ่มได้เลย" : "ดูรายชื่อตำแหน่ง", href: "#ready" } },
          { label: "อยู่ระหว่างสรรหา", value: n(recruiting.length), unit: "ตำแหน่ง", tone: "info", link: { label: "ดูความคืบหน้า", href: "#recruiting" } },
          { label: "ยังสรรหาไม่ได้", value: n(blocked.length), unit: "ตำแหน่ง", tone: "danger", tip: "รองบประมาณ อยู่ระหว่างขอเปลี่ยนตำแหน่ง หรือยุบเลิกแล้ว", link: { label: "ดูเหตุผล", href: "#blocked" } },
        ],
      }),
      // every vacant post is on this page once, by what can be done about it now
      S(1, {
        kind: "list",
        anchor: "ready",
        title: `พร้อมสรรหา ${n(ready.length)} ตำแหน่ง`,
        rows: ready.map((p) => ({ title: p.fullTitle, sub: where(p), ...(starts ? { action: { label: "เริ่มสรรหา", href: `/recruitment/cases/new?position=${p.no}`, main: true } } : {}) })),
        empty: "ไม่มีตำแหน่งว่างที่พร้อมสรรหา",
      }),
      S(1, {
        kind: "list",
        anchor: "recruiting",
        title: `กำลังสรรหา ${n(recruiting.length)} ตำแหน่ง`,
        rows: recruiting.map((p) => ({ title: p.fullTitle, sub: where(p), ...(p.caseNo ? { action: { label: holdLabel(p.caseNo), href: `/recruitment/${p.caseNo}` } } : {}) })),
        empty: "ไม่มีตำแหน่งที่กำลังสรรหา",
      }),
      S(1, {
        kind: "list",
        anchor: "blocked",
        title: `ยังสรรหาไม่ได้ ${n(blocked.length)} ตำแหน่ง`,
        rows: blocked.map((p) => ({ title: p.fullTitle, sub: where(p), note: p.note ?? undefined, action: { label: "ดูในผังองค์กร", href: `/org?unit=${p.unitId}#org-unit-panel` } })),
        empty: "ตำแหน่งว่างทุกตำแหน่งเริ่มสรรหาได้",
      }),
      S(2, {
        kind: "bars",
        title: c.role === "div" ? "ตำแหน่งว่างรายหน่วยงานในกอง" : "ตำแหน่งว่างรายหน่วยงาน",
        subtitle: "กดหน่วยงานเพื่อดูผังและตำแหน่งที่ว่าง",
        unit: "ตำแหน่ง",
        items: groups
          .filter((g) => g.vacant > 0)
          .toSorted((a, b) => b.vacant - a.vacant || a.name.localeCompare(b.name, "th"))
          .map((g) => ({ label: g.name, value: g.vacant, caption: `มีผู้ครอง ${n(g.total - g.vacant)} จาก ${n(g.total)}`, tone: (pct(g.vacant, g.total) >= 20 ? "warn" : "info") as BoardTone, href: `/org?unit=${g.id}&vacant=1#structure` })),
      }),
      S(1, {
        kind: "bars",
        title: "สาเหตุการว่าง",
        unit: "ตำแหน่ง",
        items: CAUSES.map((cause) => ({ label: cause, value: vacant.filter((p) => causeOf(p.no) === cause).length, tone: "info" as BoardTone })),
        then: {
          title: "จะว่างจากการเกษียณ 5 ปีข้างหน้า",
          items: [0, 1, 2, 3, 4].map((i) => ({ label: `ปีงบประมาณ ${fy.year + i}`, value: retireIn(fy.year + i), tone: (i === 0 ? "warn" : "info") as BoardTone })),
        },
      }),
      // the plan's own path, above the list of plans
      S(3, {
        kind: "steps",
        title: `แผนอัตรากำลัง ปีงบประมาณ ${fy.year}`,
        subtitle: plan ? `งาน ${plan.no} · ${c.kindName[plan.kind] ?? ""}` : "ยังไม่ได้เริ่มรอบนี้",
        items: [
          ...WF_STAGES.map((s, i) => ({ label: s.label, state: (!plan ? "next" : i < at ? "done" : i === at ? "now" : "next") as "done" | "now" | "next" })),
          { label: "ตำแหน่งมีผู้ครอง", state: plan && at >= WF_STAGES.length ? "done" : "next" },
        ],
      }),
    ],
  }
}

// ── การโอนย้าย ────────────────────────────────────────────────────────────────────────────────────────

/**
 * Where a request stands, by the box it waits at (M10A 1.2.0); the three lines meet again at the executive (T12).
 * `short` names the step in a table's cell. Nothing waits at T01A or T01B: a request or a letter is sent on as it is
 * made or registered.
 */
const REL_STAGES: { label: string; short: string; boxes: string[] }[] = [
  { label: "ยื่นคำขอหรือลงรับหนังสือ", short: "เปิดเรื่อง", boxes: ["T01A", "T01B"] },
  { label: "สบค. จำแนกประเภท", short: "จำแนกประเภท", boxes: ["T02", "T03"] },
  { label: "ตรวจตำแหน่งและคุณสมบัติ", short: "ตรวจคุณสมบัติ", boxes: ["T04", "T05", "T07", "T08", "T09", "T10"] },
  { label: "ร่างคำสั่ง", short: "ร่างคำสั่ง", boxes: ["T06", "T11"] },
  { label: "ผู้มีอำนาจอนุมัติ", short: "รออนุมัติ", boxes: ["T12"] },
  { label: "ออกคำสั่ง", short: "ออกคำสั่ง", boxes: ["T13"] },
  { label: "รายงานตัวและส่งมอบงาน", short: "รายงานตัว", boxes: ["T14"] },
]
const LINES = ["ย้ายภายในกรม", "รับโอน", "ส่งโอน"] as const
type Line = (typeof LINES)[number] | "รอจำแนก"
/** Which of the three lines a piece of work is on: its kind, else the boxes it has reached. */
function lineOf(w: Work): Line {
  if (w.kind === "incoming") return "รับโอน"
  const seen = new Set([...w.passed, ...w.active])
  if (["T09", "T10", "T11"].some((b) => seen.has(b))) return "ย้ายภายในกรม"
  // T06, the draft of the order, is on both lines of a transfer: only the boxes before it tell them apart
  if (["T04", "T05"].some((b) => seen.has(b))) return "รับโอน"
  if (["T07", "T08"].some((b) => seen.has(b))) return "ส่งโอน"
  return "รอจำแนก"
}
/** A request that ended without its order was not approved (T12 ไม่อนุมัติ). */
const refused = (w: Work) => !w.open && !w.passed.includes("T13")

function relocateMine(c: Ctx): BoardDto {
  const own = c.work.find((w) => w.kind === "request" && w.personId === c.self.id)
  const at = own ? stageIn(REL_STAGES, own) : -1
  const done = !!own && at >= REL_STAGES.length
  const mine = c.posts.find((p) => p.holder === c.self.id)
  // where a move could go, as T09 reads the chart and the request's own form offers it
  const targets = c.targets ?? []
  const line = targets.filter((t) => t.group === OPEN || t.group === SWAP)
  const count = (group: string) => n(targets.filter((t) => t.group === group).length)
  const rows = targets.map((t) => ({ title: t.title, sub: `เลขที่ ${t.no} · ${t.unit}`, tag: t.group === SWAP ? { text: "ย้ายสับเปลี่ยน", tone: "info" as BoardTone } : { text: "ว่าง", tone: "ok" as BoardTone } }))
  return {
    blocks: [
      S(1, {
        kind: "spot",
        eyebrow: own ? `คำขอ ${own.no} · ยื่นเมื่อ ${thDate(own.startedAt)}` : "การโอนย้าย",
        title: "คำขอโอนย้ายของคุณ",
        value: !own ? "ยังไม่มีคำขอ" : refused(own) ? "ไม่อนุมัติ" : done ? "ย้ายแล้ว" : REL_STAGES[at]!.label,
        caption: !own ? "ยื่นคำขอย้ายภายในกรม หรือขอโอนไปส่วนราชการอื่น" : refused(own) ? "ตำแหน่งคงเดิม" : done ? "ปรับผังองค์กรและทะเบียนประวัติแล้ว" : `ขั้นที่ ${at + 1} จาก ${REL_STAGES.length}`,
        tone: !own ? "neutral" : refused(own) ? "danger" : done ? "ok" : "info",
        facts: [
          { label: "ตำแหน่งปัจจุบัน", value: c.self.post },
          { label: "สังกัด", value: c.self.unit },
          ...(own ? [{ label: "ประเภท", value: lineOf(own) }] : []),
        ],
        action: own ? { label: "เปิดคำขอ", href: `/work/relocate/${own.no}` } : { label: "ยื่นคำขอโอนย้าย", href: "/work/relocate/new/request" },
      }),
      S(2, {
        kind: "steps",
        title: "ขั้นตอนของคำขอ",
        subtitle: "การโอนไปหรือมาจากส่วนราชการอื่น และการย้ายภายในกรม มาพบกันที่ผู้มีอำนาจอนุมัติ",
        items: REL_STAGES.map((s, i) => ({ label: s.label, state: (!own ? "next" : i < at ? "done" : i === at ? "now" : "next") as "done" | "now" | "next" })),
      }),
      S(3, {
        kind: "list",
        title: line.length || !targets.length ? "ตำแหน่งที่ย้ายไปได้ในสายงานของคุณ" : "ตำแหน่งว่างสายงานอื่นในระดับของคุณ",
        subtitle: mine ? (line.length || !targets.length ? `${mine.title} ที่หน่วยงานอื่นในสำนักงาน: ตำแหน่งว่าง ${count(OPEN)} · ระดับเดียวกันสำหรับย้ายสับเปลี่ยน ${count(SWAP)}` : "สายงานเดียวกันไม่มีตำแหน่งที่หน่วยงานอื่น") : undefined,
        rows,
        first: 6,
        unit: "ตำแหน่ง",
        empty: "ยังไม่มีตำแหน่งในสายงานเดียวกันที่หน่วยงานอื่น",
      }),
    ],
  }
}

function relocateUnit(c: Ctx): BoardDto {
  const byId = new Map(c.scope.map((p) => [p.id, p]))
  const fy = fiscalOf(c.now.day)
  type Row = { p?: Staff; no: string; line: Line; at: number; since: string; refused: boolean }
  // a director sees the requests of their own people; the others every request, taking-in included (no person yet)
  const real: Row[] = c.work.flatMap((w) => {
    const p = w.personId ? byId.get(w.personId) : undefined
    if (w.personId ? !p : c.role === "div") return []
    return [{ p, no: w.no, line: lineOf(w), at: stageIn(REL_STAGES, w), since: w.startedAt, refused: refused(w) }]
  })
  // [mock] the year's other requests, already sorted (past T02/T03): a move or a letting-go of people of the scope, and
  // a few taken in from outside, who are nobody of the chart yet
  const taken = new Set(real.flatMap((x) => (x.p ? [x.p.id] : [])))
  const later = (key: string) => 2 + (hash(key) % (REL_STAGES.length - 1))
  const invented: Row[] = c.scope
    .filter((p) => !taken.has(p.id) && hash(`rel|${p.id}`) % 100 < 7)
    .slice(0, 10)
    .map((p) => ({ p, no: "", line: hash(`rell|${p.id}`) % 3 ? "ย้ายภายในกรม" : "ส่งโอน", at: later(`rela|${p.id}`), since: addDays(c.now.day, -(4 + (hash(`reld|${p.id}`) % 80))), refused: false }))
  const outsiders: Row[] = c.role === "div" ? [] : [1, 2, 3].map((i) => ({ no: "", line: "รับโอน" as const, at: later(`relin|${i}`), since: addDays(c.now.day, -(10 + (hash(`relind|${i}`) % 60))), refused: false }))
  const all = [...real, ...invented, ...outsiders]
  const open = all.filter((x) => x.at < REL_STAGES.length)
  const waitAt = (label: string) => open.filter((x) => REL_STAGES[x.at]!.label === label).length
  return {
    blocks: [
      S(3, {
        kind: "figures",
        title: `การโอนย้าย ปีงบประมาณ ${fy.year}`,
        items: [
          { label: "ระหว่างดำเนินการ", value: n(open.length), unit: "เรื่อง", tone: "neutral" },
          { label: "ย้ายภายในกรม", value: n(open.filter((x) => x.line === "ย้ายภายในกรม").length), unit: "เรื่อง", tone: "info" },
          { label: "รับโอนเข้า", value: n(open.filter((x) => x.line === "รับโอน").length), unit: "เรื่อง", tone: "info", tip: "รับข้าราชการจากส่วนราชการอื่นเข้ากรม" },
          { label: "ส่งโอนออก", value: n(open.filter((x) => x.line === "ส่งโอน").length), unit: "เรื่อง", tone: "info", tip: "ให้ข้าราชการโอนไปส่วนราชการอื่น" },
          { label: "รอผู้มีอำนาจอนุมัติ", value: n(waitAt("ผู้มีอำนาจอนุมัติ")), unit: "เรื่อง", tone: "warn" },
          { label: "มีคำสั่งแล้ว", value: n(all.filter((x) => x.at >= REL_STAGES.length && !x.refused).length), unit: "เรื่อง", tone: "ok" },
        ],
      }),
      S(3, {
        kind: "steps",
        title: "เรื่องในแต่ละขั้น",
        // nothing is seen at T01A or T01B: a request or a letter leaves as it is sent
        items: REL_STAGES.slice(1).map((s) => {
          const v = waitAt(s.label)
          return { label: s.label, value: n(v), state: (v ? "now" : "next") as "now" | "next" }
        }),
      }),
      S(2, {
        kind: "people",
        title: "เรื่องที่อยู่ระหว่างดำเนินการ",
        columns: ["ประเภท", "ยื่นเมื่อ", "ขั้นตอน"],
        rows: open
          .flatMap((x) => (x.p ? [{ ...x, p: x.p }] : []))
          .toSorted((a, b) => b.at - a.at)
          .map((x) => ({
            person: person(x.p),
            cells: [{ text: x.line }, { text: thDate(x.since) }, { text: REL_STAGES[x.at]!.short, tone: "info" as BoardTone }],
            progress: { pct: Math.round(((x.at + 1) / REL_STAGES.length) * 100), label: `ขั้น ${x.at + 1}/${REL_STAGES.length}`, tone: "info" as BoardTone },
          })),
        first: 8,
      }),
      S(1, {
        kind: "bars",
        title: "แยกตามประเภท",
        subtitle: "เรื่องที่ยังไม่มีคำสั่ง",
        unit: "เรื่อง",
        items: [...LINES, "รอจำแนก" as const].map((l) => ({ label: l, value: open.filter((x) => x.line === l).length, tone: (l === "รอจำแนก" ? "warn" : "info") as BoardTone })),
      }),
    ],
  }
}
