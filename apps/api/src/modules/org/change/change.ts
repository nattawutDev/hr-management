// A request to change a post: the SA's M2B (13 boxes, 5 lanes; ว 2/2558) as a small state machine. Pure: no database.
//
// Box text and lanes are read from the SA's drawing (m2b-flow.json, built by scripts/build-side-flows.py). The wording
// of each task is this system's own, written from the box. Box 12 is the system's ("ปรับข้อมูลตำแหน่งในระบบทันที"): it
// runs with box 09. Box 13 is a half-yearly report, not a step of one request.
//
// Not read from the drawing: where box 08 leads. The SA confirmed it on 10 Dec 2569: approved → box 09 (the unit is
// told), refused → box 10. Still unanswered: when a post given up at box 05 leaves the chart.
import type { OrgChangeStep, PostShape, RoleKey, StageDto } from "@mofhr/contracts"
import raw from "./m2b-flow.json"

export interface ChangeLog {
  step: string
  by: RoleKey | "sys"
  at: string
  note: string | null
}
export interface ChangeData {
  reason: string
  duty: string
  from: PostShape
  to: PostShape
  /** Answer of box 04. */
  costMore: boolean | null
  /** The vacant post given up to cover the cost (box 05). */
  offsetNo: string | null
  /** Result of the job evaluation (box 03). */
  score: string | null
  meeting: string | null
  resolvedAt: string | null
  resolution: string | null
  order: string | null
  log: ChangeLog[]
  /** Rows taken from the office's chart only: the line of the chart, and the post before the change when it is exact. */
  subject?: string
  before?: { unitId?: string; title?: string; level?: string } | null
}
export interface ChangeState {
  no: string
  status: "open" | "done" | "rejected"
  step: OrgChangeStep | null
  effectiveAt: string | null
  data: ChangeData
}

export const M2B = {
  source: raw.source,
  text: (id: string): string => raw.steps.find((s) => s.id === id)?.text ?? id,
  laneOfBox: (id: string): string => raw.steps.find((s) => s.id === id)?.lane ?? "",
}

/** Who stands in each lane of M2B in this prototype. The SA's lane name is shown; the role is who can press the button. */
export const STEP_ROLE: Record<OrgChangeStep, RoleKey> = { "03": "hr", "04": "hr", "05": "hr", "06": "head", "07": "head", "08": "ocsc", "09": "hr", "10": "div", "11": "ocsc" }
export const MAY_REQUEST: RoleKey[] = ["div"]

