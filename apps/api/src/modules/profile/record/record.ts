// The making of an e-record when someone is appointed, re-appointed or transferred in: the SA's M1A (12 boxes, 5 lanes)
// as a small state machine. Pure: no database, no clock.
//
// Box text and lanes are read from the SA's drawing (m1a-flow.json, built by scripts/build-side-flows.py). The wording
// of each task ("what to do") is this system's own, written from the box, because the SA asked the screens to say what
// the person has to do (feedback of 9 Dec 2569). The boxes that are the systems' own (04, 11, 12) and the decision 07
// are passed through with the box before them.
import { RECORD_LANES, RECORD_STAGES, RECORD_STEPS, type RecordStep, type StageDto } from "@mofhr/contracts"
import raw from "./m1a-flow.json"

export type RecordLane = "hr" | "cand" | "head"
export interface RecordLog {
  step: string
  by: RecordLane | "sys"
  at: string
  note: string | null
  /** What the box asked to be recorded (02: the owner's sign-in data; 09: the order). */
  data?: Record<string, string>
  /** Who did it and at what time of day, for the signatures on the certified form. The service fills these in. */
  byName?: string
  time?: string
}
export interface RecordState {
  /** The box that waits for a person; null once the record is complete. */
  step: RecordStep | null
  /** The day the waiting step began: time limits count from it. */
  since: string
  /** The day the order took effect (box 01). */
  startedAt: string
  /** The registrar's note when the data was sent back (box 07 "ไม่ – แจ้งแก้ไข"). */
  returned: string | null
  log: RecordLog[]
  /** The code the finished record is checked with (box 11, "ตรวจสอบด้วย QR Code"). The service makes it. */
  verify?: { code: string; at: string; time: string }
}

export const M1A = {
  source: raw.source,
  text: (id: string): string => raw.steps.find((s) => s.id === id)?.text ?? id,
  laneOfBox: (id: string): string => raw.steps.find((s) => s.id === id)?.lane ?? "",
}

