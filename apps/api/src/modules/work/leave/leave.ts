// What a request for leave asks, and what the system works out for it (M4.1A–E). The spec draws one page for a whole
// group of leave, so its fields belong to several types at once ("ลาคลอดบุตร: …" beside "ลาติดตามคู่สมรส: …"), and until
// 24 Dec 2026 the form asked them all, of everyone, with the days to be counted by hand. Each kind now asks for its own
// only, takes the leave as a period, and the system counts it: "ระบบนับวันทำการ + ตรวจวันลาคงเหลือ" (box A02), whether a
// sick leave needs a certificate (A03) and whether a wife's leave falls within 30 days of the birth (B14).
// The rules are those of ระเบียบสำนักนายกรัฐมนตรีว่าด้วยการลาของข้าราชการ พ.ศ. 2555 as the flows quote them. Pure: the day is
// passed in. [mock] The days of leave already used, what was carried over, and the holidays (`board.data.ts`).
import { type LeaveRuleDto, type LeaveSumsDto, type WorkFieldDto, type WorkFieldWhen, leaveDays, leaveProblem, periodOf } from "@mofhr/contracts"
import { addDays, daysBetween, thDate } from "../../../shared/dates"
import { HOLIDAYS, type LeaveType, fiscalOf, isWorkday, monthsBetween, shiftYears, span, weekday } from "../boards/board.data"
import { byType, leaveTaken, vacationOf } from "../boards/person-month"
import { WorkError } from "../engine"

/** The names values are kept under: the spec's own words, so work recorded before still reads (`leave.spec.ts` holds them to the flow). */
export const L = {
  type: "ประเภทการลา (Dropdown): ลาป่วย · ลากิจส่วนตัว · ลาพักผ่อน",
  days: "วันลา (เลือกจากปฏิทิน)",
  half: "ลาครึ่งวันเช้า / บ่าย (ระเบียบการลา 2555 ข้อ 10 นับเป็นครึ่งวัน)",
  why: "รายละเอียด",
  urgent: "ลากิจส่วนตัว: ช่องระบุเหตุจำเป็นเมื่อต้องหยุดไปก่อนได้รับอนุญาต (ข้อ 21)",
  contact: "สถานที่ติดต่อระหว่างลา",
  proof: "ใบรับรองแพทย์ (ลาป่วยตั้งแต่ 3 วัน)",
  file: "แนบไฟล์",
  count: "จำนวนวันทำการ (ระบบนับ)",
  left: "วันลาคงเหลือ (ระบบตรวจ)",
  typeB: "ประเภทการลา (Dropdown): ลาคลอดบุตร · ลาไปช่วยเหลือภริยาที่คลอดบุตร · ลาติดตามคู่สมรส",
  maternity: "ลาคลอดบุตร: วันลาไม่เกิน 90 วัน (ไม่ต้องมีใบรับรองแพทย์)",
  paternity: "ลาไปช่วยเหลือภริยาที่คลอดบุตร: ภายใน 90 วัน ไม่เกิน 15 วันทำการ + แนบหลักฐาน (ถ้ามี)",
  born: "วันที่ภริยาคลอด (ใช้ตรวจว่าลาภายใน 30 วันนับแต่วันคลอดหรือไม่ ตาม B14)",
  spouse: "ลาติดตามคู่สมรส: คู่สมรสไปปฏิบัติงานต่างประเทศ ≥ 1 ปี · ครั้งละไม่เกิน 2 ปี",
  spouseOf: "ข้อมูลคู่สมรส: หน่วยงาน ประเทศ ระยะเวลาปฏิบัติงาน",
  typeC: "ประเภทการลา (Dropdown): ลาอุปสมบท · ลาไปประกอบพิธีฮัจย์",
  goes: "วันอุปสมบท / วันเดินทาง",
  daysC: "วันลา",
  soon: "เหตุผลความจำเป็น (เมื่อยื่นก่อนวันอุปสมบท / เดินทางไม่ถึง 60 วัน)",
  before: "เคยอุปสมบท / ไปประกอบพิธีฮัจย์มาก่อนหรือไม่ (ใช้ตรวจสิทธิ์รับเงินเดือน ≤ 120 วัน)",
  served: "อายุราชการ (ดึงจากทะเบียนประวัติ ใช้ตรวจรับราชการ ≥ 12 เดือน)",
  typeD: "ประเภทการลา (Dropdown): ลาเข้ารับการตรวจเลือก · ลาเข้ารับการเตรียมพล",
  summons: "แนบเอกสารประกอบ (หมายเรียกตรวจเลือก / เตรียมพล)",
  called: "วันที่ต้องไปตามหมายเรียก",
  typeE: "ประเภทการลา (Dropdown): ลาไปศึกษา ฝึกอบรม ปฏิบัติการวิจัย หรือดูงาน · ลาไปปฏิบัติงานในองค์การระหว่างประเทศ · ลาไปฟื้นฟูสมรรถภาพด้านอาชีพ",
  abroad: "ศึกษา / ฝึกอบรม: ต่างประเทศ หรือในประเทศ",
  course: "หลักสูตร สถานศึกษา ประเทศ และระยะเวลา",
  body: "ชื่อองค์การระหว่างประเทศและระยะเวลา",
  rehab: "ฟื้นฟูสมรรถภาพ: หลักฐานหลักสูตร (หน่วยงานรัฐ / องค์กรการกุศล / สถาบันที่รับรอง) ≤ 12 เดือน",
  hurt: "เหตุที่ได้รับอันตราย / ป่วยเจ็บจนทุพพลภาพหรือพิการ",
  docs: "แนบเอกสารประกอบ",
  sign: "ยืนยันตัวตน + ลงนามอิเล็กทรอนิกส์",
} as const
const PERIODS: string[] = [L.days, L.maternity, L.paternity, L.spouse, L.daysC]