interface FieldDef {
  key: string
  label: string
  kind: "text" | "date" | "post"
  required: boolean
  hint: string | null
}
interface TaskDef {
  title: string
  todo: string[]
  fields: FieldDef[]
  choices: { label: string; tone: "primary" | "outline" | "danger"; to: OrgChangeStep | "done" | "rejected" }[]
}
export const CHANGE_TASKS: Record<OrgChangeStep, TaskDef> = {
  "03": {
    title: "ตรวจประเภท สายงาน และระดับของตำแหน่งที่ขอ แล้วประเมินค่างาน",
    todo: ["เทียบประเภท สายงาน และระดับที่ขอ กับมาตรฐานกำหนดตำแหน่งของ ก.พ.", "ประเมินค่างานจากแบบบรรยายลักษณะงานที่หน่วยงานส่งมา", "บันทึกผลประเมินค่างานไว้ประกอบการเสนอ อ.ก.พ. กระทรวง"],
    fields: [{ key: "score", label: "ผลประเมินค่างาน", kind: "text", required: true, hint: "เช่น อยู่ในเกณฑ์ระดับชำนาญการ (ค่างาน 620 คะแนน)" }],
    choices: [{ label: "ตรวจแล้ว ถูกต้องตามมาตรฐาน", tone: "primary", to: "04" }],
  },
  "04": {
    title: "ตรวจว่าการเปลี่ยนตำแหน่งนี้ทำให้ค่าใช้จ่ายด้านบุคคลเพิ่มขึ้นหรือไม่",
    todo: ["เทียบค่าตอบแทนเฉลี่ยของตำแหน่งเดิมกับตำแหน่งที่ขอ", "ถ้าเพิ่มขึ้น ต้องนำตำแหน่งว่างที่มีเงินมายุบเลิกให้ครอบคลุมส่วนที่เพิ่ม"],
    fields: [],
    choices: [
      { label: "เพิ่มขึ้น ต้องหาตำแหน่งมาชดเชย", tone: "primary", to: "05" },
      { label: "ไม่เพิ่มขึ้น", tone: "outline", to: "06" },
    ],
  },
  "05": {
    title: "เลือกตำแหน่งว่างที่มีเงินมายุบเลิก เพื่อชดเชยค่าใช้จ่ายที่เพิ่มขึ้น",
    todo: ["เลือกตำแหน่งว่างที่มีเงิน ซึ่งยังไม่มีการสรรหา", "ตำแหน่งที่เลือกจะสรรหาไม่ได้จนกว่า อ.ก.พ. กระทรวงจะมีมติ"],
    fields: [{ key: "offset", label: "ตำแหน่งว่างที่นำมายุบเลิก", kind: "post", required: true, hint: null }],
    choices: [{ label: "บันทึกตำแหน่งที่นำมายุบเลิก", tone: "primary", to: "06" }],
  },
  "06": {
    title: "นำคำขอเข้าที่ประชุม อ.ก.พ. กระทรวง พิจารณา",
    todo: ["ถ้ามีคณะทำงานกลั่นกรอง ให้ผ่านการกลั่นกรองก่อน", "บันทึกครั้งที่และวันที่ประชุม อ.ก.พ. กระทรวง ที่พิจารณาคำขอนี้"],
    fields: [
      { key: "meeting", label: "การประชุมครั้งที่", kind: "text", required: true, hint: "เช่น 6/2569" },
      { key: "resolvedAt", label: "วันที่ประชุม", kind: "date", required: true, hint: null },
    ],
    choices: [{ label: "บันทึกว่าที่ประชุมพิจารณาแล้ว", tone: "primary", to: "07" }],
  },
  "07": {
    title: "บันทึกมติของ อ.ก.พ. กระทรวง",
    todo: ["อนุมัติ: ส่วนบริหารอัตรากำลังแจ้งมติและปรับข้อมูลตำแหน่ง", "ไม่อนุมัติ: แจ้งหน่วยงานที่ขอ คำขอสิ้นสุด", "ทำตามหลักเกณฑ์ไม่ได้แต่มีเหตุผลความจำเป็นพิเศษ: เสนอ ก.พ. พิจารณาเป็นรายกรณี"],
    fields: [],
    choices: [
      { label: "อนุมัติ", tone: "primary", to: "09" },
      { label: "ทำตามหลักเกณฑ์ไม่ได้ เสนอ ก.พ.", tone: "outline", to: "08" },
      { label: "ไม่อนุมัติ", tone: "danger", to: "10" },
    ],
  },
  "08": {
    title: "พิจารณาคำขอเป็นรายกรณี เพราะมีเหตุผลความจำเป็นพิเศษ",
    todo: ["พิจารณาเหตุผลความจำเป็นที่ส่วนราชการเสนอ", "แจ้งผลการพิจารณากลับไปยัง สป.กค."],
    fields: [],
    choices: [
      // the SA's words for the two ways out of this box (their answer of 10 Dec 2569; the lead, 11 Dec: "ตาม SA")
      { label: "อนุมัติ", tone: "primary", to: "09" },
      { label: "ไม่อนุมัติ", tone: "danger", to: "10" },
    ],
  },
  "09": {
    title: "แจ้งมติให้หน่วยงานที่ขอ และกำหนดวันที่มีผล",
    todo: ["ออกคำสั่ง สป.กค. ตามมติ และบันทึกเลขที่คำสั่ง", "กำหนดวันที่มีผล ซึ่งต้องไม่ก่อนวันที่ อ.ก.พ. กระทรวงมีมติ", "เมื่อบันทึก ระบบปรับข้อมูลตำแหน่งในผังทันที และเก็บคำสั่งนี้ไว้ในประวัติโครงสร้าง"],
    fields: [
      { key: "order", label: "เลขที่คำสั่ง สป.กค.", kind: "text", required: true, hint: "เช่น 812/2569" },
      { key: "effectiveAt", label: "วันที่มีผล", kind: "date", required: true, hint: "ต้องไม่ก่อนวันที่ อ.ก.พ. กระทรวงมีมติ" },
    ],
    choices: [{ label: "แจ้งมติและปรับข้อมูลตำแหน่ง", tone: "primary", to: "11" }],
  },
  "10": {
    title: "รับทราบมติไม่อนุมัติ",
    todo: ["คำขอนี้สิ้นสุด ตำแหน่งกลับไปเป็นตามเดิม", "ถ้ายังจำเป็น ให้จัดทำคำขอใหม่พร้อมเหตุผลเพิ่มเติม"],
    fields: [],
    choices: [{ label: "รับทราบ", tone: "primary", to: "rejected" }],
  },
  "11": {
    title: "รับสำเนามติ ภายใน 7 วันทำการ",
    todo: ["สำนักงาน ก.พ. สำนักงบประมาณ และกรมบัญชีกลาง รับสำเนามติของ อ.ก.พ. กระทรวง", "ผลการกำหนดตำแหน่งนี้จะรวมอยู่ในรายงานต่อ ก.พ. รอบถัดไป (ภายใน เม.ย. และ ต.ค.)"],
    fields: [],
    choices: [{ label: "รับสำเนามติแล้ว", tone: "primary", to: "done" }],
  },
}

