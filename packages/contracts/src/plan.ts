/**
 * A development plan (IDP, box A10 of M4A) made by choosing. The meetings of 21 and 22 Dec 2026 asked for it: what a
 * person is short of is known from the evaluation and a course comes from a list, so the goal, the result, the days and
 * the rest follow from the two and need not be typed. What is written here is the form's (the person reads it, changes
 * it and sends it) and the API's (which holds the names to the flow's own fields, `work/develop/develop.spec.ts`).
 */

/** The names a plan's values are kept under: the fields of box A10, then those of A28 that the course answers. */
export const PLAN = {
  skill: "สมรรถนะ",
  way: "รูปแบบการพัฒนา",
  span: "ระยะเวลา",
  cost: "ค่าใช้จ่าย",
  goal: "เป้าหมาย",
  result: "ผลลัพธ์",
  doing: "กิจกรรม",
  course: "หลักสูตร",
  by: "สถาบัน",
  hours: "ชั่วโมง",
} as const

/** The ways of developing a person as a screen names them, each with the field of A10 that says what is done that way. */
export const PLAN_WAYS: Record<string, string> = {
  ห้องเรียน: "Classroom",
  ออนไลน์: "E-Learning",
  เรียนรู้จากการปฏิบัติงาน: "OJT",
  อ่านหนังสือ: "การอ่านหนังสือ",
  ศึกษาดูงานหรือประชุมวิชาการ: "Off-the-Job Activities",
}

/** Box A10: one competency or two. */
export const PLAN_MOST = 2

/** A course a plan may take up, with the runs still to begin: real days inside the fiscal year. */
export interface PlanCourseDto {
  title: string
  by: string
  /** One of `PLAN_WAYS`. */
  way: string
  hours: number
  /** In baht; 0 when it costs nothing. */
  cost: number
  runs: { from: string; to: string }[]
}
export interface PlanSkillDto {
  name: string
  /** What the competency looks like at the level aimed at, in the evaluation library's own words. */
  shows: string
  /** The evaluator's level (S3); null while no form of the person has every competency levelled. */
  level: number | null
  /** The level the post needs; 0 when the evaluation names none for it. */
  target: number
  /** The level the plan works towards: the post's where the person is short of it, else the next post's, else the next one up; 0 when unknown. */
  aim: number
  /** What the post one level up asks, only where the person has what theirs asks and is short of that. */
  next?: number
  courses: PlanCourseDto[]
}
/** What a plan is chosen from: every competency of the evaluation, the widest gap first. */
export interface PlanPickDto {
  /** The round the levels were given in; null when there is none yet. */
  round: string | null
  skills: PlanSkillDto[]
  /** The names ticked as the form opens: what the person is short of, else what the next level asks more of; `PLAN_MOST` at the most. */
  picked: string[]
  /** The level after theirs, where it asks more than they have. Their profile says the same under "ก้าวต่อไป". */
  ahead?: string
  /** The days a plan made today may run between: tomorrow and the last day of the fiscal year. */
  from: string
  to: string
  fiscalYear: number
}

/** One subject of a plan and what is done about it. `of` is its place in the evaluation; a subject typed in has none. */
export interface PlanPart {
  skill: string
  of?: PlanSkillDto
  course: string
  by: string
  way: string
  hours: number
  from: string
  to: string
  cost: number
}
/** What the person wrote in place of the system's words. */
export type PlanOwn = Partial<Record<"goal" | "result" | "doing" | "cost", string>>

const SEP = " · "
const DAYS = /^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))]
/** The separator of a line may not stand inside what a person types. */
const bare = (s: string) => s.replace(/\s*·\s*/g, " ").trim()
/** A course by its name alone: the papers and the request to attend say it as "หลักสูตร" and the name. */
export const courseName = (title: string): string => title.replace(/^หลักสูตร(?=\S)/, "")
const each = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : xs.map((x, i) => `${i + 1}. ${x}`).join("\n"))

function goalOf(p: PlanPart): string {
  const s = p.of
  const name = s ? `สมรรถนะ “${s.name}”` : `เรื่อง “${bare(p.skill)}”`
  // a subject typed in, or a post the evaluation asks no level of
  if (!s?.aim) return `พัฒนา${name} ให้นำไปใช้กับงานที่รับผิดชอบได้`
  if (s.level === null) return `พัฒนา${name} ให้ถึงระดับ ${s.aim} ตามที่ตำแหน่งต้องมี`
  if (s.level < s.target) return `ยกระดับ${name} จากระดับ ${s.level} เป็นระดับ ${s.aim} ตามที่ตำแหน่งต้องมี`
  if (s.next) return `ยกระดับ${name} จากระดับ ${s.level} เป็นระดับ ${s.aim} เพื่อเตรียมเลื่อนระดับ`
  return s.aim > s.level ? `พัฒนา${name} ต่อยอดจากระดับ ${s.level} เป็นระดับ ${s.aim}` : `รักษา${name} ไว้ที่ระดับ ${s.level} และถ่ายทอดให้ผู้ร่วมงาน`
}
/** What a way asks of the person, and what shows that it was done (A24: a test after a course, a report after the rest). */
const DOING: Record<string, { act: string; proof: string }> = {
  ห้องเรียน: { act: "เข้าอบรมให้ครบทุกวัน", proof: "ทำแบบทดสอบหลังเรียน" },
  ออนไลน์: { act: "เรียนออนไลน์ให้ครบทุกบท", proof: "ทำแบบทดสอบหลังเรียน" },
  เรียนรู้จากการปฏิบัติงาน: { act: "ฝึกในงานจริงกับผู้สอนงาน", proof: "สรุปสิ่งที่ได้เรียนรู้" },
  อ่านหนังสือ: { act: "อ่านหนังสือให้จบเล่ม", proof: "สรุปสิ่งที่ได้เรียนรู้" },
  ศึกษาดูงานหรือประชุมวิชาการ: { act: "เข้าร่วมให้ครบกำหนด", proof: "สรุปสิ่งที่ได้เรียนรู้" },
}

