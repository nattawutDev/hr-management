// Keeping an e-record up to date after it was made: the SA's M1B (14 boxes, 5 lanes) as three small state machines
// that share one shape. Pure: no database, no clock.
//
// Box text and lanes are read from the SA's drawing (m1b-flow.json, built by scripts/build-side-flows.py). The wording
// of each task is this system's own, written from the box and from the OCSC's handbook the box points at (ว 8/2567
// สิ่งที่ส่งมาด้วย 3 ข้อ 3.4, 3.5 และ 4.1).
//
//   movement  01 start (an order is signed) → 02 the registrar records it, within 5 working days → 07 · 08
//   edit      03 start (the owner asks) → 04 is it the date of birth? → no: 05 the registrar checks and confirms,
//             within 5 working days · yes: 06 the agency cannot change it itself, the OCSC does → 07 · 08
//   retire    09 start (the yearly round) → 10 the registrar makes the list → 11 the committee agrees and the
//             controller signs → 12 the list is sent, by the end of July → 13 · 14
//
// Box 04 is a decision in the registrar's lane; here what the owner asks to change answers it, so it is passed with
// box 03. Boxes 07, 08, 13 and 14 are the systems' own and are passed with the box before them. Box 12 lies in the
// SEIS lane (the list goes out through that system); the one who sends it is the registrar (คู่มือ 4.1.4), so the
// task is theirs. Box 06 lies there too: the role that stands for the OCSC presses it. [mock]
//
// Two ways out that the drawing does not show, given by the SA on 11 Dec 2569 (their answer in the report): at box 05
// a request whose papers are not complete is sent back to the owner and, once put right, passes box 04 again; at box
// 11 a list the committee does not agree with ends the round there.
import { MOVEMENT_ITEMS, RECORD_CATEGORIES, nameParts, nameText, nameWhole, namesOf, namesText, type AddressDto, type PersonalDto, type RoleKey, type StageDto, type UpkeepKind, type UpkeepStep } from "@mofhr/contracts"
import raw from "./m1b-flow.json"

export interface UpkeepLog {
  step: string
  by: RoleKey | "sys"
  at: string
  note: string | null
  /** Who did it and at what time of day, for the signature on the list. The service fills these in. */
  byName?: string
  time?: string
}
export interface RetireRow {
  id: string
  name: string
  nationalId: string
  bornAt: string
  retireAt: string
  note: string
}
export interface MovementData {
  /** 1–20: the kind of movement, by its number in the handbook. */
  item: number
  orderNo: string
  orderDate: string
  effectiveAt: string | null
  detail: string | null
  evidence: string | null
  /** For a correction or cancellation (20): the heading of the order it corrects. */
  category?: number | null
}
export interface EditData {
  item: string
  values: Record<string, string>
  reason: string
  evidence: string
  /** The item as it stood and as asked, in words, kept as they were on the day of the request. */
  before: string
  after: string
  approvalNo: string | null
  approvalDate: string | null
  /** What the registrar asked to be put right, while the request is back with the owner. */
  returned?: string | null
}
export interface RetireData {
  fiscalBe: number
  rows: RetireRow[]
  meeting: string | null
  resolvedAt: string | null
  sentNo: string | null
  sentAt: string | null
  /** Why the committee did not agree, when it did not. */
  refused?: string | null
}
export interface UpkeepData {
  /** The day the waiting step began: time limits count from it. */
  since: string
  log: UpkeepLog[]
  movement?: MovementData
  edit?: EditData
  retire?: RetireData
}
export interface UpkeepState {
  no: string
  kind: UpkeepKind
  personId: string | null
  status: "open" | "done" | "rejected"
  step: UpkeepStep | null
  createdAt: string
  data: UpkeepData
}

export const M1B = {
  source: raw.source,
  text: (id: string): string => raw.steps.find((s) => s.id === id)?.text ?? id,
  laneOfBox: (id: string): string => raw.steps.find((s) => s.id === id)?.lane ?? "",
  boxes: raw.steps.map((s) => s.id),
}

/** Who stands in each lane of M1B in this prototype: the role that can press the button of a box. */
export const STEP_ROLE: Record<UpkeepStep, RoleKey> = { "02": "hr", "03": "cand", "05": "hr", "06": "ocsc", "10": "hr", "11": "head", "12": "hr" }
/** Who starts each kind of work (boxes 01, 03 and 09). */
export const MAY_START: Record<UpkeepKind, RoleKey> = { movement: "hr", edit: "cand", retire: "hr" }
const LANE: Partial<Record<RoleKey, string>> = { hr: "ผู้จัดทำทะเบียนประวัติ (สบค.)", cand: "เจ้าของประวัติ", head: "ผู้ควบคุมทะเบียนประวัติ / อ.ก.พ. กรม", ocsc: "สำนักงาน ก.พ." }
export const laneLabel = (by: RoleKey | "sys"): string => (by === "sys" ? "ระบบ" : (LANE[by] ?? by))

/** The headings an order corrected or cancelled by a later one (movement 20) may sit under. */
const HEADINGS_FOR_20 = [10, 11, 12, 13, 22]

