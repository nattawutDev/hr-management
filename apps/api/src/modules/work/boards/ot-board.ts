import type { BoardBlock, BoardDto, BoardPersonDto, BoardTone } from "@mofhr/contracts"
import { thDate } from "../../../shared/dates"
import { clock, hash, weekdayName } from "./board.data"
import type { Ctx, Staff, Work } from "./boards"
import { CUT_TEXT, OT_KINDS, OT_LUNCH, type OtLine, otPlanOf, otTotals } from "./ot"

/**
 * What ค่าล่วงเวลา shows above its list (22 Dec 2026; the lead: "เน้นใช้งานง่าย design สวย ไม่รก และทำงานได้ตาม flow").
 * The civil servant sees their month: what it comes to in baht, each time they worked and how it was counted, where
 * their request stands. Every other role the people it looks after: who worked and what it costs, the requests at each
 * step, and the one thing that waits for the role (the executive's approvals, the requester's reports, สบค.'s evidence
 * of the month). Pure. The requests are the system's own work; [mock] the months (`ot.ts`) and the other requests of the
 * month are invented.
 *
 * Laid out after the lead's second reference of 22 Dec 2026, a Dribbble workforce-cost overview: figures as cards with
 * their change against the same days of the month before (`stats`), the fiscal year's money month by month against
 * what is allotted (`trend`; [mock] `allotted`), then the lines to look at, each with a button to its page (`alerts`),
 * which carry what the old card of "the one thing that waits" did.
 */

type Sized = BoardDto["blocks"][number]
const S = (size: 1 | 2 | 3, block: BoardBlock): Sized => ({ size, block })
const person = (s: Staff): BoardPersonDto => ({ id: s.id, name: s.name, photo: s.photo, title: `${s.post} · ${s.unit}` })
export const n = (x: number) => x.toLocaleString("th-TH")
export const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]
/** "ธันวาคม 2569": a month in full, as a heading reads best. */
export const monthOf = (day: string) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(0, 4)) + 543}`
const dot = (m: number | null) => (m === null ? "–" : clock(m).replace(":", "."))
const span = (a: number, b: number) => `${dot(a)}–${dot(b)} น.`

// ── the year and the month before (the lead's reference of 22 Dec 2026: figures with their change, a year of bars) ──

const SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
/** "ต.ค. 69": a month short, as a bar's name reads. */
export const shortOf = (month: string) => `${SHORT[Number(month.slice(5, 7)) - 1]} ${String(Number(month.slice(0, 4)) + 543).slice(2)}`
/** The fiscal year (พ.ศ.) a day is in: it begins in October. */
export const fiscalOf = (day: string) => Number(day.slice(0, 4)) + (Number(day.slice(5, 7)) >= 10 ? 1 : 0) + 543
/** The twelve months of that fiscal year, October to September: "2026-10" … "2027-09". */
export function fiscalMonths(day: string): string[] {
  const start = fiscalOf(day) - 544
  return Array.from({ length: 12 }, (_, i) => {
    const m = ((9 + i) % 12) + 1
    return `${start + (m >= 10 ? 0 : 1)}-${String(m).padStart(2, "0")}`
  })
}
/** The month `by` months before one, "2026-11" for "2026-12" and 1. */
export function monthsBefore(month: string, by: number): string {
  const at = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 - by
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`
}
/** A person's lines of the same days of the month before (the 1st to today's date), to set this month's figures against. */
export const sameDaysBefore = (id: string, today: string) => {
  const prev = monthsBefore(today.slice(0, 7), 1)
  return otPlanOf(id, prev, today).filter((l) => l.date.slice(8) <= today.slice(8))
}
/** A change worded for its chip: "▲ 1,250", "▼ 2", "เท่าเดิม"; `badUp` colours a rise red and a fall green. */
export function change(now: number, before: number, badUp = false): { text: string; tone: BoardTone } {
  const d = now - before
  if (!d) return { text: "เท่าเดิม", tone: "neutral" }
  return { text: `${d > 0 ? "▲" : "▼"} ${n(Math.abs(d))}`, tone: badUp ? (d > 0 ? "danger" : "ok") : "neutral" }
}
/**
 * [mock] The overtime money allotted to the people a board looks after, a month: no flow of ค่าล่วงเวลา sets it (M4.3C
 * sends its sums to บริหารวงเงินและค่าตอบแทน), so 100 baht a person, rounded up to the thousand, near what the invented
 * months spend.
 */
