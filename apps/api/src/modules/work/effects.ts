import { GONE, type PositionDto, type WorkDetailDto } from "@mofhr/contracts"
import { trackOf } from "./boards/board.data"
import type { LogEntry } from "./engine"
import { byLaw, exitDay } from "./exit/exit"
import { K, type Line, STRANGER, chosen, titleAt } from "./move/move"
import { type PaperCtx, careerOrderNo, exitOrderNo, longDate, moveOrderNo } from "./papers"

/**
 * What the end of a piece of work changes outside it: the chart, the person's record and their account (24 Dec 2026).
 * Three flows say so in boxes of the system's: การโอนย้าย sends the post's new state back to the chart and the move to
 * the record (T14, T15), การออกจากราชการ writes who has left, closes their access and leaves the post vacant (F09, F10),
 * and เส้นทางความก้าวหน้าทางอาชีพ writes the new post, its level and the order to the record (A13). Until then those
 * boxes passed and nothing moved. Pure: the service reads the chart, asks here, and does it with the step in one
 * transaction, so a piece of work never ends with half of it done.
 */
export type Effect =
  /** Keep the post for this work: closed to recruitment and to other moves until the person takes it. */
  | { do: "keep"; post: string }
  /** The person's earlier papers go on saying the post they held when they were signed. */
  | { do: "past"; person: string; was: Was }
  | { do: "vacate"; post: string }
  | { do: "abolish"; post: string }
  /** Whoever was to take the post is gone: what was kept for this work is open again. */
  | { do: "release"; post: string }
  | { do: "seat"; post: string; person: string; title?: string; level?: string }
  /** A line of the career ledger, with the standing it leaves the person in when that changes. */
  | { do: "record"; person: string; type: string; text: string; status?: string }
  | { do: "close"; person: string }
  /** Someone of another agency joins: their record begins here (M1A), with where they came from. */
  | { do: "join"; person: { id: string; name: string; bornBe: number; startedAt: string; education: string; skills: string[]; avatarUrl: string }; fromDept: string; text: string }

/** The post a person held, as the papers of work done in it write it. */
export interface Was {
  title: string
  level: string
  unit: string
  postNo: string
}
export interface End {
  effects: Effect[]
  outcome?: WorkDetailDto["outcome"]
}
export interface EndCtx {
  no: string
  kind: string
  /** The boxes this step passed. */
  fresh: string[]
  line: Line
  /** The work as its signed papers read it. */
  paper: PaperCtx
  /** The post the person holds now. */
  me?: PositionDto
  posts: PositionDto[]
}

/** The boxes after which something changes, by system. */
const ENDS: Record<string, string[]> = { relocate: ["T12", "T13", "T15"], exit: ["F09"], career: ["A13"] }
export const mayEnd = (system: string, fresh: Pick<LogEntry, "box">[]): boolean => fresh.some((e) => ENDS[system]?.includes(e.box))

const at = (p: Pick<PositionDto, "fullTitle" | "unitName">) => `${p.fullTitle} ${p.unitName}`
const wasOf = (p: PositionDto): Was => ({ title: p.title, level: p.level, unit: p.unitName, postNo: p.no })
const chartOf = (p: Pick<PositionDto, "unitId">) => ({ label: "ดูในผังองค์กร", href: `/org?unit=${p.unitId}` })
const personOf = (id: string) => ({ label: "ดูทะเบียนประวัติ", href: `/people/${id}` })

export function endOf(system: string, c: EndCtx): End {
  if (system === "relocate") return relocated(c)
  if (system === "exit") return c.fresh.includes("F09") ? left(c) : { effects: [] }
  if (system === "career") return c.fresh.includes("A13") ? promoted(c) : { effects: [] }
  return { effects: [] }
}

