import type { BoardBlock, BoardDto, BoardOpeningDto, BoardPersonDto } from "@mofhr/contracts"
import { thDate } from "../../../shared/dates"
import { type Graph, graphOf, who } from "../engine"
import { SYSTEMS } from "../systems"
import { type Climber, F, STAGES, type Standing, criteriaOf, isPromoted, standingOf } from "../career/career"
import { TRACKS, YEARS_BY_DEGREE, degreeOf, monthsBetween, shiftYears, span, trackOf } from "./board.data"
import type { Ctx, Staff, Work } from "./boards"

/**
 * What เส้นทางความก้าวหน้าทางอาชีพ shows above its list, laid out after the lead's reference of 22 Dec 2026, a careers
 * page ("เอาแรงบันดาลใจบางอย่างจาก url มาใช้กับ UXUI เอาแค่ของดีๆ ออกมาใช้กับงานเรา"): a card at the left, one opening a
 * row at its right, one button a row. The civil servant's rows are the posts ahead of them with the three things the
 * flow checks at A05 (คุณวุฒิ, ระยะเวลาดำรงตำแหน่ง, ผลการประเมินย้อนหลัง); every other role's are the people who may move
 * up, by the level they aim at, each with the flow's own start (A01) for สบค. or the request already open. Under it the
 * stages of the flow M7A. The reference's pay range is left out: the prototype's salaries are invented. Pure.
 *
 * The three sides are worked out by `career/career.ts`, the same rules the system checks a request by. [mock] Since when
 * a person has held their level, and the results of rounds the evaluation system holds no form of (`board.data.ts`).
 */

type Sized = BoardDto["blocks"][number]
const S = (size: 1 | 2 | 3, block: BoardBlock): Sized => ({ size, block })
const n = (x: number) => x.toLocaleString("th-TH")
const person = (s: Staff): BoardPersonDto => ({ id: s.id, name: s.name, photo: s.photo, title: `${s.post} · ${s.unit}` })

export const stageOf = (w: Work) => (w.open ? Math.max(0, STAGES.findIndex((s) => w.active.some((b) => s.boxes.includes(b)))) : STAGES.length)
/** A request that ended with the order (A13); one that ended without it was not agreed to (A10) or lacked something (A06). */
export const promoted = (w: Work) => !w.open && isPromoted(w.passed)
/**
 * The order that raised a person, while the level it gives is still the one ahead of them. Once the chart holds the new
 * level (`effects.ts`, 24 Dec 2026) that order says nothing of the level after it; one made earlier may name no post.
 */
export function orderFor(work: Work[], p: Staff): Work | undefined {
  const last = work.find((w) => w.personId === p.id && promoted(w))
  const to = last?.values?.[F.to]
  const track = trackOf(p.level)
  const next = track?.levels[track.levels.indexOf(p.level) + 1]
  return !to || (next && to.endsWith(next)) ? last : undefined
}
export const climber = (s: Staff): Climber => ({ id: s.id, post: s.post, level: s.level, education: s.education })

let graph: Graph | null = null
/** Whether a request waits for a role, by the system's lanes. */
function waitsFor(w: Work, role: string): boolean {
  const g = (graph ??= graphOf(SYSTEMS.career))
  return w.open && w.active.some((b) => g.boxes.has(b) && who(g, b) === role)
}

/** The same line of work at another level: "เจ้าพนักงานธุรการชำนาญงาน" → "เจ้าพนักงานธุรการอาวุโส". */
const postAt = (post: string, level: string, to: string) => (post.endsWith(level) ? `${post.slice(0, -level.length)}${to}` : `${post} ระดับ${to}`)

export function careerBoard(c: Ctx): BoardDto {
  return c.role === "emp" ? careerMine(c) : careerUnit(c)
}

/** What the civil servant does next on their request, in the words of the step it waits at. */
const MY_STEP: Record<string, string> = { A06: "ดูคุณสมบัติที่ยังขาด", A07: "ยื่นคำขอรับการประเมิน" }
/** Said of a level with none after it by time served. */
export const NO_NEXT = "ระดับนี้ไม่มีระดับถัดไปที่เลื่อนด้วยระยะเวลาดำรงตำแหน่ง"

/**
 * The levels ahead of a person in their own line, the next one with the three sides the system checks at A05, where
 * they stand and, for the owner, what to do on their request (`own`). Their profile says the next one too
 * (`career-person.ts`).
 */
