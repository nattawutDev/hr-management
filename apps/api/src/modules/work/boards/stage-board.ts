import type { BoardBlock, BoardDto, BoardOpeningDto, BoardStageRowDto, RoleKey } from "@mofhr/contracts"
import { standingOf } from "../career/career"
import { type Graph, graphOf } from "../engine"
import { SYSTEMS } from "../systems"
import { climbOf, hash, monthsBetween, span } from "./board.data"
import type { Ctx, Staff, Work } from "./boards"

/**
 * The first page of the systems whose work is one long path about one person: ระบบ HiPPS, การดำเนินการทางวินัย,
 * พัฒนาบุคลากร, ร้องทุกข์ and อุทธรณ์ (24 Dec 2026, from the meeting of 22 Dec: the page opened on a card to start work
 * and a list, and nobody could see who was at which stage). A path is told in three stages, each with how many are in
 * it, who they are, the step they wait at and whose turn it is; every box of the flow behind them stays as it was.
 * HiPPS adds the people who meet its first criteria, each with the reasons, to be nominated from the row. Pure.
 */

type Sized = BoardDto["blocks"][number]
const S = (size: 1 | 2 | 3, block: BoardBlock): Sized => ({ size, block })

interface Stage {
  label: string
  caption: string
  /** Whether a box, on a picture of the flow, is in this stage. */
  at: (box: string, picture: string) => boolean
}
interface Path {
  title: string
  unit: string
  nobody: string
  stages: [Stage, Stage, Stage]
  /** The stages whose names a role reads; a role left out reads every one. The rest are told as a number. */
  names?: Partial<Record<RoleKey, number[]>>
}
const pictures = (...ids: string[]) => (_: string, picture: string) => ids.includes(picture)
const partOf = (system: "develop", key: string) => SYSTEMS[system].parts!.find((p) => p.key === key)!.at!
/** Discipline's own second part of the menu, "ผลการลงโทษ": the boxes that give an order, and part C of the file. */
const punish = SYSTEMS.discipline.parts!.find((p) => p.key === "punish")!.at!
/** Boxes A01–A08 of the discipline file: until it is decided whether there is a case to answer. */
const inquiry = (box: string) => /^A0[1-8]$/.test(box)

