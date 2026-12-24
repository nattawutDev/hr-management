// How a development plan (IDP) is made at box A10 of M4A, and what the system works out for it. The spec draws twelve
// boxes to type; since 24 Dec 2026 the person picks one competency or two, those they are short of first and already
// ticked, and a course for each, and the rest is written from that (`planValues` of contracts). The form still sends the
// spec's own fields under their own names, so a request that types them is taken as it always was. Pure: the day is
// passed in. [mock] The runs of a course and what it costs: no catalogue of courses has reached us (`perf/courses.ts`).
import { PLAN, PLAN_MOST, PLAN_WAYS, type PlanCourseDto, type PlanPickDto, type WorkFieldDto, courseName, periodOf, planCost, planLine, planParts, planValues } from "@mofhr/contracts"
import { addDays, daysBetween, thDate, thDates, toDate, iso } from "../../../shared/dates"
import { fiscalOf, hash, isWorkday } from "../boards/board.data"
import { type LogEntry, WorkError } from "../engine"
import { coursesFor, isCourse } from "../perf/courses"
import { DEFAULT_COMPETENCIES, DEFAULT_EXPECTED, DEFAULT_SCALE } from "../perf/perf.seed"

/** What the evaluation says of one person: the levels of their newest form, or only what their post asks where they have none. */
export interface PlanBase {
  round: string | null
  /** The meaning of levels 1–5. */
  scale: string[]
  skills: { name: string; behavior: string; level: number | null; target: number }[]
  /** The level after the person's, and what it is expected to show of every competency. */
  ahead?: { level: string; expected: number }
}

/** The fiscal year a plan made on a day belongs to. On its last day no day is left to plan, so it is the next one's. */
export function planYear(day: string): { from: string; to: string; year: number } {
  const { start, year } = fiscalOf(addDays(day, 1))
  return { from: start, to: `${year - 543}-09-30`, year }
}

/** The working days of the month a day falls in. */
function workdaysOf(month: string): string[] {
  const out: string[] = []
  for (let d = `${month}-01`; d.startsWith(month); d = addDays(d, 1)) if (isWorkday(d)) out.push(d)
  return out
}
const monthAfter = (month: string): string => {
  const d = toDate(`${month}-01`)
  d.setUTCMonth(d.getUTCMonth() + 1)
  return iso(d).slice(0, 7)
}

/**
 * [mock] The runs of a course still to begin this fiscal year, at most three: a class once a month on working days of
 * one week (six hours a day), anything else over a whole month. The first is two weeks off or more, time for the plan
 * and the order to attend to be approved (A11–A19), unless the year has no other left.
 */
export function runsOf(c: { title: string; way: string; hours: number }, day: string): { from: string; to: string }[] {
  const y = planYear(day)
  const all: { from: string; to: string }[] = []
  for (let m = (day < y.from ? y.from : day).slice(0, 7); m <= y.to.slice(0, 7); m = monthAfter(m)) {
    const days = workdaysOf(m)
    if (c.way !== "ห้องเรียน") {
      all.push({ from: days[0]!, to: days.at(-1)! })
      // the year's last month has begun: what is left of it, when that is a week or more
      const left = days.filter((d) => d > day)
      if (m === y.to.slice(0, 7) && left.length >= 5 && left.length < days.length) all.push({ from: left[0]!, to: left.at(-1)! })
      continue
    }
    const n = Math.max(1, Math.ceil(c.hours / 6))
    const starts = days.filter((d, i) => days[i + n - 1] && daysBetween(d, days[i + n - 1]!) === n - 1)
    const from = starts[hash(`${c.title}|${m}`) % starts.length]!
    all.push({ from, to: addDays(from, n - 1) })
  }
  const ahead = all.filter((r) => r.from > day)
  const inTime = ahead.filter((r) => daysBetween(day, r.from) >= 14)
  return (inTime.length ? inTime : ahead).slice(0, 3)
}

/** The courses a plan may take up for a competency: those the skill gap recommends, with a run still to begin. */
function coursesOf(skill: string, day: string): PlanCourseDto[] {
  return coursesFor(skill)
    .map((c) => ({ title: c.title, by: c.provider, way: c.mode, hours: c.hours, cost: c.mode === "ห้องเรียน" ? c.hours * 300 : 0, runs: runsOf({ title: c.title, way: c.mode, hours: c.hours }, day) }))
    .filter((c) => c.runs.length)
}

