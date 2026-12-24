// The state of one recruitment case and what completing a box does to it. Pure: no database, no clock.
// "Tokens" are the boxes waiting for someone right now; after B21 there are three at once.
import type { LaneKey } from "@mofhr/contracts"
import { type CaseChannel, type Flow, isExamBox } from "./flow"
import { best, judge } from "./lists"
import { marksOf, ranking, rulesOf } from "./marks"

export interface Candidate {
  no: number
  name: string
  status: string
  score: number | null
  rank: number | null
}
/** A list the search in the OCSC's system found (box A07). What follows `expires` is missing on one stored before 24 Dec 2026. */
export interface EligibleList {
  agency: string
  /** The post it was made for. */
  title: string
  /** People on it not yet appointed. */
  remain: number
  /** The last day it may be used. */
  expires: string
  /** The day it was announced. */
  listed?: string
  /** The degree its exam asked for. */
  degree?: string
  /** What the exam covered and how it was held, where that differs from the post's. */
  course?: string
  /** What does not fit the post, as the search compared them; nothing when all three do. */
  unfit?: ("title" | "degree" | "course")[]
  /** Its owner has not finished checking the degrees of those on it. */
  unchecked?: boolean
}
export interface LogEntry {
  box: string
  by: LaneKey
  at: string
  choice: string | null
  side: string[]
  /** What the person recorded on the step's form. */
  data?: Record<string, string> | null
}
export interface CaseState {
  no: string
  positionNo: string
  status: "open" | "closed"
  outcome: string | null
  tokens: string[]
  lists: EligibleList[]
  listIdx: number | null
  ptr: number | null
  personId: string | null
  openedAt: string
  cands: Candidate[]
  log: LogEntry[]
}

/** What a completed box asks the other modules to do. The service carries these out. */
export type Effect =
  | { type: "appoint"; name: string; at: string }
  | { type: "status"; status: "active" | "left"; ledgerType: string; ledgerText: string; at: string; vacate: boolean }
  /** A04: the post has no budget to hire, so it is closed to recruitment until it has. */
  | { type: "block"; note: string }

// Demo data: fifteen invented names (five times one vacancy, at least fifteen). Nine of them apply.
const FIRST = ["กฤษณะ", "ขวัญใจ", "จิรายุ", "ชุติมา", "ณัฐวุฒิ", "ดารุณี", "ทศพล", "นันทนา", "บุญญฤทธิ์", "ปวีณา", "พงศกร", "มนัสนันท์", "ยศวริศ", "รวิสรา", "ศุภณัฐ"]
const LAST = ["สุขสำราญกิจ", "ธนพิทักษ์วงศ์", "เรืองศรีสกุล", "วัฒนไพศาล", "อุดมทรัพย์เจริญ", "ประเสริฐแก้ว", "ศิริมงคลชัย", "พูนผลอนันต์", "จิตต์สว่าง", "บวรธรรมรัตน์", "เกษมสันติ", "รุ่งโรจน์วณิช", "ทวีศักดิ์ชัย", "ลิ้มสกุลไทย", "หิรัญวัฒนา"]
const APPLY = 9
// [mock] the competitive exam: twelve applicants, their marks of part ข (of 200) and part ค (of 100). Three do not
// reach 60% in one part or the other.
const EXAM_B = [164, 148, 176, 132, 110, 156, 170, 124, 140, 150, 118, 138]
const EXAM_C = [82, 71, 88, 64, 55, 76, 79, 58, 70, 66, 62, 73]
// [mock] a second set, in which nobody reaches 60% of both parts: it is how the route "ไม่ผ่าน → A31" can be walked.
// Three reach 120 in part ข and fall short in part ค; the rest fall short in part ข.
const EXAM_B_LOW = [118, 104, 126, 96, 88, 110, 122, 92, 100, 124, 84, 98]
const EXAM_C_LOW = [62, 55, 58, 51, 47, 57, 54, 49, 56, 52, 50, 55]
/** The two sets as the board's form at box A28 names them. [mock] In the real thing the board types each mark. */
export const MARK_SETS = ["มีผู้ผ่านเกณฑ์ (9 จาก 12 คน)", "ไม่มีผู้ผ่านเกณฑ์"]
const MARKS: { b: number[]; c: number[] }[] = [{ b: EXAM_B, c: EXAM_C }, { b: EXAM_B_LOW, c: EXAM_C_LOW }]
/** Which set of invented marks a case's exam was marked with: what box A28 recorded, the first when it recorded none. */
export function marksSet(k: CaseState): number {
  for (let i = k.log.length - 1; i >= 0; i -= 1) if (k.log[i]!.box === "A28") return k.log[i]!.data?.marks === MARK_SETS[1] ? 1 : 0
  return 0
}
/**
 * [mock] The marks of an applicant's two parts, once the exam was marked (box A28). They are invented, a function of
 * the applicant's number and of the set the case was marked with (`marksSet`), so a candidate's row keeps only their
 * sum (`score`) and the table needs no column for them. Ask it only of a case of the competitive exam. It takes the
 * case, not the set's number: `cands.filter(examPassed)` would hand the row's index in, and so must not compile.
 */