export interface FieldDef {
  key: string
  label: string
  /** `names`: a list of names in four parts each, kept as `namesText` writes it (the children of a record's owner). */
  kind: "text" | "date" | "select" | "area" | "file" | "names"
  required: boolean
  hint?: string
  options?: string[]
}
interface TaskDef {
  title: string
  todo: string[]
  /** Working days the box allows, counted from the day the step began. */
  days: number | null
  fields: FieldDef[]
  button: string
  /** A second way out of the box, with what it asks for: a note saying why. */
  other?: { label: string; tone: "outline" | "danger"; noteKey: string }
  /** Set when the button is a signature: what it certifies. */
  sign?: string
  /** Set when the step stands for another system or agency. */
  mock?: string
}
export const UPKEEP_TASKS: Record<UpkeepStep, TaskDef> = {
  "02": {
    title: "บันทึกความเคลื่อนไหวลงทะเบียนประวัติ พร้อมแนบหลักฐาน ภายใน 5 วันทำการ",
    todo: ["ตรวจคำสั่งหรือประกาศที่ผู้มีอำนาจลงนามแล้ว ว่าถูกต้องครบถ้วน", "บันทึกวันที่มีผล และข้อความที่จะลงในทะเบียนประวัติ", "แนบไฟล์คำสั่งหรือประกาศเป็นหลักฐาน แล้วกดบันทึก"],
    days: 5,
    fields: [
      { key: "effectiveAt", label: "วันที่มีผล", kind: "date", required: true },
      { key: "detail", label: "ข้อความที่ลงในทะเบียนประวัติ", kind: "area", required: true, hint: "เขียนตามคำสั่ง เช่น ย้ายไปดำรงตำแหน่งนักวิชาการเงินและบัญชีชำนาญการ กลุ่มงานบัญชี" },
      { key: "evidence", label: "ไฟล์คำสั่งหรือประกาศ", kind: "file", required: true },
      // shown for a correction or cancellation only (movement 20): where the order it corrects was written
      { key: "category", label: "คำสั่งเดิมอยู่ในหมวด", kind: "select", required: false, options: HEADINGS_FOR_20.map((n) => `${n} ${RECORD_CATEGORIES[n - 1]}`), hint: "คำสั่งแก้ไขหรือยกเลิก ลงในหมวดเดียวกับคำสั่งเดิม" },
    ],
    button: "บันทึกความเคลื่อนไหว",
  },
  "03": {
    title: "แก้ไขคำขอตามที่ผู้จัดทำทะเบียนประวัติแจ้ง แล้วส่งใหม่",
    todo: ["อ่านสิ่งที่ผู้จัดทำทะเบียนประวัติขอให้แก้ไข", "แก้ข้อมูลที่ขอ หรือแนบเอกสารหลักฐานให้ครบ", "กดส่งคำขออีกครั้ง ผู้จัดทำทะเบียนประวัติจะตรวจใหม่ภายใน 5 วันทำการ"],
    days: null,
    fields: [],
    button: "ส่งคำขอที่แก้ไขแล้ว",
  },
  "05": {
    title: "ตรวจหลักฐาน แล้วยืนยันการแก้ไขข้อมูล ภายใน 5 วันทำการ",
    todo: ["เทียบข้อมูลที่ขอแก้ไขกับเอกสารหลักฐานที่เจ้าของประวัติแนบมา", "เมื่อถูกต้องครบถ้วน กดยืนยัน ระบบแก้ไขข้อมูลในทะเบียนประวัติ และแจ้งเจ้าของประวัติให้ตรวจสอบ", "ถ้าหลักฐานไม่ครบ ระบุสิ่งที่ต้องแก้ไข แล้วส่งกลับให้เจ้าของประวัติ"],
    days: 5,
    fields: [{ key: "note", label: "สิ่งที่ต้องแก้ไข (กรอกเมื่อส่งกลับ)", kind: "area", required: false, hint: "เช่น สำเนาทะเบียนบ้านไม่ชัด ขอแนบใหม่" }],
    button: "ยืนยันการแก้ไข",
    other: { label: "ส่งกลับให้แก้ไข", tone: "outline", noteKey: "note" },
  },
  "06": {
    title: "แก้ไขวัน เดือน ปีเกิดในระบบทะเบียนประวัติ ตามที่ส่วนราชการแจ้ง",
    todo: [
      "ส่วนราชการแก้ไขวัน เดือน ปีเกิดเองไม่ได้ ต้องดำเนินการตามระเบียบสำนักนายกรัฐมนตรีว่าด้วยการแก้ไขวัน เดือน ปีเกิดในทะเบียนประวัติข้าราชการ พ.ศ. 2548",
      "เมื่อได้รับอนุมัติให้แก้ไขแล้ว ส่วนราชการแจ้งสำนักงาน ก.พ.",
      "สำนักงาน ก.พ. บันทึกเลขที่และวันที่ของหนังสืออนุมัติ แล้วแก้ไขในระบบ",
    ],
    days: null,
    fields: [
      { key: "approvalNo", label: "หนังสืออนุมัติให้แก้ไขเลขที่", kind: "text", required: true, hint: "หนังสือที่ส่วนราชการแจ้งผลการอนุมัติตามระเบียบ" },
      { key: "approvalDate", label: "ลงวันที่", kind: "date", required: true },
    ],
    button: "แก้ไขวัน เดือน ปีเกิดในระบบ",
    // [mock] the role "ก.พ." presses for the OCSC, whose own system (SEIS) does this step
    mock: "การอนุมัติตามระเบียบทำนอกระบบ ขั้นนี้บันทึกหนังสืออนุมัติ แล้วแก้ไขวัน เดือน ปีเกิด",
  },
  "10": {
    title: "จัดทำบัญชีผู้มีสิทธิได้รับบำเหน็จบำนาญที่จะอายุครบ 60 ปีในปีงบประมาณถัดไป แล้วเสนอ อ.ก.พ. กรม",
    todo: ["ตรวจรายชื่อที่ระบบจัดให้จากวัน เดือน ปีเกิดในทะเบียนประวัติ", "ระบุหมายเหตุของผู้ที่ได้รับการต่อเวลาราชการ (ถ้ามี)", "ถ้าวัน เดือน ปีเกิดของผู้ใดไม่ถูกต้อง ให้แก้ไขตามระเบียบก่อน แล้วเริ่มรอบใหม่", "กดเสนอบัญชีให้ อ.ก.พ. กรม พิจารณา"],
    days: null,
    fields: [],
    button: "เสนอบัญชีให้ อ.ก.พ. กรม",
  },
  "11": {
    title: "บันทึกมติ อ.ก.พ. กรม แล้วลงลายมือชื่ออิเล็กทรอนิกส์รับรองบัญชี",
    todo: ["พิจารณาบัญชีรายชื่อที่ผู้จัดทำทะเบียนประวัติเสนอ", "บันทึกครั้งที่และวันที่ประชุม อ.ก.พ. กรม ที่พิจารณา", "เห็นชอบ: ลงลายมือชื่ออิเล็กทรอนิกส์ รับรองความถูกต้องของบัญชี", "ไม่เห็นชอบ: ระบุเหตุผล รอบนี้สิ้นสุด ผู้จัดทำทะเบียนประวัติเริ่มรอบใหม่ได้เมื่อแก้ไขแล้ว"],
    days: null,
    fields: [
      { key: "meeting", label: "การประชุม อ.ก.พ. กรม ครั้งที่", kind: "text", required: true, hint: "เช่น 5/2570" },
      { key: "resolvedAt", label: "วันที่ประชุม", kind: "date", required: true },
      { key: "note", label: "เหตุผล (กรอกเมื่อไม่เห็นชอบ)", kind: "area", required: false },
    ],
    button: "ลงลายมือชื่อรับรองบัญชี",
    other: { label: "ไม่เห็นชอบ", tone: "danger", noteKey: "note" },
    sign: "คุณกำลังรับรองความถูกต้องของบัญชีรายชื่อนี้ ในฐานะผู้ควบคุมทะเบียนประวัติ ตามมติ อ.ก.พ. กรม เมื่อลงลายมือชื่อแล้ว บัญชีแก้ไขไม่ได้ และพร้อมส่งให้เจ้ากระทรวงและกระทรวงการคลัง",
  },
  "12": {
    title: "ส่งบัญชีที่รับรองแล้วให้เจ้ากระทรวงและกระทรวงการคลัง ภายในเดือนกรกฎาคม",
    todo: ["เปิดบัญชีรายชื่อที่ลงลายมือชื่ออิเล็กทรอนิกส์รับรองแล้ว และบันทึกเป็นไฟล์", "จัดส่งให้เจ้ากระทรวง และกระทรวงการคลัง ภายในเดือนกรกฎาคม", "บันทึกเลขที่หนังสือนำส่งและวันที่ส่ง"],
    days: null,
    fields: [
      { key: "sentNo", label: "หนังสือนำส่งเลขที่", kind: "text", required: true, hint: "เช่น กค 0201.3/1245" },
      { key: "sentAt", label: "วันที่ส่ง", kind: "date", required: true },
    ],
    button: "บันทึกว่าส่งบัญชีแล้ว",
    // [mock] the list itself goes out of the OCSC's SEIS
    mock: "การส่งบัญชีทำนอกระบบ ขั้นนี้บันทึกเลขที่หนังสือนำส่งและวันที่ส่ง",
  },
}