export interface Leaver {
  id?: string
  startedAt?: string
}

/** What each type of leave a kind may ask for is counted by. */
export function rulesOf(kind: string, p: Leaver, day: string): LeaveRuleDto[] {
  const one = (type: string, count: LeaveRuleDto["count"], most: number | null, note: string): LeaveRuleDto[] => [{ type, count, most, used: null, firm: most !== null, ahead: false, note }]
  if (kind === "sick") {
    const y = yearOf(p, day)
    const paid = (n: number) => `ได้รับเงินเดือนระหว่างลาไม่เกิน ${n} วันทำการต่อปีงบประมาณ`
    return [
      // [mock] the limits with pay of the royal decree on the payment of salaries (พ.ศ. 2535), as commonly applied
      { type: "ลาป่วย", count: "work", most: 60, used: y.used.ลาป่วย, firm: false, ahead: false, note: paid(60) },
      { type: "ลากิจส่วนตัว", count: "work", most: 45, used: y.used.ลากิจส่วนตัว, firm: false, ahead: false, note: paid(45) },
      { type: "ลาพักผ่อน", count: "work", most: y.total, used: y.used.ลาพักผ่อน, firm: true, ahead: true, note: `ปีนี้ 10 วัน สะสมจากปีก่อน ${y.carry} วัน` },
    ]
  }
  if (kind === "maternity") return one("ลาคลอดบุตร", "all", 90, "นับต่อเนื่องกันรวมวันหยุด ไม่ต้องมีใบรับรองแพทย์")
  if (kind === "paternity") return one("ลาไปช่วยเหลือภริยาที่คลอดบุตร", "work", 15, "ลาภายใน 90 วันนับแต่วันที่ภริยาคลอด")
  if (kind === "spouse") return one("ลาติดตามคู่สมรส", "all", 731, "ครั้งละไม่เกิน 2 ปี รวมแล้วไม่เกิน 4 ปี")
  if (kind === "ordain") return ["ลาอุปสมบท", "ลาไปประกอบพิธีฮัจย์"].flatMap((t) => one(t, "all", 120, "ได้รับเงินเดือนระหว่างลา เมื่อรับราชการครบ 12 เดือนและยังไม่เคยลาประเภทนี้"))
  if (kind === "study") return one("ลาไปศึกษา ฝึกอบรม ปฏิบัติการวิจัย หรือดูงาน", "all", null, "นับต่อเนื่องกันรวมวันหยุด")
  if (kind === "intl") return one("ลาไปปฏิบัติงานในองค์การระหว่างประเทศ", "all", null, "นับต่อเนื่องกันรวมวันหยุด")
  if (kind === "rehab") return one("ลาไปฟื้นฟูสมรรถภาพด้านอาชีพ", "all", 366, "ตามหลักสูตร ไม่เกิน 12 เดือน")
  return []
}

