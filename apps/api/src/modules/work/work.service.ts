import { Injectable } from "@nestjs/common"
import {
  type LaneKey, type NewWorkInput, type PositionDto, ROLES, type RoleKey, type TaskDto, type WorkActInput, type WorkDetailDto, type WorkFieldDto, type WorkFormDto, type WorkKindDto, type WorkLogDto,
  type WorkSummaryDto, type WorkSystemDto, type WorkSystemKey, type WorkTaskDto, PLAN, type PlanPickDto, WORK_SYSTEMS, inService, laneName, periodOf,
} from "@mofhr/contracts"
import { DomainError, notFound } from "../../shared/http/domain-error"
import { iso, thDates, toDate, today } from "../../shared/dates"
import type { Tx } from "../../shared/prisma/prisma.service"
import { OrgService } from "../org"
import { ProfileService } from "../profile"
import { type Ask,
  type Graph, type KindDef, type LogEntry, type SystemDef, type WorkState, WorkError, act, aheadOf, box, checksAfter, choicesFor, choicesOf, decidedWith, graphOf, isPerson, mayDo, stagesOf, start, usualFor, usualOf, who, type PartDef, type RecordDef,
} from "./engine"
import { careerCheck, careerInput, careerOutcome, careerStages, careerStep } from "./career/career"
import { planAhead, planChecks, planClear, planInput, planName, planSample, planShown, planStep } from "./develop/develop"
import { type Effect, type Was, endOf, mayEnd, refusedOutcome } from "./effects"
import { hash } from "./boards/board.data"
import { salaryOf } from "./boards/pay"
import { roundStages } from "./boards/pay-board"
import { type PathKey, stageOfBox } from "./boards/stage-board"
import { leaveChecks, leaveInput, leaveName, leaveNote, leaveOrder, leaveSample, leaveStep, leaveTitle, proofOf } from "./leave/leave"
import { exitProblem, exitSample } from "./exit/exit"
import { K, type MoveForm, approveProblem, chosen, lineOf, moveFields, moveInput, moveSample } from "./move/move"
import { type PaperCtx, papersOf, postTitle } from "./papers"
import { PerfService } from "./perf/perf.service"
import { staffingFields, staffingSample, staffingTitle } from "./staffing"
import { SYSTEMS } from "./systems"
import { WorkRepository, type WorkRow } from "./work.repository"

/**
 * What a piece of work keeps: the engine's state, a version for safe moves, the post its person held when they have
 * since left it, and how it ended where that changed the chart (`effects.ts`).
 */
type Stored = WorkState & { v: number; was?: Was; outcome?: WorkDetailDto["outcome"] }
/** The chart as a step of a move reads it: every post, and the one the person holds. */
interface Seats {
  all: PositionDto[]
  me?: PositionDto
}
/** The systems whose forms choose from the chart: a move its posts, a plan of the workforce its division. */
const READS_CHART = ["relocate", "workforce"]
const seatsOf = (all: PositionDto[], personId: string | null): Seats => ({ all, me: personId ? all.find((p) => p.occupant?.id === personId) : undefined })

const GRAPHS = new Map<string, Graph>(WORK_SYSTEMS.map((k) => [k, graphOf(SYSTEMS[k])]))
const graph = (k: string): Graph => {
  const g = GRAPHS.get(k)
  if (!g) throw new DomainError("system_unknown", 404, "ไม่มีระบบนี้")
  return g
}
/**
 * Whether a stored piece of work can still be read by its system's flows. When the SA redraws a flow (บริหารกำลังคน and
 * การโอนย้าย, the afternoon of 22 Dec 2026), work started under the earlier draft may name a kind or a box the new one
 * does not have, have begun elsewhere than its kind's entry now is (a transfer in began at T04, now at T01B), wait at a
 * box that is no longer a person's, or hold a step taken by a role the box no longer belongs to (or passed by itself
 * at a box that is a person's now, as T05 of a transfer in): such work stays in the table and is read by nothing, as
 * the rows PF001–PF004 are, and its system is seeded again on start when nothing of it is left (`unseeded`).
 */
export function fits(row: Pick<WorkRow, "system" | "kind" | "data">): boolean {
  const g = GRAPHS.get(row.system)
  const kind = g?.sys.kinds.find((k) => k.key === row.kind)
  const s = row.data as Partial<WorkState> | null
  if (!g || !kind || !s || !Array.isArray(s.active) || !Array.isArray(s.log)) return false
  if (!s.active.every((b) => g.boxes.has(b) && isPerson(who(g, b)))) return false
  if (s.log.length ? s.log[0]!.box !== kind.entry : !s.active.includes(kind.entry)) return false
  return s.log.every((e, i) => {
    if (!g.boxes.has(e.box)) return false
    const w = who(g, e.box)
    if (e.auto) return !isPerson(w)
    // the first line of work whose entry is the system's is the starter's, though the box is not theirs
    return !isPerson(e.by) || (i === 0 && e.box === kind.entry) || mayDo(g, e.box, e.by)
  })
}
const kindOf = (sys: SystemDef, key: string): KindDef => {
  const k = sys.kinds.find((x) => x.key === key)
  if (!k) throw new DomainError("kind_unknown", 404, "ไม่มีงานประเภทนี้")
  return k
}

/** The flows' own names for systems are not shown: a box or lane naming them says "ระบบ" (rule 5 of poc/CLAUDE.md). */
export function plain(s: string): string {
  return s
    .replace(/Module อื่นของ SANHA และระบบของ ก\.พ\./g, "ระบบอื่นและระบบของ ก.พ.")
    .replace(/Module อื่นของ SANHA/g, "ระบบอื่น")
    .replace(/SANHA Module อื่น/g, "ระบบอื่น")
    .replace(/SANHA Module\s*/g, "ระบบ")
    .replace(/SANHA Hub/g, "ระบบกลาง")
    .replace(/SANHA/g, "ระบบ")
    .replace(/ ?Module อื่น/g, "ระบบอื่น")
    .replace(/\[เสนอ\]\s*/g, "")
    // "หน้าเดียวกับ m41a-request เมื่อเลือกประเภทหมวดศาสนา …": the file's own name for another of its screens
    .replace(/หน้าเดียวกับ [a-z0-9-]+ เมื่อเลือกประเภทหมวด(ครอบครัว|ศาสนา|ราชการทหาร| E)\s*/g, "")
    .replace(/\s+/g, " ")
    .trim()
}
/** What the flows' drawings call the modules they hand work to, by the name a reader knows. */
const MODULES: Record<string, string> = { "4.2": "ระบบลงเวลา", "4.3A": "ค่ากลางล่วงเวลา", "4.3B": "คำขอล่วงเวลา", "4.3C": "การเบิกล่วงเวลา", "4.4": "ตารางเวร" }
/**
 * A text of the flows as a screen says it: the number of a box, a rule or a module ("(A14)", "ตาม B14", "(10.2)", "M4.2A",
 * "Phase B") points into a drawing the reader does not have. For what is shown only: a value is still kept under its
 * field's name as the file writes it (`plain`), and the box's own text stays whole under "รายละเอียดขั้นตอน".
 */