/** What each box did, said plainly and in the third person, for the history of an item. */
const HISTORY: Record<string, string> = {
  "01": "ผู้จัดทำทะเบียนประวัติรับแจ้งคำสั่งหรือประกาศ",
  "02": "ผู้จัดทำทะเบียนประวัติบันทึกความเคลื่อนไหว พร้อมแนบหลักฐาน",
  "03": "เจ้าของประวัติยื่นคำขอแก้ไขข้อมูลส่วนตัว พร้อมหลักฐาน",
  "05": "ผู้จัดทำทะเบียนประวัติตรวจหลักฐาน และยืนยันการแก้ไข",
  "06": "สำนักงาน ก.พ. แก้ไขวัน เดือน ปีเกิดในระบบ ตามที่ส่วนราชการแจ้ง",
  "07": "บันทึกลงทะเบียนประวัติ ส่วนที่ 2 ประวัติการรับราชการ",
  "08": "ส่งข้อมูลที่เปลี่ยนให้ระบบ SEIS",
  "09": "ผู้จัดทำทะเบียนประวัติเริ่มรอบควบคุมเกษียณอายุประจำปี",
  "10": "ผู้จัดทำทะเบียนประวัติจัดทำบัญชีรายชื่อ และเสนอ อ.ก.พ. กรม",
  "11": "อ.ก.พ. กรม เห็นชอบ ผู้ควบคุมทะเบียนประวัติลงลายมือชื่ออิเล็กทรอนิกส์รับรองบัญชี",
  "12": "ผู้จัดทำทะเบียนประวัติส่งบัญชีให้เจ้ากระทรวงและกระทรวงการคลัง",
  "13": "ข้อมูลของผู้เกษียณพร้อมส่งออกให้กรมบัญชีกลางเมื่อถึงวันเกษียณ",
  "14": "รายชื่อผู้จะเกษียณแสดงในภาพรวมผู้บริหาร เพื่อวางแผนอัตราว่างล่วงหน้า",
}
/** A line of an item's history as it reads on screen: the headline, and the note that goes with it. */
export function logLine(e: Pick<UpkeepLog, "step" | "note">): { title: string; note: string | null } {
  const back = /^ส่งกลับให้แก้ไข: (.*)$/s.exec(e.note ?? "")
  if (e.step === "05" && back) return { title: "ผู้จัดทำทะเบียนประวัติส่งคำขอกลับให้เจ้าของประวัติแก้ไข", note: back[1]! }
  if (e.step === "03" && e.note === "ส่งใหม่") return { title: "เจ้าของประวัติแก้ไขคำขอแล้วส่งใหม่", note: null }
  const refused = /^ไม่เห็นชอบ: (.*)$/s.exec(e.note ?? "")
  if (e.step === "11" && refused) return { title: "อ.ก.พ. กรม ไม่เห็นชอบบัญชี รอบนี้สิ้นสุด", note: refused[1]! }
  if (e.step === "04") return { title: e.note === "ใช่" ? "คำขอนี้เป็นการแก้ไขวัน เดือน ปีเกิด ส่วนราชการแก้ไขเองไม่ได้" : "คำขอนี้ไม่ใช่การแก้ไขวัน เดือน ปีเกิด ผู้จัดทำทะเบียนประวัติยืนยันได้", note: null }
  return { title: HISTORY[e.step] ?? M1B.text(e.step), note: e.note }
}