interface TaskDef {
  title: string
  todo: string[]
  /** Working days the box allows, when it says so. */
  days: number | null
  choices: { label: string; tone: "primary" | "outline" | "danger" }[]
  fields?: FieldDef[]
}
export interface FieldDef {
  key: string
  label: string
  kind: "text" | "date" | "select"
  options?: string[]
  hint?: string
  required?: boolean
}
/** How the owner of a record can be told to begin (box 02). */
export const NOTIFY_WAYS = ["อีเมล", "SMS", "แจ้งด้วยตนเองเมื่อมารายงานตัว"]
export const RECORD_TASKS: Record<RecordStep, TaskDef> = {
  "02": {
    title: "สร้างผู้ใช้งานให้เจ้าของประวัติ แล้วแจ้งให้จัดทำทะเบียนประวัติ ส่วนที่ 1",
    todo: ["ตรวจว่าเจ้าของประวัติมารายงานตัวแล้ว และคำสั่งมีผลใช้บังคับ", "กรอกเลขประจำตัวประชาชนของเจ้าของประวัติ ซึ่งใช้เป็นชื่อผู้ใช้งาน พร้อมอีเมลและโทรศัพท์สำหรับแจ้ง", "กดสร้างผู้ใช้งาน ระบบสร้างให้ 1 บัญชีต่อ 1 คน แล้วแจ้งเจ้าของประวัติให้ยืนยันตัวตนและบันทึกข้อมูลภายใน 5 วันทำการ"],
    days: null,
    choices: [{ label: "สร้างผู้ใช้งานและแจ้งเจ้าของประวัติ", tone: "primary" }],
    fields: [
      { key: "nationalId", label: "เลขประจำตัวประชาชน 13 หลัก", kind: "text", required: true, hint: "ใช้เป็นชื่อผู้ใช้งาน และใช้เทียบกับ Digital ID เมื่อเจ้าของประวัติเข้าระบบครั้งแรก" },
      { key: "email", label: "อีเมล", kind: "text", required: true, hint: "ระบบส่งข้อความแจ้งให้จัดทำทะเบียนประวัติ ส่วนที่ 1 ไปที่อีเมลนี้" },
      { key: "phone", label: "โทรศัพท์มือถือ", kind: "text", hint: "ใช้รับรหัสผ่านแบบ OTP เมื่อเจ้าของประวัติเลือกวิธีนี้" },
      { key: "notify", label: "ช่องทางแจ้งเจ้าของประวัติ", kind: "select", options: NOTIFY_WAYS, required: true },
    ],
  },
  "03": {
    title: "ยืนยันตัวตนด้วย Digital ID เพื่อเข้าทำทะเบียนประวัติของคุณ",
    todo: ["เข้าระบบ SEIS ของสำนักงาน ก.พ. ด้วย Digital ID", "เมื่อยืนยันแล้ว ระบบดึงชื่อ เลขประจำตัวประชาชน วันเกิด และที่อยู่ตามทะเบียนบ้าน จากทะเบียนราษฎรมาให้"],
    days: null,
    choices: [{ label: "ยืนยันตัวตนด้วย Digital ID", tone: "primary" }],
  },
  "05": {
    title: "บันทึกข้อมูลส่วนบุคคล 9 รายการของคุณ ภายใน 5 วันทำการ",
    todo: ["กรอกให้ครบทั้ง 9 รายการในแบบด้านล่าง รายการที่ดึงจากทะเบียนราษฎรแก้ไขเองไม่ได้", "แนบรูปถ่ายสี ความละเอียดอย่างน้อย 300 DPI", "เมื่อครบทุกรายการ กดส่งให้ สบค. ตรวจสอบ"],
    days: 5,
    choices: [{ label: "ส่งให้ สบค. ตรวจสอบ", tone: "primary" }],
  },
  "06": {
    title: "ตรวจข้อมูลกับหลักฐานราชการ แล้วบันทึกวันบรรจุและวันครบเกษียณ",
    todo: ["เทียบข้อมูล 9 รายการกับหลักฐาน เช่น สำเนาทะเบียนบ้าน หลักฐานการศึกษา ใบรายงานตัว", "ตรวจวันบรรจุ และวันครบเกษียณที่ระบบคำนวณจากวันเกิด", "ถูกต้องครบถ้วน ส่งให้เจ้าของประวัติลงลายมือชื่อรับรอง ถ้าไม่ครบ ส่งกลับพร้อมระบุสิ่งที่ต้องแก้"],
    days: null,
    choices: [
      { label: "ข้อมูลถูกต้องครบถ้วน", tone: "primary" },
      { label: "ส่งกลับให้แก้ไข", tone: "outline" },
    ],
  },
  "08": {
    title: "ลงลายมือชื่ออิเล็กทรอนิกส์รับรองข้อมูลของคุณ ภายใน 5 วันทำการ",
    todo: ["อ่านข้อมูลทั้ง 9 รายการที่ สบค. ตรวจแล้วอีกครั้ง", "ลงลายมือชื่ออิเล็กทรอนิกส์ เพื่อรับรองว่าข้อมูลถูกต้อง"],
    days: 5,
    choices: [{ label: "ลงลายมือชื่อรับรองข้อมูล", tone: "primary" }],
  },
  "09": {
    title: "บันทึกคำสั่งบรรจุ (P0203) แล้วเสนอผู้ควบคุมทะเบียนประวัติ",
    todo: ["บันทึกเลขที่และวันที่ของคำสั่งลงในทะเบียนประวัติ ตามคำสั่งที่ผู้มีอำนาจลงนามแล้ว", "เสนอผู้ควบคุมทะเบียนประวัติของส่วนราชการลงลายมือชื่อรับรอง"],
    days: null,
    choices: [{ label: "บันทึกคำสั่งและเสนอผู้ควบคุม", tone: "primary" }],
    fields: [
      { key: "orderNo", label: "คำสั่งบรรจุเลขที่", kind: "text", required: true, hint: "เลขที่ของคำสั่งบรรจุ บรรจุกลับ หรือรับโอน" },
      { key: "orderDate", label: "ลงวันที่", kind: "date", required: true },
    ],
  },
  "10": {
    title: "ลงลายมือชื่ออิเล็กทรอนิกส์รับรองทะเบียนประวัติ",
    todo: ["ตรวจว่าเจ้าของประวัติและผู้จัดทำทะเบียนประวัติลงนามครบแล้ว", "ลงลายมือชื่ออิเล็กทรอนิกส์ ทะเบียนประวัติ ส่วนที่ 1 จะสมบูรณ์ ระบบออก QR Code สำหรับตรวจสอบเอกสาร และสร้าง Personal Profile ให้"],
    days: null,
    choices: [{ label: "ลงลายมือชื่อรับรองทะเบียนประวัติ", tone: "primary" }],
  },
}