export function tidy(s: string): string {
  const code = "[A-Z]{1,3}-?\\d{1,2}[a-z]?"
  return plain(s)
    .replace(/ผ่าน BitFlow/g, "")
    .replace(new RegExp(`\\s*\\((?:${code}(?:, ?| ))*${code}\\)`, "g"), "")
    .replace(/\s*\((?:10\.\d|M8[AB]|Module \d+|I\d+–I\d+|หน้าเดียวกับ [^)]*)\)/g, "")
    .replace("(S1 ชั่วคราว)", "(ชั่วคราว)")
    .replace(/^Module ([^()]+) \(\d+\)$/, "ระบบ$1")
    .replace(/จบ Module ?/g, "จบเรื่อง")
    .replace(/ ?Module (?=[ก-๙])/g, "ระบบ")
    .replace(/\s*(?:ไปยัง|จาก)?\s*Phase [A-Z](?![A-Za-z])/g, "")
    .replace(/\s*→\s*M\d+(?:\.\d+)?[A-Z]?(?: \d{2})?(?![\w.])/g, "")
    .replace(/(ระบบลงเวลา )?M(\d+\.\d+)([A-Z]?)(?![\w.])/g, (all, named: string | undefined, no: string, part: string) => MODULES[no + part] ?? MODULES[no] ?? (named ? named.trim() : all))
    .replace(new RegExp(`\\s*(?:เริ่มที่|ที่|จาก|ตาม) ?${code}(?![\\w.])`, "g"), "")
    .replace(new RegExp(`^(?:${code}(?:, ?|$))+$`), "")
    .replace(new RegExp(`^${code}:? (?=[ก-๙])`), "")
    .replace(new RegExp(`(ผลตรวจ) ${code}$`), "$1")
    // what taking a number out leaves behind: an empty bracket, a name said twice, a gap no Thai sentence has
    .replace(/\s*\(\s*\)/g, "")
    .replace(/([ก-๙]{4,}) \(\1\)/g, "$1")
    .replace(/(จาก|กับ|และ) (?=ระบบลงเวลา|คำขอล่วงเวลา|การเบิกล่วงเวลา|ค่ากลางล่วงเวลา|ตารางเวร)/g, "$1")
    .replace(/→(?=\S)/g, "→ ")
    .replace(/\s+/g, " ")
    .trim()
}
/** [mock] The person the role "ข้าราชการ (เจ้าของประวัติ)" stands for: a seeded clerk (p05), named as the role's persona in contracts. */
export const EMP_PERSON = "p05"
/**
 * [mock] Whether a role does its steps of a piece of work on screen: the persona "ข้าราชการ" acts for its own person
 * only, so work about someone else (demo work of the third level's parts, or work testers start for others) shows
 * without its inputs and never in its tasks. Work about no one on record is anyone's, but for a step an officer records:
 * whoever is taken in from another agency has no account here yet. The API checks the role only, as the evaluation's
 * does (`actsOn`).
 */
const actsFor = (g: Graph, id: string, role: RoleKey, personId: string | null) => role !== "emp" || (personId ? personId === EMP_PERSON : !g.sys.records?.[id])
/**
 * The officer's form for a step of the person the work is about (`SystemDef.records`), or undefined when the role has
 * none there. [mock] Offered for everyone but the demo's own person, whom the role "ข้าราชการ" plays: nobody can sign in
 * as the others, so without it a case about them waited for ever at their first step (the lead, 22 Dec 2026).
 */
const recordFor = (g: Graph, id: string, role: RoleKey, personId: string | null) => {
  const r = g.sys.records?.[id]
  return r?.by === role && personId !== EMP_PERSON ? r : undefined
}
/** Whether a waiting box is this role's to do on screen. */
const isMine = (g: Graph, id: string, role: RoleKey, personId: string | null) => (who(g, id) === role && actsFor(g, id, role, personId)) || !!recordFor(g, id, role, personId)
/**
 * What the civil servant's list holds (the sheet "Side Bar", 22 Dec 2026: their own): work about them, and work about
 * no one person (an overtime request, a round) only once a step of it has come to them.
 */
const ownWork = (g: Graph, r: WorkRow): boolean => {
  if (r.personId) return r.personId === EMP_PERSON
  const s = r.data as unknown as Stored
  return s.active.some((b) => isMine(g, b, "emp", null)) || s.log.some((l) => l.by === "emp")
}
const persona = (r: RoleKey) => ROLES.find((x) => x.key === r)?.persona ?? laneName(r)
const laneOf = (g: Graph, id: string): LaneKey => {
  const w = who(g, id)
  return isPerson(w) ? w : "sys"
}
const laneText = (g: Graph, id: string): string => {
  const w = who(g, id)
  if (!isPerson(w)) return w === "out" ? plain(box(g, id).lane) : "ระบบ"
  const sc = g.screens.get(id)
  // the screen's role names the person better than a shared lane ("ผู้บังคับบัญชา / ผอ.กอง") when the box sits on it
  return plain(sc && SYSTEMS[g.sys.key as WorkSystemKey].lanes[sc.role] === w ? sc.role : box(g, id).lane)
}
/** How a line of the history is headed: a step by its title, a box the system passed by its own title or the box's text. */
const passedTitle = (g: Graph, e: LogEntry): string => (e.auto ? (g.sys.titles?.[e.box] ?? headOf(tidy(box(g, e.box).text))) : titleOf(g, e.box))
/** A long line of the system's own is headed by what it did, when what follows the colon says how in the drawing's terms. */
const headOf = (s: string): string => {
  const at = s.indexOf(": ")
  return at >= 8 && /[A-Z]{1,3}\d|RBAC|Record|Report File|Dropdown/.test(s.slice(at)) ? s.slice(0, at) : s
}
/** The headline of a step: its screen's title (this system's words), else the box itself. */
const titleOf = (g: Graph, id: string): string => {
  const own = g.sys.titles?.[id]
  if (own) return own
  const sc = g.screens.get(id)
  return tidy(sc ? sc.title : box(g, id).text)
}
/** What a piece of work waits for: each step by its title, whose turn it is, and whether it is the reader's to do. */
export function waitingOf(row: Pick<WorkRow, "system" | "personId" | "data">, role: RoleKey, about?: string): WorkSummaryDto["waiting"] {
  const g = graph(row.system)
  return (row.data as unknown as Stored).active.map((b) => ({ box: b, title: recordFor(g, b, role, row.personId)?.title ?? titleOf(g, b), lane: laneOf(g, b), laneName: laneText(g, b), to: (who(g, b) === "emp" && about) || laneText(g, b), mine: isMine(g, b, role, row.personId) }))
}
const stageTitle = (g: Graph, flow: string) => {
  const t = g.flows.find((f) => f.id === flow)?.title ?? flow
  // "ภาพ G-1 …" and "Phase A: …" name the picture of the file; the screen keeps the words after them
  return plain(t.includes(" · ") ? t.slice(t.indexOf(" · ") + 3) : t).replace(/^ภาพ [A-Z0-9-]+\s*/, "").replace(/^Phase [A-Z0-9]+:\s*/, "").replace(/^ช่วง [A-Z]\s*/, "")
}

/**
 * A field of a screen's spec, read for the form: its name, the rule in brackets after it, and the kind of input.
 * "ประเภทสมรรถนะ (สมรรถนะหลักที่ ก.พ. กำหนด / สมรรถนะที่ สป.กค. กำหนด)" is a choice of the two, and so is
 * "ประเภทการลา (Dropdown): ลาป่วย · ลากิจส่วนตัว · ลาพักผ่อน" of its three; a field the spec marks "(ระบบคำนวณ)",
 * "(ระบบตรวจ)" or "(แสดงประกอบ)" is filled in by the system and only shown, as is a card, a panel or a right the
 * spec describes. "ลาคลอดบุตร: วันลาไม่เกิน 90 วัน" is the field "ลาคลอดบุตร" with its rule under the name.
 */
export function fieldOf(raw: string, value = ""): WorkFieldDto {
  const f = readField(raw, value)
  // what the spec marks "(ถ้ามี)" or "(Optional)" may be left out: a paper starts with nothing attached
  const spare = SPARE.test(raw)
  // the name and the rule as a reader needs them; the key stays the file's own words, for it names the kept value
  return { ...f, label: tidy(f.label) || f.label, hint: tidy(f.hint) || (spare ? "ถ้ามี" : ""), ...(spare || f.hint === "ถ้ามี" ? { optional: true } : {}) }
}
/** Four fields of one name, told apart by the words after the colon: those stay in the name. */
const ONE_NAME = /^สาระสำคัญของคำสั่งใหม่/
const SPARE = /^\(Optional\)\s*/i
function readField(raw: string, value: string): WorkFieldDto {
  // a rule's number between the name and the rule ("กำหนดเวลา (R21): 120 วัน") hides where the name ends
  const named = plain(raw).replace(/ \(R\d{2}\)(?=:)/, "").replace(SPARE, "")
  const f = shapeOf(ONE_NAME.test(named) ? plain(raw) : named, value)
  return { ...f, key: plain(raw) }
}
function shapeOf(key: string, value: string): WorkFieldDto {
  const drop = /^(.*?)\s*\(Dropdown\)\s*:\s*(.+)$/i.exec(key)
  if (drop) {
    const options = drop[2]!.split(" · ").map((o) => o.trim()).filter(Boolean)
    return { key, label: drop[1]!.trim(), hint: "", kind: "select", options, value: value || options[0]! }
  }
  const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(key)
  const whole = m?.[1]?.trim() || key
  const bracket = m?.[1]?.trim() ? (m[2] ?? "") : ""
  // a short name before a colon, then what the field holds or the rule it follows
  const c = /^([^:()]{2,40}?):\s+(.+)$/.exec(whole)
  // a long name in parts, "เหตุผลเมื่อยื่นน้อยกว่า 30 วัน · ข้อ 7: … · ลาออกเพราะป่วย: …": the first part names it
  const parts = !c || c[1]!.includes(" · ") ? (whole.length > 55 ? whole.split(" · ") : []) : []
  const label = parts.length > 1 ? parts[0]!.trim() : c && !c[1]!.includes(" · ") ? c[1]!.trim() : whole
  const said = parts.length > 1 ? parts.slice(1).join(" · ") : c && !c[1]!.includes(" · ") ? c[2]! : ""
  const rule = said ? (bracket ? `${said} (${bracket})` : said) : bracket
  if (/ระบบคำนวณ|ระบบตรวจ|ระบบนับ|แสดงประกอบ|ระบบดึง|ระบบเติม/.test(key) || /^(การ์ด|แผง|บัตร|หนังสือของฉัน|สิทธิ|ข้อความเตือน)/.test(label))
    return { key, label, hint: rule.replace(/^(ระบบคำนวณ|ระบบตรวจ|ระบบนับ|ระบบดึง|ระบบเติม|แสดงประกอบ)$/, ""), kind: "auto", options: [], value }
  const opts = bracket.split(" / ").map((o) => o.trim()).filter(Boolean)
  if (opts.length >= 2 && opts.every((o) => o.length <= 40)) return { key, label: whole, hint: "", kind: "select", options: opts, value: value || opts[0]! }
  return { key, label, hint: rule, kind: fieldKind(label), options: [], value }
}

