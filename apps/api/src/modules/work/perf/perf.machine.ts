import { PERF_COMP_KINDS, PERF_LEVEL_NAMES, PERF_POST_LEVELS, type PerfCriteriaDto, type PerfRoundStage, type RoleKey } from "@mofhr/contracts"

/**
 * ประเมินการปฏิบัติราชการ as the SA draws it (rebuilt 21 Dec 2026): pure rules, no I/O.
 *
 * The SA's "Work Flow KPI v1" and "Work Flow Competency v1" (7 Dec 2569) have two levels. A round is set up once by
 * ส่วนบริหารงานบุคคล (KPI-01 criteria, KPI-02 the library of indicators, CMP-01 and CMP-02 the competencies), then the
 * system makes one form per civil servant (KPI-03, CMP-03, from the structure imported by Work Flow OM01). Each form
 * walks its own boxes (KPI-04 to KPI-16, CMP-04 to CMP-09), and once every form is through, the round itself is screened
 * (KPI-17), approved (KPI-18), filed (KPI-19, CMP-10) and announced (KPI-20). A form keeps the boxes waiting on it
 * (`active`); the boxes one person answers at once are one sitting (`SITTINGS`), done on one screen.
 *
 * The rules the SA lists as "Business rules ที่ระบบต้องบังคับ" are checked here, each named by its number: KPI R1–R7 and
 * CMP R2, R3, R4. The scores are worked out by a method the SA left open (its Q1, Q2 to สป.กค.): see `scores`.
 */

export type Box =
  | "KPI-04" | "KPI-05" | "CMP-04" | "KPI-05-D" | "CMP-05" | "KPI-07" | "KPI-08" | "KPI-10" | "CMP-06" | "KPI-11" | "CMP-07" | "CMP-08"
  | "KPI-13" | "KPI-14" | "KPI-15" | "KPI-16"
export type Step = "assign" | "agree" | "approve" | "fixcmp" | "progress" | "follow" | "report" | "evaluate" | "notify" | "ack" | "witness" | "confirm"

/** Each sitting: the boxes it answers, whose it is, and what it asks, in this system's words (the box text stays the SA's). */
export const SITTINGS: Record<Step, { boxes: Box[]; who: RoleKey; title: string; purpose: string }> = {
  assign: { boxes: ["KPI-04"], who: "div", title: "มอบหมายงานและเลือกตัวชี้วัดให้ผู้รับการประเมิน", purpose: "เลือกตัวชี้วัดที่ถ่ายทอดมาถึงหน่วยงาน และเขียนงานที่มอบหมาย ผู้รับการประเมินใช้ทำข้อตกลงต่อ" },
  agree: { boxes: ["KPI-05", "CMP-04"], who: "emp", title: "จัดทำข้อตกลงและตรวจสอบสมรรถนะ", purpose: "กำหนดค่าเป้าหมายและน้ำหนักของตัวชี้วัดให้รวมได้ 100 แล้วดูว่าสมรรถนะและระดับที่คาดหวังตรงกับตำแหน่งหรือไม่" },
  approve: { boxes: ["KPI-05-D"], who: "div", title: "พิจารณาข้อตกลง", purpose: "ดูตัวชี้วัด ค่าเป้าหมาย และน้ำหนักที่เสนอมา แล้วเห็นชอบ หรือส่งกลับพร้อมเหตุผล" },
  fixcmp: { boxes: ["CMP-05"], who: "hr", title: "แก้ไขข้อมูลสมรรถนะให้ถูกต้อง", purpose: "ผู้รับการประเมินแจ้งว่าสมรรถนะหรือระดับที่คาดหวังไม่ตรงกับตำแหน่ง แก้ไขแล้วส่งแบบใหม่ให้ตรวจอีกครั้ง" },
  progress: { boxes: ["KPI-07"], who: "emp", title: "รายงานความก้าวหน้าของงาน", purpose: "บันทึกผลงานสะสมของแต่ละตัวชี้วัด และแนบหลักฐาน" },
  follow: { boxes: ["KPI-08"], who: "div", title: "ติดตามผลงานและให้คำปรึกษา", purpose: "ดูความก้าวหน้า บันทึกคำแนะนำ แล้วบอกว่างานที่มอบหมายเปลี่ยนหรือไม่" },
  report: { boxes: ["KPI-10", "CMP-06"], who: "emp", title: "รายงานผลงานและประเมินตนเอง", purpose: "สิ้นรอบแล้ว กรอกผลงานจริงเทียบค่าเป้าหมายพร้อมหลักฐาน และให้ระดับสมรรถนะของตนเอง" },
  evaluate: { boxes: ["KPI-11", "CMP-07", "CMP-08"], who: "div", title: "ประเมินผลงานและสมรรถนะ", purpose: "ให้คะแนนรายตัวชี้วัด ให้ระดับสมรรถนะเทียบระดับที่คาดหวัง และตกลงแผนพัฒนารายบุคคลร่วมกับผู้รับการประเมิน" },
  notify: { boxes: ["KPI-13"], who: "div", title: "แจ้งผลการประเมินให้ผู้รับการประเมิน", purpose: "แจ้งผลและเหตุผลให้ผู้รับการประเมินทราบเป็นรายบุคคล" },
  ack: { boxes: ["KPI-14"], who: "emp", title: "รับทราบผลการประเมิน", purpose: "อ่านผลแล้วลงชื่อรับทราบ จะบันทึกความเห็นหรือขอให้ทบทวนผลด้วยก็ได้" },
  witness: { boxes: ["KPI-15"], who: "div", title: "ให้พยานลงชื่อว่าได้แจ้งผลแล้ว", purpose: "ผู้รับการประเมินไม่ลงชื่อรับทราบ ให้ข้าราชการอย่างน้อย 1 คนลงชื่อเป็นพยาน" },
  confirm: { boxes: ["KPI-16"], who: "head", title: "ให้ความเห็นชอบผลการประเมิน", purpose: "ดูผลการประเมิน พิจารณาคำขอทบทวนถ้ามี แล้วให้ความเห็นชอบก่อนส่งคณะกรรมการกลั่นกรอง" },
}
export const STEP_OF: Record<Box, Step> = Object.fromEntries(Object.entries(SITTINGS).flatMap(([k, s]) => s.boxes.map((b) => [b, k]))) as Record<Box, Step>