/** The fiscal year's leave of one person: used by type, and the vacation they have a right to. */
export function yearOf(p: Leaver, day: string): { used: Record<LeaveType, number>; total: number; carry: number } {
  const now = { now: { day, minute: 0 } }
  const id = p.id ?? ""
  const v = vacationOf({ id, startedAt: p.startedAt ?? day }, now)
  return { used: byType(leaveTaken(id, now)), total: v.total, carry: v.carry }
}

const field = (key: string, label: string, kind: WorkFieldDto["kind"], rest: Partial<WorkFieldDto> = {}): WorkFieldDto => ({ key, label, hint: "", kind, options: [], value: "", ...rest })
const choice = (key: string, label: string, options: string[], rest: Partial<WorkFieldDto> = {}) => field(key, label, "select", { options, value: options[0]!, ...rest })
const period = (key: string, hint = "") => field(key, "วันลา", "period", { required: true, hint })
const SIGN = field(L.sign, "ยืนยันตัวตนและลงนาม", "auto", { value: "ระบบทำให้พร้อมกันเมื่อกดส่ง" })
const DOCS = field(L.docs, "เอกสารประกอบ (ถ้ามี)", "file", { optional: true })

/** The questions of a kind's form at a box; undefined where the box has no form of its own. */
function asksOf(kind: string, box: string, p: Leaver, day: string): { purpose: string; fields: WorkFieldDto[] } | undefined {
  const is = (key: string, ...of: string[]): WorkFieldWhen => ({ key, in: of })
  switch (`${kind}/${box}`) {
    case "sick/A02":
      return {
        purpose: "เลือกประเภทและวันลา ระบบนับวันทำการและตรวจวันลาคงเหลือให้ก่อนส่ง",
        fields: [
          choice(L.type, "ประเภทการลา", ["ลาป่วย", "ลากิจส่วนตัว", "ลาพักผ่อน"]),
          period(L.days),
          choice(L.half, "ช่วงเวลา", ["เต็มวัน", "ครึ่งวันเช้า", "ครึ่งวันบ่าย"], { hint: "เลือกครึ่งวันได้เมื่อลาวันเดียว" }),
          field(L.why, "เหตุผลการลา", "long", { when: [is(L.type, "ลาป่วย", "ลากิจส่วนตัว")], required: true }),
          field(L.urgent, "เหตุจำเป็นที่ต้องหยุดไปก่อนได้รับอนุญาต", "long", { when: [is(L.type, "ลากิจส่วนตัว"), { key: L.days, before: 0 }], required: true }),
          field(L.proof, "ใบรับรองแพทย์", "file", { when: [is(L.type, "ลาป่วย"), { key: L.days, days: 3 }], hint: "ลาป่วยตั้งแต่ 3 วันต้องมีใบรับรองแพทย์" }),
          field(L.contact, "สถานที่ติดต่อระหว่างลา", "text"),
          field(L.file, "ไฟล์แนบอื่น (ถ้ามี)", "file", { optional: true }),
        ],
      }
    case "sick/A04":
      return { purpose: "ลาป่วยตั้งแต่ 3 วันต้องมีใบรับรองแพทย์ แนบแล้วระบบส่งใบลาต่อให้ผู้บังคับบัญชา", fields: [field(L.proof, "ใบรับรองแพทย์", "file")] }
    case "maternity/B05":
      return { purpose: "เลือกวันเริ่มลาและวันสิ้นสุด ระบบนับวันให้ ลาได้ไม่เกิน 90 วัน", fields: [period(L.maternity), DOCS, SIGN] }
    case "paternity/B12":
      return {
        purpose: "บอกวันที่ภริยาคลอดและวันลา ระบบนับวันทำการและตรวจสิทธิ์รับเงินเดือนระหว่างลาให้",
        fields: [field(L.born, "วันที่ภริยาคลอด", "date", { required: true, hint: "ลาภายใน 30 วันนับแต่วันคลอด ได้รับเงินเดือนระหว่างลา" }), period(L.paternity), field(L.docs, "หลักฐาน เช่น สูติบัตร (ถ้ามี)", "file", { optional: true }), SIGN],
      }
    case "spouse/B18":
      return {
        purpose: "บอกข้อมูลคู่สมรสที่ไปปฏิบัติงานต่างประเทศตั้งแต่ 1 ปีขึ้นไป และวันลา",
        fields: [period(L.spouse), field(L.spouseOf, "ข้อมูลคู่สมรส", "long", { required: true, hint: "หน่วยงาน ประเทศ และระยะเวลาที่ไปปฏิบัติงาน" }), DOCS, SIGN],
      }
    case "ordain/C05":
      return {
        purpose: "เลือกประเภท วันอุปสมบทหรือวันเดินทาง และวันลา ควรยื่นล่วงหน้าอย่างน้อย 60 วัน",
        fields: [
          choice(L.typeC, "ประเภทการลา", ["ลาอุปสมบท", "ลาไปประกอบพิธีฮัจย์"]),
          field(L.goes, "วันอุปสมบทหรือวันเดินทาง", "date", { required: true }),
          period(L.daysC),
          field(L.soon, "เหตุผลความจำเป็น", "long", { when: [{ key: L.goes, before: 60 }], required: true, hint: "ต้องชี้แจง เพราะยื่นก่อนวันอุปสมบทหรือวันเดินทางไม่ถึง 60 วัน" }),
          choice(L.before, "เคยลาประเภทนี้มาก่อนหรือไม่", ["ไม่เคย", "เคย"]),
          field(L.served, "อายุราชการ", "auto", { value: p.startedAt ? span(monthsBetween(p.startedAt, day)) : "" }),
          DOCS,
          SIGN,
        ],
      }
    case "ordain/C07":
      return { purpose: "ยื่นก่อนวันอุปสมบทหรือวันเดินทางไม่ถึง 60 วัน ชี้แจงเหตุผลให้ผู้มีอำนาจพิจารณา", fields: [field(L.soon, "เหตุผลความจำเป็น", "long", { required: true })] }
    case "military/D05":
      return {
        purpose: "แนบหมายเรียกและบอกวันที่ต้องไป แล้วไปได้โดยไม่ต้องรอคำสั่ง",
        fields: [
          choice(L.typeD, "ประเภทการลา", ["ลาเข้ารับการตรวจเลือก", "ลาเข้ารับการเตรียมพล"]),
          field(L.called, "วันที่ต้องไปตามหมายเรียก", "date", { required: true }),
          field(L.summons, "หมายเรียก", "file"),
        ],
      }
    case "military/D06":
      return { purpose: "ตรวจวันที่แล้วส่งรายงานลา ตรวจเลือกรายงานก่อนอย่างน้อย 48 ชั่วโมง เตรียมพลรายงานภายใน 48 ชั่วโมงนับแต่รับหมายเรียก", fields: [field(L.called, "วันที่ต้องไปตามหมายเรียก", "date", { required: true }), SIGN] }
    case "study/E05":
      return {
        purpose: "บอกหลักสูตร สถานที่ และวันลา ระบบนับวันให้",
        fields: [choice(L.abroad, "ไปที่ใด", ["ในประเทศ", "ต่างประเทศ"]), period(L.daysC), field(L.course, "หลักสูตร สถานศึกษา และประเทศ", "long", { required: true }), DOCS, SIGN],
      }
    case "intl/E16":
      return { purpose: "บอกชื่อองค์การและวันลา ระบบนับวันให้", fields: [field(L.body, "ชื่อองค์การระหว่างประเทศ", "text", { required: true }), period(L.daysC), DOCS, SIGN] }
    case "rehab/E22":
      return { purpose: "บอกเหตุที่ได้รับอันตรายหรือป่วยเจ็บ เจ้าหน้าที่ตรวจว่าเกิดจากการปฏิบัติหน้าที่หรือไม่ก่อนยื่นใบลา", fields: [field(L.hurt, "เหตุที่ได้รับอันตรายหรือป่วยเจ็บ", "long", { required: true }), DOCS] }
    case "rehab/E26":
      return { purpose: "แนบหลักฐานหลักสูตรที่จะไปฟื้นฟูสมรรถภาพ และเลือกวันลา ไม่เกิน 12 เดือน", fields: [period(L.daysC), field(L.rehab, "หลักฐานหลักสูตร", "file", { hint: "ของหน่วยงานรัฐ องค์กรการกุศล หรือสถาบันที่รับรอง" }), SIGN] }
  }
  return undefined
}

