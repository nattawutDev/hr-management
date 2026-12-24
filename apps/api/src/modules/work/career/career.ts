import type { CareerStepDto, WorkDetailDto, WorkFieldDto } from "@mofhr/contracts"
import { YEARS_BY_DEGREE, climbOf, closedRounds, degreeOf, fiscalOf, monthsBetween, resultOf, span } from "../boards/board.data"
import { type LogEntry, WorkError } from "../engine"
import { type PaperCtx, after, careerOrderNo } from "../papers/paper"

/**
 * The steps of เส้นทางความก้าวหน้าทางอาชีพ as the SA's working prototype draws them ("M7A เส้นทางความก้าวหน้า ·
 * ต้นแบบระบบ.html", 23 Dec 2026, sent by the lead: "มีเพิ่ม Artifact มาให้เพิ่มครับ ใช้เป็นตัวอย่างได้ครับ"). What it says
 * beyond the flow M7A 1.1.0 is taken here: the system checks the three sides itself (A05), by the criteria สบค. set at
 * A01; the owner picks among the ways they may go, looks over what the systems hold about them and files their work
 * (A07); สบค. passes the request point by point or sends it back to be corrected (A08); a refusal needs its reason (A09).
 * Its role switches, "Guide me" and ring of steps are left out: the pages have their own way to say whose turn it is.
 * Pure.
 *
 * [mock] Since when a level has been held; the results of rounds before the evaluation's own; which lines of work are
 * kin; the sample work a form opens with; that everyone's degree fits. The lowest result and how many rounds count are
 * the prototype's examples, marked there as still to be confirmed.
 */

/** The names what is recorded is kept under, which the history shows as they are. */
export const F = {
  result: "ผลการประเมินไม่ต่ำกว่าระดับ",
  rounds: "จำนวนรอบติดต่อกัน",
  round: "รอบการพิจารณา",
  to: "ตำแหน่งที่ขอ",
  type: "ประเภทการเลื่อนระดับ",
  own: "ข้อมูลจากระบบ",
  wrong: "ข้อมูลที่ขอแก้ไข",
  title: "ชื่อผลงาน",
  period: "ระยะเวลาดำเนินการ",
  share: "สัดส่วนการมีส่วนร่วม (%)",
  summary: "สรุปผลงาน",
  idea: "ข้อเสนอแนวคิดเพื่อพัฒนางาน",
  work: "เอกสารผลงาน",
  ideaFile: "เอกสารข้อเสนอแนวคิด",
  other: "เอกสารประกอบอื่น",
  back: "รายละเอียดที่ต้องแก้ไข",
  reason: "เหตุผลที่ไม่เห็นชอบ",
} as const
const RIGHT = "ถูกต้องครบถ้วน"
const WRONG = "มีข้อมูลที่ขอแก้ไข"
/**
 * What สบค. passes a request by, one by one (A08). An answer is kept under a name of its own: everything a piece of work
 * records shares one list of names, and the last point is called what the owner's own text is (`F.idea`).
 */
export const CHECKS = ["ข้อมูลผู้ขอและคำขอครบถ้วนถูกต้อง", "คุณสมบัติตรงตามตำแหน่งที่ขอ", "เอกสารผลงานและสัดส่วนการมีส่วนร่วม", "ข้อเสนอแนวคิดเพื่อพัฒนางาน"].map((text) => ({ key: `ตรวจ${text}`, text }))
export const SEND_ON = "เสนอผู้บังคับบัญชาและคณะกรรมการ"
export const SEND_BACK = "ส่งกลับแก้ไข"

/** Results of an evaluation, lowest first. */
const RESULTS = ["ต้องปรับปรุง", "พอใช้", "ดี", "ดีมาก", "ดีเด่น"]