/**
 * What a person's plan is chosen from: what they are short of first, the widest gap on top, and ticked. With nothing
 * short, what the level after theirs asks more of is ticked: "ก้าวต่อไป" on their profile lists the same ones and
 * leads here.
 */
export function planOptions(base: PlanBase, day: string): PlanPickDto {
  const y = planYear(day)
  type Skill = PlanBase["skills"][number]
  const gap = (s: Skill) => (s.level === null ? 0 : Math.max(0, s.target - s.level))
  const later = (s: Skill) => (s.level === null || gap(s) ? 0 : Math.max(0, (base.ahead?.expected ?? 0) - s.level))
  const skills = base.skills.toSorted((a, b) => gap(b) - gap(a) || later(b) - later(a))
  const short = skills.filter(gap)
  return {
    round: base.round,
    skills: skills.map((s) => {
      const next = later(s) ? base.ahead!.expected : undefined
      const aim = s.level === null || gap(s) ? s.target : (next ?? Math.min(5, s.level + 1))
      const at = base.scale[aim - 1]
      return { name: s.name, shows: [s.behavior, at ? `ในระดับที่${at}` : ""].filter(Boolean).join(" "), level: s.level, target: s.target, aim, ...(next ? { next } : {}), courses: coursesOf(s.name, day) }
    }),
    picked: (short.length ? short : skills.filter(later)).slice(0, PLAN_MOST).map((s) => s.name),
    ...(skills.some(later) ? { ahead: base.ahead!.level } : {}),
    from: addDays(day, 1),
    to: y.to,
    fiscalYear: y.year,
  }
}

const WAYS = Object.keys(PLAN_WAYS)
const WAY_FIELDS = Object.values(PLAN_WAYS)
const ask = (key: string, kind: WorkFieldDto["kind"], rest: Partial<WorkFieldDto> = {}): WorkFieldDto => ({ key, label: planName(key) ?? key, hint: "", kind, options: [], value: "", ...rest })

/** What a step is for, where one screen of the spec words two of them at once (A14 and A18, A28 and A30) or none does (A32). */
const NOTES: Record<string, string> = {
  A14: "พิจารณาแผนพัฒนาประจำปีและกรอบงบประมาณที่ สบค. เสนอ",
  A18: "อนุมัติให้ไปฝึกอบรมหรือดูงาน ตามคำขอที่ สบค. ตรวจผ่านแล้ว",
  A28: "ตรวจหลักสูตร สถาบัน วันที่ ชั่วโมง เลขที่คำสั่ง และวุฒิบัตร ก่อนให้เจ้าของประวัติยืนยัน",
  A30: "เจ้าของประวัติยืนยันแล้ว รับรองลงทะเบียนประวัติและส่งต่อไปยังระบบของสำนักงาน ก.พ.",
  A32: "ประเมินสมรรถนะที่พัฒนาไปแล้วอีกครั้งเมื่อถึงรอบ ระดับที่ได้ใช้จัดทำแผนรอบต่อไป",
}

/**
 * The form of a step, filled with what was recorded: the plan itself (A10), each question under the spec's own name. The
 * five ways of the spec's screen are one choice, and the way chosen fills its own field. No fields, or nothing at all,
 * where the step keeps the engine's form.
 */
export function planStep(box: string, values: Record<string, string>, log: LogEntry[]): { purpose: string; fields?: WorkFieldDto[] } | undefined {
  if (box !== "A10") return NOTES[box] ? { purpose: NOTES[box] } : undefined
  const fields = [
    ask(PLAN.skill, "text", { required: true }),
    ask(PLAN.way, "select", { options: WAYS, value: WAYS[0]! }),
    ask(PLAN.course, "text", { required: true }),
    ask(PLAN.by, "text"),
    ask(PLAN.hours, "number"),
    ask(PLAN.span, "period", { required: true }),
    ask(PLAN.cost, "number", { label: "ค่าใช้จ่าย (บาท)" }),
    ask(PLAN.goal, "long", { required: true }),
    ask(PLAN.result, "long", { required: true }),
    ask(PLAN.doing, "long", { required: true }),
    // written by the system from the way and the course; here so that a form opened again reads them back
    ...WAY_FIELDS.filter((k) => values[k]).map((k) => ask(k, "auto")),
  ]
  return { purpose: whyHere(log), fields: fields.map((f) => (values[f.key] ? { ...f, value: f.key === PLAN.cost ? String(planCost(values[PLAN.cost])) : values[f.key]! } : f)) }
}
/** Why the plan is in its owner's hands: for the first time, sent back by the superior (A12), or after a result short of the mark (A26). */
function whyHere(log: LogEntry[]): string {
  const from = log.findLast((e) => ["A10", "A12", "A26"].includes(e.box))?.box
  if (from === "A12") {
    const said = log.findLast((e) => e.box === "A11")?.note
    return `ผู้บังคับบัญชาส่งแผนกลับให้ปรับ${said ? `: ${said}` : ""}`
  }
  if (from === "A26") return "ผลการพัฒนายังไม่ผ่านเกณฑ์ ปรับแผนแล้วส่งผู้บังคับบัญชาอีกครั้ง"
  if (log.some((e) => e.box === "A01" && e.by === "hr" && e.values?.[PLAN.skill])) return "สบค. เลือกไว้ให้แล้ว ตรวจและแก้ไขได้ก่อนส่งผู้บังคับบัญชา"
  return "เลือกเรื่องที่จะพัฒนาและหลักสูตร ระบบเขียนแผนให้ ตรวจแล้วส่งผู้บังคับบัญชา"
}