/**
 * A line of a request's history, in this system's words and in the third person (as `record.ts` `logLine` does for the
 * e-record): the reviewers read a history headed "มติ?" as a question, not as something that happened. The box's own
 * text stays beside it for whoever wants the flow.
 */
const HISTORY: Record<string, string> = {
  "01": "หน่วยงานที่ขอเริ่มคำขอเปลี่ยนตำแหน่ง",
  "02": "หน่วยงานที่ขอจัดทำคำขอ พร้อมเหตุผลความจำเป็น",
  "03": "ส่วนบริหารอัตรากำลังตรวจประเภท สายงาน และระดับ แล้วประเมินค่างาน",
  "04": "ส่วนบริหารอัตรากำลังตรวจค่าใช้จ่ายด้านบุคคล",
  "05": "ส่วนบริหารอัตรากำลังเลือกตำแหน่งว่างมายุบเลิกเพื่อชดเชยค่าใช้จ่าย",
  "06": "อ.ก.พ. กระทรวง พิจารณาคำขอ",
  "07": "อ.ก.พ. กระทรวง มีมติ",
  "08": "ก.พ. พิจารณาคำขอเป็นรายกรณี",
  "09": "ส่วนบริหารอัตรากำลังแจ้งมติ และกำหนดวันที่มีผล",
  "10": "หน่วยงานที่ขอรับทราบมติไม่อนุมัติ",
  "11": "หน่วยงานกลางรับสำเนามติ",
  "12": "ระบบปรับข้อมูลตำแหน่งในผังตามมติ",
}
export function historyLine(step: string): string {
  return HISTORY[step] ?? M2B.text(step)
}

export class ChangeError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

/** What a completed box asks the service to do to the posts. */
export type ChangeEffect = { type: "hold"; no: string } | { type: "apply" } | { type: "release" }

export function newChange(no: string, data: Pick<ChangeData, "reason" | "duty" | "from" | "to">, at: string): ChangeState {
  return {
    no, status: "open", step: "03", effectiveAt: null,
    data: { ...data, costMore: null, offsetNo: null, score: null, meeting: null, resolvedAt: null, resolution: null, order: null, log: [{ step: "01", by: "div", at, note: null }, { step: "02", by: "div", at, note: null }] },
  }
}

const ISO = /^\d{4}-\d{2}-\d{2}$/