/**
 * Fields the person's record already answers, filled in to be checked: a form does not ask again for whom the step
 * before picked (the meeting of 22 Dec 2026, of names typed by hand). [mock] The salary.
 */
const KNOWN: Record<string, (p: NonNullable<PaperCtx["person"]>) => string> = {
  ชื่อและตำแหน่งผู้ถูกกล่าวหา: (p) => `${p.name} ${p.title}`,
  "ข้อมูลบุคคล ตำแหน่ง ระดับ สังกัด และเงินเดือน": (p) => `${p.title} ${p.unit} เงินเดือน ${salaryOf(p.postNo, p.level).toLocaleString("th-TH")} บาท`,
  "ชื่อ ตำแหน่ง สังกัด ที่อยู่ติดต่อ": (p) => `${p.name} ${p.title} ${p.unit}`,
}

/** A recorded value as a screen says it: a day or a period in the Buddhist era, anything else as it was typed. */
export function said(value: string): string {
  const d = periodOf(value)
  return d ? thDates(d.from, d.to) : value
}
/** What a recorded value is called on screen: the field's name, without the rule the spec writes beside it. */
const nameOfValue = (key: string, system?: string): string => leaveName(key) ?? (system === "develop" ? planName(key) : undefined) ?? fieldOf(key).label

/** Recorded values in the order a screen reads them: a leave's and a plan's by their forms; the rest as the database gives them. */
const inOrder = (system: string, values: Record<string, string>): [string, string][] =>
  system === "leave" ? Object.entries(values).toSorted(([a], [b]) => leaveOrder(a, b)) : system === "develop" ? planShown(values) : Object.entries(values)

/** What an officer writes down for the person: how it was done, when, what they said, and the proof. */
function recordFields(r: RecordDef, own: WorkFieldDto[]): WorkFieldDto[] {
  const f = (key: string, kind: WorkFieldDto["kind"], rest: Partial<WorkFieldDto> = {}): WorkFieldDto => ({ key, label: key, hint: "", kind, options: [], value: "", ...rest })
  const day = r.words?.day ?? "วันที่รับทราบหรือครบกำหนด"
  return [
    ...(r.ways.length ? [f("ผลการแจ้ง", "select", { options: r.ways, value: r.ways[0]! })] : []),
    f(day, "date", { value: r.words?.blank ? (own.find((a) => a.key === day)?.value ?? "") : today() }),
    // the day is asked once: a step's own field of the same name is the officer's
    ...(r.own ? own.filter((a) => a.key !== day && a.kind !== "auto") : []),
    ...(r.says ? [f("คำชี้แจง", "long", { label: r.says === true ? "คำชี้แจงของผู้ถูกกล่าวหา (ถ้ามี)" : r.says })] : []),
    r.words ? f(r.words.proof, "file") : f("หลักฐานการแจ้ง", "file", { hint: "หนังสือที่ลงลายมือชื่อ หรือใบตอบรับไปรษณีย์" }),
  ]
}

/** What a step's screen lists to be recorded, read for the form and filled with what was recorded or the record knows. */
function asksOf(g: Graph, id: string, values: Record<string, string>, person?: PaperCtx["person"]): WorkFieldDto[] {
  // a system that words its own questions (`asks`) is not read from the screens
  const own = g.sys.asks?.[id]
  if (own)
    return own
      .map((a) => (typeof a === "string" ? { key: a } : a))
      .map(({ today: now, ...a }: Ask) => ({ ...fieldOf(a.key, values[a.key] ?? (now ? today() : "")), ...a }))
      .map((f) => (f.kind === "select" && !f.value ? { ...f, value: f.options[0] ?? "" } : f))
  const sc = g.screens.get(id)
  if (!sc || !["form", "settings"].includes(sc.type ?? "form")) return []
  return sc.fields.filter((f) => plain(f) && !/^แท็บ/.test(plain(f))).map((f) => fieldOf(f, values[plain(f)] ?? (person && KNOWN[plain(f)]?.(person)) ?? ""))
}

/** A paper or a picture the step takes in: the whole name is the paper's, so it is attached and not typed. */
const PAPER = /^(ไฟล์|แนบ|ภาพถ่าย|ภาพสแกน|สำเนา|ใบรับรองแพทย์|ใบลงชื่อ|ใบเสร็จ|ใบผลการรับรอง|ปริญญาบัตร|ระเบียนแสดงผล|คำอธิบายรายวิชา|หนังสือยินยอม|หลักฐาน|เอกสารหลักฐาน|เอกสารประกอบ|พยานหลักฐาน$)/
function fieldKind(label: string): WorkFieldDto["kind"] {
  if (PAPER.test(label)) return "file"
  if (/^วัน|วันที่|วันรับ|วันยื่น|กำหนดวัน/.test(label)) return "date"
  if (/^(จำนวน|คะแนน|ร้อยละ|ยอด|วงเงิน)|\(บาท\)|\(คะแนน\)/.test(label)) return "number"
  if (/เหตุผล|ความเห็น|รายละเอียด|สรุป|ข้อเท็จจริง|คำชี้แจง|ข้อเสนอ|ผลงาน|แผน|บันทึก/.test(label)) return "long"
  return "text"
}

const TH_MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]
/** The title of a new piece of work: the person, the leave asked for, what a plan of the workforce covers, the fiscal year (from October) and the month, in the Buddhist era. */
const titleFor = (kind: KindDef, person: string | undefined, day: string, values: Record<string, string>) =>
  kind.title
    .replace("{person}", person ?? "")
    .replace("{leave}", leaveTitle(kind.key, values) ?? kind.name)
    .replace("{scope}", () => staffingTitle(values, day))
    .replace("{year}", String(Number(day.slice(0, 4)) + 543 + (Number(day.slice(5, 7)) >= 10 ? 1 : 0)))
    .replace("{month}", `${TH_MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(0, 4)) + 543}`)
/** Newest first: seconds since 2026, which fits the column's 32 bits for decades. */
const sortKey = () => Math.floor(Date.now() / 1000) - 1_767_225_600

/** Actions of a screen that do not send the step on: they open, choose, draft, undo or ask for more time. */
const NOT_SEND = /ยกเลิก|ส่งกลับ|บันทึกร่าง|ดาวน์โหลด|ส่งออก|พิมพ์|ค้นหา|เลือกไฟล์|^ดู|แก้ไขข้อมูล|นำออก|เพิ่มรายชื่อ|ขอขยาย|^ขยาย|นำเข้าซ้ำ|ถอน|คัดค้าน|คงผล|ปรับผล|:|^ไม่|^ใช่|^มี |^ผ่าน$/