export function levelsAhead(c: Ctx, me: Staff, at3: Standing, own?: Work): BoardOpeningDto[] {
  const track = trackOf(me.level)
  const up = at3.up
  const line = c.posts.find((p) => p.holder === me.id)?.title
  const at = track ? track.levels.indexOf(me.level) : -1

  return (track?.levels.slice(at + 1) ?? []).map((level, i) => {
    const posts = c.posts.filter((p) => p.title === line && p.level === level)
    const vacant = posts.filter((p) => !p.holder).length
    const before = track!.levels[at + i]!
    const years = track!.years[before]
    const meta = [track!.name, posts.length ? `ในสำนักงานมี ${n(posts.length)} ตำแหน่ง` : "สายงานนี้ยังไม่มีตำแหน่งระดับนี้ในสำนักงาน", ...(vacant ? [`ว่าง ${n(vacant)} ตำแหน่ง`] : [])]
    const title = postAt(me.post, me.level, level)
    if (i > 0 || !up)
      return { id: level, title, meta, asks: [{ text: years ? `ดำรงระดับ${before}ไม่น้อยกว่า ${years} ปี` : `ดำรงระดับ${before}ครบตามที่ ก.พ. กำหนด`, ok: false }], ...(i > 0 ? { note: `ถัดจากระดับ${before}` } : {}) }
    const step = own?.active.find((b) => MY_STEP[b])
    return {
      id: level,
      title,
      meta,
      tag: own && promoted(own) ? { text: "มีคำสั่งเลื่อนระดับแล้ว", tone: "ok" } : at3.ok ? { text: "คุณสมบัติครบ", tone: "ok" } : up.ready ? { text: "ยังขาดคุณสมบัติ", tone: "warn" } : { text: `อีก ${span(monthsBetween(c.now.day, up.due))}`, tone: "info" },
      // the three sides the system checks at A05
      asks: at3.sides.map((x, k) => ({ text: x.text, has: k === 0 ? `คุณดำรงมา ${x.has}` : x.has, ok: x.ok })),
      ...(own
        ? { action: own.open && step ? { label: MY_STEP[step]!, href: `/work/career/${own.no}`, main: true } : { label: own.open ? "ติดตามคำขอ" : "ดูผลคำขอ", href: `/work/career/${own.no}` } }
        : { note: at3.ok ? "รอ สบค. เปิดการตรวจคุณสมบัติ" : up.ready ? at3.gaps[0]! : `ครบเกณฑ์ ${thDate(up.due)}` }),
    }
  })
}

function careerMine(c: Ctx): BoardDto {
  const me = c.self
  const own = c.work.find((w) => w.personId === me.id && w.open) ?? c.work.find((w) => w.personId === me.id)
  const ahead = own && promoted(own) ? orderFor(c.work, me) : own
  // by the criteria of their own request, once สบค. has set them
  const at3 = standingOf(climber(me), c.now.day, criteriaOf(ahead?.values), c.results?.get(me.id), me.id)
  const up = at3.up
  const rows = levelsAhead(c, me, at3, ahead)
  const stage = own ? stageOf(own) : -1
  return {
    blocks: [
      S(3, {
        kind: "openings",
        title: "ตำแหน่งที่คุณก้าวไปได้",
        about: {
          label: "ตำแหน่งปัจจุบัน",
          person: { ...person(me), post: me.post, unit: me.unit },
          ...(up ? { facts: [{ label: "ดำรงระดับนี้ตั้งแต่", value: thDate(up.since) }] } : {}),
          action: { label: "ดูแผนพัฒนาของคุณ", href: "/work/develop" },
        },
        rows,
        empty: NO_NEXT,
      }),
      S(3, {
        kind: "steps",
        title: own ? `คำขอ ${own.no} ของคุณ` : "ขั้นตอนการเลื่อนระดับ",
        subtitle: !own ? "สบค. เปิดการตรวจคุณสมบัติให้เมื่อครบเกณฑ์" : promoted(own) ? "มีคำสั่งเลื่อนระดับ และปรับทะเบียนประวัติแล้ว" : own.open ? `เริ่มเมื่อ ${thDate(own.startedAt)}` : "สิ้นสุดคำขอในรอบนี้ ตรวจคุณสมบัติใหม่ได้ในรอบถัดไป",
        items: STAGES.map((s, i) => ({ label: s.label, caption: s.by, state: (!own || (!own.open && !promoted(own)) ? "next" : i < stage ? "done" : i === stage ? "now" : "next") as "done" | "now" | "next" })),
      }),
    ],
  }
}

/**
 * What a role but the owner finds at the end of a person's row, and on their profile: the request under way, the order
 * already made, the start of a check for the role that starts one (A01), else where the person stands.
 */