export const allotted = (people: number) => Math.max(1, Math.ceil((people * 100) / 1000)) * 1000

/** Where a request stands, by the box it waits at (M4.3B); after the report it waits for the month's count (M4.3C). */
const OT_STAGES: { label: string; short: string; boxes: string[] }[] = [
  { label: "ยื่นคำขอ", short: "ยื่นคำขอ", boxes: ["B02", "B04"] },
  { label: "ผู้มีอำนาจอนุมัติ", short: "รออนุมัติ", boxes: ["B06"] },
  { label: "ปฏิบัติงานและลงเวลา", short: "รอปฏิบัติงาน", boxes: ["B09"] },
  { label: "รับรองการปฏิบัติงาน", short: "รอรับรอง", boxes: ["B10"] },
  { label: "รายงานผลภายใน 15 วัน", short: "รอรายงานผล", boxes: ["B11"] },
]
const COUNTED = "คำนวณและเบิกจ่ายสิ้นเดือน"
const stageOf = (w: Work) => (w.open ? Math.max(0, OT_STAGES.findIndex((s) => w.active.some((b) => s.boxes.includes(b)))) : OT_STAGES.length)
/** A request that ended before its approval was recorded was not approved (B06 → B07). */
const refused = (w: Work) => !w.open && w.passed.includes("B06") && !w.passed.includes("B08")

/** The month's evidence of payment (M4.3C), by the box it waits at. */
const CLAIM_STAGES: { label: string; boxes: string[] }[] = [
  { label: "ดึงข้อมูลและคำนวณ", boxes: ["C01"] },
  { label: "ตัดรายการซ้ำซ้อน", boxes: ["C11"] },
  { label: "ผู้รับรองลงนาม", boxes: ["C13"] },
  { label: "ตรวจและยืนยัน", boxes: ["C14"] },
]

/** How one entry was counted, in a line: the approval, the stamps, what was paid and why not more. */
function howCounted(l: OtLine): string {
  const approved = `อนุมัติ ${span(l.from, l.to)}`
  if (l.state === "ahead") return `${approved} · รอวันปฏิบัติงาน`
  const stamps = l.type === "holiday" ? `เข้า ${dot(l.in)} ออก ${dot(l.out)} น.` : `ออก ${dot(l.out)} น.`
  if (l.state === "none") return `${approved} · ไม่พบเวลาออกจากระบบลงเวลา`
  if (l.state === "cut") return `${approved} · ${stamps} · ${CUT_TEXT[l.cut!]}`
  const rest = l.minutes % 60
  const why = [l.type === "holiday" && l.in !== null && l.out !== null && l.in < OT_LUNCH.to && l.out > OT_LUNCH.from ? "หักพักเที่ยง" : "", rest ? `ไม่นับเศษ ${rest} นาที` : "", l.hours > l.paid ? `จ่ายตามเพดาน ${OT_KINDS[l.type].cap} ชม.` : ""].filter(Boolean)
  return `${approved} · ${stamps} · นับ ${l.hours} ชม.${why.length ? ` (${why.join(" · ")})` : ""}`
}
const tagOf = (l: OtLine): { text: string; tone: BoardTone } =>
  l.state === "paid" ? { text: `${n(l.pay)} บาท`, tone: "ok" } : l.state === "cut" ? { text: "ตัดออก", tone: "danger" } : l.state === "none" ? { text: "ไม่นับ", tone: "warn" } : { text: "อนุมัติแล้ว", tone: "info" }