/** T12 approves, and the post is kept (T13 for work that names its post only there); T15, and the chart changes. */
function relocated(c: EndCtx): End {
  const to = chosen(c.paper.values)
  const seat = to ? c.posts.find((p) => p.no === to.no) : undefined
  if (!c.fresh.includes("T15")) return { effects: c.line !== "out" && seat && c.paper.choice("T12") === "อนุมัติ" ? [{ do: "keep", post: seat.no }] : [] }

  const p = c.paper.person
  const order = `ตามคำสั่ง ${moveOrderNo(c.paper)} (เรื่อง ${c.no})`
  // they left the office, or were moved by another order, while this one was on its way
  if (p?.id && !c.me) return { effects: seat ? [{ do: "release", post: seat.no }] : [], outcome: { tone: "warn", title: `${p.name} ไม่ได้ดำรงตำแหน่งในผังแล้ว`, note: "เรื่องนี้จึงไม่เปลี่ยนผังองค์กรและทะเบียนประวัติ", links: [personOf(p.id)] } }
  if (c.line === "out") {
    if (!p?.id || !c.me) return { effects: [] }
    const dept = c.paper.values[K.dept] || c.paper.values[K.to] || "ส่วนราชการอื่น"
    return {
      effects: [
        { do: "past", person: p.id, was: wasOf(c.me) },
        { do: "vacate", post: c.me.no },
        { do: "record", person: p.id, type: "ให้โอน", status: GONE.moved, text: `ให้โอนจาก${at(c.me)} ไป${dept} ${order}` },
        { do: "close", person: p.id },
      ],
      outcome: { tone: "ok", title: `${p.name} โอนไป${dept}แล้ว`, note: `ตำแหน่งเลขที่ ${c.me.no} ${at(c.me)} ว่างในผังแล้ว`, links: [chartOf(c.me), personOf(p.id)] },
    }
  }
  if (c.line === "in" && !p?.id) {
    const name = c.paper.values[K.who]?.trim() || STRANGER.name
    const dept = c.paper.values[K.dept] || "ส่วนราชการอื่น"
    if (!seat || seat.occupant) return { effects: [], outcome: { tone: "warn", title: `รับโอน${name}แล้ว แต่ยังไม่ได้ลงตำแหน่ง`, note: "เรื่องนี้ไม่ได้ระบุตำแหน่งว่างไว้ ผังองค์กรจึงไม่เปลี่ยน" } }
    const id = `t${c.no}`
    const { unit: _unit, postNo: _no, name: _name, ...rest } = STRANGER
    return {
      effects: [
        { do: "join", person: { ...rest, id, name, avatarUrl: `/avatars/pool/prof-${/^นาย/.test(name) ? "m" : "f"}-2.jpg` }, fromDept: dept, text: `รับโอนจาก${dept} มาดำรงตำแหน่ง${at(seat)} ${order}` },
        { do: "seat", post: seat.no, person: id },
      ],
      outcome: { tone: "ok", title: `รับโอน${name}แล้ว`, note: `ดำรงตำแหน่งเลขที่ ${seat.no} ${at(seat)} และเริ่มทะเบียนประวัติให้แล้ว`, links: [chartOf(seat), personOf(id)] },
    }
  }
  if (!p?.id || !c.me) return { effects: [] }
  // work that was past every step that names a post before posts were picked from the chart
  if (!seat || seat.no === c.me.no) return { effects: [{ do: "record", person: p.id, type: "ย้าย", text: `ย้าย ${order}` }], outcome: { tone: "warn", title: "บันทึกการย้ายในทะเบียนประวัติแล้ว", note: "เรื่องนี้ไม่ได้ระบุตำแหน่งที่จะไปดำรง ผังองค์กรจึงไม่เปลี่ยน", links: [personOf(p.id)] } }
  const other = seat.occupant
  const level = seat.level === c.me.level ? {} : { level: c.me.level }
  const mine = { ...seat, fullTitle: titleAt(seat.fullTitle, c.me.level) }
  return {
    effects: [
      { do: "past", person: p.id, was: wasOf(c.me) },
      ...(other ? [{ do: "past", person: other.id, was: wasOf(seat) } as const] : []),
      { do: "vacate", post: c.me.no },
      { do: "seat", post: seat.no, person: p.id, ...level },
      { do: "record", person: p.id, type: "ย้าย", text: `ย้ายจาก${at(c.me)} มาดำรงตำแหน่ง${at(mine)} ${order}` },
      ...(other
        ? ([
            { do: "seat", post: c.me.no, person: other.id },
            { do: "record", person: other.id, type: "ย้าย", text: `ย้ายสับเปลี่ยนจาก${at(seat)} มาดำรงตำแหน่ง${at(c.me)} ${order}` },
          ] as const)
        : []),
    ],
    outcome: {
      tone: "ok",
      title: `${p.name} ย้ายไป${seat.unitName}แล้ว`,
      note: other ? `ดำรงตำแหน่งเลขที่ ${seat.no} และ${other.name} ย้ายสับเปลี่ยนไปเลขที่ ${c.me.no} ${c.me.unitName}` : `ดำรงตำแหน่งเลขที่ ${seat.no} และเลขที่ ${c.me.no} ${c.me.unitName} ว่างในผังแล้ว`,
      links: [chartOf(seat), personOf(p.id)],
    },
  }
}