export const PATHS = {
  // the pictures of the SA's file: A-1…A-3 selection, B-1…B-3 and C-1 development up to the appointment, C-2 leaving
  hipps: {
    title: "ผู้อยู่ในระบบ HiPPS แต่ละช่วง",
    unit: "คน",
    nobody: "ยังไม่มีใครอยู่ในช่วงนี้",
    stages: [
      { label: "คัดเลือกและประกาศผล", caption: "ประกาศรับสมัคร คัดเลือก 2 ขั้นตอน แล้วขึ้นทะเบียน", at: pictures("A-1", "A-2", "A-3") },
      { label: "พัฒนาและรายงานทุกรอบ", caption: "เวียนงานตามกรอบ ประเมินทุกรอบ จนได้รับแต่งตั้ง", at: pictures("B-1", "B-2", "B-3", "C-1") },
      { label: "ออกจากระบบ", caption: "เจ้าตัวขอลาออก หรือเข้าเหตุอื่น แล้วแจ้งสำนักงาน ก.พ.", at: pictures("C-2") },
    ],
  },
  discipline: {
    title: "เรื่องวินัยแต่ละช่วง",
    unit: "เรื่อง",
    nobody: "ไม่มีเรื่องในช่วงนี้",
    stages: [
      { label: "รับเรื่องและสืบสวน", caption: "รับคำกล่าวหา สืบสวน แล้ววินิจฉัยว่ามีมูลหรือไม่", at: inquiry },
      { label: "สอบสวน", caption: "แจ้งข้อกล่าวหาและให้ชี้แจง หรือตั้งคณะกรรมการสอบสวน", at: (b) => !inquiry(b) && !punish(b) },
      { label: "ออกคำสั่งและรายงาน", caption: "ลงนามคำสั่ง แจ้งผู้ถูกลงโทษ แล้วรายงาน อ.ก.พ. หรือ ก.พ.", at: punish },
    ],
    // as the menu parts the system: the committee has the inquiry, the executive and the OCSC its result
    names: { board: [0, 1], head: [2], ocsc: [2], div: [] },
  },
  develop: {
    title: "แผนพัฒนาแต่ละช่วง",
    unit: "แผน",
    nobody: "ไม่มีแผนในช่วงนี้",
    stages: [
      { label: "จัดทำแผน", caption: "ดูทักษะที่ยังขาด แล้วเลือกหลักสูตรลงใน IDP", at: partOf("develop", "plan") },
      { label: "อนุมัติแผนและอบรม", caption: "ผู้บังคับบัญชาเห็นชอบ รวมเป็นแผนประจำปีและงบประมาณ", at: partOf("develop", "approve") },
      { label: "อบรมและบันทึกผล", caption: "ส่งหลักฐาน ประเมินผล แล้วรับรองลงทะเบียนประวัติ", at: partOf("develop", "record") },
    ],
  },
  grievance: {
    title: "เรื่องร้องทุกข์แต่ละช่วง",
    unit: "เรื่อง",
    nobody: "ไม่มีเรื่องในช่วงนี้",
    stages: [
      { label: "ปรึกษาและทำคำร้อง", caption: "ข้าราชการปรึกษาผู้บังคับบัญชาก่อน แล้วทำคำร้องทุกข์", at: pictures("G-1") },
      { label: "ยื่นคำร้องและวินิจฉัย", caption: "ผู้บังคับบัญชาชั้นเหนือหรือ ก.พ.ค. พิจารณา", at: pictures("G-2", "G-3", "G-4") },
      { label: "ปฏิบัติตามคำวินิจฉัย", caption: "แก้คำสั่ง เยียวยา แล้วรายงานผล", at: pictures("G-5") },
    ],
  },
  appeal: {
    title: "เรื่องอุทธรณ์แต่ละช่วง",
    unit: "เรื่อง",
    nobody: "ไม่มีเรื่องในช่วงนี้",
    stages: [
      { label: "ยื่นอุทธรณ์", caption: "ผู้ถูกลงโทษยื่นหนังสือ แล้ว ก.พ.ค. สั่งรับหรือไม่รับ", at: pictures("U-1") },
      { label: "แก้อุทธรณ์และวินิจฉัย", caption: "คู่กรณีทำคำแก้และแถลง ก.พ.ค. มีคำวินิจฉัย", at: pictures("U-2", "U-3") },
      { label: "ปฏิบัติตามคำวินิจฉัย", caption: "ออกคำสั่งใหม่ เยียวยา แล้วรายงานผล", at: pictures("U-4") },
    ],
  },
} satisfies Record<string, Path>
export type PathKey = keyof typeof PATHS

const GRAPHS = new Map<PathKey, Graph>()
const graph = (system: PathKey): Graph => {
  const g = GRAPHS.get(system) ?? graphOf(SYSTEMS[system])
  GRAPHS.set(system, g)
  return g
}
/** The stage a box is in; work waiting at several is in the furthest of them. */
export function stageOfBox(system: PathKey, box: string): number {
  const picture = graph(system).boxes.get(box)?.flow ?? ""
  return PATHS[system].stages.findIndex((s) => s.at(box, picture))
}
const stageOf = (system: PathKey, w: Work) => Math.max(0, ...w.active.map((b) => stageOfBox(system, b)))

/** Whom the reader is shown: the list under the board holds the same work, the civil servant's own for them. */
const seen = (c: Ctx) => (c.role === "emp" ? c.work.filter((w) => w.personId === c.self.id) : c.work)