export class UpkeepError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

// ── the twenty movements, and where each is written in part 2 of the record ─────────────────────────
/**
 * The heading of part 2 (1–29) a movement of each kind is written under, after where the OCSC's SEIS handbook has
 * each kind of order recorded ("คู่มือการจัดทำทะเบียนประวัติข้าราชการ (ก.พ. 7) ด้วยโปรแกรม SEIS", 7 Jan 2565, ข้อ 4 and
 * the tabs of menu F05; the SA pointed at it on 11 Dec 2569). The handbook says so in its own words for: an
 * appointment, a move, a promotion, a transfer and leaving the service (the history of posts held → heading 10);
 * acting in a post and an order to carry out duties (→ 11); a salary step and a salary granted (the money tab → 12);
 * leave to study, train or follow a spouse (→ 22). The rest are placed beside the kind they resemble: 2, 6, 7, 8, 10,
 * 13 and 18 with the orders about a post (10), 11 with acting and assignments (11, which the form's heading names),
 * 16 with money other than salary (13). An order that corrects or cancels another (20) goes where that order went:
 * the registrar says which heading (`HEADINGS_FOR_20`).
 */
const MOVEMENT_CATEGORY = [10, 10, 10, 10, 10, 10, 10, 10, 11, 10, 11, 11, 10, 12, 12, 13, 22, 10, 10, 10]
/** A short name of each kind for the career ledger's tag. */
const MOVEMENT_SHORT = ["บรรจุ", "พ้นทดลองงาน", "ย้าย", "เลื่อน", "โอน", "บรรจุกลับ", "แต่งตั้ง", "ยกเว้นคุณสมบัติ", "รักษาราชการแทน", "ประจำส่วนราชการ", "ช่วยราชการ", "ให้ปฏิบัติหน้าที่", "รับราชการต่อ", "เลื่อนเงินเดือน", "เงินเดือน", "เงินอื่น", "การลา", "พักราชการ", "พ้นจากราชการ", "แก้ไขคำสั่ง"]
export const movementLabel = (item: number): string => MOVEMENT_ITEMS[item - 1] ?? `รายการที่ ${item}`
export const movementShort = (item: number): string => MOVEMENT_SHORT[item - 1] ?? "ความเคลื่อนไหว"
export const movementCategory = (item: number): number => MOVEMENT_CATEGORY[item - 1] ?? 10
/** The heading a recorded movement sits under: its kind's, or the one the registrar chose for a correction (20). */
export const headingOf = (m: Pick<MovementData, "item" | "category">): number => m.category ?? movementCategory(m.item)
export const headingChoices = (): string[] => HEADINGS_FOR_20.map((n) => `${n} ${RECORD_CATEGORIES[n - 1]}`)
export const categoryName = (no: number): string => RECORD_CATEGORIES[no - 1] ?? ""

// ── what an owner may ask to change ─────────────────────────────────────────────────────────────────
const ADDRESS_FIELDS: FieldDef[] = [
  { key: "line", label: "บ้านเลขที่ ตรอกหรือซอย ถนน", kind: "text", required: true },
  { key: "subdistrict", label: "ตำบล / แขวง", kind: "text", required: true },
  { key: "district", label: "อำเภอ / เขต", kind: "text", required: true },
  { key: "province", label: "จังหวัด", kind: "text", required: true },
  { key: "postcode", label: "รหัสไปรษณีย์", kind: "text", required: true },
]
const addressText = (a: AddressDto): string => [a.line, a.subdistrict && `ตำบล/แขวง ${a.subdistrict}`, a.district && `อำเภอ/เขต ${a.district}`, a.province && `จังหวัด ${a.province}`, a.postcode].filter(Boolean).join(" ")
const addressOf = (v: Record<string, string>): AddressDto => ({ line: v.line ?? "", subdistrict: v.subdistrict ?? "", district: v.district ?? "", province: v.province ?? "", postcode: v.postcode ?? "" })
const flat = (a: AddressDto): Record<string, string> => ({ line: a.line, subdistrict: a.subdistrict, district: a.district, province: a.province, postcode: a.postcode })
const fullName = (v: Record<string, string>): string => [`${v.prefix ?? ""}${v.firstName ?? ""}`, v.middleName, v.lastName].filter(Boolean).join(" ")
const EDU_LEVELS = ["ประถมศึกษา", "มัธยมศึกษาตอนต้น", "มัธยมศึกษาตอนปลาย", "ประกาศนียบัตรวิชาชีพ", "ประกาศนียบัตรวิชาชีพชั้นสูง", "ปริญญาตรี", "ปริญญาโท", "ปริญญาเอก"]
const single = (key: "disability", label: string, category: number, fieldLabel: string, hint?: string): EditItem => ({
  key, label, category,
  fields: [{ key: "value", label: fieldLabel, kind: "text", required: true, ...(hint ? { hint } : {}) }],
  read: (p) => ({ value: p[key] }),
  show: (v) => v.value || "-",
  write: (p, v) => ({ ...p, [key]: v.value ?? "" }),
})
/**
 * A family member's name, asked in four parts as the owner's own is (the SA team's feedback of 11 Dec 2569): prefix,
 * first name, middle name if any, last name. The spouse is "ถ้ามี": every part left empty means there is none.
 */