/** The rates and limits in force (A02, A03, A07), the same on every board that shows them. */
function rulesBlock(subtitle: string): BoardBlock {
  const k = OT_KINDS
  return {
    kind: "figures",
    title: `อัตราและเพดานตามระเบียบ · ${subtitle}`,
    items: [
      { label: k.workday.name, value: String(k.workday.rate), unit: "บาท/ชม.", caption: `ไม่เกิน ${k.workday.cap} ชม. ต่อวัน นอกเวลาราชการ`, tone: "neutral" },
      { label: k.holiday.name, value: String(k.holiday.rate), unit: "บาท/ชม.", caption: `ไม่เกิน ${k.holiday.cap} ชม. ต่อวัน หักพักเที่ยง`, tone: "neutral" },
      { label: "ภารกิจหลักเร่งด่วน", value: String(k.urgent.rate), unit: "บาท/ชม.", caption: `ไม่เกิน ${k.urgent.cap} ชม. ต่อครั้ง`, tone: "neutral" },
      { label: "เศษชั่วโมง", value: "ไม่นับ", caption: "ไม่เต็มชั่วโมงเบิกไม่ได้", tone: "neutral" },
    ],
  }
}

export function overtimeBoard(c: Ctx): BoardDto {
  return c.role === "emp" ? overtimeMine(c) : overtimeUnit(c)
}