function stages(system: PathKey, c: Ctx): BoardBlock {
  const path: Path = PATHS[system]
  const open = seen(c).filter((w) => w.open)
  const reads = path.names?.[c.role]
  const row = (w: Work): BoardStageRowDto => {
    const at = w.waits?.find((x) => x.mine) ?? w.waits?.[0]
    return { ...(w.who ? { person: w.who } : {}), title: w.who?.name ?? w.no, ...(w.about ? { about: w.about } : {}), step: at?.title ?? "", lane: at?.lane ?? "sys", laneName: at?.laneName ?? "", mine: !!at?.mine, href: `/work/${system}/${w.no}` }
  }
  return {
    kind: "stages",
    title: path.title,
    ...(c.role === "emp" ? { subtitle: "เฉพาะเรื่องของคุณ" } : {}),
    unit: path.unit,
    items: path.stages.map((s, i) => {
      const here = open.filter((w) => stageOf(system, w) === i)
      // a step that waits for the reader is theirs to know of, whichever stage it is in
      const rows = here.map(row).filter((r) => !reads || reads.includes(i) || r.mine)
      return { label: s.label, caption: s.caption, count: here.length, rows: rows.toSorted((a, b) => Number(b.mine) - Number(a.mine)), empty: here.length ? "รายชื่อเห็นได้เฉพาะผู้เกี่ยวข้อง" : path.nobody }
    }),
  }
}

/** The stages alone, for a system whose work is started by whoever it is about. */
export const stageBoard = (system: PathKey) => (c: Ctx): BoardDto => ({ blocks: [S(3, stages(system, c))] })

// ── HiPPS: who meets the first criteria ────────────────────────────────────────────────────────────────

/**
 * [mock] Who came in by a government scholarship or the OCSC's programme for a new generation of civil servants
 * (นปร.), the two others the first criterion lets in; the record does not keep it.
 */
const cameBy = (id: string): string | null => {
  const h = hash(`hipps|${id}`) % 100
  return h < 10 ? "นักเรียนทุนรัฐบาล" : h < 18 ? "นปร." : null
}
/** The two ends of criterion 1 for them: ชำนาญการ, held for no more than two years. */
const AT_MOST = 24

/**
 * The six qualifications of the flow's box A07 (D100 ข้อ 3.2 in the SA's file). The system reads four from what the
 * record, the evaluation and วินัย hold; the evidence of English and digital skill, and whom to see potential in, are
 * still people's to judge (open question Q05 of the file). "ชำนาญการไม่เกิน 2 ปี" is read as covering both the
 * scholars and นปร. (Q02, asked of the SA).
 */
const CRITERIA: { label: string; done: boolean; items: string[] }[] = [
  { label: "ระบบตรวจให้แล้ว", done: true, items: ["ระดับปฏิบัติการ หรือนักเรียนทุนรัฐบาลและ นปร. ที่เป็นชำนาญการไม่เกิน 2 ปี", "อยู่ส่วนราชการต้นสังกัดติดต่อกันไม่น้อยกว่า 1 ปี", "ผลประเมิน 2 รอบล่าสุดระดับดีมากขึ้นไป", "ประพฤติดี อยู่ในวินัย"] },
  { label: "เจ้าหน้าที่ตรวจตอนรับสมัคร", done: false, items: ["ภาษาอังกฤษระดับดีมาก และทักษะดิจิทัลระดับใช้งานได้ดี", "มีผลงานโดดเด่น และศักยภาพเหมาะสมสำหรับการพัฒนา"] },
]

/** Whether a case of discipline tells against its person: one under way, or one that ended in an order (A09 ends it without). */
const standsAgainst = (w: Work) => w.open || !w.passed.includes("A09")

