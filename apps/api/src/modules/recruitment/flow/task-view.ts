// Turns a box's guide (task-guide.ts) into what the screen shows for one case: the words in braces filled in from the
// case, and a plain sentence on where the case goes next, read from the SA's routes. Pure.
import { type DocSampleDto, type StepFieldDto, type StepTaskDto, laneName } from "@mofhr/contracts"
import type { Flow, Step } from "./flow"
import type { CaseState } from "./machine"
import { FULL } from "./marks"
import { END_NOTES, type Field, GUIDES, type Guide, noticeDrafts } from "./task-guide"

/**
 * What a case's ending means (`END_NOTES`). After the appointment three branches run side by side and the box that
 * closes the case is only the last of them: an order to leave the service, on either branch, is what the case came to.
 */
export function endNote(k: Pick<CaseState, "outcome" | "log">): string | undefined {
  const box = ["B26", "B33", "B31"].find((b) => k.log.some((e) => e.box === b)) ?? k.outcome
  return box ? END_NOTES[box] : undefined
}

export interface TaskContext {
  caseNo: string
  position: string
  no: string
  unit: string
  agency: string
  candidate: string
  rank: string
  count: string
  /** The competitive exam: how many reached 60% of both parts. */
  passed?: string
  /** What the person being appointed is called in the order: chosen from a list, or passed the competitive exam. */
  chosen?: string
  /** profile_person.id of the appointee, once there is one. */
  person: string
  today: string
  /** What the unit recorded when it reported the vacancy (box A01): the papers of the case are made from it. `memoDate` as a letter writes it. */
  notice?: { cause: string; memoNo: string; memoDate: string } | null
  /** The cause as box A02 words it (the SA's three), and the name of the file the unit attached. */
  cause?: string
  memofile?: string
  // what the case has recorded, for whoever decides (`facts` in the guide)
  /** The cause as it was given, by the unit or at box A02; null when nobody gave one. */
  why?: string | null
  /** Where the money comes from (box A03). */
  budget?: string | null
  /** The chart's note that the post has no money for it. */
  blockNote?: string | null
  /** Why the case is back at the choice of a channel. */
  back?: string | null
  /** The last day of the list in use, as a letter writes it. */
  expires?: string | null
  /** Those who passed, best first, once they are marked (box B06). */
  ranked?: { name: string; score: number }[] | null
  /** Why the person being called has lost their right, as the system found it (boxes B10, B16). */
  lost?: string | null
}