const relative = (key: "father" | "mother" | "spouse", label: string, hint?: string): EditItem => ({
  key, label, category: 5,
  ...(hint ? { note: hint } : {}),
  fields: [
    { key: "prefix", label: "คำนำหน้าชื่อ", kind: "text", required: key !== "spouse", hint: "เช่น นาย นาง นางสาว หรือยศ" },
    { key: "firstName", label: "ชื่อ", kind: "text", required: key !== "spouse" },
    { key: "middleName", label: "ชื่อกลาง (ถ้ามี)", kind: "text", required: false },
    { key: "lastName", label: "นามสกุล", kind: "text", required: key !== "spouse" },
  ],
  read: (p) => ({ ...p[key] }),
  show: (v) => nameText(nameParts(v)) || "-",
  write: (p, v) => ({ ...p, [key]: nameParts(v) }),
})

/**
 * An item of personal data an owner may ask to change (ว 8/2567 คู่มือ 3.4), with the heading of part 2 the change is
 * written under. `adds` marks an item that gains a row instead of replacing a value.
 */
export interface EditItem {
  key: string
  label: string
  category: number
  note?: string
  /** The date of birth: the agency cannot change it itself (box 04 "ใช่" → box 06). */
  dob?: boolean
  adds?: boolean
  fields: FieldDef[]
  read(p: PersonalDto): Record<string, string>
  show(v: Record<string, string>): string
  write(p: PersonalDto, v: Record<string, string>): PersonalDto
}
export const EDIT_ITEMS: EditItem[] = [
  {
    key: "name", label: "คำนำหน้านาม ชื่อ นามสกุล", category: 3,
    fields: [
      { key: "prefix", label: "คำนำหน้านาม", kind: "select", required: true, options: ["นาย", "นาง", "นางสาว"] },
      { key: "firstName", label: "ชื่อ", kind: "text", required: true },
      { key: "middleName", label: "ชื่อกลาง", kind: "text", required: false },
      { key: "lastName", label: "นามสกุล", kind: "text", required: true },
    ],
    read: (p) => ({ prefix: p.prefix, firstName: p.firstName, middleName: p.middleName, lastName: p.lastName }),
    show: fullName,
    write: (p, v) => ({ ...p, prefix: v.prefix ?? p.prefix, firstName: v.firstName ?? p.firstName, middleName: v.middleName ?? "", lastName: v.lastName ?? p.lastName }),
  },
  { key: "currentAddress", label: "ที่อยู่ปัจจุบัน", category: 7, fields: ADDRESS_FIELDS, read: (p) => flat(p.currentAddress), show: (v) => addressText(addressOf(v)), write: (p, v) => ({ ...p, currentAddress: addressOf(v) }) },
  { key: "homeAddress", label: "ที่อยู่ตามทะเบียนบ้าน", category: 7, fields: ADDRESS_FIELDS, read: (p) => flat(p.homeAddress), show: (v) => addressText(addressOf(v)), write: (p, v) => ({ ...p, homeAddress: addressOf(v) }) },
  relative("father", "ชื่อ-นามสกุลบิดา"),
  relative("mother", "ชื่อ-นามสกุลมารดา"),
  relative("spouse", "ชื่อ-นามสกุลคู่สมรส", "เฉพาะสามีหรือภรรยาโดยชอบด้วยกฎหมาย เว้นว่างทุกช่องเมื่อไม่มี"),
  {
    // every child in the same four parts; the whole list travels in one field (`names`)
    key: "children", label: "ชื่อ-นามสกุลบุตร", category: 5,
    fields: [{ key: "value", label: "ชื่อ-นามสกุลบุตร", kind: "names", required: false, hint: "ไม่นับบุตรบุญธรรม ลบทุกแถวเมื่อไม่มีบุตร" }],
    read: (p) => ({ value: namesText(p.children) }),
    show: (v) => namesOf(v.value ?? "").map(nameText).join(", ") || "-",
    write: (p, v) => ({ ...p, children: namesOf(v.value ?? "").slice(0, 12) }),
  },
  {
    key: "education", label: "ประวัติการศึกษา (เพิ่มวุฒิ)", category: 8, adds: true,
    fields: [
      { key: "level", label: "ระดับการศึกษา", kind: "select", required: true, options: EDU_LEVELS },
      { key: "school", label: "สถานศึกษา", kind: "text", required: true },
      { key: "degree", label: "ชื่อประกาศนียบัตรหรือปริญญาบัตร", kind: "text", required: true },
      { key: "major", label: "สาขาวิชาเอก", kind: "text", required: false },
      { key: "from", label: "เข้าศึกษา (ปี ค.ศ.-เดือน เช่น 2024-06)", kind: "text", required: true },
      { key: "to", label: "สำเร็จการศึกษา (ปี ค.ศ.-เดือน เช่น 2026-05)", kind: "text", required: true },
    ],
    read: () => ({ level: "ปริญญาโท", school: "", degree: "", major: "", from: "", to: "" }),
    show: (v) => `${v.degree ?? ""}${v.major ? ` (${v.major})` : ""} ${v.school ?? ""}`.trim(),
    write: (p, v) => ({ ...p, education: [...p.education, { level: v.level ?? "", from: v.from ?? "", to: v.to ?? "", degree: v.degree ?? "", major: v.major ?? "", school: v.school ?? "" }].slice(0, 12) }),
  },
  {
    key: "licence", label: "ใบอนุญาตประกอบวิชาชีพ (เพิ่มใบอนุญาต)", category: 9, adds: true,
    fields: [
      { key: "name", label: "ชื่อใบอนุญาต", kind: "text", required: true },
      { key: "no", label: "เลขที่ใบอนุญาต", kind: "text", required: true },
      { key: "issuedAt", label: "ตั้งแต่วันที่", kind: "date", required: true },
      { key: "expiresAt", label: "หมดอายุวันที่", kind: "date", required: false },
    ],
    read: () => ({ name: "", no: "", issuedAt: "", expiresAt: "" }),
    show: (v) => `${v.name ?? ""} เลขที่ ${v.no ?? ""}`.trim(),
    write: (p, v) => ({ ...p, licences: [...p.licences, { name: v.name ?? "", no: v.no ?? "", issuedAt: v.issuedAt ?? "", expiresAt: v.expiresAt ?? "" }].slice(0, 8) }),
  },
  single("disability", "ความพิการ", 2, "ประเภทความพิการ", "ระบุประเภทความพิการ หรือระบุว่า ไม่มี"),
  {
    key: "bornAt", label: "วัน เดือน ปีเกิด", category: 4, dob: true,
    note: "ส่วนราชการแก้ไขวัน เดือน ปีเกิดเองไม่ได้ คำขอนี้จะไปที่สำนักงาน ก.พ. หลังได้รับอนุมัติตามระเบียบสำนักนายกรัฐมนตรี พ.ศ. 2548",
    fields: [{ key: "value", label: "วัน เดือน ปีเกิดที่ถูกต้อง", kind: "date", required: true }],
    read: (p) => ({ value: p.bornAt }),
    show: (v) => v.value ?? "",
    write: (p, v) => ({ ...p, bornAt: v.value ?? p.bornAt }),
  },
]
export const editItem = (key: string): EditItem | undefined => EDIT_ITEMS.find((i) => i.key === key)