/** A line of a history, headed in this system's words, third person (the box's own text rides in its tooltip). */
export const LOG_TITLE: Record<string, string> = {
  "KPI-01": "กำหนดรอบการประเมินและประกาศหลักเกณฑ์",
  "KPI-02": "บันทึกคลังตัวชี้วัดและถ่ายทอดลงหน่วยงาน",
  "CMP-01": "กำหนดมาตรวัดการประเมินสมรรถนะ",
  "CMP-02": "บันทึกคลังสมรรถนะและระดับที่คาดหวังตามตำแหน่ง",
  "OM01-02": "นำเข้าข้อมูลโครงสร้างและบุคลากรจาก DPIS 6",
  "OM01-04": "ระบบแสดงผลการนำเข้า ไม่พบข้อผิดพลาด",
  "OM01-07": "ยืนยันการนำเข้าข้อมูล",
  "KPI-03": "ระบบสร้างแบบข้อตกลงรายบุคคลและแจ้งเตือน",
  "CMP-03": "ระบบสร้างแบบประเมินสมรรถนะรายบุคคล",
  "KPI-04": "มอบหมายงานและตัวชี้วัด",
  "KPI-05": "ส่งข้อตกลงให้ผู้ประเมิน",
  "CMP-04": "ตรวจสอบแบบประเมินสมรรถนะ",
  "KPI-05-D": "พิจารณาข้อตกลง",
  "KPI-06": "ระบบบันทึกข้อตกลงร่วมกันและแจ้งทั้งสองฝ่าย",
  "CMP-05": "แก้ไขข้อมูลสมรรถนะ",
  "KPI-07": "รายงานความก้าวหน้า",
  "KPI-08": "ติดตามผลงานและให้คำปรึกษา",
  "KPI-09": "ระบบเปิดแบบประเมินสิ้นรอบและแจ้งเตือน",
  "KPI-10": "รายงานผลงานตามตัวชี้วัด",
  "CMP-06": "ประเมินสมรรถนะของตนเอง",
  "KPI-11": "ประเมินผลสัมฤทธิ์รายตัวชี้วัด",
  "CMP-07": "ประเมินสมรรถนะเทียบระดับที่คาดหวัง",
  "CMP-08": "กำหนดแผนพัฒนารายบุคคลร่วมกัน",
  "CMP-09": "ระบบคำนวณคะแนนสมรรถนะและช่องว่าง",
  "KPI-12": "ระบบรวมคะแนนและจัดระดับผลการประเมิน",
  "KPI-13": "แจ้งผลการประเมินเป็นรายบุคคล",
  "KPI-14": "รับทราบผลการประเมิน",
  "KPI-15": "พยานลงชื่อว่าได้แจ้งผลแล้ว",
  "KPI-16": "ให้ความเห็นชอบผลการประเมิน",
  "KPI-17": "กลั่นกรองผลการประเมิน",
  "KPI-18": "เห็นชอบผลการประเมินของรอบ",
  "KPI-19": "จัดเก็บผล ออกรายงาน และส่งผลไปใช้",
  "CMP-10": "ออกรายงานสมรรถนะและส่งข้อมูลช่องว่างให้งานพัฒนาบุคลากร",
  "KPI-20": "ประกาศรายชื่อผู้มีผลระดับดีเด่นและดีมาก",
}

export class PerfError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
const refuse = (code: string, message: string) => new PerfError(code, 422, message)