function overtimeMine(c: Ctx): BoardDto {
  const today = c.now.day
  const month = today.slice(0, 7)
  const lines = otPlanOf(c.self.id, month, today)
  const sum = otTotals(lines)
  const before = otTotals(sameDaysBefore(c.self.id, today))
  const own = c.work.filter((w) => w.personId === c.self.id)
  const requests = own.filter((w) => w.kind === "request")
  const open = requests.find((w) => w.open)
  const latest = open ?? requests[0]
  const at = latest ? stageOf(latest) : -1
  const mineNow = open && open.active.some((b) => b === "B09" || b === "B10")
  const times = lines.filter((l) => l.state !== "ahead").length
  const timesBefore = sameDaysBefore(c.self.id, today).filter((l) => l.state !== "ahead").length
  const year = fiscalMonths(today).map((m) => ({ m, pay: m <= month ? otTotals(otPlanOf(c.self.id, m, today)).pay : null }))
  const ytd = year.reduce((a, x) => a + (x.pay ?? 0), 0)

  // what waits for the civil servant: their own work open now, then the days the system could not count
  const alerts: AlertRow[] = [
    ...own
      .filter((w) => w.open)
      .map((w): AlertRow =>
        w.kind === "request"
          ? mineNow && w === open
            ? { tone: "warn", text: `คำขอ ${w.no} อนุมัติแล้ว: ปฏิบัติงานแล้วลงเวลาเข้า–ออก และรับรองการปฏิบัติงาน`, strong: w.no, action: { label: "ลงเวลาและรับรอง", href: `/work/overtime/${w.no}` } }
            : { tone: "info", text: `คำขอ ${w.no} อยู่ที่ขั้น${OT_STAGES[stageOf(w)]?.label ?? COUNTED}`, strong: w.no, action: { label: "ติดตามคำขอ", href: `/work/overtime/${w.no}` } }
          : { tone: "warn", text: `${c.kindName[w.kind] ?? "เรื่อง"} ${w.no} รอคุณดำเนินการ`, strong: w.no, action: { label: "เปิดเรื่อง", href: `/work/overtime/${w.no}` } },
      ),
    ...lines
      .filter((l) => l.state === "none" || l.state === "cut")
      .map((l): AlertRow => ({
        tone: "warn",
        text: `${weekdayName(l.date)} ${thDate(l.date)}: ${l.state === "none" ? "ไม่พบเวลาออกจากระบบลงเวลา จึงยังไม่นับ" : `ระบบตัดออก เพราะ${CUT_TEXT[l.cut!]}`}`,
        strong: `${weekdayName(l.date)} ${thDate(l.date)}`,
      })),
  ]

  return {
    blocks: [
      S(3, {
        kind: "stats",
        items: [
          { icon: "money", label: `เงินตอบแทนเดือน${MONTHS[Number(month.slice(5, 7)) - 1]}`, value: n(sum.pay), unit: "บาท", delta: change(sum.pay, before.pay), tip: "เทียบกับวันเดียวกันของเดือนก่อน" },
          { icon: "clock", label: "ชั่วโมงที่นับได้", value: n(sum.hours), unit: "ชม.", delta: change(sum.hours, before.hours), tip: `วันทำการ ${sum.workday} · วันหยุด ${sum.holiday}${sum.urgent ? ` · รายครั้ง ${sum.urgent}` : ""}` },
          { icon: "calendar", label: "ครั้งที่ปฏิบัติงาน", value: n(times), unit: "ครั้ง", delta: change(times, timesBefore) },
          { icon: "check", label: "อนุมัติล่วงหน้า", value: n(sum.ahead), unit: "ครั้ง", caption: "รอวันปฏิบัติงาน" },
        ],
      }),
      S(3, {
        kind: "trend",
        title: `ค่าตอบแทนนอกเวลาราชการของคุณ · ปีงบประมาณ ${fiscalOf(today)}`,
        value: n(ytd),
        unit: "บาท",
        caption: `ตั้งแต่ ${shortOf(year[0]!.m)} ถึงวันนี้ · นับเฉพาะช่วงที่อนุมัติที่ตรงกับเวลาเข้า–ออกจริง`,
        months: year.map((x) => ({ label: shortOf(x.m), value: x.pay, now: x.m === month, tip: x.pay === null ? `${monthOf(`${x.m}-01`)} · ยังไม่ถึง` : `${monthOf(`${x.m}-01`)} · ${n(x.pay)} บาท` })),
        legend: { value: "ค่าตอบแทน" },
      }),
      S(3, { kind: "alerts", title: "เรื่องที่ควรดู", rows: alerts, empty: "ไม่มีเรื่องที่รอคุณในเดือนนี้" }),
      S(2, {
        kind: "list",
        title: `การปฏิบัติงานนอกเวลา เดือน${monthOf(today)}`,
        subtitle: "ระบบนับเฉพาะช่วงที่อนุมัติที่ตรงกับเวลาเข้า–ออกจริง แล้วใช้อัตราและเพดานตามประเภทวัน",
        rows: lines.toReversed().map((l) => ({
          title: `${weekdayName(l.date)} ${thDate(l.date)} · ${OT_KINDS[l.type].short}`,
          sub: howCounted(l),
          tag: tagOf(l),
          ...(l.state === "ahead" && open ? { href: `/work/overtime/${open.no}` } : {}),
        })),
        empty: "เดือนนี้ยังไม่มีการปฏิบัติงานนอกเวลาราชการ",
      }),
      S(1, {
        kind: "steps",
        title: "ขั้นตอนของคำขอ",
        subtitle: latest ? `คำขอ ${latest.no}${refused(latest) ? " · ไม่อนุมัติ" : ""}` : "หัวหน้างานยื่นขออนุมัติก่อนปฏิบัติงาน",
        items: [...OT_STAGES.map((s) => s.label), COUNTED].map((label, i) => ({ label, state: (!latest ? "next" : i < at ? "done" : i === at ? "now" : "next") as "done" | "now" | "next" })),
      }),
      S(3, rulesBlock("ใช้กับข้าราชการ")),
    ],
  }
}

type AlertRow = Extract<BoardBlock, { kind: "alerts" }>["rows"][number]

type Req = { p?: Staff; no: string; at: number }