/** The stages of a request, by the boxes of M7A it waits at, and who has it there. */
export const STAGES: { label: string; by: string; boxes: string[] }[] = [
  { label: "ตรวจคุณสมบัติ", by: "สบค. ตั้งเกณฑ์ ระบบตรวจให้", boxes: ["A01", "A02", "A03", "A04", "A05", "A06"] },
  { label: "ยื่นคำขอรับการประเมิน", by: "ข้าราชการแนบผลงาน", boxes: ["A07"] },
  { label: "ตรวจคำขอและหลักฐาน", by: "สบค.", boxes: ["A08"] },
  { label: "พิจารณาเลื่อนระดับ", by: "ผู้บังคับบัญชาและคณะกรรมการ", boxes: ["A09", "A10"] },
  { label: "ออกคำสั่งและปรับทะเบียนประวัติ", by: "ระบบบันทึกให้อัตโนมัติ", boxes: ["A11", "A12", "A13", "A14"] },
]

export interface Criteria {
  /** The lowest result that counts. */
  result: string
  /** How many of the newest rounds must have it. */
  rounds: number
}
export const criteriaOf = (values: Record<string, string> = {}): Criteria => ({ result: values[F.result] === "ดี" ? "ดี" : "ดีมาก", rounds: values[F.rounds]?.startsWith("3") ? 3 : 2 })

/** Whom a request is about: their line of work with no level on it, the level they hold and their degree. */
export interface Climber {
  id: string
  post: string
  level: string
  education: string
}
/** "เจ้าพนักงานธุรการชำนาญงาน" → "เจ้าพนักงานธุรการ" */
export const lineOf = (post: string, level: string) => (post.endsWith(level) ? post.slice(0, -level.length) : post)

/** Where a person stands against the criteria: the three sides the system checks at A05, and what is still missing. */
export function standingOf(p: Climber, today: string, k: Criteria, results: Record<string, string> = {}, own?: string) {
  const up = climbOf(p.id, p.level, today, own, p.education)
  const enough = (r: string) => RESULTS.indexOf(r) >= RESULTS.indexOf(k.result)
  const rounds = closedRounds(today).map((r, i) => {
    const result = results[r.key] ?? resultOf(p.id, i, r.key, own)
    return { label: r.label, result, ok: enough(result), counted: i < k.rounds }
  })
  const counted = rounds.filter((r) => r.counted)
  const good = counted.every((r) => r.ok)
  const fits = !!p.education
  const degree = degreeOf(p.education)
  const sides: CareerStepDto["sides"] = [
    { text: up ? `ดำรงระดับ${p.level}ไม่น้อยกว่า ${up.need} ปี` : "ระยะเวลาดำรงตำแหน่ง", has: up ? span(up.held) : "ไม่มีเกณฑ์ของระดับนี้", ok: !!up?.ready, source: "ทะเบียนประวัติ" },
    { text: `ผลการประเมินไม่ต่ำกว่า${k.result} ${k.rounds} รอบล่าสุด`, has: counted.map((r) => r.result).join(" · "), ok: good, source: "ประเมินการปฏิบัติราชการ" },
    { text: "คุณวุฒิตามมาตรฐานกำหนดตำแหน่ง", has: p.education, ok: fits, source: "รับรองคุณวุฒิ" },
  ]
  const gaps = [
    ...(!up ? [`ระดับ${p.level}ไม่มีระดับถัดไปที่เลื่อนด้วยระยะเวลาดำรงตำแหน่ง`] : up.ready ? [] : [`ระยะเวลาดำรงตำแหน่งขาดอีก ${span(monthsBetween(today, up.due))} ต้องครบ ${up.need} ปี${p.level === "ปฏิบัติการ" && degree ? ` สำหรับวุฒิ${degree}` : ""}`]),
    ...(good ? [] : [`ผลการประเมินต่ำกว่าระดับ${k.result}: ${counted.filter((r) => !r.ok).map((r) => `${r.label} ได้${r.result}`).join(" · ")}`]),
    ...(fits ? [] : ["ยังไม่มีคุณวุฒิที่รับรองแล้วในทะเบียนประวัติ"]),
  ]
  return { up, rounds, sides, gaps, good, ok: gaps.length === 0 }
}
export type Standing = ReturnType<typeof standingOf>