/** Length of the longest run of characters two texts share (Thai has no spaces to split words on). */
function shared(a: string, b: string): number {
  let best = 0
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < b.length; j++) {
      let n = 0
      while (a[i + n] !== undefined && a[i + n] === b[j + n]) n++
      if (n > best) best = n
    }
  return best
}

/**
 * The button that sends a step without choices. A screen of the spec often serves several boxes, and lists the
 * decisions of the others among its actions: those are left out, so a step that only goes on never reads "ผ่าน".
 */
function sendOf(g: Graph, id: string): string {
  const sc = g.screens.get(id)
  if (!sc) return "บันทึกและส่งต่อ"
  const decided = new Set(sc.steps.flatMap((b) => (g.boxes.has(b) ? choicesOf(g, b) : [])))
  const fits = sc.actions.map(plain).filter((a) => a && !NOT_SEND.test(a) && !decided.has(a))
  if (!fits.length) return "บันทึกและส่งต่อ"
  // the action that words this box best; the screen's first when none shares a word with it
  const text = plain(box(g, id).text)
  const scored = fits.map((a) => ({ a, n: shared(a, text) })).filter((x) => x.n >= 4)
  const best = scored.length ? scored.reduce((x, y) => (y.n > x.n ? y : x)).a : sc.steps.length > 1 && sc.steps[0] !== id ? "บันทึกและส่งต่อ" : fits[0]!
  // "ยื่นหนังสือขอลาออก (ปิดจนกว่าข้อมูลครบ)": the note says when the spec's button opens, not what it does
  return best.replace(/\s*\((ปิด|เปิด|ก่อน|เมื่อ)[^()]*\)\s*$/, "")
}

@Injectable()
export class WorkService {
  constructor(
    private readonly repo: WorkRepository,
    private readonly profile: ProfileService,
    private readonly org: OrgService,
    private readonly perf: PerfService,
  ) {}

  /** Each person's name, picture and the post they hold, read once per request (inside the transaction that seeds, if any). */
  private async people(tx?: Tx): Promise<Map<string, { id: string; name: string; title: string; unit: string; photo: string | null; status: string; level: string; postNo: string; education: string; startedAt: string }>> {
    const [list, posts] = await Promise.all([this.profile.list(tx), this.org.positions(tx)])
    const post = new Map(posts.filter((p) => p.occupant).map((p) => [p.occupant!.id, p]))
    return new Map(list.map((p) => [p.id, { id: p.id, name: p.name, title: post.get(p.id)?.title ?? p.status, unit: post.get(p.id)?.unitName ?? "", photo: p.avatarUrl, status: p.status, level: post.get(p.id)?.level ?? "", postNo: post.get(p.id)?.no ?? "", education: p.education, startedAt: p.startedAt }]))
  }

  /** What the papers of a piece of work are made from: the person, what was recorded, the day each box was taken. */
  private paperCtx(row: Pick<WorkRow, "no" | "system" | "kind" | "personId">, s: Stored, people: Awaited<ReturnType<WorkService["people"]>>, done: boolean, results?: Record<string, string>): PaperCtx {
    const g = graph(row.system)
    const p = row.personId ? people.get(row.personId) : undefined
    // the post they held while this work was done, once they have moved on from it
    const post = s.was ?? p
    const now = today()
    return {
      no: row.no,
      kind: row.kind,
      kindName: g.sys.kinds.find((k) => k.key === row.kind)?.name ?? row.kind,
      person: p && post ? { id: p.id, name: p.name, title: postTitle(post.title, post.level), unit: post.unit, level: post.level, postNo: post.postNo, education: p.education, startedAt: p.startedAt } : null,
      roster: [...people.values()]
        // the staff of operational and professional posts, not the executives at the head of the chart
        .filter((x) => x.postNo && inService(x.status) && x.id !== row.personId && /(ปฏิบัติงาน|ชำนาญงาน|ปฏิบัติการ|ชำนาญการ)/.test(`${x.title}${x.level}`))
        .sort((a, b) => a.postNo.localeCompare(b.postNo, "th", { numeric: true }))
        .slice(0, 6)
        .map((x) => ({ id: x.id, name: x.name, title: postTitle(x.title, x.level), unit: x.unit, level: x.level, postNo: x.postNo })),
      // everyone holding a post, as the boards count the office (the month's evidence of ค่าล่วงเวลา lists them)
      staff: [...people.values()].filter((x) => x.postNo && inService(x.status)).map((x) => ({ id: x.id, name: x.name, title: postTitle(x.title, x.level), unit: x.unit, level: x.level, postNo: x.postNo })),
      values: s.values,
      results,
      day: (b) => s.log.findLast((e) => e.box === b)?.at.slice(0, 10) ?? now,
      today: now,
      passed: (b) => s.log.some((e) => e.box === b),
      choice: (b) => s.log.findLast((e) => e.box === b)?.choice,
      done,
    }
  }

  private task(g: Graph, s: Stored, id: string, role: RoleKey, personId: string | null, paper?: PaperCtx, kind?: KindDef, seats?: Seats, plan?: PlanPickDto): WorkTaskDto {
    const rec = recordFor(g, id, role, personId)
    const sc = g.screens.get(id)
    const decider = decidedWith(g, id)
    const type = rec ? "form" : (sc?.type ?? "form")
    // a development plan is chosen, not typed, and answers what the request to attend asks again (M4A A10, A16)
    const dev = g.sys.key === "develop" ? planStep(id, s.values, s.log) : undefined
    const spec = asksOf(g, id, g.sys.key === "develop" ? { ...planAhead(id, s.values), ...s.values } : s.values, paper?.person)
    // a move picks its posts from the chart (`move/move.ts`)
    const asks = rec ? recordFields(rec, spec) : g.sys.key === "relocate" && kind && seats ? moveFields(spec, { kind: kind.key, box: id, line: lineOf(kind.key, s.log), me: seats.me, posts: seats.all, values: s.values }) : g.sys.key === "workforce" && seats ? staffingFields(spec, seats.all, today()) : spec
    const shown = inOrder(g.sys.key, s.values).map(([key, value]) => ({ ...fieldOf(key, value), label: nameOfValue(key, g.sys.key), value: said(value), kind: "text" as const, options: [] }))
    // the steps of a promotion ask and show what the SA's prototype of 23 Dec 2026 has them ask and show
    const own = g.sys.key === "career" && paper ? careerStep(id, paper, s.log) : undefined
    // a leave form asks what its kind asks and counts its own days (M4.1A A02)
    const leave = g.sys.key === "leave" && kind && !rec ? leaveStep(kind.key, id, paper?.person ?? {}, s.values, today()) : undefined
    // the checks the system answers from what was recorded are not put to the person: a leave form's all, else those known
    const answered = g.sys.key === "leave" && kind && paper?.person ? leaveChecks(kind.key, s.values, paper.person, today()) : g.sys.key === "develop" ? planChecks(s.values) : {}
    return {
      box: id,
      title: rec?.title ?? titleOf(g, id),
      purpose: rec ? `บันทึกแทน${paper?.person?.name ?? s.values[K.who] ?? "เจ้าของเรื่อง"} ตามหนังสือหรือหลักฐานการแจ้ง` : (own?.purpose ?? leave?.purpose ?? dev?.purpose ?? (g.sys.key === "leave" ? leaveNote(id, s.values, s.log[0]?.at.slice(0, 10) ?? today()) : undefined) ?? tidy(sc?.purpose ?? "")),
      lane: laneOf(g, id),
      laneName: laneText(g, id),
      mine: isMine(g, id, role, personId),
      type,
      fields: own?.fields ?? leave?.fields ?? dev?.fields ?? asks,
      // a step that asks for nothing is one that weighs what is there
      shows: own || (type === "form" && (leave?.fields ?? asks).some((f) => f.kind !== "auto")) ? [] : shown,
      choices: decider ? choicesFor(g, kind, decider) : [],
      choiceBox: decider,
      send: rec ? "บันทึก" : (own?.send ?? sendOf(g, id)),
      // a check the system works out from the records itself (A05 of a promotion) is not put to the person
      checks: own || leave ? [] : checksAfter(g, id).filter((c) => !answered[c]).map((c) => ({ box: c, text: tidy(box(g, c).text), options: choicesOf(g, c), usual: usualOf(g, c) })),
      boxes: [id, ...(decider && decider !== id ? [decider] : [])].map((b) => ({ id: b, text: plain(box(g, b).text) })),
      docs: paper ? papersOf(g.sys.key as WorkSystemKey, id, paper) : [],
      ...(own?.step ? { career: own.step } : {}),
      ...(leave?.sums ? { leave: leave.sums } : {}),
      ...(dev && plan ? { plan } : {}),
    }
  }