export interface LogEntry { box: string; by: RoleKey | "sys"; byName: string; at: string; note: string }
/** A line of an agreement; `pct` is the share of its target reached, as last reported (KPI-07, KPI-10). */
export interface Row { kpiId: string | null; name: string; target: string; weight: number; progress: string; result: string; evidence: string; score: number | null; pct: number | null }
export interface CompRow { id: string; kind: string; name: string; behavior: string; expected: number; self: number | null; selfNote: string; level: number | null; note: string }
/** An indicator of the library; `from` and `to` are the period it is worked in, inside the round (drawn on the round's timeline). */
export interface Kpi { id: string; group: string; name: string; target: string; criteria: string; weight: number; unit: string | null; from: string; to: string }
export interface Competency { id: string; kind: string; name: string; behavior: string }

export interface RoundState {
  v: number
  fiscalYear: number
  round: 1 | 2
  from: string
  to: string
  criteria: PerfCriteriaDto
  kpis: Kpi[]
  /** The units the indicators are passed down to: the people of these units get a form. */
  units: string[]
  scale: string[]
  competencies: Competency[]
  expected: Record<string, number>
  done: { criteria?: string; kpis?: string; competencies?: string; forms?: string }
  /** KPI-09 has opened the forms of the end of the round. */
  closingOpen: boolean
  screened?: string
  approved?: string
  filed?: string
  announced?: string[]
  log: LogEntry[]
}

export interface FormState {
  v: number
  round: string
  unit: string
  postLevel: string
  active: Box[]
  status: "open" | "done"
  assigned: string
  rows: Row[]
  comps: CompRow[]
  idp: string
  /** CMP-04 answered "ถูกต้อง": the competency part waits for the end of the round. */
  cmpOk: boolean
  /** KPI-08 answered "ไม่เปลี่ยน": the result of work waits for KPI-09. */
  waitEnd: boolean
  kpiOpened: boolean
  cmpOpened: boolean
  kpiPct: number | null
  cmpPct: number | null
  total: number | null
  level: string | null
  ack: { signed: boolean; comment: string; review: string; witness: string } | null
  confirmNote: string
  returned: { box: string; reason: string } | null
  log: LogEntry[]
}

// ── the round: criteria, its dates (R1), its share (R2), its levels (R4) ─────────────────────────────────────────

/** KPI R1: round 1 runs 1 Oct–31 Mar, round 2 1 Apr–30 Sep, of the fiscal year (Buddhist era) that ends in September. */
export function roundDates(fiscalYear: number, round: 1 | 2): { from: string; to: string } {
  const ce = fiscalYear - 543
  return round === 1 ? { from: `${ce - 1}-10-01`, to: `${ce}-03-31` } : { from: `${ce}-04-01`, to: `${ce}-09-30` }
}

export function checkCriteria(c: PerfCriteriaDto): void {
  // KPI R2: the result of work weighs 70 percent or more; competencies are the second element, so less than 100
  if (!Number.isInteger(c.kpiShare) || c.kpiShare < 70 || c.kpiShare > 95)
    throw refuse("share_rule", `สัดส่วนผลสัมฤทธิ์ของงานต้องไม่ต่ำกว่าร้อยละ 70 และต้องเหลือให้สมรรถนะ (ตั้งไว้ ${c.kpiShare}:${100 - c.kpiShare})`)
  // KPI R4: five levels, best first, พอใช้ starting at 60 or higher
  if (c.levels.length !== 5 || c.levels.some((l, i) => l.name !== PERF_LEVEL_NAMES[i])) throw refuse("levels_rule", "ระดับผลการประเมินต้องมี 5 ระดับ")
  const mins = c.levels.map((l) => l.min)
  for (let i = 0; i < 4; i++)
    if (!(mins[i]! > mins[i + 1]!) || mins[i]! > 100) throw refuse("levels_rule", `คะแนนต่ำสุดของระดับ${c.levels[i]!.name}ต้องสูงกว่าระดับ${c.levels[i + 1]!.name} และไม่เกิน 100`)
  if (mins[3]! < 60) throw refuse("levels_rule", `คะแนนต่ำสุดของระดับพอใช้ต้องไม่ต่ำกว่าร้อยละ 60 (ตั้งไว้ ${mins[3]})`)
  if (c.agreeFrom > c.agreeTo || c.evalFrom > c.evalTo) throw refuse("dates_rule", "วันเริ่มต้องไม่หลังวันสิ้นสุด")
}

export function criteriaOf(input: { kpiShare: number; mins: number[]; agreeFrom: string; agreeTo: string; evalFrom: string; evalTo: string }): PerfCriteriaDto {
  return {
    kpiShare: input.kpiShare,
    levels: PERF_LEVEL_NAMES.map((name, i) => ({ name, min: i < 4 ? input.mins[i]! : 0 })),
    agreeFrom: input.agreeFrom,
    agreeTo: input.agreeTo,
    evalFrom: input.evalFrom,
    evalTo: input.evalTo,
  }
}