export function stepFor(c: Ctx, p: Staff, s: Standing, req?: Work, raised?: Work): Pick<BoardOpeningDto, "tag" | "action" | "note"> {
  if (req) {
    const mine = waitsFor(req, c.role)
    return { tag: { text: `คำขอ ${req.no} · ${STAGES[stageOf(req)]?.label ?? ""}`, tone: mine ? "warn" : "info" }, action: { label: mine ? "ดำเนินการคำขอ" : "ดูคำขอ", href: `/work/career/${req.no}`, main: mine } }
  }
  if (raised) return { tag: { text: "มีคำสั่งเลื่อนระดับแล้ว", tone: "ok" }, action: { label: "ดูคำขอ", href: `/work/career/${raised.no}` } }
  const starts = SYSTEMS.career.kinds.find((k) => k.key === "promote")!.starts.includes(c.role)
  if (s.ok && starts) return { action: { label: "เริ่มตรวจคุณสมบัติ", href: `/work/career/new/promote?person=${p.id}`, main: true } }
  return s.up ? { note: s.ok ? `ครบตั้งแต่ ${thDate(s.up.due)}` : s.up.ready ? "รอผลการประเมินรอบถัดไป" : `ครบเกณฑ์ ${thDate(s.up.due)}` } : {}
}

function careerUnit(c: Ctx): BoardDto {
  const soonest = shiftYears(c.now.day, 1)
  const open = c.work.filter((w) => w.open)
  // the newest request about each person; one waiting for this role comes before the rest
  const asked = new Map(open.toReversed().filter((w) => w.personId).map((w) => [w.personId!, w]))
  // whoever already has the order of promotion is not offered a new check
  const raised = new Map(c.scope.flatMap((p) => orderFor(c.work, p) ?? []).map((w) => [w.personId!, w]))
  const list = c.scope.flatMap((p) => {
    const req = asked.get(p.id)
    const s = standingOf(climber(p), c.now.day, criteriaOf(req?.values), c.results?.get(p.id), c.self.id)
    return s.up ? [{ p, s, up: s.up, req }] : []
  })
  const rank = (x: (typeof list)[number]) => (x.req ? (waitsFor(x.req, c.role) ? 0 : 1) : raised.has(x.p.id) ? 3 : 2)
  const rows: BoardOpeningDto[] = list
    // those with a request first, then whoever qualified, or will, the earliest; those already raised last
    .toSorted((a, b) => rank(a) - rank(b) || a.up.due.localeCompare(b.up.due))
    .map(({ p, s, up, req }) => ({
      id: p.id,
      person: person(p),
      title: p.name,
      meta: [p.post, p.unit, `เลื่อนเป็นระดับ${up.next}`],
      asks: [
        { text: "ระยะเวลา", has: span(up.held), ok: up.ready },
        { text: "ผลประเมิน", has: s.sides[1]!.has, ok: s.sides[1]!.ok },
        { text: "คุณวุฒิ", has: degreeOf(p.education) || p.education.replace("ประกาศนียบัตรวิชาชีพชั้นสูง", "ปวส.").replace("ประกาศนียบัตรวิชาชีพ", "ปวช."), ok: s.sides[2]!.ok },
      ],
      group: up.next,
      tab: s.ok ? "ready" : up.ready ? "short" : up.due <= soonest ? "soon" : "later",
      ...stepFor(c, p, s, req, raised.get(p.id)),
    }))

  // the levels to aim at, each with what it asks and how many hold the level below
  const groups = TRACKS.flatMap((t) =>
    t.levels.flatMap((level, i) => {
      const next = t.levels[i + 1]
      const need = t.years[level]
      const held = c.scope.filter((p) => p.level === level).length
      return next && need && held ? [{ key: next, label: next, hint: `จาก${level} ${level === "ปฏิบัติการ" ? `${Math.min(...Object.values(YEARS_BY_DEGREE))}–${need} ปีตามวุฒิ` : `${need} ปี`} · มี ${n(held)} คน` }] : []
    }),
  )
  const count = (i: number) => open.filter((w) => stageOf(w) === i).length
  const done = c.work.filter(promoted).length
  return {
    blocks: [
      S(3, {
        kind: "openings",
        title: "ผู้มีสิทธิเลื่อนระดับ",
        subtitle: c.scopeName,
        about: { label: "ระดับเป้าหมาย", text: "เลือกระดับเพื่อดูผู้ที่กำลังจะก้าวไปถึง", groups },
        tabs: [
          { key: "ready", label: "ครบเกณฑ์แล้ว" },
          { key: "short", label: "ผลประเมินยังไม่ถึงเกณฑ์" },
          { key: "soon", label: "ครบเวลาใน 12 เดือน" },
          { key: "later", label: "เกิน 12 เดือน" },
        ],
        search: "ค้นหาชื่อ ตำแหน่ง หรือสังกัด",
        unit: "คน",
        rows,
        empty: "ไม่มีบุคลากรในกลุ่มที่เลือก",
      }),
      S(3, {
        kind: "steps",
        title: "คำขอเลื่อนระดับอยู่ขั้นไหน",
        subtitle: `กำลังดำเนินการ ${n(open.length)} เรื่อง · เลื่อนระดับแล้ว ${n(done)} เรื่อง`,
        items: STAGES.map((s, i) => ({ label: s.label, caption: s.by, value: n(count(i)), state: count(i) ? "now" : "next" })),
      }),
    ],
  }
}
