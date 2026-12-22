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
 */

type Sized = BoardDto["blocks"][number]
const S = (size: 1 | 2 | 3, block: BoardBlock): Sized => ({ size, block })
const person = (s: Staff): BoardPersonDto => ({ id: s.id, name: s.name, photo: s.photo, title: `${s.post} · ${s.unit}` })
const n = (x: number) => x.toLocaleString("th-TH")
const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]
/** "ธันวาคม 2569": a month in full, as a heading reads best. */
const monthOf = (day: string) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(0, 4)) + 543}`
const dot = (m: number | null) => (m === null ? "–" : clock(m).replace(":", "."))
const span = (a: number, b: number) => `${dot(a)}–${dot(b)} น.`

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
  const month = c.now.day.slice(0, 7)
  const lines = otPlanOf(c.self.id, month, c.now.day)
  const sum = otTotals(lines)
  const own = c.work.filter((w) => w.kind === "request" && w.personId === c.self.id)
  const open = own.find((w) => w.open)
  const latest = open ?? own[0]
  const at = latest ? stageOf(latest) : -1
  const mineNow = open && open.active.some((b) => b === "B09" || b === "B10")
  const paidTimes = lines.filter((l) => l.state === "paid").length
  return {
    blocks: [
      S(1, {
        kind: "spot",
        eyebrow: `เดือน${monthOf(c.now.day)} · ถึงวันนี้`,
        title: "ค่าตอบแทนนอกเวลาราชการของคุณ",
        value: n(sum.pay),
        unit: "บาท",
        caption: paidTimes ? `นับได้ ${n(sum.hours)} ชั่วโมง จาก ${paidTimes} ครั้ง · เฉพาะช่วงที่อนุมัติที่ตรงกับเวลาเข้า–ออกจริง` : "เดือนนี้ยังไม่มีชั่วโมงที่นับได้",
        tone: sum.pay ? "ok" : "neutral",
        facts: [
          { label: OT_KINDS.workday.name, value: `${sum.workday} ชม. × ${OT_KINDS.workday.rate} บาท` },
          { label: OT_KINDS.holiday.name, value: `${sum.holiday} ชม. × ${OT_KINDS.holiday.rate} บาท` },
          ...(sum.urgent ? [{ label: "รายครั้ง ข้อ 7.3", value: `${sum.urgent} ชม. × ${OT_KINDS.urgent.rate} บาท` }] : []),
          { label: "อนุมัติล่วงหน้า", value: `${sum.ahead} ครั้ง` },
        ],
        ...(open ? { action: { label: mineNow ? `ลงเวลาและรับรอง · ${open.no}` : `ติดตามคำขอ ${open.no}`, href: `/work/overtime/${open.no}` } } : {}),
      }),
      S(2, {
        kind: "list",
        title: `การปฏิบัติงานนอกเวลา เดือน${monthOf(c.now.day)}`,
        subtitle: "ระบบนับเฉพาะช่วงที่อนุมัติที่ตรงกับเวลาเข้า–ออกจริง แล้วใช้อัตราและเพดานตามประเภทวัน",
        rows: lines.toReversed().map((l) => ({
          title: `${weekdayName(l.date)} ${thDate(l.date)} · ${OT_KINDS[l.type].short}`,
          sub: howCounted(l),
          tag: tagOf(l),
          ...(l.state === "ahead" && open ? { href: `/work/overtime/${open.no}` } : {}),
        })),
        empty: "เดือนนี้ยังไม่มีการปฏิบัติงานนอกเวลาราชการ",
      }),
      S(3, {
        kind: "steps",
        title: "ขั้นตอนของคำขอ",
        subtitle: latest ? `คำขอ ${latest.no}${refused(latest) ? " · ไม่อนุมัติ" : ""}` : "หัวหน้างานยื่นขออนุมัติก่อนปฏิบัติงาน",
        items: [...OT_STAGES.map((s) => s.label), COUNTED].map((label, i) => ({ label, state: (!latest ? "next" : i < at ? "done" : i === at ? "now" : "next") as "done" | "now" | "next" })),
      }),
      S(3, rulesBlock("ใช้กับข้าราชการ")),
    ],
  }
}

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
  const firstReal = (box: string) => c.work.find((w) => w.kind === "request" && w.open && w.active.includes(box) && (!w.personId || byId.has(w.personId)))
  // who worked, most paid first: everyone with a day counted, cut or without a stamp out
  const rows = months
    .map((x) => ({ ...x, t: otTotals(x.lines) }))
    .filter((x) => x.t.pay || x.t.cut || x.t.none)
    .toSorted((a, b) => b.t.pay - a.t.pay)
  const claim = c.work.find((w) => w.kind === "claim")
  const claimAt = claim ? (claim.open ? Math.max(0, CLAIM_STAGES.findIndex((s) => claim.active.some((b) => s.boxes.includes(b)))) : CLAIM_STAGES.length) : -1

  const spot: BoardBlock =
    c.role === "hr"
      ? {
          kind: "spot",
          eyebrow: claim ? `${claim.no} · เดือน${monthOf(c.now.day)}` : `เดือน${monthOf(c.now.day)}`,
          title: "หลักฐานเบิกจ่ายประจำเดือน",
          value: !claim ? "ยังไม่เริ่ม" : claimAt >= CLAIM_STAGES.length ? "พร้อมส่งเบิก" : CLAIM_STAGES[claimAt]!.label,
          caption: claim && claimAt < CLAIM_STAGES.length ? `ขั้นที่ ${claimAt + 1} จาก ${CLAIM_STAGES.length} · ตามแบบกรมบัญชีกลาง` : "สิ้นเดือน ระบบดึงช่วงที่อนุมัติกับเวลาจริงมาคำนวณให้",
          tone: !claim ? "neutral" : claimAt >= CLAIM_STAGES.length ? "ok" : "warn",
          facts: [
            { label: "ผู้มีสิทธิเบิก", value: `${n(paidPeople.length)} คน` },
            { label: "ยอดเงินตอบแทน", value: `${n(sum.pay)} บาท` },
            { label: "รายการที่ระบบตัด", value: `${n(sum.cut)} รายการ` },
          ],
          action: claim ? { label: `เปิด ${claim.no}`, href: `/work/overtime/${claim.no}` } : { label: "เริ่มจัดทำหลักฐาน", href: "/work/overtime/new/claim" },
        }
      : c.role === "head"
        ? {
            kind: "spot",
            eyebrow: "ผู้มีอำนาจอนุมัติ",
            title: "คำขอที่รอคุณอนุมัติ",
            value: n(waitAt(1)),
            unit: "เรื่อง",
            caption: "อนุมัติเฉพาะช่วงเวลาที่จำเป็น (ระเบียบข้อ 5)",
            tone: waitAt(1) ? "warn" : "ok",
            facts: [
              { label: "เดือนนี้ปฏิบัติงานแล้ว", value: `${n(rows.length)} คน` },
              { label: "เงินตอบแทนเดือนนี้", value: `${n(sum.pay)} บาท` },
            ],
            ...(firstReal("B06") ? { action: { label: `พิจารณา ${firstReal("B06")!.no}`, href: `/work/overtime/${firstReal("B06")!.no}` } } : {}),
          }
        : {
            kind: "spot",
            eyebrow: "หัวหน้างาน / ผู้ขอ",
            title: "รายงานผลที่รอส่ง",
            value: n(waitAt(4)),
            unit: "เรื่อง",
            caption: "รายงานผลต่อผู้อนุมัติภายใน 15 วันนับแต่เสร็จงาน (ระเบียบข้อ 9.2)",
            tone: waitAt(4) ? "warn" : "ok",
            facts: [
              { label: "รอผู้มีอำนาจอนุมัติ", value: `${n(waitAt(1))} เรื่อง` },
              { label: "อนุมัติแล้ว รอปฏิบัติงาน", value: `${n(waitAt(2))} เรื่อง` },
            ],
            action: firstReal("B11") ? { label: `รายงานผล ${firstReal("B11")!.no}`, href: `/work/overtime/${firstReal("B11")!.no}` } : { label: "ขออนุมัติปฏิบัติงานนอกเวลา", href: "/work/overtime/new/request" },
          }

  // money by division (สบค. and the executive) or by unit (a director)
  const division = (p: Staff) => (c.role === "div" ? p.unit : (c.posts.find((q) => q.unitId === (/^[a-z]+/.exec(p.unitId)?.[0] ?? p.unitId))?.unit ?? p.unit))
  const byUnit = new Map<string, number>()
  for (const x of rows) byUnit.set(division(x.p), (byUnit.get(division(x.p)) ?? 0) + x.t.pay)

  return {
    blocks: [
      S(1, spot),
      S(2, {
        kind: "figures",
        title: `เดือน${monthOf(c.now.day)} · ${c.scopeName}`,
        items: [
          { label: "ผู้ปฏิบัติงานนอกเวลา", value: n(rows.length), unit: "คน", caption: `มีสิทธิเบิก ${n(paidPeople.length)} คน`, tone: "neutral" },
          { label: "ชั่วโมงที่นับได้", value: n(sum.hours), unit: "ชม.", caption: `วันทำการ ${n(sum.workday)} · วันหยุด ${n(sum.holiday)}${sum.urgent ? ` · รายครั้ง ${n(sum.urgent)}` : ""}`, tone: "info" },
          { label: "เงินตอบแทน", value: n(sum.pay), unit: "บาท", caption: "ตามอัตราและเพดานของแต่ละประเภทวัน", tone: "ok" },
          { label: "รายการที่ไม่นับ", value: n(sum.cut + sum.none), unit: "รายการ", caption: `ซ้ำกับเวรหรือไปราชการ ${n(sum.cut)} · ไม่พบเวลาออก ${n(sum.none)}`, tone: sum.cut + sum.none ? "warn" : "neutral" },
        ],
      }),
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
        rows: rows.slice(0, 8).map((x) => ({
          person: person(x.p),
          cells: [
            { text: n(x.lines.filter((l) => l.state !== "ahead").length) },
            { text: `${x.t.workday + x.t.urgent} ชม.` },
            { text: `${x.t.holiday} ชม.` },
            x.t.cut || x.t.none ? { text: `${n(x.t.pay)} บาท`, tone: "warn" as BoardTone, tip: x.t.cut ? "มีรายการที่ระบบตัดออก" : "มีวันที่ไม่พบเวลาออก" } : { text: `${n(x.t.pay)} บาท`, tone: "ok" as BoardTone },
          ],
        })),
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