/**
 * What each box did, said plainly for the history of a record: who did what, in the third person, because the
 * history is read by everyone on the record and not only by the one whose task it was.
 */
const HISTORY: Record<string, string> = {
  "01": "คำสั่งมีผล เริ่มจัดทำทะเบียนประวัติ",
  "02": "สบค. สร้างผู้ใช้งานให้เจ้าของประวัติ และแจ้งให้จัดทำทะเบียนประวัติ ส่วนที่ 1",
  "03": "เจ้าของประวัติยืนยันตัวตนด้วย Digital ID",
  "04": "ระบบดึงข้อมูลบุคคลจากทะเบียนราษฎร",
  "05": "เจ้าของประวัติบันทึกข้อมูลส่วนบุคคล 9 รายการ และส่งให้ สบค. ตรวจสอบ",
  "06": "สบค. ตรวจข้อมูลกับหลักฐานราชการ วันบรรจุ และวันครบเกษียณ",
  "08": "เจ้าของประวัติลงลายมือชื่ออิเล็กทรอนิกส์ รับรองข้อมูล",
  "09": "สบค. บันทึกคำสั่งบรรจุ และเสนอผู้ควบคุมทะเบียนประวัติ",
  "10": "ผู้ควบคุมทะเบียนประวัติลงลายมือชื่ออิเล็กทรอนิกส์ รับรองทะเบียนประวัติ",
  "11": "ทะเบียนประวัติ ส่วนที่ 1 สมบูรณ์ ออก QR Code สำหรับตรวจสอบ",
  "12": "สร้างโปรไฟล์บุคลากรในระบบ",
}
/** A line of a record's history as it reads on screen: the headline, and the note that goes with it. */
export function logLine(e: RecordLog): { title: string; note: string | null } {
  if (e.step === "07") {
    const back = /^ไม่ – แจ้งแก้ไข: (.*)$/s.exec(e.note ?? "")
    return back ? { title: "ผลการตรวจ: ส่งกลับให้เจ้าของประวัติแก้ไข", note: back[1]! } : { title: "ผลการตรวจ: ข้อมูลถูกต้อง ครบถ้วน", note: null }
  }
  return { title: HISTORY[e.step] ?? M1A.text(e.step), note: e.note }
}

export const laneOf = (step: RecordStep): RecordLane => RECORD_STEPS.find((s) => s.step === step)!.lane
export const laneLabel = (lane: RecordLane | "sys"): string => (lane === "sys" ? "ระบบ" : RECORD_LANES[lane])

/** A rule of M1A was broken. The service turns it into a problem response. */
export class RecordError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

/** What a completed box asks the service to do. */
export type RecordEffect = "account" | "activate" | "prefill" | "complete"

/** A record begins the day the order takes effect (box 01); the registrar's box 02 waits from then. */
export function newRecord(at: string): RecordState {
  return { step: "02", since: at, startedAt: at, returned: null, log: [{ step: "01", by: "sys", at, note: null }] }
}

/**
 * Complete the waiting box. `missing` names the items of personal data that still hold no value: box 05 cannot be
 * sent with any, and the registrar cannot pass the data at 06 with any.
 */