export function checkKpis(kpis: Kpi[], units: string[]): void {
  if (!units.length) throw refuse("units_required", "เลือกหน่วยงานที่รับการถ่ายทอดตัวชี้วัดอย่างน้อย 1 หน่วยงาน")
  if (!kpis.length) throw refuse("kpis_required", "บันทึกตัวชี้วัดอย่างน้อย 1 ตัว")
  for (const k of kpis) {
    if (!k.name.trim() || !k.target.trim()) throw refuse("kpi_incomplete", "ตัวชี้วัดทุกตัวต้องมีชื่อและค่าเป้าหมาย")
    if (k.unit && !units.includes(k.unit)) throw refuse("kpi_unit", `ตัวชี้วัด "${k.name}" ถ่ายทอดให้หน่วยงานที่ไม่อยู่ในรอบนี้`)
    if (k.from > k.to) throw refuse("kpi_period", `ช่วงดำเนินการของตัวชี้วัด "${k.name}" เริ่มหลังวันสิ้นสุด`)
  }
}

export function checkCompetencies(competencies: Competency[], scale: string[], expected: Record<string, number>): void {
  if (scale.length !== 5 || scale.some((s) => !s.trim())) throw refuse("scale_required", "ระบุความหมายของมาตรวัดให้ครบทั้ง 5 ระดับ")
  if (competencies.some((c) => !c.name.trim())) throw refuse("competency_incomplete", "สมรรถนะทุกตัวต้องมีชื่อ")
  // CMP R2: a form needs the core competencies the OCSC sets; without any the system makes no form
  if (!competencies.some((c) => c.kind === PERF_COMP_KINDS[0])) throw refuse("core_required", "ต้องมีสมรรถนะหลักอย่างน้อย 1 ตัว ระบบจึงสร้างแบบประเมินได้")
  for (const l of PERF_POST_LEVELS) {
    const e = expected[l]
    if (!e || e < 1 || e > 5) throw refuse("expected_required", `ระบุระดับที่คาดหวังของตำแหน่งระดับ${l} (1–5)`)
  }
}

/** Which set-up step comes next, in the order the lead gave: the round, the indicators, the competencies, the forms. */
export function setupNext(r: RoundState): "kpis" | "competencies" | "forms" | null {
  if (!r.done.kpis) return "kpis"
  if (!r.done.competencies) return "competencies"
  if (!r.done.forms) return "forms"
  return null
}

/** Where a round stands, worked out from it and its forms. KPI R6: no approval before the committee has screened. */
export function roundStage(r: RoundState, forms: FormState[]): PerfRoundStage {
  if (!r.done.forms) return "setup"
  if (r.announced) return "done"
  if (r.filed) return "announce"
  if (r.approved) return "filing"
  if (r.screened) return "approval"
  if (forms.length && forms.every((f) => f.status === "done")) return "screening"
  return "running"
}
export const STAGE_NAMES: Record<PerfRoundStage, string> = {
  setup: "ตั้งค่ารอบ",
  running: "ระหว่างรอบ",
  screening: "รอกลั่นกรอง",
  approval: "รอปลัดกระทรวงเห็นชอบ",
  filing: "รอจัดเก็บและส่งผล",
  announce: "รอประกาศรายชื่อ",
  done: "ปิดรอบแล้ว",
}

export type RoundStep = "kpis" | "competencies" | "forms" | "screen" | "approve" | "file" | "announce"
export const ROUND_STEPS: Record<RoundStep, { boxes: string[]; who: RoleKey; title: string; purpose: string }> = {
  kpis: { boxes: ["KPI-02"], who: "hr", title: "ตั้งตัวชี้วัด", purpose: "บันทึกคลังตัวชี้วัด ค่าเป้าหมาย เกณฑ์ให้คะแนน และกรอบน้ำหนัก แล้วถ่ายทอดลงหน่วยงานที่เข้ารอบ" },
  competencies: { boxes: ["CMP-01", "CMP-02"], who: "hr", title: "ตั้งสมรรถนะ", purpose: "กำหนดมาตรวัด รายการสมรรถนะ และระดับที่คาดหวังของแต่ละระดับตำแหน่ง" },
  forms: { boxes: ["OM01-02", "OM01-07", "KPI-03", "CMP-03"], who: "hr", title: "นำเข้ารายชื่อและสร้างใบประเมิน", purpose: "นำเข้าข้อมูลบุคลากรของหน่วยงานที่เข้ารอบ ตรวจข้อผิดพลาด แล้วสร้างใบประเมินให้ทุกคน" },
  screen: { boxes: ["KPI-17"], who: "board", title: "กลั่นกรองผลการประเมิน", purpose: "ดูการกระจายผลของแต่ละหน่วยงานว่าได้มาตรฐานและเป็นธรรม แล้วเสนอความเห็นต่อปลัดกระทรวง" },
  approve: { boxes: ["KPI-18"], who: "head", title: "พิจารณาเห็นชอบผลการประเมิน", purpose: "ดูผลที่ผ่านการกลั่นกรองแล้ว และให้ความเห็นชอบ" },
  file: { boxes: ["KPI-19", "CMP-10"], who: "hr", title: "จัดเก็บผลและส่งผลไปใช้", purpose: "เก็บผลและหลักฐาน ออกรายงาน ส่งผลไปใช้เลื่อนเงินเดือน และส่งช่องว่างสมรรถนะให้งานพัฒนาบุคลากร" },
  announce: { boxes: ["KPI-20"], who: "div", title: "ประกาศรายชื่อผู้มีผลระดับดีเด่นและดีมาก", purpose: "ระบบจัดทำรายชื่อให้แล้ว ตรวจและประกาศให้ทราบทั่วกัน" },
}