export function partsOf(c: Candidate, k: CaseState): { b: number; c: number } | null {
  const marks = MARKS[marksSet(k)]!
  const b = marks.b[c.no - 1]
  const cc = marks.c[c.no - 1]
  return c.score === null || b === undefined || cc === undefined ? null : { b, c: cc }
}
/** 60% of both parts (the SA's box A29): 120 of 200 and 60 of 100. */
export function examPassed(c: Candidate, k: CaseState): boolean {
  const p = partsOf(c, k)
  return !!p && p.b >= 120 && p.c >= 60
}

/** The channel a case runs through: the competitive exam once it has entered that channel's boxes, else (ก). */
export function channelOf(k: CaseState): CaseChannel {
  return k.tokens.some(isExamBox) || k.log.some((e) => isExamBox(e.box)) ? "exam" : "list"
}

export function newCase(no: string, positionNo: string, openedAt: string, lists: EligibleList[]): CaseState {
  return { no, positionNo, status: "open", outcome: null, tokens: ["A01"], lists, listIdx: null, ptr: null, personId: null, openedAt, cands: [], log: [] }
}

/** The candidate currently being called to report, if the ranked list exists. */
export function current(k: CaseState): Candidate | null {
  return k.ptr === null ? null : (k.cands.find((c) => c.rank === k.ptr! + 1) ?? null)
}
export function hasNext(k: CaseState): boolean {
  return k.cands.some((c) => c.rank === (k.ptr ?? 0) + 2)
}
/**
 * Who was being called when each line of the history was written: the call passes to the next rank at box B11, so the
 * steps of the one before must go on naming that one. Null before there is a ranked list, and for the lines of an
 * earlier list, whose names the case no longer holds.
 */
export function calledAt(k: CaseState): (Candidate | null)[] {
  const drawn = k.log.map((e) => e.box === "A17" || e.box === "A27").lastIndexOf(true)
  let ptr: number | null = null
  return k.log.map((e, i) => {
    const who = ptr === null || i < drawn ? null : (k.cands.find((c) => c.rank === ptr! + 1) ?? null)
    if (e.box === "B06" || e.box === "A30") ptr = 0
    else if (i === drawn) ptr = null
    else if (e.box === "B11" && ptr !== null && !e.choice?.startsWith("ไม่")) ptr += 1
    return who
  })
}

export interface Choice {
  index: number
  label: string
  to: string
  note: string
  inScope: boolean
}
export function choicesOf(flow: Flow, box: string): Choice[] | null {
  const s = flow.byId.get(box)!
  if (s.kind !== "dec") return null
  return s.main.map((m, index) => ({ index, label: m.label || m.to, to: m.to, note: m.note, inScope: flow.byId.has(m.to) }))
}

/** Why a choice cannot be taken right now, or null when it can. `day` is what the age of a list is judged on: the day the case was last worked on, when none is given. */
export function choiceBlocked(flow: Flow, k: CaseState, box: string, index: number, day = k.log.at(-1)?.at ?? k.openedAt): string | null {
  const c = choicesOf(flow, box)?.[index]
  if (!c) return "ไม่มีตัวเลือกนี้"
  if (!c.inScope) return "ช่องทางนี้ไม่ได้ทำต่อในงานสรรหานี้"
  if (box === "B11" && index === 0 && !hasNext(k)) return k.cands.some((x) => x.rank !== null) ? "เรียกครบทุกลำดับแล้ว" : "ไม่มีผู้ผ่านเกณฑ์"
  if (box === "B11" && index === 1 && hasNext(k)) return "ยังมีลำดับถัดไป"
  // a list whose owner refused is not another one, nor is one that fails a point of box A09
  if ((box === "A08" || box === "A15") && index === 0 && !judge(k, day).some((j) => j.usable)) return box === "A08" ? "ไม่มีบัญชีที่ใช้ได้" : "ไม่มีบัญชีอื่นแล้ว"
  // nobody reached the board's pass mark: the drawing leads on only by "หมดสิทธิ" (→ B11 ไม่มี → B35 → A05)
  if ((box === "B10" || box === "B16") && index === 0 && !current(k)) return "ไม่มีผู้ผ่านเกณฑ์"
  // A29 is asked of each applicant; a case answers it once, by whether anyone reached 60% of both parts
  if (box === "A29" && index === 0 && !k.cands.some((c) => examPassed(c, k))) return "ไม่มีผู้ผ่านเกณฑ์"
  if (box === "A29" && index === 1 && k.cands.some((c) => examPassed(c, k))) return "มีผู้ผ่านเกณฑ์"
  return null
}