  private summary(row: WorkRow, people: Awaited<ReturnType<WorkService["people"]>>, role: RoleKey): WorkSummaryDto {
    const g = graph(row.system)
    const s = row.data as Stored
    const sys = g.sys
    const kind = sys.kinds.find((k) => k.key === row.kind)
    const p = row.personId ? people.get(row.personId) : undefined
    const stages = kind ? stagesOf(g, kind) : []
    const now = s.active[0] ? box(g, s.active[0]).flow : null
    const to = row.system === "relocate" ? chosen(s.values) : null
    return {
      no: row.no,
      system: row.system as WorkSystemKey,
      kind: row.kind,
      kindName: kind?.name ?? row.kind,
      title: row.title,
      about: (kind?.about && s.values[kind.about.key]) || null,
      person: p ? { id: p.id, name: p.name, title: p.title, photo: p.photo } : null,
      status: s.status,
      waiting: waitingOf(row, role, p?.name),
      stage: stages.length > 1 && now ? stageTitle(g, now) : null,
      startedAt: iso(row.createdAt),
      updatedAt: iso(row.updatedAt),
      ended: s.status === "done" ? (s.ended ? tidy(g.boxes.has(s.ended) ? box(g, s.ended).text : s.ended) : "เสร็จสิ้น") : null,
      mine: s.active.some((b) => isMine(g, b, role, row.personId)),
      ...(to ? { post: to.no } : {}),
    }
  }

  /** `gone`: the civil servant the role stands for no longer serves here, so they start nothing more. */
  private kindDto(k: KindDef, role: RoleKey, gone: boolean, open = 0): WorkKindDto {
    return { key: k.key, name: k.name, verb: k.verb ?? k.name, hint: k.hint, canStart: k.starts.includes(role) && !gone, startedBy: gone ? "ข้าราชการที่ยังรับราชการอยู่ในสำนักงาน" : k.starts.map(laneName).join(" หรือ "), starter: k.starts[0]!, subject: k.subject, open }
  }

  async system(key: string, role: RoleKey, partKey?: string): Promise<WorkSystemDto> {
    const g = graph(key)
    const sys = g.sys
    const part = partKey ? sys.parts?.find((p) => p.key === partKey) : undefined
    if (partKey && !part) throw notFound("ส่วนของระบบนี้")
    const [all, people] = await Promise.all([this.repo.all(key), this.people()])
    const rows = all.filter((r) => fits(r) && (role !== "emp" || ownWork(g, r)))
    const gone = role === "emp" && !people.get(EMP_PERSON)?.unit
    const lanes = (Object.entries(sys.does ?? {}) as [RoleKey, string][]).map(([lane, does]) => ({ lane: lane as LaneKey, laneName: laneName(lane), does }))
    // a piece of work is in a part by its kind, or by the box it waits at (or ended at)
    const inPart = (p: PartDef, r: WorkRow) => {
      if (p.kinds) return p.kinds.includes(r.kind)
      const s = r.data as Stored
      const at = s.active.length ? s.active : s.ended ? [s.ended] : []
      return !!p.at && at.some((b) => p.at!(b))
    }
    const parts = (sys.parts ?? []).map((p) => ({ key: p.key, name: p.name, hint: p.hint, count: rows.filter((r) => inPart(p, r)).length }))
    return {
      key: key as WorkSystemKey,
      name: sys.name,
      module: sys.module,
      hint: sys.hint,
      // a kind's count is the system's: a request sent on leaves the part it was started in, not the work under way
      kinds: sys.kinds
        .filter((k) => !part || part.starts.includes(k.key))
        .map((k) => this.kindDto(k, role, gone, rows.filter((r) => r.kind === k.key && (r.data as Stored).status === "open").length)),
      parts,
      part: part ? parts.find((p) => p.key === part.key)! : null,
      items: rows.filter((r) => !part || inPart(part, r)).map((r) => this.summary(r, people, role)),
      stages: g.flows.map((f) => stageTitle(g, f.id)),
      lanes,
      source: [...new Set(g.flows.map((f) => f.source))],
    }
  }

  async tasks(role: RoleKey): Promise<TaskDto[]> {
    // the feed is read on every page: names only, not the posts
    const [rows, list] = await Promise.all([this.repo.all(), this.profile.list()])
    const people = new Map(list.map((p) => [p.id, p]))
    // the table also keeps the rounds and forms of the evaluation (`perf/`), which have their own feed
    return rows.filter(fits).flatMap((r) => {
      const g = graph(r.system)
      const s = r.data as Stored
      const p = r.personId ? people.get(r.personId) : undefined
      return s.active.map((b) => ({
        kind: "work" as const,
        caseNo: r.no,
        title: recordFor(g, b, role, r.personId)?.title ?? titleOf(g, b),
        href: `/work/${r.system}/${r.no}`,
        screen: `${g.sys.name} ${r.no}`,
        positionTitle: p?.name ?? r.title,
        step: { id: b, text: plain(box(g, b).text), lane: laneOf(g, b), laneName: laneText(g, b) },
        mine: isMine(g, b, role, r.personId),
      }))
    })
  }

  async form(key: string, kindKey: string, role: RoleKey): Promise<WorkFormDto> {
    const g = graph(key)
    const kind = kindOf(g.sys, kindKey)
    const [everyone, posts] = await Promise.all([this.people(), READS_CHART.includes(key) ? this.org.positions() : []])
    const people = [...everyone.values()].filter((p) => inService(p.status) && p.unit)
    const blank: Stored = { active: [], status: "open", log: [], values: {}, v: 0 }
    // [mock] a civil servant starts work about themself
    const own = people.filter((p) => p.id === EMP_PERSON)
    const gone = role === "emp" && !own.length
    const about1 = role === "emp" ? EMP_PERSON : null
    const first = !gone && isPerson(who(g, kind.entry)) && who(g, kind.entry) === role ? this.task(g, blank, kind.entry, role, null, this.paperCtx({ no: `${g.sys.prefix}…`, system: key, kind: kind.key, personId: about1 }, blank, everyone, false), kind, seatsOf(posts, about1)) : null
    // [mock] and for anyone else the list opens on that same person, whom the role "ข้าราชการ" plays, so that the steps of
    // the person the work is about reach a role of the demo
    const pool = role === "emp" ? own : [...own, ...people.filter((p) => p.id !== EMP_PERSON)]
    const a = kind.about
    const about = a ? { key: a.key, label: a.label, hint: "", kind: "select" as const, options: a.options.map((o) => o.name), groups: a.options.map((o) => o.group ?? ""), empty: a.empty, value: "" } : undefined
    return { system: key as WorkSystemKey, systemName: g.sys.name, module: g.sys.module, kind: this.kindDto(kind, role, gone), people: pool.map(({ status: _, ...p }) => p), whom: kind.whom, about, first }
  }