/** The round's own step waiting now, if any (the forms' steps are their own). */
export function roundStep(r: RoundState, forms: FormState[]): RoundStep | null {
  const stage = roundStage(r, forms)
  if (stage === "setup") return setupNext(r)
  return stage === "screening" ? "screen" : stage === "approval" ? "approve" : stage === "filing" ? "file" : stage === "announce" ? "announce" : null
}

// ── the form of one person ─────────────────────────────────────────────────────────────────────────────────────

/** KPI-03 and CMP-03: a form for one person, its competencies at the level their post is expected to show. */
export function newForm(round: string, r: RoundState, person: { unit: string; postLevel: string }, at: string): FormState {
  const expected = r.expected[person.postLevel] ?? 0
  return {
    v: 1,
    round,
    unit: person.unit,
    postLevel: person.postLevel,
    active: ["KPI-04"],
    status: "open",
    assigned: "",
    rows: [],
    comps: r.competencies.map((c) => ({ id: c.id, kind: c.kind, name: c.name, behavior: c.behavior, expected, self: null, selfNote: "", level: null, note: "" })),
    idp: "",
    cmpOk: false,
    waitEnd: false,
    kpiOpened: false,
    cmpOpened: false,
    kpiPct: null,
    cmpPct: null,
    total: null,
    level: null,
    ack: null,
    confirmNote: "",
    returned: null,
    log: [
      { box: "KPI-03", by: "sys", byName: "ระบบ", at, note: "" },
      { box: "CMP-03", by: "sys", byName: "ระบบ", at, note: "" },
    ],
  }
}

/** The sittings waiting on a form now, each with the boxes of it that wait. */
export function waiting(f: FormState): { step: Step; boxes: Box[] }[] {
  const out: { step: Step; boxes: Box[] }[] = []
  for (const [step, s] of Object.entries(SITTINGS) as [Step, (typeof SITTINGS)[Step]][]) {
    const boxes = s.boxes.filter((b) => f.active.includes(b))
    if (boxes.length) out.push({ step, boxes })
  }
  return out
}

/** 0 ข้อตกลง · 1 ระหว่างรอบ · 2 ประเมินสิ้นรอบ · 3 แจ้งผลและรับทราบ · 4 เห็นชอบ · 5 through. */
export function formStage(f: FormState): number {
  if (f.status === "done") return 5
  if (f.active.includes("KPI-16")) return 4
  if (f.active.some((b) => b === "KPI-13" || b === "KPI-14" || b === "KPI-15")) return 3
  if (f.kpiOpened || f.active.some((b) => ["KPI-10", "KPI-11", "CMP-06", "CMP-07", "CMP-08"].includes(b))) return 2
  if (f.active.some((b) => b === "KPI-07" || b === "KPI-08") || f.waitEnd) return 1
  return 0
}

export interface ActInput {
  choice?: string
  note: string
  kpiIds: string[]
  rows: { name: string; target: string; weight: number; progress: string; result: string; evidence: string; score: number; pct?: number | null }[]
  comps: { expected: number; self: number; selfNote: string; level: number; note: string }[]
  idp: string
  comment: string
  review: string
  witness: string
}
const blankInput: ActInput = { note: "", kpiIds: [], rows: [], comps: [], idp: "", comment: "", review: "", witness: "" }
export const inputOf = (p: Partial<ActInput>): ActInput => ({ ...blankInput, ...p })

/**
 * The scores (KPI-12, CMP-09). [mock] The SA leaves the method to สป.กค. (Q1, Q2 of both flows): each indicator scores
 * 1–5 and weighs its weight, so the result of work is Σ score × weight ÷ 5 out of 100; a competency counts the level shown
 * against the level expected, at most full, averaged; the two meet by the round's share; the level is the first whose
 * lowest score the total reaches.
 */