/** [mock] Lines of work whose time counts for each other; which ones do is the ministry's sub-committee's to agree. */
const KIN: Record<string, string> = {
  เจ้าพนักงานธุรการ: "เจ้าพนักงานพัสดุ",
  เจ้าพนักงานพัสดุ: "เจ้าพนักงานธุรการ",
  เจ้าพนักงานการเงินและบัญชี: "เจ้าพนักงานพัสดุ",
  นักวิชาการคลัง: "นักวิเคราะห์นโยบายและแผน",
  นักวิเคราะห์นโยบายและแผน: "นักวิชาการคลัง",
  นักวิชาการเงินและบัญชี: "นักวิชาการตรวจสอบภายใน",
  นักวิชาการตรวจสอบภายใน: "นักวิชาการเงินและบัญชี",
  นักทรัพยากรบุคคล: "นักจัดการงานทั่วไป",
  นักจัดการงานทั่วไป: "นักทรัพยากรบุคคล",
}

/** The posts a request may ask for: the next level in one's own line, in a line akin to it, and the level after, closed. */
export function pathsOf(p: Climber, s: Standing): CareerStepDto["paths"] {
  if (!s.up) return []
  const { next, need, track } = s.up
  const line = lineOf(p.post, p.level)
  const later = track.levels[track.levels.indexOf(next) + 1]
  const kin = KIN[line]
  const why = s.ok ? {} : { why: s.gaps[0] }
  return [
    { to: `${line}${next}`, type: "เลื่อนระดับในสายงานเดิม", need: `ดำรงระดับ${p.level}ไม่น้อยกว่า ${need} ปี`, ok: s.ok, ...why },
    ...(kin ? [{ to: `${kin}${next}`, type: "เลื่อนระดับพร้อมเปลี่ยนสายงานที่เกื้อกูลกัน", need: `เวลาในสายงานที่เกื้อกูลกันรวมไม่น้อยกว่า ${need} ปี ซึ่ง อ.ก.พ. กระทรวง ต้องเห็นชอบการนับเวลา`, ok: s.ok, ...why }] : []),
    ...(later ? [{ to: `${line}${later}`, type: "ระดับถัดไป", need: track.years[next] ? `ดำรงระดับ${next}ไม่น้อยกว่า ${track.years[next]} ปี` : `ดำรงระดับ${next}ครบตามที่ ก.พ. กำหนด`, ok: false, why: `ยังไม่ได้ดำรงระดับ${next}` }] : []),
  ]
}

const climberOf = (c: PaperCtx): Climber | null => (c.person?.id ? { id: c.person.id, post: c.person.title, level: c.person.level, education: c.person.education ?? "" } : null)

/** [mock] The work a request opens with, so that a walk-through needs no typing. */
const SAMPLE: Record<string, string> = {
  [F.title]: "การปรับปรุงระบบรับส่งหนังสือราชการอิเล็กทรอนิกส์ของสำนักงาน ปีงบประมาณ 2567–2569",
  [F.period]: "ต.ค. 2566 – ก.ย. 2569",
  [F.share]: "100",
  [F.summary]: "ทบทวนขั้นตอนรับส่งหนังสือของทุกส่วนราชการในสังกัด ลดขั้นตอนที่ซ้ำกัน และจัดทำคู่มือกลาง ทำให้เวลาเฉลี่ยในการส่งหนังสือลดลงจาก 2 วันทำการเหลือครึ่งวันทำการ",
  [F.idea]: "ใช้ข้อมูลการรับส่งหนังสือรายเดือนคาดการณ์ภาระงานสารบรรณ เพื่อจัดกำลังคนให้พอดีกับช่วงที่งานมาก",
}