/** Complete one waiting box, then pass through any start/end connector boxes it leads to. */
export function complete(flow: Flow, k: CaseState, box: string, choice: number | null, at: string, data: Record<string, string> | null = null): Effect[] {
  const effects = step(flow, k, box, choice, at, false, data)
  return effects.concat(settle(flow, k, at))
}

/** Start and end boxes are states, not tasks: nobody is asked to click them. */
export function settle(flow: Flow, k: CaseState, at: string): Effect[] {
  const effects: Effect[] = []
  for (let i = 0; i < 20; i += 1) {
    const box = k.tokens.find((t) => ["start", "end"].includes(flow.byId.get(t)!.kind))
    if (!box) break
    effects.push(...step(flow, k, box, null, at, true))
  }
  return effects
}

function step(flow: Flow, k: CaseState, box: string, choice: number | null, at: string, auto: boolean, data: Record<string, string> | null = null): Effect[] {
  const at0 = k.tokens.indexOf(box)
  if (at0 < 0) throw new Error(`box ${box} is not waiting in case ${k.no}`)
  const s = flow.byId.get(box)!
  const options = choicesOf(flow, box)
  let targets: string[]
  let label: string | null = null
  if (options) {
    if (choice === null || !options[choice]) throw new Error(`box ${box} needs a choice`)
    const blocked = choiceBlocked(flow, k, box, choice, at)
    if (blocked) throw new Error(`choice not allowed at ${box}: ${blocked}`)
    targets = [options[choice]!.to]
    label = options[choice]!.label
  } else {
    targets = s.main.map((m) => m.to).filter((t) => flow.byId.has(t))
  }
  const cur = current(k)
  // compared before this step's own line is in the log, which would count its list as one tried already
  const offered = box === "A09" ? judge(k, at) : []
  k.tokens.splice(at0, 1)
  k.log.push({ box, by: auto ? "auto" : s.lk, at, choice: label, side: s.side.map((x) => x.to), data })
  // B26: the appointee is ordered to leave, which ends every parallel branch.
  if (box === "B26") k.tokens = []
  for (const t of targets) if (!k.tokens.includes(t)) k.tokens.push(t)
  if (!targets.length) k.outcome = box
  if (!k.tokens.length) k.status = "closed"

  const effects: Effect[] = []
  switch (box) {
    case "A04":
      effects.push({ type: "block", note: `ตำแหน่งว่างไม่มีงบประมาณจ้าง (งานสรรหา ${k.no})` })
      break
    case "A09": {
      // the list the person chose, else the one the system would take; a case is never left without one here, since the
      // drawing has no way back from this box
      const take = offered.find((j) => j.list.agency === data?.list) ?? best(offered) ?? offered.find((j) => !j.refused) ?? offered[0]
      k.listIdx = take?.index ?? null
      if (take) k.log.at(-1)!.data = { ...data, list: take.list.agency }
      break
    }
    case "A07":
    case "A15":
      // no list is in use until box A09 chooses one; which one was refused, or used up, stays in the log
      k.listIdx = null
      break
    case "A17":
      k.cands = FIRST.map((f, i) => ({ no: i + 1, name: `${i % 2 ? "นางสาว" : "นาย"}${f} ${LAST[i]}`, status: "ได้รับรายชื่อ", score: null, rank: null }))
      k.ptr = null
      break
    // ── the competitive exam (the boxes the SA marks "Flow เดิม") ──
    case "A06":
      // a case that tried a list first and now turns to the exam: that list's names are not this channel's applicants
      if (targets.includes("A25")) {
        k.cands = []
        k.ptr = null
      }
      break
    case "A27":
      k.cands = EXAM_B.map((_, i) => ({ no: i + 1, name: `${i % 2 ? "นางสาว" : "นาย"}${FIRST[i]} ${LAST[i]}`, status: "สมัครแล้ว", score: null, rank: null }))
      k.ptr = null
      break
    case "A28": {
      // this step's own line is in the log by now, so the set it recorded is the case's
      const marks = MARKS[marksSet(k)]!
      k.cands.forEach((c, i) => {
        c.score = (marks.b[i] ?? 0) + (marks.c[i] ?? 0)
        c.status = "สอบแล้ว"
      })
      break
    }
    case "A29":
      // those who did not reach 60% of both parts are not listed (the SA's end box A31, said of each of them)
      k.cands.forEach((c) => (c.status = choice === 0 && examPassed(c, k) ? "ผ่านเกณฑ์" : "ไม่ผ่านเกณฑ์"))
      break
    case "A30":
      k.cands.filter((c) => c.status === "ผ่านเกณฑ์").sort((a, b) => b.score! - a.score!).forEach((c, i) => {
        c.rank = i + 1
        c.status = "ขึ้นบัญชี"
      })
      k.ptr = 0
      break
    case "B39":
      if (cur) cur.status = "เรียกรายงานตัว"
      break
    case "B40":
      if (choice === 1 && cur) cur.status = "ไม่มารายงานตัว"
      break
    case "B42":
      if (cur) cur.status = "รายงานตัวแล้ว"
      break
    case "B03":
      k.cands.forEach((c, i) => (c.status = i < APPLY ? "สมัครแล้ว" : "ไม่สมัคร"))
      break
    case "B05": {
      // this step's own line is in the log by now, so the marks it recorded are the case's
      const { pass } = rulesOf(k)
      for (const [no, marks] of marksOf(k)) {
        const c = k.cands.find((x) => x.no === no)!
        c.score = marks.reduce((a, n) => a + n, 0)
        c.status = c.score >= pass ? "ผ่านเกณฑ์" : "ไม่ผ่านเกณฑ์"
      }
      break
    }
    case "B06":
      ranking(k.cands).forEach((c, i) => {
        c.rank = i + 1
        c.status = "ขึ้นบัญชี"
      })
      k.ptr = 0
      break
    case "B10":
    case "B13":
    case "B16":
      if (choice === 1 && cur) cur.status = "หมดสิทธิ"
      break
    case "B11":
      if (choice === 0) k.ptr = (k.ptr ?? 0) + 1
      break
    case "B12":
      if (cur) cur.status = "เรียกรายงานตัว"
      break
    case "B14":
      if (cur) cur.status = "รายงานตัวแล้ว"
      break
    case "B21":
      if (cur) {
        cur.status = "บรรจุแล้ว"
        effects.push({ type: "appoint", name: cur.name, at })
      }
      break
    case "B31":
      effects.push({ type: "status", status: "active", ledgerType: "พ้นทดลองงาน", ledgerText: "มีคำสั่งให้รับราชการต่อไป", at, vacate: false })
      break
    case "B26":
      effects.push({ type: "status", status: "left", ledgerType: "ออกจากราชการ", ledgerText: "สั่งให้ออกตาม ม.67 (ไม่ผ่านการตรวจสอบคุณสมบัติ)", at, vacate: true })
      break
    case "B33":
      effects.push({ type: "status", status: "left", ledgerType: "ออกจากราชการ", ledgerText: "สั่งให้ออก (ไม่ผ่านทดลองปฏิบัติหน้าที่ราชการ)", at, vacate: true })
      break
  }
  return effects
}