const ISO = /^\d{4}-\d{2}-\d{2}$/
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** The values a form or a box asks for, tidied and checked: a required one must be there, a date must be a date. */
function recorded(defs: FieldDef[], given: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const f of defs) {
    const v = (given[f.key] ?? "").trim()
    if (!v) {
      if (f.required) throw new UpkeepError("field_required", 422, `กรอก "${f.label}" ก่อน`)
      out[f.key] = ""
      continue
    }
    if (f.kind === "date" && !ISO.test(v)) throw new UpkeepError("date_invalid", 422, `"${f.label}" ต้องเป็นวันที่`)
    if (f.kind === "select" && !(f.options ?? []).includes(v)) throw new UpkeepError("option_invalid", 422, `เลือก "${f.label}" จากรายการ`)
    if (f.kind === "names") {
      // kept in one spelling, so that an unchanged list compares equal to what the record holds
      const names = namesOf(v)
      if (!names.every(nameWhole)) throw new UpkeepError("field_required", 422, `"${f.label}" ระบุคำนำหน้าชื่อ ชื่อ และนามสกุลให้ครบทุกคน หรือลบแถวที่ไม่ใช้`)
      if (names.length > 12) throw new UpkeepError("option_invalid", 422, `"${f.label}" ระบุได้ไม่เกิน 12 คน`)
      out[f.key] = namesText(names)
      continue
    }
    out[f.key] = v
  }
  return out
}

// ── the fiscal year ─────────────────────────────────────────────────────────────────────────────────
/** The fiscal year (Buddhist era) a day falls in: it begins on 1 October of the year before. */
export function fiscalBeOf(day: string): number {
  const [y, m] = day.split("-").map(Number) as [number, number]
  return y + 543 + (m >= 10 ? 1 : 0)
}
/** The day everyone on the list of a fiscal year leaves: its last day. */
export const retireDayOf = (fiscalBe: number): string => `${fiscalBe - 543}-09-30`
/** The list of a fiscal year must have gone out by the end of the July before that year begins (คู่มือ 4.1.4). */
export const sendByOf = (fiscalBe: number): string => `${fiscalBe - 544}-07-31`

// ── starting an item ────────────────────────────────────────────────────────────────────────────────
const START_FIELDS: FieldDef[] = [
  { key: "orderNo", label: "เลขที่คำสั่งหรือประกาศ", kind: "text", required: true },
  { key: "orderDate", label: "ลงวันที่", kind: "date", required: true },
  { key: "receivedAt", label: "วันที่ได้รับแจ้งหรือรับทราบ", kind: "date", required: true },
]
/** Box 01: an order or announcement has been signed and the registrar has learned of it. Box 02 waits from that day. */
export function newMovement(no: string, personId: string, given: Record<string, string>, at: string): UpkeepState {
  const item = Number(given.item)
  if (!Number.isInteger(item) || item < 1 || item > MOVEMENT_ITEMS.length) throw new UpkeepError("option_invalid", 422, "เลือกประเภทความเคลื่อนไหวจากรายการ")
  const v = recorded(START_FIELDS, given)
  if (v.orderDate! > at) throw new UpkeepError("date_invalid", 422, "วันที่ของคำสั่งต้องไม่เกินวันนี้")
  if (v.receivedAt! > at) throw new UpkeepError("date_invalid", 422, "วันที่ได้รับแจ้งต้องไม่เกินวันนี้")
  if (v.receivedAt! < v.orderDate!) throw new UpkeepError("date_invalid", 422, "วันที่ได้รับแจ้งต้องไม่ก่อนวันที่ของคำสั่ง")
  return {
    no, kind: "movement", personId, status: "open", step: "02", createdAt: at,
    data: { since: v.receivedAt!, movement: { item, orderNo: v.orderNo!, orderDate: v.orderDate!, effectiveAt: null, detail: null, evidence: null }, log: [{ step: "01", by: "hr", at: v.receivedAt!, note: `${movementLabel(item)} · คำสั่งที่ ${v.orderNo}` }] },
  }
}

