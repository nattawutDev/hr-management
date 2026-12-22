// Turns a box's guide (task-guide.ts) into what the screen shows for one case: the words in braces filled in from the
// case, and a plain sentence on where the case goes next, read from the SA's routes. Pure.
import { type DocSampleDto, type StepFieldDto, type StepTaskDto, laneName } from "@mofhr/contracts"
import type { Flow, Step } from "./flow"
import { END_NOTES, GUIDES, type Guide } from "./task-guide"

/** What a case's ending means, where this system has written it (see `END_NOTES`). */
export const endNote = (box: string): string | undefined => END_NOTES[box]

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
  if (links.some((l) => !flow.byId.has(l.to))) return "ช่องทางนี้ยังไม่อยู่ในงานสรรหาของต้นแบบ เปิดได้จากเมนูสรรหาและบรรจุ"
  const targets = links.flatMap((l) => landing(flow, l.to))
  if (!targets.length) return "งานสรรหานี้สิ้นสุด"
  const one = (t: Step): string => (t.kind === "end" ? `งานสิ้นสุด: ${plain(t.text)}` : `${t.lk === "sys" ? "ระบบ" : laneName(t.lk)} · ${fill(guideOf(t).title, c)}`)
  return targets.length === 1 ? `งานถัดไป: ${one(targets[0]!)}` : `เริ่ม ${targets.length} งานพร้อมกัน: ${targets.map(one).join(" / ")}`
}

export function fieldsOf(s: Step, c: TaskContext): StepFieldDto[] {
  return (guideOf(s).fields ?? []).map((f) => ({ key: f.key, label: f.label, kind: f.kind, options: f.options ?? [], sample: fill(f.sample, c, f.kind === "date"), hint: f.hint ?? null }))
}

export function taskOf(flow: Flow, s: Step, c: TaskContext, decision: boolean): StepTaskDto {
  const g = guideOf(s)
  const doc = (t: string): string => fill(t, c)
  return {
    title: fill(g.title, c), todo: g.todo.map((t) => fill(t, c)),
    docs: (typeof g.docs === "function" ? g.docs(c) : (g.docs ?? [])).map((d) =>
      dress({ ...d, no: doc(d.no), date: doc(d.date), from: doc(d.from), to: doc(d.to), subject: doc(d.subject), body: d.body.map(doc), signer: doc(d.signer), stamp: d.stamp ? doc(d.stamp) : null, ...(d.table ? { table: { head: d.table.head.map(doc), rows: d.table.rows.map((r) => r.map(doc)) } } : {}) }),
    ),
    fields: fieldsOf(s, c),
    done: g.done ?? "บันทึกว่าดำเนินการแล้ว",
    next: decision ? "" : nextText(flow, s.id, null, c),
    link: g.link && (c.person || !g.link.href.includes("{person}")) ? { href: fill(g.link.href, c), label: g.link.label, aid: g.link.aid ?? false } : null,
  }
}

const OFFICE = "สำนักงานปลัดกระทรวงการคลัง"
/** [mock] Who signs for each post in the sample papers: the demo's own personas, and invented names for the rest. */
const SIGNERS: [RegExp, string][] = [
  [/^ปลัดกระทรวงการคลัง/, "นายประสิทธิ์ ตัวอย่างดี"],
  [/^รองปลัดกระทรวงการคลัง/, "นายสมชาย ใจดี"],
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

/** The form's sample values, as a person who accepts them would send it (a choice takes its first option). */
export function samplesOf(s: Step, c: TaskContext): Record<string, string> {
  return Object.fromEntries(fieldsOf(s, c).map((f) => [f.key, f.sample || f.options[0] || ""]).filter(([, v]) => v))
}

/** Keep only what the step's form asks for, trimmed; a choice outside a field's options and a malformed date are dropped. */
export function cleanFields(s: Step, c: TaskContext, raw: Record<string, string> | undefined): Record<string, string> | null {
  if (!raw) return null
  const out: Record<string, string> = {}
  for (const f of fieldsOf(s, c)) {
    const v = (raw[f.key] ?? "").trim()
    if (!v) continue
    if (f.kind === "select" && !f.options.includes(v)) continue
    if (f.kind === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) continue
    out[f.key] = v
  }
  return Object.keys(out).length ? out : null
}

/** What was recorded, with each field's label, for the history. */
export function labelled(s: Step, data: Record<string, string> | null | undefined): { label: string; value: string }[] {
  if (!data) return []
  const fields = guideOf(s).fields ?? []
  return Object.entries(data).map(([key, value]) => {
    const f = fields.find((x) => x.key === key)
    return { label: f?.label ?? key, value: f?.kind === "date" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? longDate(value) : value }
  })
}