/** The form of a step of a leave request: its own questions, filled with what was recorded, and what its days are counted with. */
export function leaveStep(kind: string, box: string, p: Leaver, values: Record<string, string>, day: string): { purpose: string; fields: WorkFieldDto[]; sums?: LeaveSumsDto } | undefined {
  const asks = asksOf(kind, box, p, day)
  if (!asks) return undefined
  const fields = asks.fields.map((f) => (f.kind !== "auto" && values[f.key] ? { ...f, value: values[f.key]! } : f))
  return {
    purpose: asks.purpose,
    fields,
    ...(fields.some((f) => f.kind === "period") ? { sums: { rules: rulesOf(kind, p, day), holidays: HOLIDAYS, today: day, until: lastDay(kind, day), fiscalYear: fiscalOf(day).year } } : {}),
  }
}
/** What the system has counted for a step that weighs a request and has no form of its own: how far ahead it was sent (C06). */
export function leaveNote(box: string, values: Record<string, string>, day: string): string | undefined {
  const goes = values[L.goes]
  if (box !== "C06" || !goes) return undefined
  const n = daysBetween(day, goes)
  return `วันอุปสมบทหรือวันเดินทางคือ ${thDate(goes)} ${n < 0 ? `ผ่านมาแล้ว ${-n} วัน` : `นับจากวันนี้ ${n} วัน`} ${n >= 60 ? "ครบ" : "ไม่ถึง"} 60 วันตามระเบียบ`
}
/** Leave counted against a year's right is asked for within that fiscal year; the rest may run some years ahead. */
const lastDay = (kind: string, day: string): string => (kind === "sick" || kind === "paternity" ? `${fiscalOf(day).year - 543}-09-30` : shiftYears(day, 5))