/**
 * Stages 1 and 2 of a case of channel (ก), passed by the system: the SA team asked on 22 Dec 2569 that a case
 * started from the channel's own page begin at stage 3 ("ให้ตัดขั้นตอนที่ 1,2 Bypass ขั้นตอนนี้"), the presenter telling
 * what these boxes do, and that the budget check answer "มี" by itself. Each box is recorded in the lane that owns it,
 * with its form's sample values, so the history and the papers of later steps read as a case that went through them.
 */
export const LIST_SKIP: { box: string; choice?: RegExp }[] = [{ box: "A02" }, { box: "A03", choice: /^มี$/ }, { box: "A05" }, { box: "A06", choice: /^\(ก\)/ }]
export function skipToList(flow: Flow, k: CaseState, at: string, dataOf: (box: string) => Record<string, string> | null): Effect[] {
  const effects: Effect[] = []
  for (const { box, choice } of LIST_SKIP) {
    if (!k.tokens.includes(box)) throw new Error(`box ${box} is not waiting in case ${k.no}`)
    const index = choice ? (choicesOf(flow, box) ?? []).findIndex((c) => choice.test(c.label)) : null
    if (index !== null && index < 0) throw new Error(`box ${box} has no choice ${choice}`)
    effects.push(...complete(flow, k, box, index, at, dataOf(box)))
  }
  return effects
}

/** Presenter's shortcut: complete the first waiting box along the first choice that is allowed. */
export function autoStep(flow: Flow, k: CaseState, at: string): { box: string; effects: Effect[] } | null {
  const box = k.tokens[0]
  if (!box) return null
  let choice: number | null = null
  const options = choicesOf(flow, box)
  if (options) {
    choice = options.findIndex((_, i) => !choiceBlocked(flow, k, box, i, at))
    if (choice < 0) return null
  }
  return { box, effects: complete(flow, k, box, choice, at) }
}
