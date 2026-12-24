// The official papers of the work engine's steps (the lead, 22 Dec 2026: "เอกสารต้องเป็นเอกสารเหมือนจริง ทุกจุดที่เป็น
// เอกสารราชการ"). A system lists, by box, the papers that box receives or issues; each is made from the work's own data
// (the person, their post, what earlier steps recorded, the day each step was taken) and drawn on the web as an A4 sheet
// laid out by the Regulation on Correspondence (`shared/ui/doc-sample.tsx`). The words of a paper are this system's,
// never the SA's box text (rule 4: the box rides beside the paper, under "รายละเอียดขั้นตอน"). Pure.
// [mock] No file is read or made; signers' names, telephone numbers and document numbers are invented.
import type { DocSampleDto } from "@mofhr/contracts"

export const OFFICE = "สำนักงานปลัดกระทรวงการคลัง"
/** The office that keeps the records and writes most papers of these systems. */
export const HR = "สำนักบริหารทรัพยากรบุคคล ส่วนบริหารงานบุคคล"
export const HR_HEAD = "ผู้อำนวยการสำนักบริหารทรัพยากรบุคคล"
export const PERM_SEC = "ปลัดกระทรวงการคลัง"
export const DEPUTY = "รองปลัดกระทรวงการคลัง หัวหน้ากลุ่มภารกิจด้านบริหาร"
/** The signer of an order or a letter that the permanent secretary has delegated. */
export const FOR_PERM_SEC = "รองปลัดกระทรวงการคลัง ปฏิบัติราชการแทนปลัดกระทรวงการคลัง"
export const OCSC = "สำนักงาน ก.พ."

/** What a paper is made from. */
export interface PaperCtx {
  /** The work's number (LV001), used in document numbers. */
  no: string
  kind: string
  kindName: string
  /** Whom the work is about, with the post they hold; null for work about no one (a round, a plan). */
  person: { id?: string; name: string; title: string; unit: string; level: string; postNo: string; education?: string; startedAt?: string } | null
  /** A few people of the chart, in the order of their post numbers, for a list attached to an order. */
  roster: { id?: string; name: string; title: string; unit: string; level: string; postNo: string }[]
  /** Everyone holding a post, for a paper that lists the whole office (the month's evidence of ค่าล่วงเวลา). */
  staff?: { id?: string; name: string; title: string; unit: string; level: string; postNo: string }[]
  /** Everything recorded so far, by the field's name as the step's spec words it. */
  values: Record<string, string>
  /** The person's results in the evaluation system, by round ("2569-2" → "ดีมาก"); read for the career path only. */
  results?: Record<string, string>
  /** The day (YYYY-MM-DD) a box was taken, or today when it waits. */
  day: (box: string) => string
  today: string
  /** Whether a box has been passed. */
  passed: (box: string) => boolean
  /** The choice made at a box, if any. */
  choice: (box: string) => string | undefined
  /** True on the paper as it was signed (the work's history); false on the draft a waiting step shows. */
  done: boolean
}

/** The papers a box shows; `box` is the box asking, so a paper can read as sent on one and as received on another. */
export type PaperFn = (c: PaperCtx, box: string) => DocSampleDto[]
/** A system's papers, by the id of the box that receives or issues them. */
export type SystemPapers = Record<string, PaperFn>