  async create(key: string, input: NewWorkInput, role: RoleKey, tx?: Tx): Promise<{ no: string }> {
    const g = graph(key)
    const kind = kindOf(g.sys, input.kind)
    if (!kind.starts.includes(role)) throw new DomainError("not_starter", 403, `${laneName(role)}เริ่มงานประเภทนี้ไม่ได้`)
    const people = await this.people(tx)
    const p = input.personId ? people.get(input.personId) : undefined
    if (kind.subject === "person" && !p) throw new DomainError("person_required", 422, "ต้องเลือกบุคลากรที่งานนี้เกี่ยวข้อง")
    if (p && !inService(p.status)) throw new DomainError("person_left", 409, `${p.name} ${p.status}แล้ว จึงเริ่มเรื่องใหม่ไม่ได้`)
    if (kind.about && !kind.about.options.some((o) => o.name === input.values[kind.about!.key])) throw new DomainError("about_required", 422, `ต้องเลือก${kind.about.key}จากรายการ`)
    const day = today()
    const leave = key === "leave" && p ? this.leaveSent(kind.key, kind.entry, input.values, {}, p, day) : undefined
    const move = key === "relocate" && who(g, kind.entry) === role ? await this.moveSent(g, kind, kind.entry, input.values, { log: [], values: {} }, p?.id ?? null, tx) : undefined
    if (key === "exit") this.exitSent(kind.entry, input.values, { values: {} })
    // a plan chosen as the work begins: from its owner it is their own step (A10) in the same sitting, from สบค. what the
    // owner finds filled in there; an IDP begun without one waits at A10 for it, as before
    const plan = key === "develop" && input.values[PLAN.skill]?.trim() ? this.run(() => planInput(input.values, day)) : undefined
    const owner = !!plan && role === "emp"
    let s = this.run(() => start(g, kind, role, day, { values: owner ? undefined : (plan ?? leave?.values ?? move ?? input.values), choice: input.choice, checks: { ...input.checks, ...leave?.checks }, note: owner ? undefined : input.note, byName: persona(role) }))
    if (plan) s = owner ? this.run(() => act(g, s, role, day, { box: "A10", values: plan, note: input.note, byName: persona(role) }, kind)) : { ...s, values: { ...s.values, ...plan } }
    // a sick leave sent with its certificate has nothing left to attach (A04, on the same page as A02)
    const proof = leave && s.active.includes("A04") ? proofOf(leave.values) : null
    if (proof) s = this.run(() => act(g, s, role, day, { box: "A04", values: proof, byName: persona(role) }, kind))
    const last = await this.repo.lastNo(g.sys.prefix, tx)
    const no = `${g.sys.prefix}${String(Number(last?.slice(g.sys.prefix.length) ?? 0) + 1).padStart(3, "0")}`
    await this.repo.create({ no, system: key, kind: kind.key, title: titleFor(kind, p?.name, day, s.values), personId: p?.id ?? null, status: s.status, data: { ...s, v: 1 }, createdAt: toDate(day), updatedAt: toDate(day), sort: sortKey() }, tx)
    return { no }
  }

  async detail(key: string, no: string, role: RoleKey): Promise<WorkDetailDto> {
    const [row, people, posts] = await Promise.all([this.repo.one(no), this.people(), READS_CHART.includes(key) ? this.org.positions() : []])
    if (!row || row.system !== key || !fits(row)) throw notFound("งานนี้")
    const g = graph(key)
    const s = row.data as Stored
    // what a plan is chosen from, for the one who makes it: the levels of the evaluation and the courses still to begin
    const planning = key === "develop" && row.personId && s.active.includes("A10") && isMine(g, "A10", role, row.personId)
    const [results, plan] = await Promise.all([this.resultsFor(row), planning ? this.perf.planFor(row.personId!) : undefined])
    const kind = g.sys.kinds.find((k) => k.key === row.kind)
    const flows = kind ? stagesOf(g, kind) : []
    const now = s.active[0] ? box(g, s.active[0]).flow : null
    const at = now ? flows.indexOf(now) : flows.length
    const connector = (e: LogEntry, i: number) => e.auto && ["start", "end"].includes(box(g, e.box).kind) && !(s.status === "done" && i === s.log.length - 1)
    const log: WorkLogDto[] = s.log.filter((e, i) => !connector(e, i)).map((e: LogEntry) => ({
      box: e.box,
      title: passedTitle(g, e),
      text: plain(box(g, e.box).text),
      laneName: isPerson(e.by) ? (!e.auto && who(g, e.box) === "emp" && e.by !== "emp" ? `บันทึกแทน${(row.personId && people.get(row.personId)?.name) || "เจ้าของเรื่อง"}` : laneText(g, e.box)) : e.by === "out" ? plain(box(g, e.box).lane) : "ระบบ",
      byName: e.byName ?? (isPerson(e.by) ? persona(e.by) : e.by === "out" ? plain(box(g, e.box).lane) : "ระบบ"),
      choice: e.choice ?? null,
      note: e.note ?? null,
      values: inOrder(key, e.values ?? {}).map(([k, value]) => ({ label: nameOfValue(k, key), value: said(value) })),
      at: e.at,
      auto: !!e.auto,
    }))
    const summary = this.summary(row, people, role)
    const seat = posts.find((p) => p.no === summary.post)
    return {
      ...summary,
      tasks: s.active.map((b) => this.task(g, s, b, role, row.personId, this.paperCtx(row, s, people, false, results), kind, seatsOf(posts, row.personId), plan)),
      log,
      stages: key === "career" ? careerStages(s.active, s.log, s.status === "open") : key === "pay" && row.kind === "round" ? roundStages({ open: s.status === "open", active: s.active }, [...people.values()].filter((x) => x.postNo && inService(x.status))).map((x) => ({ title: x.label, note: x.people, state: x.state })) : flows.length > 1 ? flows.map((f, i) => ({ title: stageTitle(g, f), state: s.status === "done" || i < at ? "done" : i === at ? "now" : "next" })) : [],
      // boxes on one screen share its title: each is listed once
      ahead: s.status === "done" ? [] : [...new Map(aheadOf(g, s, 8, kind).map((b) => [titleOf(g, b), { title: titleOf(g, b), laneName: laneText(g, b) }])).values()].filter((a) => !s.active.some((b) => titleOf(g, b) === a.title)).slice(0, 5),
      source: [...new Set(g.flows.filter((f) => flows.includes(f.id)).map((f) => f.source))],
      papers: this.papersSoFar(g, row, s, people, results),
      outcome: key === "career" ? careerOutcome(this.paperCtx(row, s, people, true, results), s.status === "open") : (s.outcome ?? refusedOutcome(key, s.log, s.status === "open")),
      ...(seat ? { seat: { no: seat.no, title: seat.fullTitle, unit: seat.unitName, unitId: seat.unitId, open: !!seat.vacancy } } : {}),
    }
  }

  /** The person's results in the evaluation system, which only a promotion is checked against. */
  private async resultsFor(row: Pick<WorkRow, "system" | "personId">, tx?: Tx): Promise<Record<string, string> | undefined> {
    return row.system === "career" && row.personId ? (await this.repo.results(row.personId, tx)).get(row.personId) : undefined
  }

  /** The papers of the boxes passed so far, oldest first, each as signed. */
  private papersSoFar(g: Graph, row: WorkRow, s: Stored, people: Awaited<ReturnType<WorkService["people"]>>, results?: Record<string, string>): WorkDetailDto["papers"] {
    const ctx = this.paperCtx(row, s, people, true, results)
    // a paper that several steps show (a leave form, then its comment, then its approval) is listed once
    // a paper the waiting step still works on (a draft order awaiting its signature) is shown there, not here
    const open = this.paperCtx(row, s, people, false)
    const draft = new Set(s.active.flatMap((b) => papersOf(g.sys.key as WorkSystemKey, b, open).map((d) => d.label)))
    const seen = new Map<string, WorkDetailDto["papers"][number]>()
    for (const e of s.log) {
      // the papers this step still worked on: an order is drafted, approved, then signed
      const mine = new Set(papersOf(g.sys.key as WorkSystemKey, e.box, open).flatMap((d) => (d.dir === "out" && !d.signed ? [d.label] : [])))
      for (const doc of papersOf(g.sys.key as WorkSystemKey, e.box, ctx)) {
        if (draft.has(doc.label)) continue
        // named and dated by the step that signed it, or that took it in; drawn as the last step showed it
        const before = seen.get(doc.label)
        const by = !before || mine.has(doc.label) ? { box: e.box, title: passedTitle(g, e), at: e.at } : before
        seen.set(doc.label, { ...by, docs: [{ ...doc, signed: true }] })
      }
    }
    return [...seen.values()]
  }