const field = (key: string, kind: WorkFieldDto["kind"], rest: Partial<WorkFieldDto> = {}): WorkFieldDto => ({ key, label: key, hint: "", kind, options: [], value: "", ...rest })
const pick = (key: string, options: string[], value?: string, rest: Partial<WorkFieldDto> = {}) => field(key, "select", { options, value: value && options.includes(value) ? value : options[0]!, ...rest })
const lastOf = (log: LogEntry[], box: string) => log.findLast((e) => e.box === box)

/** What a step asks, shows and is sent by; undefined for a box of the system. */
export function careerStep(box: string, c: PaperCtx, log: LogEntry[]): { fields: WorkFieldDto[]; send?: string; purpose?: string; step?: CareerStepDto } | undefined {
  const v = c.values
  const k = criteriaOf(v)
  if (box === "A01")
    return {
      purpose: "ตรวจเกณฑ์ตามมาตรฐานกำหนดตำแหน่งของ ก.พ. แล้วกำหนดผลการประเมินขั้นต่ำที่ใช้ในรอบนี้",
      send: "บันทึกเกณฑ์",
      fields: [
        field("ระยะเวลาดำรงระดับปฏิบัติการ", "auto", { value: Object.entries(YEARS_BY_DEGREE).map(([d, y]) => `${d} ${y} ปี`).join(" · "), hint: "ตามคุณวุฒิ ระดับอื่นตามมาตรฐานกำหนดตำแหน่ง" }),
        field("คุณวุฒิ", "auto", { value: "ตรงตามมาตรฐานกำหนดตำแหน่ง", hint: "ใช้คุณวุฒิที่รับรองแล้วในทะเบียนประวัติ" }),
        pick(F.result, ["ดีมาก", "ดี"], v[F.result]),
        pick(F.rounds, ["2 รอบ", "3 รอบ"], v[F.rounds], { hint: "นับจากรอบล่าสุดที่ประเมินเสร็จแล้ว" }),
      ],
    }
  const who = climberOf(c)
  if (box === "A02") {
    const fy = fiscalOf(c.today).year
    return {
      purpose: "เลือกรอบการพิจารณาแล้วสั่งประมวลผล ระบบดึงคุณวุฒิ ผลการประเมิน และระยะเวลาดำรงตำแหน่งมาตรวจกับเกณฑ์ แล้วแจ้งผลให้เจ้าของประวัติเอง",
      send: "สั่งประมวลผล",
      fields: [pick(F.round, [`1/${fy}`, `2/${fy}`], v[F.round]), field("กลุ่มตำแหน่ง", "auto", { value: c.person?.title ?? "" })],
    }
  }
  if (!who || !["A06", "A07", "A08", "A09"].includes(box)) return undefined
  // the check is of the day the system made it, as the paper แบบตรวจสอบคุณสมบัติ is
  const s = standingOf(who, c.day("A04"), k, c.results)
  const sent = lastOf(log, "A07")
  const checked = lastOf(log, "A08")
  const val = (key: string) => v[key] ?? ""
  const step: CareerStepDto = {
    post: c.person!.title,
    sides: s.sides,
    gaps: s.gaps,
    rounds: s.rounds,
    paths: box === "A07" ? pathsOf(who, s) : [],
    request:
      box === "A08" || box === "A09"
        ? {
            to: val(F.to), type: val(F.type), title: val(F.title), period: val(F.period), share: val(F.share), summary: val(F.summary), idea: val(F.idea),
            wrong: sent?.values?.[F.own] === WRONG ? (sent.values[F.wrong] ?? "") : "",
            files: [
              { label: F.work, name: val(F.work), doc: WORK_SHEET },
              { label: F.ideaFile, name: val(F.ideaFile), doc: IDEA_SHEET },
              { label: F.other, name: sent?.values?.[F.other] ?? "", doc: null },
            ].filter((f) => f.name),
          }
        : null,
    review: box === "A09" ? CHECKS.map((x) => ({ text: x.text, ok: checked?.values?.[x.key] === "ผ่าน" })) : [],
    returned: box === "A07" && checked?.choice === SEND_BACK ? (checked.values?.[F.back] ?? null) : null,
  }
  if (box === "A06") return { step, fields: [], send: "รับทราบและวางแผนพัฒนา", purpose: "ดูคุณสมบัติที่ยังขาดเพื่อวางแผนพัฒนา ระบบจะตรวจให้ใหม่ในรอบการพิจารณาถัดไป" }
  if (box === "A07") {
    const may = step.paths.filter((p) => p.ok).map((p) => p.to)
    const typed = (key: string, kind: WorkFieldDto["kind"]) => field(key, kind, { value: v[key] ?? SAMPLE[key] ?? "" })
    return {
      step,
      send: "ยื่นคำขอ",
      purpose: "เลือกตำแหน่งที่มีสิทธิ ตรวจข้อมูลของคุณ แนบผลงาน แล้วยื่นคำขอ",
      fields: [
        ...(may.length ? [pick(F.to, may, v[F.to])] : []),
        pick(F.own, [RIGHT, WRONG]),
        field(F.wrong, "long", { hint: "ข้อมูลยังไม่เปลี่ยนจนกว่า สบค. ตรวจสอบกับหลักฐาน" }),
        typed(F.title, "text"), typed(F.period, "text"), typed(F.share, "number"), typed(F.summary, "long"), typed(F.idea, "long"),
        field(F.work, "file", { value: v[F.work] ?? "ผลงาน_ระบบรับส่งหนังสือ_2567-2569.pdf" }),
        field(F.ideaFile, "file", { value: v[F.ideaFile] ?? "ข้อเสนอแนวคิด_ภาระงานสารบรรณ.pdf" }),
        field(F.other, "file", { hint: "ไม่บังคับ" }),
      ],
    }
  }
  if (box === "A08")
    return { step, purpose: "ตรวจคำขอและเอกสารทีละข้อ แล้วเสนอพิจารณา หรือส่งกลับให้ผู้ขอแก้ไข", fields: [...CHECKS.map((x) => pick(x.key, ["ผ่าน", "ไม่ผ่าน"], undefined, { label: x.text })), field(F.back, "long", { hint: "ต้องกรอกเมื่อส่งกลับแก้ไข" })] }
  return { step, purpose: "พิจารณาผลงาน คุณลักษณะ และความเหมาะสมกับตำแหน่งที่ขอ", fields: [field(F.reason, "long", { hint: "ต้องกรอกเมื่อไม่เห็นชอบ" })] }
}