export function act(k: RecordState, step: string, choice: number, note: string, at: string, missing: string[], fields: Record<string, string> = {}): RecordEffect[] {
  if (!k.step || k.step !== step) throw new RecordError("step_not_waiting", 409, "ขั้นตอนนี้ไม่ได้รออยู่ หรือมีผู้ดำเนินการไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง")
  const def = RECORD_TASKS[k.step]
  if (!def.choices[choice]) throw new RecordError("choice_required", 400, "ไม่มีตัวเลือกนี้ในขั้นตอนนี้")
  const by = laneOf(k.step)
  const data = recorded(def.fields ?? [], fields)
  const done = (box: string, who: RecordLane | "sys" = by, text: string | null = null): void =>
    void k.log.push({ step: box, by: who, at, note: text, ...(box === step && Object.keys(data).length ? { data } : {}) })
  const go = (next: RecordStep | null): void => {
    k.step = next
    k.since = at
  }
  switch (k.step) {
    case "02":
      done("02")
      go("03")
      return ["account"]
    case "03":
      done("03")
      done("04", "sys")
      go("05")
      return ["activate", "prefill"]
    case "05":
      if (missing.length) throw new RecordError("items_missing", 422, `ยังกรอกไม่ครบ: ${missing.join(", ")}`)
      done("05")
      k.returned = null
      go("06")
      return []
    case "06":
      if (choice === 1) {
        if (!note.trim()) throw new RecordError("note_required", 422, "ระบุสิ่งที่ต้องแก้ไข เพื่อแจ้งเจ้าของประวัติ")
        done("06")
        done("07", "hr", `ไม่ – แจ้งแก้ไข: ${note.trim()}`)
        k.returned = note.trim()
        go("05")
        return []
      }
      if (missing.length) throw new RecordError("items_missing", 422, `ข้อมูลยังไม่ครบ ผ่านไม่ได้: ${missing.join(", ")}`)
      done("06")
      done("07", "hr", "ใช่")
      go("08")
      return []
    case "08":
      done("08")
      go("09")
      return []
    case "09":
      done("09")
      go("10")
      return []
    case "10":
      done("10")
      done("11", "sys")
      done("12", "sys")
      go(null)
      return ["complete"]
  }
}

/** The values a box asks for, checked and tidied. A box cannot be completed without the ones it requires. */
function recorded(defs: FieldDef[], given: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const f of defs) {
    let v = (given[f.key] ?? "").trim()
    if (f.key === "nationalId") v = v.replace(/[\s-]/g, "")
    if (!v) {
      if (f.required) throw new RecordError("field_required", 422, `กรอก${f.label}ก่อน`)
      continue
    }
    if (f.key === "nationalId" && !/^\d{13}$/.test(v)) throw new RecordError("national_id_invalid", 422, "เลขประจำตัวประชาชนต้องเป็นตัวเลข 13 หลัก")
    if (f.key === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new RecordError("email_invalid", 422, "รูปแบบอีเมลไม่ถูกต้อง")
    if (f.key === "phone" && !/^0\d(?:-?\d){7,8}$/.test(v)) throw new RecordError("phone_invalid", 422, "โทรศัพท์มือถือต้องเป็นตัวเลข 9–10 หลัก ขึ้นต้นด้วย 0")
    if (f.kind === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new RecordError("date_invalid", 422, `${f.label}ต้องเป็นวันที่`)
    if (f.kind === "select" && !(f.options ?? []).includes(v)) throw new RecordError("option_invalid", 422, `เลือก${f.label}จากรายการ`)
    out[f.key] = v
  }
  return out
}

/** The three columns of the SA's drawing as a progress bar. */
export function stagesOf(k: RecordState): StageDto[] {
  const now = k.step ? RECORD_STEPS.find((s) => s.step === k.step)!.stage : RECORD_STAGES.length
  const notes = ["สร้างผู้ใช้งาน · ยืนยันตัวตน", "บันทึก 9 รายการ · สบค. ตรวจ", "ลงนามรับรอง 3 ฝ่าย"]
  return RECORD_STAGES.map((name, i) => ({ name, note: notes[i]!, state: i < now ? "done" : i === now ? "now" : "todo" }))
}