  async act(key: string, no: string, input: WorkActInput, role: RoleKey, tx?: Tx): Promise<void> {
    const row = await this.repo.one(no, tx)
    if (!row || row.system !== key || !fits(row)) throw notFound("งานนี้")
    const g = graph(key)
    const s = row.data as Stored
    const kind = g.sys.kinds.find((k) => k.key === row.kind)
    let step = { ...input, byName: persona(role) }
    let next = this.run(() => act(g, s, role, today(), step, kind))
    if (key === "career") {
      // whose turn it is was settled above; now what was sent, and what the system finds from the records (A05)
      const [people, results] = await Promise.all([this.people(tx), this.resultsFor(row, tx)])
      const ctx = this.paperCtx(row, s, people, false, results)
      step = { ...step, values: this.run(() => careerInput(input.box, input.choice, input.values, ctx)), checks: { A05: careerCheck(ctx) } }
      next = this.run(() => act(g, s, role, today(), step, kind))
    }
    if (key === "leave" && row.personId && kind) {
      const person = (await this.people(tx)).get(row.personId)
      if (person) {
        step = { ...step, ...this.leaveSent(kind.key, input.box, input.values, s.values, person, today(), input.checks) }
        next = this.run(() => act(g, s, role, today(), step, kind))
      }
    }
    if (key === "develop") {
      // a plan made anew leaves nothing of the one before it; the way it chose answers the system's question at A20
      const remade = input.box === "A10"
      const values = remade ? this.run(() => planInput(input.values, today())) : input.values
      const from = remade ? { ...s, values: planClear(s.values) } : s
      step = { ...step, values, checks: { ...input.checks, ...planChecks({ ...from.values, ...values }) } }
      next = this.run(() => act(g, from, role, today(), step, kind))
    }
    if (key === "relocate" && kind && !recordFor(g, input.box, role, row.personId)) {
      step = { ...step, values: await this.moveSent(g, kind, input.box, input.values ?? {}, s, row.personId, tx, input.choice === "อนุมัติ" ? no : undefined) }
      next = this.run(() => act(g, s, role, today(), step, kind))
    }
    if (key === "exit") this.exitSent(input.box, input.values ?? {}, { values: s.values, sentAt: s.log[0]?.at.slice(0, 10) })
    // what the boxes just passed change outside this work goes with it, all or nothing
    const end = mayEnd(key, next.log.slice(s.log.length)) ? await this.endOf(row, s, next, tx) : undefined
    const save = async (t?: Tx) => {
      const ok = await this.repo.move(no, s.v, { status: next.status, data: { ...next, ...(end?.outcome ? { outcome: end.outcome } : {}), v: s.v + 1 }, updatedAt: toDate(today()) }, t)
      if (!ok) throw new DomainError("moved_meanwhile", 409, "มีผู้ดำเนินการงานนี้ไปแล้ว กรุณาเปิดหน้าใหม่")
      for (const e of end?.effects ?? []) await this.apply(e, no, t!)
    }
    if (end?.effects.length && !tx) await this.repo.transaction(save)
    else await save(tx)
  }

  /** The days and reasons of a resignation, held to the regulation. */
  private exitSent(box: string, sent: Record<string, string>, before: { values: Record<string, string>; sentAt?: string }): void {
    const problem = exitProblem(box, sent, before, today())
    if (problem) throw new DomainError(problem.code, 422, problem.message)
  }

  /** What a step of a move records, held to the posts the chart offers; `approve` is the work's number at T12's yes. */
  private async moveSent(g: Graph, kind: KindDef, box: string, sent: Record<string, string>, s: Pick<WorkState, "log" | "values">, personId: string | null, tx?: Tx, approve?: string): Promise<Record<string, string>> {
    const posts = await this.org.positions(tx)
    const form: MoveForm = { kind: kind.key, box, line: lineOf(kind.key, s.log), me: seatsOf(posts, personId).me, posts, values: s.values }
    const taken = approve ? approveProblem(form, approve) : null
    if (taken) throw new DomainError("post_taken", 409, taken)
    return this.run(() => moveInput(sent, asksOf(g, box, s.values), form))
  }

  /** What the end of a step changes in the chart and in people's records (`effects.ts`), worked out from both as they stand. */
  private async endOf(row: WorkRow, before: Stored, next: WorkState, tx?: Tx) {
    const [people, posts] = await Promise.all([this.people(tx), this.org.positions(tx)])
    const s: Stored = { ...before, ...next }
    return endOf(row.system, {
      no: row.no, kind: row.kind, fresh: next.log.slice(before.log.length).map((e) => e.box), line: lineOf(row.kind, next.log),
      paper: this.paperCtx(row, s, people, true), me: seatsOf(posts, row.personId).me, posts,
    })
  }

  private async apply(e: Effect, no: string, tx: Tx): Promise<void> {
    const day = today()
    switch (e.do) {
      case "keep":
        if (!(await this.org.keepFor(e.post, no, tx))) throw new DomainError("post_taken", 409, "ตำแหน่งที่เลือกเพิ่งมีเรื่องอื่นเข้ามา กรุณาเปิดหน้าใหม่")
        return
      case "past":
        return this.repo.keepPost(e.person, e.was, tx)
      case "vacate":
        return this.org.setOccupant(e.post, null, tx)
      case "abolish":
        return this.org.abolish(e.post, no, tx)
      case "release":
        return this.org.release(e.post, no, tx)
      case "seat":
        return this.org.seat(e.post, e.person, { ...(e.title ? { title: e.title } : {}), ...(e.level ? { level: e.level } : {}) }, tx)
      case "record":
        return e.status ? this.profile.changeStatus(e.person, e.status, { at: day, type: e.type, text: e.text }, tx) : this.profile.addLedger(e.person, { at: day, type: e.type, text: e.text }, tx)
      case "close":
        return this.profile.closeAccount(e.person, tx)
      case "join":
        return this.profile.createFromTransfer({ ...e.person, otherDept: null, fromDept: e.fromDept, at: day, text: e.text }, tx)
    }
  }

  /** A step of a leave request as it is recorded, with the checks the system answers from it. */
  private leaveSent(kind: string, box: string, sent: Record<string, string> | undefined, before: Record<string, string>, p: { id: string; startedAt: string }, day: string, checks?: Record<string, string>) {
    const values = this.run(() => leaveInput(kind, box, sent ?? {}, p, day))
    return { values, checks: { ...checks, ...leaveChecks(kind, { ...before, ...values }, p, day) } }
  }

  private run<T>(f: () => T): T {
    try {
      return f()
    } catch (e) {
      if (e instanceof WorkError) throw new DomainError(e.code, e.code === "not_your_turn" || e.code === "not_starter" ? 403 : 422, e.message)
      throw e
    }
  }

  clear(tx: Tx) {
    return this.repo.clear(tx)
  }

  /**
   * The systems with no work their flows can read: a database seeded before a system was added, or before the SA redrew
   * its flow (`fits`), gets that system's demo work on start.
   */
  async unseeded(): Promise<WorkSystemKey[]> {
    const have = new Set((await this.repo.all()).filter(fits).map((r) => r.system))
    return WORK_SYSTEMS.filter((k) => !have.has(k))
  }