/** The sums the request to attend asks for (A16), in baht. */
const COSTS = ["ค่าลงทะเบียน", "ค่าเดินทาง", "ประมาณการค่าใช้จ่าย"]

/** What a later step opens with, known from the plan: the request to attend (A16) asks for the plan and its cost. */
export function planAhead(box: string, values: Record<string, string>): Record<string, string> {
  const d = periodOf(values[PLAN.span])
  if (box !== "A16" || !values[PLAN.course]) return {}
  const cost = planCost(values[PLAN.cost]).toLocaleString("en-US")
  return { "แผน IDP": `หลักสูตร${values[PLAN.course]}${d ? ` ${thDates(d.from, d.to)}` : ""}`, ค่าลงทะเบียน: cost, ประมาณการค่าใช้จ่าย: cost }
}

/** What a plan made anew leaves behind of the one before it: every value of A10, and what A16 took from it. */
export const planClear = (values: Record<string, string>): Record<string, string> => Object.fromEntries(Object.entries(values).filter(([k]) => !KEYS.includes(k) && !["แผน IDP", ...COSTS].includes(k)))

const KEYS: string[] = [PLAN.skill, PLAN.way, ...WAY_FIELDS, PLAN.course, PLAN.by, PLAN.hours, PLAN.span, PLAN.cost, PLAN.goal, PLAN.result, PLAN.doing]

/** What box A10 records: the plan as it was sent, held to its rules, with the way's own field written where it was left out. */
export function planInput(sent: Record<string, string>, day: string): Record<string, string> {
  // a browser sends a line break as CR LF; the lines of a plan are read back by LF
  const values = Object.fromEntries(KEYS.flatMap((k) => (sent[k]?.trim() ? [[k, sent[k].replace(/\r\n?/g, "\n").trim()]] : [])))
  const parts = planParts(values)
  if (!parts.length) throw new WorkError("plan_empty", "เลือกเรื่องที่จะพัฒนาอย่างน้อย 1 เรื่อง")
  if (parts.length > PLAN_MOST) throw new WorkError("plan_many", `แผนหนึ่งฉบับเลือกเรื่องที่จะพัฒนาได้ไม่เกิน ${PLAN_MOST} เรื่อง`)
  // days typed as days are held to the year; words ("ไตรมาส 2") are taken as they come
  const d = periodOf(values[PLAN.span])
  if (d) {
    const y = planYear(day)
    if (![d.from, d.to].every((x) => iso(toDate(x)) === x)) throw new WorkError("plan_days", "ระยะเวลาของแผนไม่ใช่วันที่มีจริง")
    if (d.to < d.from) throw new WorkError("plan_days", "วันสิ้นสุดของแผนต้องไม่มาก่อนวันเริ่ม")
    if (d.from < fiscalOf(day).start || d.to > y.to) throw new WorkError("plan_days", `ระยะเวลาของแผนต้องอยู่ในปีงบประมาณ ${y.year} ถึงวันที่ ${thDate(y.to)}`)
    if (d.from <= day && parts.some((p) => isCourse(p.course))) throw new WorkError("course_begun", "หลักสูตรที่เลือกเริ่มไปแล้ว เลือกช่วงวันใหม่")
    values[PLAN.span] = `${d.from}/${d.to}`
  }
  if (/^\d+(\.\d+)?$/.test(values[PLAN.cost] ?? "")) values[PLAN.cost] = planCost(values[PLAN.cost]) ? `${planCost(values[PLAN.cost]).toLocaleString("en-US")} บาท` : "ไม่มีค่าใช้จ่าย"
  const own = PLAN_WAYS[parts[0]!.way]
  if (own && !values[own] && parts.length === 1 && parts[0]!.course) values[own] = planLine(parts[0]!)
  if (values[PLAN.course]) values[PLAN.course] = courseName(values[PLAN.course]!)
  return values
}