const plain = (html: string): string => html.replace(/<[^>]+>/g, "")
const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]
function shift(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
/** "2026-12-10" → "10 ธันวาคม 2569", as a letter writes its date. */
export function longDate(day: string): string {
  const [y, m, d] = day.split("-").map(Number)
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${(y ?? 0) + 543}`
}

/** Fill the words in braces. `iso` keeps dates as YYYY-MM-DD (a date field's value); otherwise they read as on a letter. */
export function fill(tpl: string, c: TaskContext, iso = false): string {
  const year = Number(c.today.slice(0, 4)) + 543
  return tpl.replace(/\{([a-z]+)([+-]\d+)?\}/g, (whole, key: string, off?: string) => {
    const n = off ? Number(off) : 0
    if (key === "today") return iso ? shift(c.today, n) : longDate(shift(c.today, n))
    if (key === "year") return String(year + n)
    if (key === "case") return c.caseNo
    if (key === "cause") return c.cause ?? "ลาออก"
    if (key === "memofile") return c.memofile ?? `หนังสือแจ้งตำแหน่งว่าง-${c.no}.pdf`
    if (key === "chosen") return c.chosen ?? "ผู้ได้รับการคัดเลือก"
    if (key === "passed") return c.passed ?? "–"
    if (key === "lost") return c.lost ?? ""
    if (key === "called") return c.rank === "–" ? c.candidate : `${c.candidate} (ลำดับที่ ${c.rank})`
    const v = (c as unknown as Record<string, string>)[key]
    return v === undefined ? whole : v
  })
}

export function guideOf(s: Step): Guide {
  return GUIDES[s.id] ?? { title: plain(s.text), todo: [] }
}

/** The boxes a link really lands on: start and end boxes that lead on are connectors, passed straight through. */
function landing(flow: Flow, to: string, seen = new Set<string>()): Step[] {
  const s = flow.byId.get(to)
  if (!s || seen.has(to)) return []
  seen.add(to)
  if ((s.kind === "start" || s.kind === "end") && s.main.some((m) => flow.byId.has(m.to))) return s.main.flatMap((m) => landing(flow, m.to, seen))
  return [s]
}

/** Where the case goes when `box` is completed (along `choice` at a decision), in the words of the next task. */
export function nextText(flow: Flow, box: string, choice: number | null, c: TaskContext): string {
  const s = flow.byId.get(box)!
  const links = choice === null ? s.main : s.main[choice] ? [s.main[choice]!] : []
  if (links.some((l) => !flow.byId.has(l.to))) return "ช่องทางนี้ไม่ได้ทำต่อในงานสรรหานี้ เปิดได้จากเมนูสรรหาและบรรจุ"
  const targets = links.flatMap((l) => landing(flow, l.to))
  if (!targets.length) return "งานสรรหานี้สิ้นสุด"
  const one = (t: Step): string => (t.kind === "end" ? `งานสิ้นสุด: ${plain(t.text)}` : `${t.lk === "sys" ? "ระบบ" : laneName(t.lk)} · ${fill(guideOf(t).title, c)}`)
  if (targets.length === 1) return targets[0]!.kind === "end" ? one(targets[0]!) : `งานถัดไป: ${one(targets[0]!)}`
  return `เริ่ม ${targets.length} งานพร้อมกัน: ${targets.map(one).join(" / ")}`
}

const asked = (s: Step): Field[] => guideOf(s).fields ?? []
const drawn = (f: Field, c: TaskContext): StepFieldDto => ({ key: f.key, label: f.label, kind: f.kind, options: f.options ?? [], sample: fill(f.sample, c, f.kind === "date"), hint: f.hint ?? null })
/** The plain fields of a step's form: what one way out alone asks for, and what a part of its own records, are not among them. */
export function fieldsOf(s: Step, c: TaskContext): StepFieldDto[] {
  return asked(s).filter((f) => f.on === undefined && !f.own).map((f) => drawn(f, c))
}
/** What is asked for when a way out is taken: what that way needs, else the reason when it is not the one the system proposes. */
export function askedWith(s: Step, c: TaskContext, index: number, propose: number | null): StepFieldDto[] {
  const own = asked(s).filter((f) => f.on === index)
  return (own.length || propose === null || propose === index ? own : asked(s).filter((f) => f.on === "other")).map((f) => drawn(f, c))
}
/** What an answer other than the system's still owes: the reason, or what the person lost their right by. Null when nothing is owed. */
export function reasonOwed(s: Step, c: TaskContext, index: number, propose: number | null, given: Record<string, string> | null): string | null {
  if (propose === null || propose === index) return null
  const f = askedWith(s, c, index, propose).find((x) => !given?.[x.key])
  return f ? `คำตอบนี้ต่างจากที่ระบบเสนอ ${f.kind === "select" ? `เลือก${f.label}` : "ใส่เหตุผล"}ก่อน แล้วกดอีกครั้ง` : null
}

type Paper = DocSampleDto
/** A paper of the guide with the case's words in it, dressed as the real one. */
function written(d: Paper, c: TaskContext): Paper {
  const doc = (t: string): string => fill(t, c)
  return dress({ ...d, no: doc(d.no), date: doc(d.date), from: doc(d.from), to: doc(d.to), subject: doc(d.subject), body: d.body.map(doc), signer: doc(d.signer), stamp: d.stamp ? doc(d.stamp) : null, ...(d.table ? { table: { head: d.table.head.map(doc), rows: d.table.rows.map((r) => r.map(doc)) } } : {}) })
}
/** The unit's notice as it will read, for each cause: `{memoNo}` and `{memoDate}` are left for the page to fill in as they are typed. */
export const noticePreview = (c: TaskContext): { cause: string; docs: Paper[] }[] => noticeDrafts().map((n) => ({ cause: n.cause, docs: n.docs.map((d) => written(d, c)) }))

export function taskOf(flow: Flow, s: Step, c: TaskContext, decision: boolean): StepTaskDto {
  const g = guideOf(s)
  return {
    title: fill(g.title, c), todo: g.todo.map((t) => fill(t, c)),
    docs: (typeof g.docs === "function" ? g.docs(c) : (g.docs ?? [])).map((d) => written(d, c)),
    fields: fieldsOf(s, c),
    done: g.done ?? (decision ? "บันทึกผล" : "บันทึกว่าดำเนินการแล้ว"),
    next: decision ? "" : nextText(flow, s.id, null, c),
    link: g.link && (c.person || !g.link.href.includes("{person}")) ? { href: fill(g.link.href, c), label: g.link.label, aid: g.link.aid ?? false } : null,
  }
}

const OFFICE = "สำนักงานปลัดกระทรวงการคลัง"
/** [mock] Who signs for each post in the sample papers: the two at the top as the chart has them (posts 1 and 2; `pnpm e2e` compares), the demo's own personas, and invented names for the rest. */
const SIGNERS: [RegExp, string][] = [
  [/^ปลัดกระทรวงการคลัง/, "นายสมชาย ใจดี"],
  [/^รองปลัดกระทรวงการคลัง/, "นายเอกชัย มณีมหาโชค"],
  [/สำนักบริหารทรัพยากรบุคคล/, "นางสาวอรุณี มีสุข"],
  [/^ประธานกรรมการ/, "นายวิชัย ปัญญาดี"],
  [/^ผู้อำนวยการ/, "นายธนพล ศรีสุข"],
  [/^อธิบดี/, "นางวรรณา สมมติวงศ์"],
]
/**
 * What an official paper carries besides its text, so that a sample reads like the real thing: the signer's name
 * under the signature, the office's address on an external letter, the office that owns the matter at its foot, the
 * telephone on a memorandum. [mock] Names and telephone numbers are invented; a guide may set its own.
 */
function dress(d: DocSampleDto): DocSampleDto {
  const ours = d.from.includes(OFFICE) || d.from.includes("สำนักบริหารทรัพยากรบุคคล")
  const out: DocSampleDto = { ...d, signerName: d.signerName ?? SIGNERS.find(([post]) => post.test(d.signer))?.[1] ?? "นายสมศักดิ์ รักงาน" }
  if (d.form === "memo") out.tel = d.tel ?? (ours ? "0 2555 0100 ต่อ 2412" : "0 2555 0100 ต่อ 3105")
  if (d.form === "letter" && ours) {
    out.address = d.address ?? ["ถนนพระรามที่ 6 กทม. 10400"]
    out.contact = d.contact ?? ["สำนักบริหารทรัพยากรบุคคล", "โทร. 0 2555 0100 ต่อ 2412", "ไปรษณีย์อิเล็กทรอนิกส์ saraban-hr@mof.example"]
  }
  return out
}

/** The form's sample values, as a person who accepts them would send it (a choice takes its first option, a decision its first way out). */
export function samplesOf(s: Step, c: TaskContext): Record<string, string> {
  return Object.fromEntries(asked(s).filter((f) => !f.on).map((f) => drawn(f, c)).map((f) => [f.key, f.sample || f.options[0] || ""]).filter(([, v]) => v))
}

/** Keep only what the step's form asks for, trimmed; a choice outside a field's options and a malformed date are dropped. */
export function cleanFields(s: Step, c: TaskContext, raw: Record<string, string> | undefined): Record<string, string> | null {
  if (!raw) return null
  const out: Record<string, string> = {}
  for (const f of asked(s).map((x) => drawn(x, c))) {
    const v = (raw[f.key] ?? "").trim()
    if (!v) continue
    if (f.kind === "select" && !f.options.includes(v)) continue
    if (f.kind === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) continue
    out[f.key] = v
  }
  return Object.keys(out).length ? out : null
}

/** What was recorded, with each field's label, for the history: in the form's order, which the database does not keep. */
export function labelled(s: Step, data: Record<string, string> | null | undefined): { label: string; value: string }[] {
  if (!data) return []
  const fields = guideOf(s).fields ?? []
  const place = (key: string): number => { const i = fields.findIndex((f) => f.key === key); return i < 0 ? fields.length : i }
  // the sheet of marks is read in the table of names; the history says how many were marked
  const marked = Object.keys(data).filter((key) => /^m\d+$/.test(key))
  const rest = Object.entries(data).filter(([key]) => !marked.includes(key)).sort(([a], [b]) => place(a) - place(b)).map(([key, value]) => {
    const f = fields.find((x) => x.key === key)
    return { label: f?.label ?? key, value: f?.kind === "date" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? longDate(value) : said(key, value) }
  })
  return marked.length ? [...rest, { label: "ให้คะแนนแล้ว", value: `${marked.length} คน` }] : rest
}
/** "ความรู้:40|ทักษะ:60" → "ความรู้ 40 · ทักษะ 60" · a pass mark of "60" → "60 จาก 100". */
function said(key: string, value: string): string {
  if (key === "criteria") return value.split("|").map((x) => x.replace(/:(\d+)$/, " $1")).join(" · ")
  return key === "pass" && /^\d+$/.test(value) ? `${value} จาก ${FULL}` : value
}