/** The type of leave a request is for: the one picked, or the only one of its kind. */
const typeOf = (kind: string, values: Record<string, string>): string => values[L.type] || values[L.typeC] || values[L.typeD] || rulesOf(kind, {}, "2026-01-01")[0]?.type || ""

/** The leave a request asks for: its days, how many they come to and by which rule; null where none was recorded. */
export function askedFor(kind: string, values: Record<string, string>, p: Leaver, day: string): { from: string; to: string; days: number; half: string | null; rule: LeaveRuleDto } | null {
  const d = periodOf(PERIODS.map((k) => values[k]).find((v) => periodOf(v)))
  const rules = rulesOf(kind, p, day)
  const rule = rules.find((r) => r.type === typeOf(kind, values)) ?? rules[0]
  if (!d || !rule) return null
  const one = leaveDays(d.from, d.to, rule.count, HOLIDAYS).days
  const half = one === 1 && d.from === d.to && /^ครึ่งวัน/.test(values[L.half] ?? "") ? values[L.half]! : null
  return { ...d, days: half ? 0.5 : one, half, rule }
}

/** What a step of a leave request records: what was sent, held to the rules, with what the system counts written in. */
export function leaveInput(kind: string, box: string, sent: Record<string, string>, p: Leaver, day: string): Record<string, string> {
  const asks = asksOf(kind, box, p, day)
  if (!asks) return sent
  const known = new Set(asks.fields.filter((f) => f.kind !== "auto").map((f) => f.key))
  const values = Object.fromEntries(Object.entries(sent).filter(([k, v]) => known.has(k) && v.trim()))
  if (asks.fields.some((f) => f.kind === "period")) {
    const a = askedFor(kind, values, p, day)
    const problem = a ? leaveProblem(a.rule, a.from, a.to, a.days, day) : "เลือกวันเริ่มลาและวันสิ้นสุดก่อน"
    if (!a || problem) throw new WorkError("leave_days", problem!)
    if (kind === "sick") {
      if (a.half === null) delete values[L.half]
      if (a.rule.type === "ลากิจส่วนตัว" && a.from < day && !values[L.urgent]) throw new WorkError("leave_urgent", "หยุดไปก่อนได้รับอนุญาต ต้องบอกเหตุจำเป็นด้วย")
      values[L.count] = `${a.days} วันทำการ`
      values[L.left] = `${a.rule.type}เหลือ ${Math.max(0, a.rule.most! - a.rule.used! - a.days)} จาก ${a.rule.most} วันทำการ`
    }
  }
  // a kind of its own says its type on the paper and in the history, though the form does not ask it
  const fixed = { maternity: L.typeB, paternity: L.typeB, spouse: L.typeB, study: L.typeE, intl: L.typeE, rehab: L.typeE }[kind]
  if (fixed) values[fixed] = typeOf(kind, values)
  return values
}