  /**
   * [mock] Demo work: each kind of each system once, moved on by the usual way a few steps so every role has
   * something waiting. Work about a civil servant whose own steps come up is about the role's persona (`EMP_PERSON`).
   * Worked out in memory and written in one statement: the database is ~200 ms away, and a reset must stay quick.
   * Runs on systems with no work only: all of them after a reset, numbered from 001; on start (`only` given), those a
   * database has no readable work of, numbered after whatever an earlier draft of the flow left there (`fits`).
   */
  async seed(tx: Tx, only?: readonly WorkSystemKey[]): Promise<void> {
    const people = [...(await this.people(tx)).values()].filter((p) => inService(p.status) && p.unit)
    if (!people.length) return
    // a seeded move names real posts of the chart, and a plan of the workforce one of its divisions
    const posts = (only ?? WORK_SYSTEMS).some((k) => READS_CHART.includes(k)) ? await this.org.positions(tx) : []
    const used = new Map<string, number>()
    if (only)
      for (const r of await this.repo.all(undefined, tx)) {
        const m = /^([A-Z]+)(\d+)$/.exec(r.no)
        if (m) used.set(m[1]!, Math.max(used.get(m[1]!) ?? 0, Number(m[2])))
      }
    // the persona's own record; any person in service if the data were changed and it is gone
    const self = people.find((p) => p.id === EMP_PERSON) ?? people[0]!
    const peers = people.filter((p) => p.id !== self.id && p.title === self.title && p.level === self.level)
    const steps: Record<string, number> = {
      "develop/idp": 4, "probation/prb": 3, "hipps/join": 0, "hipps/leave": 0, "pay/round": 7, "pay/claim": 0, "pay/defer": 0, "discipline/case": 5, "grievance/case": 1, "appeal/case": 3,
      // the six of 21 Dec 2026 night: each role has a step waiting (the owner's own training leave waits on their report)
      "leave/study": 2, "career/promote": 1, "qual/cert": 1, "exit/perf": 1,
      // the two of 22 Dec 2026, as the SA redrew them that afternoon (the starter's own first step is done on starting, so
      // these count the steps after it): the year's plan waits at the executive's approval (W07), a second request for
      // posts at สบค.'s plan (W04, in `more`); the persona's own request waits at สบค. (T02), a letter asking for one of
      // the office's people at the director (T08), a taking-in at the executive (T12)
      "workforce/plan": 4, "relocate/request": 0, "relocate/named": 2, "relocate/incoming": 4,
      // ค่าล่วงเวลา (22 Dec 2026): the persona's own request approved and waiting for them to work and stamp (B09), their
      // day away on duty at their own answer (B18), the month's evidence at สบค.'s cut of duplicates (C11), the year's
      // settings in force
      "overtime/request": 1, "overtime/travel": 0, "overtime/claim": 0, "overtime/setup": 99,
    }
    // [mock] who the seeded work is about, where the starter's own person would not fit: leave for a birth, a
    // call-up or an ordination is a man's or a woman's; the persona's own resignation or transfer would end the demo's
    // person. What asks nothing more of its owner is about someone else too: one civil servant had eighteen matters
    const about: Record<string, "self" | "man" | "woman" | "other" | "peer" | "talent"> = {
      "leave/maternity": "woman", "leave/paternity": "man", "leave/spouse": "woman", "leave/ordain": "man", "leave/military": "man", "leave/intl": "other", "leave/rehab": "other", "leave/recall": "other",
      "leave/cancel": "peer", "pay/defer": "peer",
      "career/promote": "self", "decor/nominate": "self", "exit/resign": "other",
      "relocate/request": "peer", "relocate/named": "other",
      "overtime/request": "self", "overtime/travel": "self",
      "hipps/leave": "talent",
    }
    const day = today()
    const rows: Parameters<WorkRepository["createMany"]>[0] = []
    // [mock] one more piece of work in each part of the menu's third level that the first would leave empty, about
    // another person, walked by the usual choices until it waits in that part
    const extra: Record<string, string[]> = { "develop/idp": ["plan", "record"], "discipline/case": ["punish"], "decor/nominate": ["nominate"] }
    // [mock] and one in each stage of the page of HiPPS and วินัย (`boards/stage-board.ts`) the rest leave empty, about
    // someone the stage could be about; chosen without `i`, so the people of the other systems' work stay as they were
    const inStage: Partial<Record<WorkSystemKey, { kind: string; stage: number; who: RegExp }>> = {
      hipps: { kind: "join", stage: 1, who: /ชำนาญการ$/ },
      discipline: { kind: "case", stage: 0, who: /ชำนาญงาน$/ },
    }
    // [mock] more pieces of a kind about other people, each walked the given number of steps, so each role of the system
    // has one: requests to work overtime waiting at the executive's approval (B06) and at the requester's report (B11); a
    // second request for posts at สบค.'s plan (W04)
    const more: Record<string, number[]> = { "overtime/request": [0, 3], "workforce/plan": [1] }
    // [mock] the way a seeded piece takes at a choice where the usual one would tell another story: the letter asking for
    // one of the office's people is a transfer out, so it waits at the director (T08)
    const paths: Record<string, Record<string, string>> = { "relocate/named": { T02: "การโอน (ภายนอกกรม)" } }
    let i = 0
    // nobody but the persona is given two matters, a transfer beside the return of a decoration on their death: from the
    // place in the pool, the next who has none
    const free = (pool: typeof people, at: number) => [...pool.slice(at), ...pool.slice(0, at)].find((x) => !rows.some((r) => r.personId === x.id)) ?? pool[at]!
    for (const key of only ?? WORK_SYSTEMS) {
      const g = graph(key)
      let n = used.get(g.sys.prefix) ?? 0
      const others = people.filter((x) => x.id !== self.id)
      // [mock] what each seeded piece is about, where the kind asks it: the first of its list, then others down it
      let nth = 0
      const walker = (kind: KindDef) => {
        const starter = kind.starts[0]!
        return (p: (typeof people)[number] | undefined, until: (s: WorkState, step: number) => boolean) => {
          // a start that is the starter's own step answers the decision taken with it, as its form does
          const first = isPerson(who(g, kind.entry)) ? decidedWith(g, kind.entry) : null
          const pickAt = (d: string) => paths[`${key}/${kind.key}`]?.[d] ?? usualFor(g, kind, d)
          const about = kind.about ? { [kind.about.key]: kind.about.options[(nth++ * 3) % kind.about.options.length]!.name } : {}
          const leave = key === "leave" && p ? leaveSample(kind.key, kind.entry, p, day) : null
          // the first plan of the workforce is the whole office's, the next a division's
          const whole = !rows.some((r) => r.system === key)
          const move = (b: string) => (key === "relocate" ? moveSample(kind.key, b, seatsOf(posts, p?.id ?? null).me, posts) : key === "exit" ? exitSample(kind.key, b, day) : key === "workforce" ? staffingSample(b, whole, posts, day) : {})
          // what the owner did is under their own name, whoever they are
          const by = (r: RoleKey) => (r === "emp" && p ? p.name : persona(r))
          let s = start(g, kind, starter, day, { values: { ...about, ...leave?.values, ...move(kind.entry) }, checks: leave?.checks ?? {}, choice: first ? pickAt(first) : undefined, byName: by(starter) })
          for (let step = 0; step < 300 && s.active[0] && !until(s, step); step++) {
            const b = s.active[0]
            const d = decidedWith(g, b)
            const r = who(g, b) as RoleKey
            // a plan is the persona's from the level the evaluation's seed gives them, or anyone's from what their post asks
            const values = key === "develop" && b === "A10" ? planSample({ postLevel: p?.level ?? "", level: p?.id === EMP_PERSON ? 2 : null }, day) : move(b)
            s = act(g, s, r, day, { box: b, choice: d ? pickAt(d) : undefined, values, checks: key === "develop" ? planChecks(s.values) : undefined, byName: by(r) }, kind)
          }
          rows.push({ no: `${g.sys.prefix}${String(++n).padStart(3, "0")}`, system: key, kind: kind.key, title: titleFor(kind, p?.name, day, s.values), personId: p?.id ?? null, status: s.status, data: { ...s, v: 1 }, createdAt: toDate(day), updatedAt: toDate(day), sort: sortKey() + rows.length })
        }
      }
      for (const kind of g.sys.kinds) {
        const starter = kind.starts[0]!
        const walk = walker(kind)
        const like = (re: RegExp) => others.filter((x) => re.test(x.name))
        const pick = (pool: typeof people) => {
          const from = pool.length ? pool : others.length ? others : people
          return free(from, (++i * 7) % from.length)
        }
        const wanted = about[`${key}/${kind.key}`]
        const p =
          kind.subject !== "person" ? undefined
          : wanted === "self" ? self
          : wanted === "man" ? pick(like(/^นาย/))
          : wanted === "woman" ? pick(like(/^นาง/))
          : wanted === "other" ? pick(others)
          // a colleague of the persona's own line and level, who can go where they could; chosen without `i`, as above
          : wanted === "peer" ? (peers.length ? free(peers, hash(`${key}/${kind.key}`) % peers.length) : pick(others))
          // whoever leaves HiPPS is of the level it is for, and not the person seeded into its selection
          : wanted === "talent" ? (others.find((x) => /ชำนาญการ$/.test(x.level)) ?? self)
          : starter === "emp" || key === "discipline" || key === "probation" || key === "hipps" ? self : free(people, (++i * 7) % people.length)
        walk(p, (_s, step) => step >= (steps[`${key}/${kind.key}`] ?? 0))
        for (const k of more[`${key}/${kind.key}`] ?? []) walk(kind.subject === "person" ? pick(others) : undefined, (_s, step) => step >= k)
        for (const partKey of extra[`${key}/${kind.key}`] ?? []) {
          const part = g.sys.parts?.find((x) => x.key === partKey)
          if (!part?.at) continue
          const other = kind.subject === "person" && others.length ? free(others, (++i * 11) % others.length) : undefined
          walk(other, (s) => !!s.active[0] && part.at!(s.active[0]))
        }
      }
      const gap = inStage[key]
      const someone = gap && others.filter((x) => gap.who.test(x.level) && x.photo !== self.photo)[1]
      if (gap && someone) walker(kindOf(g.sys, gap.kind))(someone, (s) => stageOfBox(key as PathKey, s.active[0]!) === gap.stage)
    }
    await this.repo.createMany(rows, tx)
  }
}