const LEFT: Record<string, string> = {
  resign: "ลาออกจากราชการ",
  sick: "ออกจากราชการเพราะเจ็บป่วย",
  perf: "ออกจากราชการกรณีไม่มีประสิทธิภาพ",
  second: "ออกจากราชการไปปฏิบัติงานตามความประสงค์ของทางราชการ",
  abolish: "ออกจากราชการเพราะเลิกหรือยุบตำแหน่ง",
}
/** F09: who has left is on record, their post is vacant (closed for good when it was done away with), their access closed. */
function left(c: EndCtx): End {
  const p = c.paper.person
  if (!p?.id) return { effects: [] }
  const how = LEFT[c.kind] ?? "ออกจากราชการ"
  const gone = c.kind === "abolish"
  return {
    effects: [
      ...(c.me ? ([{ do: "past", person: p.id, was: wasOf(c.me) }, { do: gone ? "abolish" : "vacate", post: c.me.no }] as const) : []),
      { do: "record", person: p.id, type: "ออกจากราชการ", status: GONE.left, text: `${how}ตั้งแต่วันที่ ${longDate(exitDay(c.paper))} ${byLaw(c.paper) ? "โดยผลของกฎหมายเมื่อครบกำหนดยับยั้ง" : `ตามคำสั่ง ${exitOrderNo(c.paper)}`} (เรื่อง ${c.no})` },
      { do: "close", person: p.id },
    ],
    outcome: {
      tone: "ok",
      title: `${p.name} ${how}ตั้งแต่วันที่ ${longDate(exitDay(c.paper))}`,
      note: `${c.me ? `ตำแหน่งเลขที่ ${c.me.no} ${at(c.me)} ${gone ? "ยุบเลิกแล้ว" : "ว่างในผังแล้ว"} และ` : ""}ปิดสิทธิ์เข้าระบบแล้ว`,
      links: [...(c.me ? [chartOf(c.me)] : []), personOf(p.id)],
    },
  }
}

/** A13: the post is written with the level (and the line, when it changes) the order appoints the person to. */
function promoted(c: EndCtx): End {
  const p = c.paper.person
  const to = c.paper.values["ตำแหน่งที่ขอ"] ?? ""
  // the longest level the name of the post ends with: "…ชำนาญการพิเศษ" is not "…พิเศษ" of another
  const level = (trackOf(c.me?.level ?? "")?.levels ?? []).filter((l) => to.endsWith(l)).toSorted((a, b) => b.length - a.length)[0]
  if (!p?.id || !c.me || !level) return { effects: [] }
  return {
    effects: [
      { do: "past", person: p.id, was: wasOf(c.me) },
      { do: "seat", post: c.me.no, person: p.id, title: to.slice(0, -level.length), level },
      { do: "record", person: p.id, type: "เลื่อนระดับ", text: `เลื่อนและแต่งตั้งให้ดำรงตำแหน่ง${to} ${c.me.unitName} ตามคำสั่ง ${careerOrderNo(c.paper)} (เรื่อง ${c.no})` },
    ],
  }
}

/** How a move the executive did not approve ended, with the note they left. */
export function refusedOutcome(system: string, log: LogEntry[], open: boolean): WorkDetailDto["outcome"] {
  if (open || system !== "relocate" || log.findLast((e) => e.box === "T12")?.choice !== "ไม่อนุมัติ") return undefined
  const why = log.findLast((e) => e.box === "T12")?.note
  return { tone: "warn", title: "ผู้มีอำนาจไม่อนุมัติ เรื่องนี้ยุติ", note: why ? `เหตุผล: ${why}` : "ตำแหน่งในผังคงเดิม" }
}