/** What a step is sent with, checked and completed: refused with what to put right (the prototype's own rules). */
export function careerInput(box: string, choice: string | undefined, input: Record<string, string>, c: PaperCtx): Record<string, string> {
  const has = (key: string) => (input[key] ?? "").trim()
  const refuse = (code: string, text: string) => {
    throw new WorkError(code, text)
  }
  if (box === "A07") {
    const who = climberOf(c)
    const path = who ? pathsOf(who, standingOf(who, c.day("A04"), criteriaOf(c.values), c.results)).find((p) => p.ok && p.to === has(F.to)) : undefined
    if (!path) return refuse("path_required", "เลือกตำแหน่งที่มีสิทธิยื่นคำขอ")
    if (![RIGHT, WRONG].includes(has(F.own))) refuse("own_required", "ตรวจข้อมูลของคุณ แล้วเลือกว่าถูกต้องหรือขอแก้ไข")
    if (has(F.own) === WRONG && !has(F.wrong)) refuse("wrong_required", "ระบุข้อมูลที่ขอแก้ไข")
    for (const key of [F.title, F.period, F.summary, F.idea]) if (!has(key)) refuse("work_required", `กรอก${key}`)
    const share = Number(has(F.share))
    if (!(share >= 1 && share <= 100)) refuse("share_rule", "สัดส่วนการมีส่วนร่วมต้องอยู่ระหว่าง 1 ถึง 100")
    for (const key of [F.work, F.ideaFile]) if (!has(key)) refuse("file_required", `แนบ${key}`)
    const { [F.wrong]: wrong, ...rest } = input
    return { ...rest, [F.type]: path.type, ...(has(F.own) === WRONG ? { [F.wrong]: wrong! } : {}) }
  }
  if (box === "A08") {
    if (choice === SEND_BACK && !has(F.back)) refuse("back_required", "ระบุรายละเอียดที่ต้องแก้ไขก่อนส่งกลับ")
    if (choice === SEND_ON && CHECKS.some((x) => has(x.key) !== "ผ่าน")) refuse("checks_rule", "ต้องผ่านทุกข้อจึงเสนอพิจารณาได้ ข้อที่ไม่ผ่านให้ส่งกลับแก้ไข")
    if (choice === SEND_ON) return Object.fromEntries(Object.entries(input).filter(([key]) => key !== F.back))
  }
  if (box === "A09") {
    if (choice === "ไม่เห็นชอบ" && !has(F.reason)) refuse("reason_required", "ระบุเหตุผลที่ไม่เห็นชอบ")
    if (choice === "เห็นชอบ") return {}
  }
  return input
}