const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]
/** "2026-12-22" → "22 ธันวาคม 2569", as a paper writes a date (the month in full inside a date). */
export function longDate(day: string): string {
  const [y, m, d] = day.split("-").map(Number)
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${(y ?? 0) + 543}`
}
/** A day some days from another. */
export function shift(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
/** The Buddhist year of a day. */
export const yearOf = (day: string): number => Number(day.slice(0, 4)) + 543
/** The fiscal year (Buddhist) a day falls in: from 1 October. */
export const fiscalOf = (day: string): number => yearOf(day) + (Number(day.slice(5, 7)) >= 10 ? 1 : 0)

/** A value recorded earlier, by a name that contains `part`, or a fallback. Dates come out as a paper writes them. */
export function val(c: PaperCtx, part: string | RegExp, fallback: string): string {
  const key = Object.keys(c.values).find((k) => (typeof part === "string" ? k.includes(part) : part.test(k)))
  const v = key ? c.values[key]!.trim() : ""
  if (!v) return fallback
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? longDate(v) : v
}

/** The digits of a work number, as the running number of its papers: LV007 → 7. */
const seq = (no: string): number => Number(no.replace(/\D/g, "").slice(-4)) || 1

/**
 * The number of an order or an announcement: "ที่ 412/2570" once signed, "ที่ ......../2570" on the draft. `base` keeps
 * the numbers of one system apart, so two systems' orders of the same work number do not share a number.
 * [mock] Real numbers come from the registry (BitFlow).
 */
export function orderNo(c: PaperCtx, box: string, base: number): string {
  const y = yearOf(c.day(box))
  return c.done ? `ที่ ${base + seq(c.no)}/${y}` : `ที่ ........ /${y}`
}
/** The number of the order that ends a matter, the same on its paper, in the person's record and on the matter's page. */
export function moveOrderNo(c: PaperCtx): string {
  // สบค. types it as they issue the order (T13)
  const typed = c.done ? val(c, /^เลขที่คำสั่ง$/, "") : ""
  return typed ? (typed.startsWith("ที่") ? typed : `ที่ ${typed}`) : orderNo(c, "T13", 1200)
}
export const exitOrderNo = (c: PaperCtx): string => orderNo(c, c.kind === "resign" ? "A13" : "F01", 1000)
export const careerOrderNo = (c: PaperCtx): string => orderNo(c, "A11", 900)
/** The number of a memorandum or a letter: the office's code and a running number. [mock] */
export function letterNo(c: PaperCtx, box: string, code = "กค 0201.3", circular = false): string {
  return c.done ? `${code}/${circular ? "ว " : ""}${100 + seq(c.no) + (box.charCodeAt(box.length - 1) % 7)}` : `${code}/${circular ? "ว " : ""}........`
}

/** [mock] Who signs for each post: the two at the top as the chart has them (posts 1 and 2; `pnpm e2e` compares), the demo's own personas, and invented names for the rest. */
const SIGNERS: [RegExp, string][] = [
  [/^ปลัดกระทรวงการคลัง/, "นายสมชาย ใจดี"],
  [/^รองปลัดกระทรวงการคลัง/, "นายเอกชัย มณีมหาโชค"],
  [/สำนักบริหารทรัพยากรบุคคล/, "นางสาวอรุณี มีสุข"],
  [/^ประธาน/, "นายวิชัย ปัญญาดี"],
  [/^เลขาธิการ ก\.พ\./, "นางสาววรรณี ระเบียบดี"],
  [/^ผู้อำนวยการ/, "นายธนพล ศรีสุข"],
  [/^หัวหน้า(ฝ่าย|กลุ่ม|งาน)/, "นางสาวจันทร์เพ็ญ วงศ์ใหญ่"],
  [/^อธิบดี/, "นางวรรณา สมมติวงศ์"],
]

/**
 * What an official paper carries besides its text, so that it reads like the real thing: the signer's name under the
 * signature (the person's own when they sign it), the office's address and the office that owns the matter on an
 * external letter, the telephone on a memorandum. Applied to every paper a system lists. [mock] Names and numbers.
 */
export function dress(d: DocSampleDto, c: PaperCtx): DocSampleDto {
  const ours = d.from.includes(OFFICE) || d.from.includes("สำนักบริหารทรัพยากรบุคคล")
  const own = c.person && (d.signer === c.person.title || d.signer.startsWith(c.person.title)) ? c.person.name : undefined
  const nameFor = (post: string): string => (c.person && post === c.person.title ? c.person.name : (SIGNERS.find(([p]) => p.test(post))?.[1] ?? "นายสมศักดิ์ รักงาน"))
  const out: DocSampleDto = { ...d, signerName: d.signerName ?? own ?? nameFor(d.signer) }
  if (d.boxes) out.boxes = d.boxes.map((b) => ({ ...b, signerName: b.signerName ?? nameFor(b.signer) }))
  if (d.form === "memo") out.tel = d.tel ?? (ours ? "0 2555 0100 ต่อ 2412" : "0 2555 0100 ต่อ 3105")
  if (d.form === "letter" && ours) {
    out.address = d.address ?? ["ถนนพระรามที่ 6 กทม. 10400"]
    out.contact = d.contact ?? ["สำนักบริหารทรัพยากรบุคคล", "โทร. 0 2555 0100 ต่อ 2412", "ไปรษณีย์อิเล็กทรอนิกส์ saraban-hr@mof.example"]
  }
  return out
}

/** The person's name and post as a paper writes them: "นางสุภาวดี แก้วมณีโชติ ตำแหน่งเจ้าพนักงานธุรการชำนาญงาน ฝ่ายสารบรรณ". */
export function whoIs(c: PaperCtx): string {
  const p = c.person
  if (!p) return "ข้าราชการผู้เกี่ยวข้อง"
  return `${p.name} ตำแหน่ง${p.title}${p.unit ? ` ${p.unit}` : ""}`
}
/** The person's name, or a stand-in. */
export const nameOf = (c: PaperCtx): string => c.person?.name ?? "ข้าราชการผู้เกี่ยวข้อง"
/** The head of the person's unit, as a signer: "หัวหน้าฝ่ายสารบรรณ", "ผู้อำนวยการสำนักบริหารการคลัง". */
export const headOf = (c: PaperCtx): string => {
  const unit = c.person?.unit
  if (!unit) return "ผู้อำนวยการกอง"
  if (unit.includes("สำนักงานปลัด")) return PERM_SEC
  return /^(ฝ่าย|กลุ่ม|งาน)/.test(unit) ? `หัวหน้า${unit}` : `ผู้อำนวยการ${unit}`
}

/** The same paper on several boxes: the one that issues it and those that take it in. */
export function on(boxes: string[], fn: PaperFn): SystemPapers {
  return Object.fromEntries(boxes.map((b) => [b, fn]))
}

/** A paper as it reached an office: drawn signed, with the office's receiving stamp. [mock] The number. */
export function received(d: DocSampleDto, c: PaperCtx, office: string, box: string): DocSampleDto {
  const day = c.day(box)
  return { ...d, dir: "in", stamp: `${office} รับที่ ${200 + seq(c.no)}/${yearOf(day)} วันที่ ${longDate(day)}` }
}

/** A paper this office issued, as the step that takes it in sees it: signed and numbered, no stamp. */
export function issued(d: DocSampleDto): DocSampleDto {
  return { ...d, signed: true }
}

/** The date of a day some days after a box was taken, as a paper writes it. */
export const after = (c: PaperCtx, box: string, n: number): string => longDate(shift(c.day(box), n))

/** The person's own post, as the signer of a paper they write. */
export const ownPost = (c: PaperCtx): string => c.person?.title ?? "ข้าราชการ"

/**
 * A post as a paper writes it: the title with the level of an operational or professional post joined on
 * ("นักวิเคราะห์นโยบายและแผนชำนาญการ"); an executive's or a director's title stands alone.
 */
export function postTitle(title: string, level: string): string {
  return /^(ปฏิบัติงาน|ชำนาญงาน|อาวุโส|ทักษะพิเศษ|ปฏิบัติการ|ชำนาญการ|ชำนาญการพิเศษ|เชี่ยวชาญ|ทรงคุณวุฒิ)$/.test(level) && !title.endsWith(level) ? `${title}${level}` : title
}