/** The answers the system gives by itself, from what was recorded: is a certificate needed (A03), was the birth within 30 days (B14). */
export function leaveChecks(kind: string, values: Record<string, string>, p: Leaver, day: string): Record<string, string> {
  const a = askedFor(kind, values, p, day)
  if (!a) return {}
  if (kind === "sick") return { A03: a.rule.type === "ลาป่วย" && a.days >= 3 ? "ใช่" : "ไม่ใช่ / กิจ / พักผ่อน" }
  const born = values[L.born]
  if (kind === "paternity" && born) return { B14: daysBetween(born, a.from) <= 30 ? "ใช่" : "ไม่" }
  return {}
}
/** The certificate a sick leave was sent with, which settles A04 in the same sitting. */
export const proofOf = (values: Record<string, string>): Record<string, string> | null => (values[L.proof] ? { [L.proof]: values[L.proof]! } : null)

/** What a value is called on screen, where the spec's own words are a rule or belong to several types. */
const NAMES: Record<string, string> = { ...Object.fromEntries(PERIODS.map((k) => [k, "วันลา"])), [L.half]: "ช่วงเวลา", [L.why]: "เหตุผลการลา", [L.urgent]: "เหตุจำเป็นที่ต้องหยุดไปก่อนได้รับอนุญาต", [L.file]: "ไฟล์แนบอื่น", [L.typeB]: "ประเภทการลา", [L.typeE]: "ประเภทการลา", [L.goes]: "วันอุปสมบทหรือวันเดินทาง", [L.before]: "เคยลาประเภทนี้มาก่อนหรือไม่", [L.summons]: "หมายเรียก", [L.docs]: "เอกสารประกอบ", [L.abroad]: "ไปที่ใด", [L.course]: "หลักสูตร สถานศึกษา และประเทศ", [L.body]: "ชื่อองค์การระหว่างประเทศ", [L.rehab]: "หลักฐานหลักสูตร", [L.hurt]: "เหตุที่ได้รับอันตรายหรือป่วยเจ็บ" }
export const leaveName = (key: string): string | undefined => NAMES[key]
/** The order the values are read in: the type, the days, then the rest as the form asks it (the database keeps none). */
const ORDER: string[] = [L.type, L.typeB, L.typeC, L.typeD, L.typeE, ...PERIODS, L.half, L.count, L.left, ...Object.values(L)]
export const leaveOrder = (a: string, b: string): number => ORDER.indexOf(a) - ORDER.indexOf(b)