function overtimeUnit(c: Ctx): BoardDto {
  const month = c.now.day.slice(0, 7)
  const byId = new Map(c.scope.map((p) => [p.id, p]))
  const months = c.scope.map((p) => ({ p, lines: otPlanOf(p.id, month, c.now.day) })).filter((x) => x.lines.length)
  const all = months.flatMap((x) => x.lines)
  const sum = otTotals(all)
  const paidPeople = months.filter((x) => x.lines.some((l) => l.state === "paid"))
  // the system's own requests of the people in scope; a director sees their division's only
  const real: Req[] = c.work.filter((w) => w.kind === "request" && (!w.personId || byId.has(w.personId))).map((w) => ({ p: w.personId ? byId.get(w.personId) : undefined, no: w.no, at: stageOf(w) }))
  const taken = new Set(real.flatMap((r) => (r.p ? [r.p.id] : [])))
  // [mock] the month's other requests: an approval ahead waits for its day, a month worked waits on its certificate or
  // report now and then, and a few people wait for the executive
  const invented: Req[] = c.scope
    .filter((p) => !taken.has(p.id))
    .flatMap((p) => {
      const lines = months.find((x) => x.p.id === p.id)?.lines ?? []
      const h = hash(`otq|${p.id}|${month}`)
      if (lines.some((l) => l.state === "ahead")) return [{ p, no: "", at: 2 }]
      if (lines.some((l) => l.state === "paid") && h % 5 < 2) return [{ p, no: "", at: 3 + (h % 2) }]
      if (h % 100 < 3) return [{ p, no: "", at: 1 }]
      return []
    })
  const reqs = [...real, ...invented]
  const open = reqs.filter((r) => r.at < OT_STAGES.length)
  const waitAt = (i: number) => open.filter((r) => r.at === i).length
  // who worked, most paid first: everyone with a day counted, cut or without a stamp out
  const rows = months
    .map((x) => ({ ...x, t: otTotals(x.lines) }))
    .filter((x) => x.t.pay || x.t.cut || x.t.none)
    .toSorted((a, b) => b.t.pay - a.t.pay)
  const claim = c.work.find((w) => w.kind === "claim")
  const claimAt = claim ? (claim.open ? Math.max(0, CLAIM_STAGES.findIndex((s) => claim.active.some((b) => s.boxes.includes(b)))) : CLAIM_STAGES.length) : -1

  // the same days of the month before, to set this month's figures against
  const beforeMonths = c.scope.map((p) => ({ p, lines: sameDaysBefore(p.id, c.now.day) })).filter((x) => x.lines.length)
  const before = otTotals(beforeMonths.flatMap((x) => x.lines))
  const counted = (xs: { lines: OtLine[] }[]) => xs.filter((x) => x.lines.some((l) => l.state === "paid" || l.state === "cut" || l.state === "none")).length

  // the fiscal year month by month against the money allotted ([mock] `allotted`)
  const limit = allotted(c.scope.length)
  const year = fiscalMonths(c.now.day).map((m) => ({ m, pay: m <= month ? (m === month ? sum.pay : otTotals(c.scope.flatMap((p) => otPlanOf(p.id, m, c.now.day))).pay) : null }))
  const ytd = year.reduce((a, x) => a + (x.pay ?? 0), 0)
  const pct = (a: number, b: number) => Math.round((a / Math.max(1, b)) * 100)

  // what the role should look at: the work waiting for it, then what the month's count could not take
  const named = (w: Work) => {
    const p = w.personId ? byId.get(w.personId) : undefined
    return p ? ` ของ${p.name}` : ""
  }
  const waiting = (box: string) => c.work.filter((w) => w.kind === "request" && w.open && w.active.includes(box) && (!w.personId || byId.has(w.personId)))
  const alerts: AlertRow[] = []
  if (c.role === "head")
    for (const w of waiting("B06")) alerts.push({ tone: "warn", text: `คำขอ ${w.no}${named(w)} รอคุณอนุมัติ · อนุมัติเฉพาะช่วงเวลาที่จำเป็น (ระเบียบข้อ 5)`, strong: w.no, action: { label: "พิจารณา", href: `/work/overtime/${w.no}` } })
  if (c.role === "hr")
    alerts.push(
      !claim
        ? { tone: "info", text: `หลักฐานเบิกจ่ายเดือน${monthOf(c.now.day)} ยังไม่เริ่ม · สิ้นเดือนระบบดึงช่วงที่อนุมัติกับเวลาจริงมาคำนวณให้`, strong: `เดือน${monthOf(c.now.day)}`, action: { label: "เริ่มจัดทำหลักฐาน", href: "/work/overtime/new/claim" } }
        : claimAt >= CLAIM_STAGES.length
          ? { tone: "ok", text: `หลักฐานเบิกจ่าย ${claim.no} พร้อมส่งเบิก · ผู้มีสิทธิเบิก ${n(paidPeople.length)} คน รวม ${n(sum.pay)} บาท`, strong: claim.no, action: { label: "เปิดงาน", href: `/work/overtime/${claim.no}` } }
          : { tone: "warn", text: `หลักฐานเบิกจ่าย ${claim.no} อยู่ที่ขั้น${CLAIM_STAGES[claimAt]!.label} (ขั้นที่ ${claimAt + 1} จาก ${CLAIM_STAGES.length}) · ผู้มีสิทธิเบิก ${n(paidPeople.length)} คน รวม ${n(sum.pay)} บาท`, strong: claim.no, action: { label: "เปิดงาน", href: `/work/overtime/${claim.no}` } },
    )
  if (c.role !== "hr" && c.role !== "head") {
    for (const w of waiting("B11")) alerts.push({ tone: "warn", text: `คำขอ ${w.no}${named(w)} ปฏิบัติงานเสร็จแล้ว รอรายงานผลต่อผู้อนุมัติภายใน 15 วัน (ระเบียบข้อ 9.2)`, strong: w.no, action: { label: "รายงานผล", href: `/work/overtime/${w.no}` } })
    alerts.push({ tone: "info", text: "จะให้บุคลากรปฏิบัติงานนอกเวลา ยื่นขออนุมัติก่อนวันปฏิบัติงาน", strong: "ยื่นขออนุมัติก่อน", action: { label: "ขออนุมัติ", href: "/work/overtime/new/request" } })
  }
  for (const x of year.filter((y) => y.pay !== null && y.pay > limit))
    alerts.push({ tone: "danger", text: `${monthOf(`${x.m}-01`)} จ่ายเกินวงเงิน ${n(x.pay! - limit)} บาท (${pct(x.pay!, limit)}% ของ ${n(limit)} บาท)`, strong: monthOf(`${x.m}-01`), action: { label: "ดูวงเงิน", href: "/work/pay" } })
  if (sum.none) alerts.push({ tone: "warn", text: `${n(sum.none)} ครั้งไม่พบเวลาออกจากระบบลงเวลา จึงยังไม่นับในเดือนนี้`, strong: `${n(sum.none)} ครั้ง` })
  if (sum.cut) alerts.push({ tone: "warn", text: `ระบบตัด ${n(sum.cut)} รายการที่ตรงกับเวรรักษาการณ์หรือการเดินทางไปราชการ`, strong: `${n(sum.cut)} รายการ` })

  // money by division (สบค. and the executive) or by unit (a director)
  const division = (p: Staff) => (c.role === "div" ? p.unit : (c.posts.find((q) => q.unitId === (/^[a-z]+/.exec(p.unitId)?.[0] ?? p.unitId))?.unit ?? p.unit))
  const byUnit = new Map<string, number>()
  for (const x of rows) byUnit.set(division(x.p), (byUnit.get(division(x.p)) ?? 0) + x.t.pay)
  const thisMonth = MONTHS[Number(month.slice(5, 7)) - 1]

  return {
    blocks: [
      S(3, {
        kind: "stats",
        items: [
          { icon: "money", label: `เงินตอบแทนเดือน${thisMonth}`, value: n(sum.pay), unit: "บาท", delta: change(sum.pay, before.pay), tip: "เทียบกับวันเดียวกันของเดือนก่อน" },
          { icon: "people", label: "ผู้ปฏิบัติงานนอกเวลา", value: n(rows.length), unit: "คน", delta: change(rows.length, counted(beforeMonths)), tip: `มีสิทธิเบิก ${n(paidPeople.length)} คน` },
          { icon: "clock", label: "ชั่วโมงที่นับได้", value: n(sum.hours), unit: "ชม.", delta: change(sum.hours, before.hours), tip: `วันทำการ ${n(sum.workday)} · วันหยุด ${n(sum.holiday)}${sum.urgent ? ` · รายครั้ง ${n(sum.urgent)}` : ""}` },
          { icon: "alert", label: "รายการที่ไม่นับ", value: n(sum.cut + sum.none), unit: "รายการ", delta: change(sum.cut + sum.none, before.cut + before.none, true), tip: `ซ้ำกับเวรหรือไปราชการ ${n(sum.cut)} · ไม่พบเวลาออก ${n(sum.none)}` },
        ],
      }),
      S(3, {
        kind: "trend",
        title: `เงินตอบแทนนอกเวลาราชการ (จ่ายจริง / วงเงิน) · ปีงบประมาณ ${fiscalOf(c.now.day)}`,
        subtitle: c.scopeName,
        value: n(ytd),
        limit: n(limit * 12),
        unit: "บาท",
        caption: `ใช้ไป ${pct(ytd, limit * 12)}% ของวงเงินทั้งปี · คงเหลือ ${n(Math.max(0, limit * 12 - ytd))} บาท · วงเงินเดือนละ ${n(limit)} บาท`,
        months: year.map((x) => ({
          label: shortOf(x.m),
          value: x.pay,
          limit,
          now: x.m === month,
          tip: x.pay === null ? `${monthOf(`${x.m}-01`)} · วงเงิน ${n(limit)} บาท` : `${monthOf(`${x.m}-01`)}${x.m === month ? " (ถึงวันนี้)" : ""} · จ่าย ${n(x.pay)} จากวงเงิน ${n(limit)} บาท (${pct(x.pay, limit)}%)`,
        })),
        legend: { value: "จ่ายจริง", limit: "วงเงิน" },
      }),
      S(3, { kind: "alerts", title: "เรื่องที่ควรดู", rows: alerts, empty: "ไม่มีเรื่องที่รอคุณในเดือนนี้" }),
      S(3, {
        kind: "steps",
        title: "คำขอในแต่ละขั้น",
        subtitle: "ขออนุมัติก่อนปฏิบัติงาน แล้วรับรองและรายงานผล ก่อนนับรวมในหลักฐานเบิกจ่ายสิ้นเดือน",
        items: [
          ...OT_STAGES.slice(1).map((s, i) => {
            const v = waitAt(i + 1)
            return { label: s.label, value: n(v), state: (v ? "now" : "next") as "now" | "next" }
          }),
          { label: COUNTED, value: n(all.filter((l) => l.state === "paid").length), caption: "ครั้งที่นับแล้ว", state: "done" as const },
        ],
      }),
      S(2, {
        kind: "people",
        title: `ผู้ปฏิบัติงานนอกเวลา เดือน${monthOf(c.now.day)}`,
        subtitle: "นับเฉพาะช่วงที่อนุมัติที่ตรงกับเวลาเข้า–ออกจริง",
        columns: ["ครั้ง", "วันทำการ", "วันหยุด", "เงินตอบแทน"],
        rows: rows.map((x) => ({
          person: person(x.p),
          cells: [
            { text: n(x.lines.filter((l) => l.state !== "ahead").length) },
            { text: `${x.t.workday + x.t.urgent} ชม.` },
            { text: `${x.t.holiday} ชม.` },
            x.t.cut || x.t.none ? { text: `${n(x.t.pay)} บาท`, tone: "warn" as BoardTone, tip: x.t.cut ? "มีรายการที่ระบบตัดออก" : "มีวันที่ไม่พบเวลาออก" } : { text: `${n(x.t.pay)} บาท`, tone: "ok" as BoardTone },
          ],
        })),
        first: 8,
        foot: `ทั้งหมด ${n(rows.length)} คน · รวม ${n(sum.pay)} บาท`,
      }),
      S(1, {
        kind: "bars",
        title: c.role === "div" ? "เงินตอบแทนแยกตามหน่วยงาน" : "เงินตอบแทนแยกตามสำนัก/กอง",
        subtitle: `เดือน${monthOf(c.now.day)}`,
        unit: "บาท",
        items: [...byUnit.entries()].toSorted((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value, tone: "info" as BoardTone })),
      }),
      ...(c.role === "hr" ? [S(3, rulesBlock("ค่ากลางที่ใช้อยู่"))] : []),
    ],
  }
}
