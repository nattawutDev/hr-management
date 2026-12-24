// Marking the applicants of channel (ก). The board records at box A22 by which criteria, how much each one weighs and
// the total that passes; at box B05 every applicant is marked by those, and box B06 ranks who passed by the total. The
// review of 16 Dec 2569 found no place to give a mark, and what A22 recorded used by nothing. ว 27/2566 ข้อ 3.2 leaves the
// method, the criteria and the pass mark to the board: the 60% of the earlier rule is only what the form opens with.
//
// Everything lives in the case's log, as the exam's marks do: at A22 `criteria` ("ความรู้…:40|ทักษะ…:30|…") and `pass`,
// at B05 one `m<number>` for each applicant ("35,27,26", in the order of the criteria). A step recorded without them,
// by a script or before 24 Dec 2026, stands on the samples. Pure.
import type { Candidate, CaseState } from "./machine"

export interface Criterion {
  name: string
  /** The most that may be given for it; those of all the criteria add up to `FULL`. */
  full: number
}
export interface MarkRules {
  criteria: Criterion[]
  /** The total that passes. */
  pass: number
}
export const FULL = 100
/** What fits the 240 characters a recorded value may have. */
export const MOST = { criteria: 5, name: 40 }

/** [mock] What the board's form opens with, until สป.กค. says what it marks by. */
const SAMPLE: MarkRules = {
  criteria: [
    { name: "ความรู้ที่ใช้ในตำแหน่ง", full: 40 },
    { name: "ทักษะและประสบการณ์", full: 30 },
    { name: "บุคลิกภาพและการสื่อสาร", full: 30 },
  ],
  pass: 60,
}
/** [mock] The total each of the nine who apply opens with on the sheet: all but one reach the usual pass mark. */
export const SCORES = [88, 74, 91, 66, 58, 79, 83, 61, 70]

type Data = Record<string, string>
/** What a box recorded the last time it was completed; a case that came back to it records it again. */
function lastOf(k: Pick<CaseState, "log">, box: string): Data | null {
  for (let i = k.log.length - 1; i >= 0; i -= 1) if (k.log[i]!.box === box) return k.log[i]!.data ?? null
  return null
}
const whole = (text: string | undefined): number => (/^\s*\d{1,3}\s*$/.test(text ?? "") ? Number(text) : Number.NaN)
const split = (text: string): Criterion[] =>
  text.split("|").map((part) => {
    const at = part.lastIndexOf(":")
    return { name: part.slice(0, Math.max(0, at)).trim(), full: whole(part.slice(at + 1)) }
  })
/** The pass mark of a recorded text: "60", or the sentence a case recorded before 24 Dec 2026 ("…ไม่ต่ำกว่าร้อยละ 60"). */
const passOf = (text: string): number => Number(/\d+/.exec(text)?.[0] ?? Number.NaN)

/** Why what the board typed at box A22 cannot be marked by, or null. What was left out is not a fault: the samples stand. */
export function rulesProblem(raw: Data): string | null {
  if (raw.criteria) {
    const list = split(raw.criteria)
    if (list.length > MOST.criteria) return `กำหนดเกณฑ์ประเมินได้ไม่เกิน ${MOST.criteria} ข้อ`
    if (list.some((c) => !c.name)) return "ใส่ชื่อเกณฑ์ประเมินให้ครบทุกข้อ"
    if (list.some((c) => c.name.length > MOST.name)) return `ชื่อเกณฑ์ประเมินยาวได้ไม่เกิน ${MOST.name} ตัวอักษร`
    if (new Set(list.map((c) => c.name)).size < list.length) return "ชื่อเกณฑ์ประเมินซ้ำกัน"
    const bad = list.find((c) => !(c.full >= 1 && c.full <= FULL))
    if (bad) return `คะแนนเต็มของ “${bad.name}” ต้องเป็นเลขจำนวนเต็มตั้งแต่ 1 ถึง ${FULL}`
    const sum = list.reduce((a, c) => a + c.full, 0)
    if (sum !== FULL) return `คะแนนเต็มของทุกเกณฑ์รวมกันต้องได้ ${FULL} คะแนน ตอนนี้รวมได้ ${sum}`
  }
  if (raw.pass) {
    const pass = passOf(raw.pass)
    if (!(pass >= 1 && pass <= FULL)) return `คะแนนที่ผ่านต้องเป็นเลขจำนวนเต็มตั้งแต่ 1 ถึง ${FULL}`
  }
  return null
}
/** What the applicants of a case are marked by: what its board last recorded, the samples where it recorded nothing. */
export function rulesOf(k: Pick<CaseState, "log">): MarkRules {
  const data = lastOf(k, "A22") ?? {}
  const own = data.criteria && !rulesProblem({ criteria: data.criteria }) ? split(data.criteria) : null
  return { criteria: own ?? SAMPLE.criteria, pass: data.pass && !rulesProblem({ pass: data.pass }) ? passOf(data.pass) : SAMPLE.pass }
}