/** The goal, the expected result and the activities of a plan, written from what was chosen. */
export function planText(parts: PlanPart[]): { goal: string; result: string; doing: string } {
  if (!parts.length) return { goal: "", result: "", doing: "" }
  const ways = uniq(parts.map((p) => p.way)).flatMap((w) => DOING[w] ?? [])
  return {
    goal: each(parts.map(goalOf)),
    result: each(uniq(parts.map((p) => p.of?.shows || "นำความรู้ไปใช้กับงานที่รับผิดชอบได้จริง"))),
    // A25: the superior follows it up three to six months after
    doing: [...uniq([...ways.map((w) => w.act), ...ways.map((w) => w.proof)]), "แล้วนำไปใช้กับงานที่รับผิดชอบ โดยผู้บังคับบัญชาติดตามผลหลังจบ 3–6 เดือน"].join(" "),
  }
}

/** "การคิดเชิงวิเคราะห์ · สำนักงาน ก.พ. · 12 ชั่วโมง · 2027-01-18/2027-01-19": one course as its way's own field keeps it. */
export const planLine = (p: Pick<PlanPart, "course" | "by" | "hours" | "from" | "to">): string =>
  [bare(p.course), bare(p.by), p.hours ? `${p.hours} ชั่วโมง` : "", p.from && p.to ? `${p.from}/${p.to}` : ""].filter(Boolean).join(SEP)

function readLine(line: string): Pick<PlanPart, "course" | "by" | "hours" | "from" | "to"> {
  const bits = line.split(SEP)
  const days = DAYS.exec(bits.at(-1) ?? "")
  if (days) bits.pop()
  const hours = /^([\d.]+) ชั่วโมง$/.exec(bits.at(-1) ?? "")
  if (hours) bits.pop()
  const by = bits.length > 1 ? bits.pop()! : ""
  return { course: bits.join(" "), by, hours: Number(hours?.[1] ?? 0), from: days?.[1] ?? "", to: days?.[2] ?? "" }
}

/** Every value of box A10 from what was chosen, under the flow's own names, with what the later steps read of the course. */
export function planValues(parts: PlanPart[], own: PlanOwn = {}): Record<string, string> {
  const text = planText(parts)
  const lines: Record<string, string> = {}
  for (const p of parts) {
    const key = PLAN_WAYS[p.way]
    if (key) lines[key] = lines[key] ? `${lines[key]}\n${planLine(p)}` : planLine(p)
  }
  // from the first day of the first course to the last day of the last
  const from = parts.map((p) => p.from).filter(Boolean).sort()[0]
  const to = parts.map((p) => p.to).filter(Boolean).sort().at(-1)
  return {
    [PLAN.skill]: parts.map((p) => bare(p.skill)).join(SEP),
    [PLAN.way]: uniq(parts.map((p) => p.way)).join(SEP),
    ...lines,
    [PLAN.course]: uniq(parts.map((p) => courseName(bare(p.course)))).join(" และหลักสูตร"),
    [PLAN.by]: uniq(parts.map((p) => bare(p.by))).join(" และ "),
    [PLAN.hours]: String(parts.reduce((n, p) => n + p.hours, 0) || ""),
    [PLAN.span]: from && to ? `${from}/${to}` : "",
    [PLAN.cost]: own.cost ?? String(parts.reduce((n, p) => n + p.cost, 0)),
    [PLAN.goal]: own.goal ?? text.goal,
    [PLAN.result]: own.result ?? text.result,
    [PLAN.doing]: own.doing ?? text.doing,
  }
}

/** The sum a recorded cost says: "3,600 บาท", "3600" or "ไม่มีค่าใช้จ่าย". */
export const planCost = (value: string | undefined): number => Number(/\d[\d,.]*/.exec(value ?? "")?.[0].replace(/,/g, "") ?? 0)

/** The parts of a plan read back from its values, for a form opened again; a plan typed field by field is one part. */
export function planParts(values: Record<string, string>, plan?: Pick<PlanPickDto, "skills">): PlanPart[] {
  const skills = (values[PLAN.skill] ?? "").split(SEP).filter(Boolean)
  const ways = (values[PLAN.way] ?? "").split(SEP).filter(Boolean)
  const lines = Object.fromEntries(Object.values(PLAN_WAYS).map((k) => [k, (values[k] ?? "").split("\n").filter(Boolean)]))
  const days = DAYS.exec(values[PLAN.span] ?? "")
  return skills.map((skill, i) => {
    const way = ways[i] ?? ways.at(-1) ?? ""
    const line = lines[PLAN_WAYS[way] ?? ""]?.shift()
    const one = skills.length === 1 ? { course: values[PLAN.course] ?? "", by: values[PLAN.by] ?? "", hours: Number(values[PLAN.hours]) || 0, from: days?.[1] ?? "", to: days?.[2] ?? "" } : readLine("")
    const read = line ? readLine(line) : one
    const of = plan?.skills.find((s) => s.name === skill)
    const course = of?.courses.find((c) => c.title === read.course)
    return { skill, ...(of ? { of } : {}), way, ...read, cost: course?.cost ?? (skills.length === 1 ? planCost(values[PLAN.cost]) : 0) }
  })
}