/**
 * Box 03: the owner asks for an item of their personal data to be changed, with a paper that proves it. Box 04 is
 * answered at once by the item asked for: the date of birth goes to the OCSC (06), anything else to the registrar (05).
 */
export function newEdit(no: string, personId: string, itemKey: string, given: Record<string, string>, personal: PersonalDto, at: string): UpkeepState {
  const item = editItem(itemKey)
  if (!item) throw new UpkeepError("option_invalid", 422, "เลือกรายการที่ขอแก้ไขจากรายการ")
  const edit = asked(item, given, personal, at)
  return {
    no, kind: "edit", personId, status: "open", step: item.dob ? "06" : "05", createdAt: at,
    data: { since: at, edit, log: [{ step: "03", by: "cand", at, note: `ขอแก้ไข: ${item.label}` }, { step: "04", by: "sys", at, note: item.dob ? "ใช่" : "ไม่ใช่" }] },
  }
}

/** What an owner asks for, checked: the values of the item, why, and the paper that proves it. */
function asked(item: EditItem, given: Record<string, string>, personal: PersonalDto, at: string): EditData {
  const values = recorded(item.fields, given)
  const reason = (given.reason ?? "").trim()
  const evidence = (given.evidence ?? "").trim()
  if (reason.length < 5) throw new UpkeepError("field_required", 422, "ระบุเหตุผลที่ขอแก้ไข")
  if (!evidence) throw new UpkeepError("field_required", 422, "แนบเอกสารหลักฐานก่อนยื่นคำขอ")
  if (item.key === "currentAddress" || item.key === "homeAddress") {
    if (!/^\d{5}$/.test(values.postcode ?? "")) throw new UpkeepError("postcode_invalid", 422, "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก")
  }
  // the spouse is "ถ้ามี": all four parts empty means none, but a name begun needs its first and last name
  if (item.key === "spouse" && Object.values(values).some(Boolean) && !nameWhole(nameParts(values))) throw new UpkeepError("field_required", 422, "ระบุคำนำหน้าชื่อ ชื่อ และนามสกุลของคู่สมรสให้ครบ หรือเว้นว่างทุกช่องเมื่อไม่มีคู่สมรส")
  if (item.key === "education" && (!MONTH.test(values.from ?? "") || !MONTH.test(values.to ?? "") || values.to! < values.from!)) throw new UpkeepError("date_invalid", 422, "ระบุเดือนปีที่เข้าศึกษาและสำเร็จการศึกษาเป็น ปี ค.ศ.-เดือน เช่น 2024-06 และสำเร็จต้องไม่ก่อนเข้า")
  if (item.dob && values.value! >= at) throw new UpkeepError("date_invalid", 422, "วัน เดือน ปีเกิดต้องเป็นวันในอดีต")
  const was = item.read(personal)
  if (!item.adds && item.fields.every((f) => (was[f.key] ?? "") === (values[f.key] ?? ""))) throw new UpkeepError("nothing_changed", 422, "ข้อมูลที่ขอแก้ไขเหมือนกับข้อมูลปัจจุบัน")
  const count = item.key === "education" ? personal.education.length : personal.licences.length
  return { item: item.key, values, reason, evidence, before: item.adds ? `มีอยู่ ${count} รายการ` : item.show(was), after: item.show(values), approvalNo: null, approvalDate: null, returned: null }
}

/** Box 09: the yearly round begins, with the people who complete 60 in the fiscal year the list is for. */
export function newRetire(no: string, fiscalBe: number, rows: RetireRow[], at: string): UpkeepState {
  if (!Number.isInteger(fiscalBe) || fiscalBe < fiscalBeOf(at)) throw new UpkeepError("fiscal_invalid", 422, "เลือกปีงบประมาณของบัญชีจากรายการ")
  return {
    no, kind: "retire", personId: null, status: "open", step: "10", createdAt: at,
    data: { since: at, retire: { fiscalBe, rows: rows.map((r) => ({ ...r, note: "" })), meeting: null, resolvedAt: null, sentNo: null, sentAt: null }, log: [{ step: "09", by: "hr", at, note: `บัญชีของปีงบประมาณ พ.ศ. ${fiscalBe} · ${rows.length} ราย` }] },
  }
}

/** What a completed box asks the service to do to the record. */
export type UpkeepEffect = "movement" | "apply"

/**
 * Complete the waiting box. `choice` 1 is the box's other way out, where it has one (05: send back, 11: not agreed).
 * `personal` is the owner's data as it stands, needed when a request is put right and sent again (box 03).
 */