/** A total shared among the criteria by weight; what rounding leaves over goes to those it took the most from. */
export function shareOf(total: number, criteria: Criterion[]): number[] {
  const exact = criteria.map((c) => (total * c.full) / FULL)
  const out = exact.map(Math.floor)
  const order = exact.map((x, i) => ({ i, rest: x - out[i]! })).sort((a, b) => b.rest - a.rest || a.i - b.i)
  const over = total - out.reduce((a, n) => a + n, 0)
  for (const { i } of order.slice(0, over)) out[i]! += 1
  return out
}
/** Who is marked: those who applied (box B03), whatever became of them since. */
const applied = (k: Pick<CaseState, "cands">): Candidate[] => k.cands.filter((c) => !["ได้รับรายชื่อ", "ไม่สมัคร"].includes(c.status))
/** [mock] The marks the sheet opens with. */
const sampleOf = (c: Candidate, rules: MarkRules): number[] => shareOf(SCORES[c.no - 1] ?? SAMPLE.pass, rules.criteria)

/** The marks of each applicant, by number: what the board gave at box B05, the samples where it gave none. */
export function marksOf(k: Pick<CaseState, "cands" | "log">): Map<number, number[]> {
  const rules = rulesOf(k)
  const data = lastOf(k, "B05") ?? {}
  return new Map(applied(k).map((c) => [c.no, data[`m${c.no}`] ? data[`m${c.no}`]!.split(",").map(Number) : sampleOf(c, rules)]))
}
/** The sheet before it is recorded: who is marked, each with the marks it opens with. */
export function sheetOf(k: Pick<CaseState, "cands" | "log">): { no: number; name: string; marks: number[] }[] {
  const rules = rulesOf(k)
  return applied(k).map((c) => ({ no: c.no, name: c.name, marks: sampleOf(c, rules) }))
}
/**
 * Why the marks typed at box B05 cannot be recorded, or null. A sheet is sent whole: with no mark at all the samples
 * stand, but one applicant left out, a mark that is not a number or one above its criterion is refused.
 */
export function marksProblem(k: Pick<CaseState, "cands" | "log">, raw: Data): string | null {
  if (!Object.keys(raw).some((key) => /^m\d+$/.test(key))) return null
  const { criteria } = rulesOf(k)
  for (const c of applied(k)) {
    const marks = (raw[`m${c.no}`] ?? "").split(",").map(whole)
    for (const [i, one] of criteria.entries()) {
      const mark = marks[i]
      if (mark === undefined || Number.isNaN(mark)) return `ยังไม่ได้ให้คะแนน ${c.name} ข้อ “${one.name}” ใส่เป็นเลขจำนวนเต็ม`
      if (mark > one.full) return `คะแนนของ ${c.name} ข้อ “${one.name}” เกินคะแนนเต็ม ${one.full}`
    }
    if (marks.length > criteria.length) return `คะแนนของ ${c.name} มีมากกว่าจำนวนเกณฑ์`
  }
  return null
}

/**
 * Those who passed, best first (box B06). [mock] On equal totals the one higher on the other agency's list comes
 * first; ว 27/2566 leaves the order to the board, and no rule for a tie has been given.
 */
export const ranking = (cands: Candidate[]): Candidate[] => cands.filter((c) => c.status === "ผ่านเกณฑ์").sort((a, b) => b.score! - a.score! || a.no - b.no)