/** "2 ปี", "6 เดือน" or "90 วัน": how long a leave is, as its form writes it. */
export function lengthOf(from: string, to: string, days: number): string {
  const next = new Date(`${to}T00:00:00.000Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  const end = next.toISOString().slice(0, 10)
  const months = monthsBetween(from, end)
  return months >= 1 && shiftYears(from, 0, months) === end && days > 90 ? span(months) : `${days} วัน`
}

/** The box where each kind is allowed, or (military) reported: until it is passed the leave is only asked for. */
export const ALLOWED_AT: Record<string, string> = { sick: "A08", maternity: "B06", paternity: "B13", spouse: "B19", ordain: "C08", military: "D06", study: "E06", intl: "E17", rehab: "E27", cancel: "A15" }

/** The leave a kind of several types was asked for, or the words that cover them all where none was recorded. */
export const leaveTitle = (kind: string, values: Record<string, string> = {}): string | undefined =>
  kind === "sick" ? values[L.type] || "ใบลา" : kind === "ordain" ? values[L.typeC] || "ลาอุปสมบท/ประกอบพิธีฮัจย์" : kind === "military" ? values[L.typeD] || "ลาตรวจเลือก/เตรียมพล" : undefined

/** A request as the lists and the calendar tell it: which leave, its days and how many they come to, and whether it is allowed. */
export interface LeaveAsked {
  name?: string
  from?: string
  to?: string
  days?: string
  allowed: boolean
}
export function leaveAsked(kind: string, values: Record<string, string>, filed: string, passed: string[]): LeaveAsked {
  const a = askedFor(kind, values, {}, filed)
  const called = values[L.called]
  const name = leaveTitle(kind, values)
  return {
    ...(name ? { name } : {}),
    ...(a ? { from: a.from, to: a.to, days: `${a.days} ${a.rule.count === "work" ? "วันทำการ" : "วัน"}` } : called ? { from: called, to: called } : {}),
    allowed: passed.includes(ALLOWED_AT[kind] ?? ""),
  }
}

/**
 * [mock] What a seeded request asks for, as its owner would have filled the form in, days ahead of the day it is seeded:
 * whoever weighs it reads the leave and its days, not an empty step. Held to the same rules as a form that is sent; a
 * day on which the sample would break one leaves the request without it.
 */
export function leaveSample(kind: string, box: string, p: Leaver, day: string): { values: Record<string, string>; checks: Record<string, string> } | null {
  const ahead = (n: number) => {
    let d = day
    for (let i = 0; i < n; ) if (isWorkday((d = addDays(d, 1)))) i++
    return d
  }
  const lasting = (from: string, days: number) => `${from}/${addDays(from, days - 1)}`
  const firstOfMonth = `${shiftYears(`${day.slice(0, 8)}01`, 0, 2)}`
  const years = (n: number) => `${firstOfMonth}/${addDays(shiftYears(firstOfMonth, n), -1)}`
  let monday = addDays(day, 14)
  while (weekday(monday) !== 1) monday = addDays(monday, 1)
  const sent: Record<string, Record<string, string>> = {
    sick: { [L.type]: "ลาพักผ่อน", [L.days]: `${ahead(3)}/${ahead(4)}`, [L.contact]: "บ้านเลขที่ 89/12 ถนนพระรามที่ 6 เขตพญาไท กรุงเทพมหานคร โทร. 08 1234 5678" },
    maternity: { [L.maternity]: lasting(addDays(day, 14), 90) },
    paternity: { [L.born]: addDays(day, -3), [L.paternity]: `${ahead(1)}/${ahead(10)}`, [L.docs]: "สูติบัตร.pdf" },
    spouse: { [L.spouse]: years(2), [L.spouseOf]: "นายวีรยุทธ ศรีประเสริฐ ที่ปรึกษาการพาณิชย์ ไปปฏิบัติราชการ ณ กรุงโตเกียว ประเทศญี่ปุ่น มีกำหนด 2 ปี" },
    ordain: { [L.typeC]: "ลาอุปสมบท", [L.goes]: addDays(day, 75), [L.daysC]: lasting(addDays(day, 75), 120), [L.before]: "ไม่เคย" },
    military: { [L.typeD]: "ลาเข้ารับการตรวจเลือก", [L.called]: ahead(20), [L.summons]: "หมายเรียก.pdf" },
    study: { [L.abroad]: "ในประเทศ", [L.daysC]: lasting(monday, 5), [L.course]: "ฝึกอบรมหลักสูตรงานสารบรรณอิเล็กทรอนิกส์ สถาบันพัฒนาข้าราชการพลเรือน สำนักงาน ก.พ. จังหวัดนนทบุรี" },
    intl: { [L.body]: "ธนาคารพัฒนาเอเชีย (ADB) กรุงมะนิลา สาธารณรัฐฟิลิปปินส์", [L.daysC]: years(1) },
    rehab: { [L.hurt]: "ประสบอุบัติเหตุรถยนต์ราชการระหว่างเดินทางไปราชการ ขาซ้ายหัก", [L.docs]: "ผลตรวจของแพทย์.pdf" },
  }
  if (!sent[kind]) return null
  try {
    const values = leaveInput(kind, box, sent[kind], p, day)
    return { values, checks: leaveChecks(kind, values, p, day) }
  } catch {
    return null
  }
}