export function act(k: UpkeepState, step: string, choice: number, fields: Record<string, string>, at: string, personal: PersonalDto | null = null): UpkeepEffect[] {
  if (k.status !== "open" || !k.step || k.step !== step) throw new UpkeepError("step_not_waiting", 409, "ขั้นตอนนี้ไม่ได้รออยู่ หรือมีผู้ดำเนินการไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง")
  const def = UPKEEP_TASKS[k.step]
  if (choice !== 0 && !(choice === 1 && def.other)) throw new UpkeepError("choice_required", 400, "ไม่มีตัวเลือกนี้ในขั้นตอนนี้")
  const other = choice === 1
  const v = k.step === "03" ? {} : recorded(def.fields, fields)
  if (other && !v[def.other!.noteKey]) throw new UpkeepError("note_required", 422, k.step === "05" ? "ระบุสิ่งที่ต้องแก้ไข เพื่อแจ้งเจ้าของประวัติ" : "ระบุเหตุผลที่ไม่เห็นชอบ")
  const d = k.data
  const by = STEP_ROLE[k.step]
  const done = (box: string, who: RoleKey | "sys", note: string | null = null): void => void d.log.push({ step: box, by: who, at, note })
  const finish = (): void => {
    k.status = "done"
    k.step = null
  }
  const go = (next: UpkeepStep): void => {
    k.step = next
    d.since = at
  }
  switch (k.step) {
    case "02": {
      const m = d.movement!
      // an order is recorded once it is signed; it may take effect before or after that day
      m.effectiveAt = v.effectiveAt!
      m.detail = v.detail!
      m.evidence = v.evidence!
      m.category = m.item === 20 && v.category ? Number.parseInt(v.category, 10) : null
      done("02", by, `${movementLabel(m.item)} มีผล ${m.effectiveAt}`)
      done("07", "sys", `หมวด ${headingOf(m)} ${categoryName(headingOf(m))}`)
      done("08", "sys")
      finish()
      return ["movement"]
    }
    case "03": {
      // the owner puts the request right and sends it again: it passes box 04 once more
      const was = d.edit!
      const item = editItem(was.item)!
      if (!personal) throw new UpkeepError("no_personal", 409, "ไม่พบข้อมูลส่วนบุคคลของเจ้าของประวัติ")
      d.edit = asked(item, fields, personal, at)
      done("03", by, "ส่งใหม่")
      done("04", "sys", item.dob ? "ใช่" : "ไม่ใช่")
      go(item.dob ? "06" : "05")
      return []
    }
    case "05":
    case "06": {
      const e = d.edit!
      const item = editItem(e.item)!
      if (k.step === "05" && other) {
        e.returned = v.note!
        done("05", by, `ส่งกลับให้แก้ไข: ${e.returned}`)
        go("03")
        return []
      }
      if (k.step === "06") {
        if (v.approvalDate! > at) throw new UpkeepError("date_invalid", 422, "วันที่ของหนังสืออนุมัติต้องไม่เกินวันนี้")
        e.approvalNo = v.approvalNo!
        e.approvalDate = v.approvalDate!
        done("06", by, `หนังสืออนุมัติที่ ${e.approvalNo}`)
      } else done("05", by)
      done("07", "sys", `หมวด ${item.category} ${categoryName(item.category)}`)
      done("08", "sys")
      finish()
      return ["apply"]
    }
    case "10": {
      const r = d.retire!
      for (const row of r.rows) row.note = (fields[`note.${row.id}`] ?? "").trim().slice(0, 120)
      done("10", by, `${r.rows.length} ราย`)
      go("11")
      return []
    }
    case "11": {
      const r = d.retire!
      if (v.resolvedAt! > at) throw new UpkeepError("date_invalid", 422, "วันที่ประชุมต้องไม่เกินวันนี้")
      r.meeting = v.meeting!
      r.resolvedAt = v.resolvedAt!
      if (other) {
        // the SA, 11 Dec 2569: a list the committee does not agree with ends the flow at once
        r.refused = v.note!
        done("11", by, `ไม่เห็นชอบ: ${r.refused}`)
        k.status = "rejected"
        k.step = null
        return []
      }
      done("11", by, `อ.ก.พ. กรม ครั้งที่ ${r.meeting} เห็นชอบ`)
      go("12")
      return []
    }
    case "12": {
      const r = d.retire!
      if (v.sentAt! > at) throw new UpkeepError("date_invalid", 422, "วันที่ส่งต้องไม่เกินวันนี้")
      if (r.resolvedAt && v.sentAt! < r.resolvedAt) throw new UpkeepError("date_invalid", 422, "วันที่ส่งต้องไม่ก่อนวันที่ อ.ก.พ. กรม เห็นชอบ")
      r.sentNo = v.sentNo!
      r.sentAt = v.sentAt!
      done("12", by, `หนังสือที่ ${r.sentNo}`)
      done("13", "sys")
      done("14", "sys")
      finish()
      return []
    }
  }
}

/** The change a confirmed request makes to the nine items of personal data. */
export function applyEdit(personal: PersonalDto, e: EditData): PersonalDto {
  const item = editItem(e.item)
  return item ? item.write(personal, e.values) : personal
}

// ── progress ────────────────────────────────────────────────────────────────────────────────────────
const STAGES: Record<UpkeepKind, { name: string; note: string; steps: string[] }[]> = {
  movement: [
    { name: "รับแจ้งคำสั่ง", note: "ผู้จัดทำทะเบียนประวัติ", steps: [] },
    { name: "บันทึกและแนบหลักฐาน", note: "ภายใน 5 วันทำการ", steps: ["02"] },
    { name: "ลงทะเบียนประวัติ ส่วนที่ 2", note: "ระบบบันทึกให้", steps: [] },
  ],
  edit: [
    { name: "ยื่นคำขอ", note: "เจ้าของประวัติ", steps: ["03"] },
    { name: "ตรวจและยืนยัน", note: "ภายใน 5 วันทำการ · วันเกิดไปที่ ก.พ.", steps: ["05", "06"] },
    { name: "ลงทะเบียนประวัติ ส่วนที่ 2", note: "ระบบบันทึกให้", steps: [] },
  ],
  retire: [
    { name: "จัดทำบัญชี", note: "ผู้จัดทำทะเบียนประวัติ", steps: ["10"] },
    { name: "อ.ก.พ. กรม เห็นชอบ", note: "ลงลายมือชื่อรับรองบัญชี", steps: ["11"] },
    { name: "ส่งบัญชี", note: "ภายในเดือนกรกฎาคม", steps: ["12"] },
  ],
}
export function stagesOf(k: UpkeepState): StageDto[] {
  const stages = STAGES[k.kind]
  // a round the committee did not agree with stopped at its second stage
  const now = k.status === "rejected" ? 1 : k.step ? stages.findIndex((s) => s.steps.includes(k.step!)) : stages.length
  return stages.map((s, i) => ({ name: s.name, note: s.note, state: i < now ? "done" : i === now ? "now" : "todo" }))
}
