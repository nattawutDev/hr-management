// The lists of people who passed another agency's exam, as boxes A07–A09 and A15 use them: how each one stands against
// the six points of the OCSC's handbook that box A09 names, which of them the case may still use, and which it would
// take first. Pure: the day is passed in. The review of 16 Dec 2569 asked for this: until then the person read "choose a
// list" beside a table with nothing to choose, and had to say by themselves whether a usable list was found.
import { addDays, thDate } from "../../../shared/dates"
import type { CaseState, EligibleList } from "./machine"

/** One thing compared: what it is, what was found, and whether it is in order. */
export interface Line {
  label: string
  value: string
  ok: boolean
}

/** A list may be used for two years from the day it was announced (ว 17/2556 ข้อ 5.5). */
const LIFE = 730
/** When a list was announced; one stored without the day (before 24 Dec 2026) is taken to have the full two years. */
export const listedOn = (l: EligibleList): string => l.listed ?? addDays(l.expires, -LIFE)
export const expired = (l: EligibleList, day: string): boolean => day > l.expires

/** The six points of box A09, in its order, each with why it stops the list when it is not met. */
function compare(l: EligibleList, day: string): (Line & { why: string })[] {
  const fits = (point: NonNullable<EligibleList["unfit"]>[number]): boolean => !l.unfit?.includes(point)
  return [
    { label: "ชื่อตำแหน่ง", value: l.title, ok: fits("title"), why: "ชื่อตำแหน่งไม่ตรงกัน" },
    { label: "คุณวุฒิที่รับสมัคร", value: l.degree ?? "ตรงกับตำแหน่ง", ok: fits("degree"), why: "คุณวุฒิไม่ตรงกับตำแหน่ง" },
    { label: "หลักสูตรและวิธีสอบ", value: l.course ?? "ตรงกับตำแหน่ง", ok: fits("course"), why: "หลักสูตรหรือวิธีสอบไม่ตรงกับตำแหน่ง" },
    { label: "จำนวนคนที่เหลือ", value: `${l.remain} คน`, ok: l.remain > 0, why: "ไม่มีคนเหลือในบัญชี" },
    { label: "อายุบัญชี", value: `${expired(l, day) ? "หมดอายุ" : "ใช้ได้ถึง"} ${thDate(l.expires)}`, ok: !expired(l, day), why: "บัญชีหมดอายุแล้ว" },
    { label: "เจ้าของบัญชีตรวจคุณวุฒิ", value: l.unchecked ? "ยังไม่ครบ" : "ครบแล้ว", ok: !l.unchecked, why: "เจ้าของบัญชียังตรวจคุณวุฒิไม่ครบ" },
  ]
}

/** What this case has already been through with its lists: whose owner said no (box A14), and which it once chose. */
function past(k: Pick<CaseState, "lists" | "log">): { refused: Set<number>; chosen: Set<number> } {
  const refused = new Set<number>()
  const chosen = new Set<number>()
  let at = 0
  for (const e of k.log) {
    if (e.box === "A09") {
      const named = k.lists.findIndex((l) => l.agency === e.data?.list)
      // before 24 Dec 2026 a case took its lists in turn, one further on after each refusal, and did not write which
      at = named >= 0 ? named : refused.size
      chosen.add(at)
    } else if (e.box === "A14" && e.choice?.startsWith("ไม่")) refused.add(at)
  }
  return { refused, chosen }
}

export interface Judged {
  index: number
  list: EligibleList
  points: Line[]
  /** Its owner has said no in this case: it is not offered again. */
  refused: boolean
  usable: boolean
  /** Why it cannot be used, in one phrase; null when it can. */
  why: string | null
  /** The case has chosen it before and came back. */
  chosen: boolean
}
/** Every list the search found, compared as of `day`. */
export function judge(k: Pick<CaseState, "lists" | "log">, day: string): Judged[] {
  const { refused, chosen } = past(k)
  return k.lists.map((list, index) => {
    const points = compare(list, day)
    const no = refused.has(index)
    const fails = points.filter((p) => !p.ok).map((p) => p.why)
    return {
      index, list, refused: no, chosen: chosen.has(index), usable: !no && !fails.length,
      points: points.map(({ label, value, ok }) => ({ label, value, ok })),
      why: no ? "เจ้าของบัญชีไม่ให้ใช้" : fails.length ? fails.join(" · ") : null,
    }
  })
}

/**
 * The list the system would take: one that may be used, before one this case has already tried, with the most people
 * left, then with the longest to run.
 */
export function best(judged: Judged[]): Judged | null {
  const order = (a: Judged, b: Judged): number => Number(a.chosen) - Number(b.chosen) || b.list.remain - a.list.remain || b.list.expires.localeCompare(a.list.expires) || a.index - b.index
  return judged.filter((j) => j.usable).sort(order)[0] ?? null
}

/** Why the list a person named at box A09 cannot be taken, with a stable code; null when it can, or when none was named. */
export function listProblem(k: Pick<CaseState, "lists" | "log">, day: string, agency: string | undefined): { code: string; title: string } | null {
  if (!agency) return null
  const j = judge(k, day).find((x) => x.list.agency === agency)
  if (!j) return { code: "list_unknown", title: "ไม่พบบัญชีนี้ในผลค้นหา เลือกบัญชีจากตาราง" }
  return j.usable ? null : { code: "list_unusable", title: `ใช้บัญชีของ${agency}ไม่ได้: ${j.why} เลือกบัญชีอื่นในตาราง` }
}

/** [mock] The degree a post of each line of work asks for, and one that would not do. The real one comes with the post's standard. */
const DEGREES: [RegExp, string, string][] = [
  [/^เจ้าพนักงาน/, "ปวส. หรือเทียบเท่า", "ปวช. หรือเทียบเท่า"],
  [/^นิติกร/, "ปริญญาตรี นิติศาสตร์", "ปริญญาตรี ทุกสาขา"],
  [/บัญชี|ตรวจสอบภายใน/, "ปริญญาตรี การบัญชี", "ปริญญาตรี ทุกสาขา"],
  [/คอมพิวเตอร์/, "ปริญญาตรี คอมพิวเตอร์", "ปริญญาตรี ทุกสาขา"],
  [/./, "ปริญญาตรี ทุกสาขา", "ปวส. หรือเทียบเท่า"],
]
/**
 * [mock] What the search in the OCSC's system finds for a post: invented agencies and figures. The first two may be
 * used. The other two are there for the system to tell why a list may not: one has run past its two years, the other
 * asked for a different degree and is not checked through.
 */
export function searchLists(title: string, day: string): EligibleList[] {
  const [, degree, other] = DEGREES.find(([line]) => line.test(title))!
  const run = (left: number): Pick<EligibleList, "listed" | "expires"> => ({ listed: addDays(day, left - LIFE), expires: addDays(day, left) })
  return [
    { agency: "กรม ก (สมมติ)", title, remain: 42, ...run(300), degree },
    { agency: "กรม ข (สมมติ)", title, remain: 18, ...run(140), degree },
    { agency: "กรม ค (สมมติ)", title, remain: 27, ...run(-45), degree },
    { agency: "กรม ง (สมมติ)", title, remain: 9, ...run(410), degree: other, unfit: ["degree"], unchecked: true },
  ]
}