/** A person against the four criteria the system reads; null when they are not of the levels the system is for. */
export function hippsOf(p: Staff, c: Ctx) {
  const by = p.level === "ชำนาญการ" ? cameBy(p.id) : null
  if (p.level !== "ปฏิบัติการ" && !by) return null
  const held = by ? (climbOf(p.id, p.level, c.now.day, c.self.id)?.held ?? 0) : 0
  const service = monthsBetween(p.startedAt, c.now.day)
  const results = standingOf({ id: p.id, post: p.post, level: p.level, education: p.education }, c.now.day, { result: "ดีมาก", rounds: 2 }, c.results?.get(p.id), c.self.id)
  const counted = results.rounds.filter((r) => r.counted)
  const cases = c.related.filter((w) => w.personId === p.id && standsAgainst(w))
  const asks = [
    // the level itself stands in the row's own line of facts, joined to the post
    { text: "ระดับ", ...(by ? { has: `ชำนาญการ ${span(held)} · ${by}` } : {}), ok: held <= AT_MOST, lacks: "เป็นชำนาญการเกิน 2 ปีแล้ว" },
    { text: "อายุงาน", has: span(service), ok: service >= 12, lacks: "อยู่ส่วนราชการยังไม่ครบ 1 ปี" },
    { text: "ผลประเมิน", has: counted.map((r) => r.result).join(" · "), ok: results.good, lacks: `${counted.find((r) => !r.ok)?.label ?? ""} ยังไม่ถึงดีมาก` },
    { text: "วินัย", has: cases.length ? "มีเรื่องทางวินัย" : "ไม่มีเรื่อง", ok: !cases.length, lacks: "มีเรื่องทางวินัย" },
  ]
  return { asks, best: counted.filter((r) => r.result === "ดีเด่น").length, lacks: asks.filter((a) => !a.ok) }
}

export function hippsBoard(c: Ctx): BoardDto {
  // whoever is in the system already stands in a stage above, not on the list of those to nominate
  const inside = new Set(c.work.filter((w) => w.open && w.personId).map((w) => w.personId!))
  const starts = SYSTEMS.hipps.kinds.find((k) => k.key === "join")!.starts.includes(c.role)
  const list = (c.role === "emp" ? [c.self] : c.scope).flatMap((p) => {
    const h = inside.has(p.id) ? null : hippsOf(p, c)
    if (!h || h.lacks.length > 1) return []
    // a case of discipline is told to สบค. alone; to the others such a person is simply not on the list
    if (c.role !== "hr" && h.lacks.some((a) => a.text === "วินัย")) return []
    return [{ p, h }]
  })
  const rows: BoardOpeningDto[] = list
    // the best results first, then as the chart has them: nothing in the criteria puts one of these before another
    .toSorted((a, b) => b.h.best - a.h.best)
    .map(({ p, h }) => ({
      id: p.id,
      person: { id: p.id, name: p.name, photo: p.photo, title: `${p.post} · ${p.unit}` },
      title: p.name,
      meta: [p.post, p.unit],
      asks: h.asks.map(({ lacks: _, ...a }) => a),
      tab: h.lacks.length ? "short" : "ready",
      ...(h.lacks.length ? { note: h.lacks[0]!.lacks } : starts ? { action: { label: "เสนอชื่อ", href: `/work/hipps/new/join?person=${p.id}`, main: true } } : {}),
    }))
  return {
    blocks: [
      S(3, stages("hipps", c)),
      S(3, {
        kind: "openings",
        title: "ผู้เข้าเกณฑ์เบื้องต้น",
        subtitle: `${c.role === "emp" ? "คุณ" : c.scopeName} · ข้อมูล ณ วันนี้`,
        about: { label: "เกณฑ์ 6 ข้อ", lists: CRITERIA },
        tabs: [
          { key: "ready", label: "เข้าเกณฑ์" },
          { key: "short", label: "ขาดอีก 1 เกณฑ์" },
        ],
        search: "ค้นหาชื่อ ตำแหน่ง หรือสังกัด",
        unit: "คน",
        rows,
        empty: "ไม่มีผู้เข้าเกณฑ์ในกลุ่มที่เลือก",
      }),
    ],
  }
}