export function scores(f: Pick<FormState, "rows" | "comps">, c: PerfCriteriaDto): { kpiPct: number; cmpPct: number; total: number; level: string } {
  const kpiPct = round2(f.rows.reduce((a, r) => a + (r.score ?? 0) * r.weight, 0) / 5)
  const cmpPct = f.comps.length ? round2((f.comps.reduce((a, r) => a + Math.min((r.level ?? 0) / Math.max(r.expected, 1), 1), 0) / f.comps.length) * 100) : 0
  const total = round2((kpiPct * c.kpiShare + cmpPct * (100 - c.kpiShare)) / 100)
  const level = c.levels.find((l) => total >= l.min)?.name ?? c.levels.at(-1)!.name
  return { kpiPct, cmpPct, total, level }
}
const round2 = (n: number) => Math.round(n * 100) / 100
/** CMP R5: how far a level shown falls short of the level expected. */
export const gapOf = (r: CompRow) => (r.level === null ? null : Math.max(r.expected - r.level, 0))

const log = (f: FormState, box: string, by: RoleKey | "sys", byName: string, at: string, note = "") => f.log.push({ box, by, byName, at, note })
const drop = (f: FormState, ...boxes: Box[]) => (f.active = f.active.filter((b) => !boxes.includes(b)))
const add = (f: FormState, ...boxes: Box[]) => (f.active = [...f.active, ...boxes.filter((b) => !f.active.includes(b))])

/**
 * KPI-09 opens the forms of the end of the round: the result of work of a form that has passed KPI-08, and its
 * competencies once checked at CMP-04 ("ถูกต้อง → รอสิ้นรอบ แล้วไป CMP-06"). A form that gets there later opens then.
 */
export function openEnd(f: FormState, closingOpen: boolean, at: string): FormState {
  if (!closingOpen || f.status === "done") return f
  const g = structuredClone(f)
  if (g.waitEnd && !g.kpiOpened) {
    g.waitEnd = false
    g.kpiOpened = true
    log(g, "KPI-09", "sys", "ระบบ", at)
    add(g, "KPI-10")
  }
  if (g.cmpOk && !g.cmpOpened) {
    g.cmpOpened = true
    add(g, "CMP-06")
  }
  return g
}