/** What the system finds at A05, by the criteria recorded so far. */
export function careerCheck(c: PaperCtx): "ครบถ้วน" | "ไม่ครบ" {
  const who = climberOf(c)
  return who && standingOf(who, c.today, criteriaOf(c.values), c.results).ok ? "ครบถ้วน" : "ไม่ครบ"
}

export const isPromoted = (passed: string[]) => passed.includes("A13")

/** The stages across the top of a request's page. */
export function careerStages(active: string[], log: LogEntry[], open: boolean): WorkDetailDto["stages"] {
  const at = open ? STAGES.findIndex((s) => active.some((b) => s.boxes.includes(b))) : -1
  // ended: as far as it got, all of them once the order is made
  const reached = STAGES.findLastIndex((s) => log.some((e) => s.boxes.includes(e.box)))
  return STAGES.map((s, i) => ({ title: s.label, note: s.by, state: open ? (i < at ? "done" : i === at ? "now" : "next") : i <= reached ? "done" : "next" }))
}

/** How a request ended, in words its owner understands; undefined while it is open. `c` is the context of signed papers. */
export function careerOutcome(c: PaperCtx, open: boolean): WorkDetailDto["outcome"] {
  if (open) return undefined
  if (c.passed("A13")) return { tone: "ok", title: `เลื่อนและแต่งตั้งให้ดำรงตำแหน่ง${c.values[F.to] ?? "ในระดับที่สูงขึ้น"}`, note: `คำสั่ง ${careerOrderNo(c)} มีผลตั้งแต่วันที่ ${after(c, "A11", 1)} ปรับตำแหน่งในผังและทะเบียนประวัติแล้ว`, links: c.person?.id ? [{ label: "ดูทะเบียนประวัติ", href: `/people/${c.person.id}` }] : [] }
  if (c.passed("A10")) return { tone: "warn", title: "ไม่เห็นชอบคำขอเลื่อนระดับในรอบนี้", note: `เหตุผล: ${c.values[F.reason] ?? "ไม่ได้ระบุ"}` }
  return { tone: "warn", title: "คุณสมบัติยังไม่ครบ รอตรวจใหม่ในรอบถัดไป", note: "เจ้าของประวัติรับทราบรายการที่ขาดและวางแผนพัฒนาแล้ว" }
}

/** The two sheets a request attaches, by the names of their papers (`papers/career.ts`). */
export const WORK_SHEET = "ผลงาน"
export const IDEA_SHEET = "ข้อเสนอแนวคิด"