/** Complete the waiting box. `offsets` are the position numbers that may be given up at box 05. */
export function act(k: ChangeState, step: string, choice: number, fields: Record<string, string>, at: string, offsets: string[]): ChangeEffect[] {
  if (k.status !== "open" || !k.step || k.step !== step) throw new ChangeError("step_not_waiting", 409, "ขั้นตอนนี้ไม่ได้รออยู่ หรือมีผู้ดำเนินการไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง")
  const def = CHANGE_TASKS[k.step]
  const picked = def.choices[choice]
  if (!picked) throw new ChangeError("choice_required", 400, "ไม่มีตัวเลือกนี้ในขั้นตอนนี้")
  const value = (key: string): string => (fields[key] ?? "").trim()
  for (const f of def.fields) if (f.required && !value(f.key)) throw new ChangeError("field_required", 422, `กรอก "${f.label}" ก่อนบันทึก`)
  const d = k.data
  const effects: ChangeEffect[] = []
  let note: string | null = def.choices.length > 1 ? picked.label : null
  switch (k.step) {
    case "03":
      d.score = value("score")
      note = d.score
      break
    case "04":
      d.costMore = choice === 0
      break
    case "05":
      if (!offsets.includes(value("offset"))) throw new ChangeError("offset_invalid", 422, "ตำแหน่งที่เลือกนำมายุบเลิกไม่ได้ ต้องเป็นตำแหน่งว่างที่มีเงินและยังไม่มีการสรรหา")
      d.offsetNo = value("offset")
      note = `นำตำแหน่งเลขที่ ${d.offsetNo} มายุบเลิก`
      effects.push({ type: "hold", no: d.offsetNo })
      break
    case "06":
      if (!ISO.test(value("resolvedAt"))) throw new ChangeError("date_invalid", 422, "วันที่ประชุมไม่ถูกต้อง")
      if (value("resolvedAt") > at) throw new ChangeError("date_invalid", 422, "วันที่ประชุมต้องไม่เกินวันนี้")
      d.meeting = value("meeting")
      d.resolvedAt = value("resolvedAt")
      note = `ครั้งที่ ${d.meeting}`
      break
    case "07":
      d.resolution = `มติ อ.ก.พ. กระทรวงการคลัง ครั้งที่ ${d.meeting}: ${picked.label}`
      break
    case "08":
      d.resolution = `${d.resolution ?? ""} · ก.พ. พิจารณาเป็นรายกรณี: ${picked.label}`
      break
    case "09":
      if (!ISO.test(value("effectiveAt"))) throw new ChangeError("date_invalid", 422, "วันที่มีผลไม่ถูกต้อง")
      // ว 2/2558 ข้อ 11: the change takes effect no earlier than the day of the resolution
      if (d.resolvedAt && value("effectiveAt") < d.resolvedAt) throw new ChangeError("effective_too_early", 422, "วันที่มีผลต้องไม่ก่อนวันที่ อ.ก.พ. กระทรวงมีมติ")
      d.order = `คำสั่ง สป.กค. ที่ ${value("order")}`
      k.effectiveAt = value("effectiveAt")
      note = `${d.order} มีผล ${k.effectiveAt}`
      effects.push({ type: "apply" })
      break
    case "10":
      effects.push({ type: "release" })
      break
    case "11":
      break
  }
  d.log.push({ step: k.step, by: STEP_ROLE[k.step], at, note })
  if (k.step === "09") d.log.push({ step: "12", by: "sys", at, note: null })
  if (picked.to === "done" || picked.to === "rejected") {
    k.status = picked.to
    k.step = null
  } else k.step = picked.to
  return effects
}

/** The four columns of the SA's drawing as a progress bar. */
const STAGES: { name: string; note: string; steps: string[] }[] = [
  { name: "จัดทำคำขอ", note: "หน่วยงานที่ขอ", steps: ["01", "02"] },
  { name: "ตรวจสอบและชดเชยค่าใช้จ่าย", note: "ส่วนบริหารอัตรากำลัง", steps: ["03", "04", "05"] },
  { name: "อ.ก.พ. กระทรวง พิจารณา", note: "อ.ก.พ. · ก.พ. กรณีพิเศษ", steps: ["06", "07", "08"] },
  { name: "แจ้งมติ ปรับระบบ รายงาน", note: "แจ้งมติ · หน่วยงานกลางรับสำเนา", steps: ["09", "10", "11"] },
]
export const STAGE_COUNT = STAGES.length
export function stageAt(k: ChangeState): number {
  return k.step ? STAGES.findIndex((s) => s.steps.includes(k.step!)) : STAGES.length
}
export function stagesOf(k: ChangeState): StageDto[] {
  const now = stageAt(k)
  return STAGES.map((s, i) => ({ name: s.name, note: s.note, state: i < now ? "done" : i === now ? "now" : "todo" }))
}