/** One sitting of a form, by the role whose it is. Returns the form moved on; throws a `PerfError` on a rule. */
export function actForm(f0: FormState, r: RoundState, step: Step, role: RoleKey, byName: string, at: string, input: ActInput, choices: Kpi[] = []): FormState {
  const s = SITTINGS[step]
  const open = s.boxes.filter((b) => f0.active.includes(b))
  if (f0.status === "done") throw new PerfError("form_done", 422, "ใบประเมินนี้ผ่านทุกขั้นแล้ว")
  if (!open.length) throw new PerfError("not_waiting", 422, "ขั้นนี้ไม่ได้รอดำเนินการอยู่")
  if (s.who !== role) throw new PerfError("not_your_turn", 403, "ขั้นนี้ไม่ใช่ของบทบาทนี้")
  const f = structuredClone(f0)
  const note = input.note.trim()

  switch (step) {
    case "assign": {
      const picked = choices.filter((k) => input.kpiIds.includes(k.id))
      if (!picked.length) throw refuse("kpis_required", "เลือกตัวชี้วัดอย่างน้อย 1 ตัว")
      f.assigned = note
      f.rows = picked.map((k) => ({ kpiId: k.id, name: k.name, target: k.target, weight: k.weight, progress: "", result: "", evidence: "", score: null, pct: null }))
      drop(f, "KPI-04")
      log(f, "KPI-04", role, byName, at, note)
      // "ต้นรอบ: CMP-01 ถึง CMP-05 ทำพร้อมข้อตกลงของ KPI" (the SA's note on the Competency picture): the person checks the
      // competency form in the same sitting as the agreement, so CMP-04 waits with KPI-05
      add(f, "KPI-05")
      if (!f.cmpOk && !f.active.includes("CMP-05")) add(f, "CMP-04")
      break
    }
    case "agree": {
      if (open.includes("KPI-05")) {
        const rows = input.rows.filter((x) => x.name.trim())
        if (!rows.length) throw refuse("kpis_required", "ข้อตกลงต้องมีตัวชี้วัดอย่างน้อย 1 ตัว")
        if (rows.some((x) => !x.target.trim())) throw refuse("target_required", "ระบุค่าเป้าหมายของทุกตัวชี้วัด")
        // KPI R3: the weights of an agreement add up to 100
        const sum = rows.reduce((a, x) => a + x.weight, 0)
        if (sum !== 100) throw refuse("weight_rule", `น้ำหนักรวมของตัวชี้วัดต้องเท่ากับร้อยละ 100 (ตอนนี้ ${sum})`)
        f.rows = rows.map((x) => ({ kpiId: f.rows.find((o) => o.name === x.name.trim())?.kpiId ?? null, name: x.name.trim(), target: x.target.trim(), weight: x.weight, progress: "", result: "", evidence: "", score: null, pct: null }))
        drop(f, "KPI-05")
        log(f, "KPI-05", role, byName, at)
        add(f, "KPI-05-D")
        f.returned = null
      }
      if (open.includes("CMP-04")) {
        const c = input.choice
        if (c !== "ถูกต้อง" && c !== "ไม่ถูกต้อง") throw refuse("choice_required", "เลือกว่าข้อมูลสมรรถนะในแบบถูกต้องหรือไม่")
        if (c === "ไม่ถูกต้อง" && !input.comment.trim()) throw refuse("reason_required", "บอกว่าข้อมูลสมรรถนะส่วนไหนไม่ถูกต้อง")
        drop(f, "CMP-04")
        log(f, "CMP-04", role, byName, at, c === "ถูกต้อง" ? "ถูกต้อง" : `ไม่ถูกต้อง: ${input.comment.trim()}`)
        if (c === "ถูกต้อง") f.cmpOk = true
        else add(f, "CMP-05")
      }
      return openEnd(f, r.closingOpen, at)
    }
    case "approve": {
      if (input.choice === "เห็นชอบ") {
        drop(f, "KPI-05-D")
        log(f, "KPI-05-D", role, byName, at, "เห็นชอบ")
        log(f, "KPI-06", "sys", "ระบบ", at)
        add(f, "KPI-07")
      } else if (input.choice === "ไม่เห็นชอบ") {
        if (!note) throw refuse("reason_required", "บอกเหตุผลที่ไม่เห็นชอบ เพื่อให้ผู้รับการประเมินแก้ไข")
        drop(f, "KPI-05-D")
        log(f, "KPI-05-D", role, byName, at, `ไม่เห็นชอบ: ${note}`)
        f.returned = { box: "KPI-05-D", reason: note }
        add(f, "KPI-05")
      } else throw refuse("choice_required", "เลือกว่าเห็นชอบข้อตกลงหรือไม่")
      break
    }
    case "fixcmp": {
      if (input.comps.length !== f.comps.length || input.comps.some((c) => c.expected < 1 || c.expected > 5)) throw refuse("expected_required", "ระบุระดับที่คาดหวังของทุกสมรรถนะ (1–5)")
      f.comps = f.comps.map((c, i) => ({ ...c, expected: input.comps[i]!.expected }))
      drop(f, "CMP-05")
      log(f, "CMP-05", role, byName, at, note)
      log(f, "CMP-03", "sys", "ระบบ", at, "สร้างแบบประเมินสมรรถนะใหม่")
      add(f, "CMP-04")
      break
    }
    case "progress": {
      if (input.rows.length !== f.rows.length || input.rows.every((x) => !x.progress.trim())) throw refuse("progress_required", "บันทึกความก้าวหน้าอย่างน้อย 1 ตัวชี้วัด")
      f.rows = f.rows.map((x, i) => ({ ...x, progress: input.rows[i]!.progress.trim(), evidence: input.rows[i]!.evidence.trim() || x.evidence, pct: input.rows[i]!.pct ?? x.pct }))
      drop(f, "KPI-07")
      log(f, "KPI-07", role, byName, at)
      add(f, "KPI-08")
      break
    }
    case "follow": {
      if (input.choice !== "เปลี่ยน" && input.choice !== "ไม่เปลี่ยน") throw refuse("choice_required", "เลือกว่างานที่มอบหมายเปลี่ยนหรือไม่")
      drop(f, "KPI-08")
      log(f, "KPI-08", role, byName, at, `${note ? `${note} · ` : ""}งานที่มอบหมาย${input.choice}`)
      if (input.choice === "เปลี่ยน") {
        // "เปลี่ยน → กลับ KPI-05 ปรับข้อตกลงร่วมกันใหม่"
        f.returned = { box: "KPI-08", reason: note || "งานที่มอบหมายเปลี่ยน ปรับข้อตกลงใหม่" }
        add(f, "KPI-05")
      } else f.waitEnd = true
      return openEnd(f, r.closingOpen, at)
    }
    case "report": {
      if (open.includes("KPI-10")) {
        if (input.rows.length !== f.rows.length || input.rows.some((x) => !x.result.trim())) throw refuse("result_required", "กรอกผลงานจริงของทุกตัวชี้วัด")
        f.rows = f.rows.map((x, i) => ({ ...x, result: input.rows[i]!.result.trim(), evidence: input.rows[i]!.evidence.trim() || x.evidence, pct: input.rows[i]!.pct ?? x.pct }))
        drop(f, "KPI-10")
        log(f, "KPI-10", role, byName, at)
        add(f, "KPI-11")
        f.returned = null
      }
      if (open.includes("CMP-06")) {
        if (input.comps.length !== f.comps.length || input.comps.some((c) => c.self < 1 || c.self > 5)) throw refuse("self_required", "ให้ระดับสมรรถนะของตนเองให้ครบทุกตัว (1–5)")
        f.comps = f.comps.map((c, i) => ({ ...c, self: input.comps[i]!.self, selfNote: input.comps[i]!.selfNote.trim() }))
        drop(f, "CMP-06")
        log(f, "CMP-06", role, byName, at)
        add(f, "CMP-07")
      }
      break
    }
    case "evaluate": {
      if (open.includes("KPI-11") && input.choice === "ส่งกลับแก้ไข") {
        // "ส่งกลับแก้ไขได้ถ้าหลักฐานไม่ครบ"
        if (!note) throw refuse("reason_required", "บอกว่าต้องแก้ไขหรือเพิ่มหลักฐานอะไร")
        drop(f, "KPI-11")
        log(f, "KPI-11", role, byName, at, `ส่งกลับแก้ไข: ${note}`)
        f.returned = { box: "KPI-11", reason: note }
        add(f, "KPI-10")
        break
      }
      if (open.includes("KPI-11")) {
        if (input.rows.length !== f.rows.length || input.rows.some((x) => x.score < 1 || x.score > 5)) throw refuse("score_required", "ให้คะแนนทุกตัวชี้วัด (1–5)")
        f.rows = f.rows.map((x, i) => ({ ...x, score: input.rows[i]!.score }))
        drop(f, "KPI-11")
        log(f, "KPI-11", role, byName, at)
      }
      if (open.includes("CMP-07")) {
        if (input.comps.length !== f.comps.length || input.comps.some((c) => c.level < 1 || c.level > 5)) throw refuse("level_required", "ให้ระดับสมรรถนะทุกตัว (1–5)")
        // CMP R3: a level below the one expected is recorded with the behaviour seen
        const short = f.comps.find((c, i) => input.comps[i]!.level < c.expected && !input.comps[i]!.note.trim())
        if (short) throw refuse("behaviour_required", `"${short.name}" ต่ำกว่าระดับที่คาดหวัง บันทึกพฤติกรรมที่พบก่อน`)
        if (!input.idp.trim()) throw refuse("idp_required", "บันทึกแผนพัฒนารายบุคคลที่ตกลงร่วมกัน")
        f.comps = f.comps.map((c, i) => ({ ...c, level: input.comps[i]!.level, note: input.comps[i]!.note.trim() }))
        f.idp = input.idp.trim()
        drop(f, "CMP-07")
        log(f, "CMP-07", role, byName, at)
        log(f, "CMP-08", role, byName, at)
        log(f, "CMP-09", "sys", "ระบบ", at)
      }
      // CMP R4: the summary waits for both parts; KPI-12 adds them up the moment the second is in
      const kpiDone = f.rows.length > 0 && f.rows.every((x) => x.score !== null) && !f.active.includes("KPI-10") && !f.active.includes("KPI-11")
      const cmpDone = f.comps.every((c) => c.level !== null) && !f.active.includes("CMP-07")
      if (kpiDone && cmpDone && f.total === null) {
        Object.assign(f, scores(f, r.criteria))
        log(f, "KPI-12", "sys", "ระบบ", at, `${f.total} คะแนน ระดับ${f.level}`)
        add(f, "KPI-13")
      }
      break
    }
    case "notify": {
      drop(f, "KPI-13")
      log(f, "KPI-13", role, byName, at, note)
      add(f, "KPI-14")
      break
    }
    case "ack": {
      const c = input.choice
      if (c !== "ลงชื่อรับทราบ" && c !== "ไม่ลงชื่อ") throw refuse("choice_required", "เลือกว่าจะลงชื่อรับทราบหรือไม่")
      f.ack = { signed: c === "ลงชื่อรับทราบ", comment: input.comment.trim(), review: input.review.trim(), witness: "" }
      drop(f, "KPI-14")
      log(f, "KPI-14", role, byName, at, [c, input.review.trim() && "ขอให้ทบทวนผล"].filter(Boolean).join(" · "))
      // KPI R5: no automatic acceptance; without a signature a witness signs first
      add(f, c === "ลงชื่อรับทราบ" ? "KPI-16" : "KPI-15")
      break
    }
    case "witness": {
      if (!input.witness.trim()) throw refuse("witness_required", "ระบุชื่อและตำแหน่งของพยาน")
      f.ack = { ...(f.ack ?? { signed: false, comment: "", review: "" }), witness: input.witness.trim() }
      drop(f, "KPI-15")
      log(f, "KPI-15", role, byName, at, input.witness.trim())
      add(f, "KPI-16")
      break
    }
    case "confirm": {
      if (f.ack?.review && !note) throw refuse("reason_required", "ผู้รับการประเมินขอให้ทบทวนผล บันทึกผลการพิจารณาก่อนให้ความเห็นชอบ")
      f.confirmNote = note
      drop(f, "KPI-16")
      log(f, "KPI-16", role, byName, at, note)
      f.status = "done"
      break
    }
  }
  return f
}

/** KPI R7: the names in the announcement of KPI-20, best first. */
export function bestOf<T extends { level: string | null; total: number | null }>(forms: T[]): T[] {
  return forms.filter((f) => f.level === PERF_LEVEL_NAMES[0] || f.level === PERF_LEVEL_NAMES[1]).sort((a, b) => (b.total ?? 0) - (a.total ?? 0))
}