/**
 * A20 by the way the plan chose, the first where it has two. Reading is learning by oneself, which box A22 takes; work
 * done as training has no channel of its own in the flow and goes with what is learnt outside a class (asked of the SA).
 */
const CHANNEL: Record<string, string> = { ห้องเรียน: "Classroom", ออนไลน์: "E-Learning", อ่านหนังสือ: "E-Learning", เรียนรู้จากการปฏิบัติงาน: "Off-the-Job", ศึกษาดูงานหรือประชุมวิชาการ: "Off-the-Job" }
export function planChecks(values: Record<string, string>): Record<string, string> {
  const at = CHANNEL[planParts(values)[0]?.way ?? ""]
  return at ? { A20: at } : {}
}

/** What a value is called on screen: the ways by the names the form gives them, the rest where the spec's word is short of clear. */
const NAMES: Record<string, string> = {
  ...Object.fromEntries(Object.entries(PLAN_WAYS).map(([name, key]) => [key, name])),
  [PLAN.skill]: "สมรรถนะที่จะพัฒนา",
  [PLAN.course]: "หลักสูตรหรือกิจกรรม",
  [PLAN.by]: "สถาบันหรือผู้จัด",
  [PLAN.hours]: "จำนวนชั่วโมง",
  [PLAN.result]: "ผลที่คาดว่าจะได้รับ",
  [PLAN.doing]: "กิจกรรมที่จะทำ",
}
export function planName(key: string): string | undefined {
  return NAMES[key]
}

/**
 * A plan's values as a review and the history read them: in the form's order, the days in words, and nothing twice. The
 * way's own field already names the course, who gives it, its hours and its days, so those stand on their own only
 * where they say something else, as in a plan typed field by field.
 */
export function planShown(values: Record<string, string>): [string, string][] {
  const parts = planParts(values)
  const again = planValues(parts)
  const lines = WAY_FIELDS.some((k) => values[k])
  // one course alone runs the days of the plan
  const days = parts.length === 1 && `${parts[0]!.from}/${parts[0]!.to}` === values[PLAN.span] ? ` · ${values[PLAN.span]}` : ""
  // the request to attend (A16) names the plan again, which beside the plan itself says nothing new
  const same: Record<string, string | undefined> = { ...planAhead("A16", values), ...Object.fromEntries([PLAN.way, PLAN.course, PLAN.by, PLAN.hours].map((k) => [k, again[k]])) }
  const twice = (k: string, v: string) => lines && !COSTS.includes(k) && same[k] === v
  const order = (k: string) => (KEYS.includes(k) ? KEYS.indexOf(k) : KEYS.length)
  const read = (k: string, v: string): string => {
    if (WAY_FIELDS.includes(k)) return v.replace(days, "").replace(/(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})/g, (_, a: string, b: string) => thDates(a, b))
    if (COSTS.includes(k) && /^\d[\d,.]*$/.test(v)) return planCost(v) ? `${planCost(v).toLocaleString("en-US")} บาท` : "ไม่มี"
    return v
  }
  return Object.entries(values)
    .filter(([k, v]) => !twice(k, v))
    .toSorted(([a], [b]) => order(a) - order(b))
    .map(([k, v]) => [k, read(k, v)])
}

/**
 * [mock] The plan of a seeded piece of work, as its owner would have chosen it: whoever weighs it, and the papers after
 * it, read a course and its days, not an empty step. `level` is the evaluator's where the seed gives one.
 */
export function planSample(p: { postLevel: string; level: number | null }, day: string): Record<string, string> {
  const of = DEFAULT_COMPETENCIES.at(-1)!
  const plan = planOptions({ round: null, scale: DEFAULT_SCALE, skills: [{ name: of.name, behavior: of.behavior, level: p.level, target: DEFAULT_EXPECTED[p.postLevel] ?? 2 }] }, day)
  const skill = plan.skills[0]!
  const c = skill.courses[0]
  const run = c?.runs[0]
  return c && run ? planInput(planValues([{ skill: skill.name, of: skill, course: c.title, by: c.by, way: c.way, hours: c.hours, cost: c.cost, ...run }]), day) : {}
}
