import type { RoleKey, WorkFieldDto } from "@mofhr/contracts"
import FLOWS from "./work-flows.json"

/**
 * The work engine: walks any flow of the seven systems box by box (built 21 Dec 2026). Pure, no I/O.
 *
 * The flows come from the SA's files through `scripts/build-work-flows.py`; each box keeps its id, text, lane, kind and
 * its links as written ("next"). This file reads those links, says whose turn a box is, and moves a piece of work on.
 * What a system adds of its own (which lane is which role, where a piece of work begins, the few links the files do
 * not say plainly) lives in `systems.ts`, each beside its reason.
 *
 * How a piece of work moves: it keeps the boxes waiting for someone (`active`). When that person acts, the engine
 * follows the box's links. A box of the system or of an outside agency is passed by itself and logged; a box of a
 * person is added to `active`. A decision a person makes is a choice among its labels; a decision the system makes
 * right after (a check) takes the result chosen with the step before it, or its usual one. Links that are not a
 * choice all go on at once (a fork); a branch ends where its box has no link.
 */

export type Who = RoleKey | "sys" | "out"

export interface Box {
  id: string
  text: string
  lane: string
  kind: string
  next: string
  /** The picture (flow) of the SA's file it is drawn in. */
  flow: string
}
export interface Edge {
  /** null: the work ends here. */
  to: string | null
  label: string
  dashed: boolean
}
export interface Screen {
  key: string
  title: string
  role: string
  type: string
  steps: string[]
  purpose: string
  fields: string[]
  columns: string[]
  actions: string[]
}
interface FlowFile {
  id: string
  title: string
  version: string
  source: string
  overview: boolean
  steps: Omit<Box, "flow">[]
  screens: Screen[]
}

export interface KindDef {
  key: string
  name: string
  /** What a press that starts it does, as its button says; its name, where that already reads as one ("ขอลาออก…"). */
  verb?: string
  hint: string
  /** The box a piece of work of this kind starts at. */
  entry: string
  /** Roles that may start it. */
  starts: RoleKey[]
  /** Whether it is about one person (picked when it starts). */
  subject: "person" | "none"
  /** The title of a piece of work: {person}, {year}, {month} and {leave}, the type of leave picked, are filled in. */
  title: string
  /** How the start form names the person ("ร้องเรียนใคร"); "บุคลากรที่เกี่ยวข้อง" where left out. */
  whom?: string
  /**
   * What a piece of work of this kind is about, picked from a list as it starts, whoever has its first step. It is kept
   * with the work's record under `key` (which no later step may name a field by), so every step after shows it, and
   * the lists show it in place of the kind's name.
   */
  about?: { key: string; label: string; empty: string; options: readonly { name: string; group?: string }[] }
  /**
   * The way a piece of work of this kind takes at a choice, where that way is what makes it this kind (a transfer in
   * of การโอนย้าย is a transfer at T02 and a taking-in at T03): it is offered that way only there.
   */
  way?: Partial<Record<string, string>>
}

/**
 * A part of a system, as the side menu's third level names it (the SA's sheet "Side Bar", 21 Dec 2026): a piece of
 * work is in it by its kind, or by the box it waits at (the box it ended at, once done). `starts` lists the kinds whose
 * start cards the part's page shows.
 */
export interface PartDef {
  key: string
  name: string
  hint: string
  kinds?: string[]
  at?: (box: string) => boolean
  starts: string[]
}

/** A field a system writes itself: its name, and what the name alone does not say. `today` opens it on the day it is filled in. */
export interface Ask {
  key: string
  label?: string
  hint?: string
  kind?: WorkFieldDto["kind"]
  /** The answers of a choice the screen lists as fields of their own; the first is taken until another is picked. */
  options?: string[]
  required?: boolean
  today?: boolean
}
export interface SystemDef {
  key: string
  name: string
  module: string
  hint: string
  parts?: PartDef[]
  /** Prefix of the numbers of its pieces of work. */
  prefix: string
  /** The key of its flows in the built file, when not its own; and which of those flows it walks (all when left out). */
  file?: string
  only?: string[]
  /** Every lane and screen role of its flows → the demo role that acts in it, or the system, or an outside agency. */
  lanes: Record<string, Who>
  kinds: KindDef[]
  /** Links the files do not give plainly, written out; each has its reason beside it in `systems.ts`. */
  edges?: Record<string, Edge[]>
  /** Boxes whose labelled links all go on at once, not a choice. */
  forks?: string[]
  /** The usual result of a choice, where the rule (the link further on) picks the wrong one. */
  usual?: Record<string, string>
  /** Who does a box, where the file's lane and its screen disagree with what the box says. */
  who?: Record<string, Who>
  /** One line of what each role does in this system, for the overview. */
  does?: Partial<Record<Who, string>>
  /** The headline of a box, where its screen serves several boxes and one title would make two steps read the same. */
  titles?: Record<string, string>
  /**
   * What a box asks to be filled in, where its screen lists the parts of a page instead of fields; each is written as a
   * spec writes one ("name (a / b)", "name (rule)"). An empty list is a step that writes nothing down.
   */
  asks?: Record<string, (string | Ask)[]>
  /** Steps of the person the work is about that an officer may record for them, where the rules say how. */
  records?: Record<string, RecordDef>
  /** Boxes beside the main line: where one of them ends is not how the work ended. */
  aside?: string[]
}

/** How an officer records a step for the person it belongs to: signed on paper, sent by post, or its time limit passed. */
export interface RecordDef {
  by: RoleKey
  title: string
  /** How it was done, to pick from; none where the step's own choice, or the paper itself, says it. */
  ways: string[]
  /** Whether the person may have something to say, which is written down too; its name where it is not a defence. */
  says?: boolean | string
  /** The step's own questions are asked as well: what the person would have filled in, from the paper they sent. */
  own?: boolean
  /** The names of the day and of the proof, where the step is not about being told of something; `blank` is a day that is not usually today. */
  words?: { day: string; proof: string; blank?: boolean }
}

export interface Graph {
  sys: SystemDef
  boxes: Map<string, Box>
  order: string[]
  screens: Map<string, Screen>
  flows: { id: string; title: string; source: string; version: string }[]
}

const ID = /[A-Z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*/g

/** The links of a box, read from its "next" as the SA's file writes it. */
export function parseNext(raw: string, ids: Set<string>): Edge[] {
  const t = (raw ?? "").trim()
  if (!t || t === "—" || t === "-") return []
  const out: Edge[] = []
  let carry = ""
  for (let seg of t.split(" / ")) {
    seg = seg.trim()
    if (!seg) continue
    // an incoming note ("มาจาก ภาพ A-1 (A1x)") is not a link out
    if (seg.startsWith("มาจาก")) continue
    const arrow = seg.indexOf("→")
    const idsIn = (s: string) => [...s.matchAll(ID)].map((m) => m[0]).filter((x) => ids.has(x))
    if (arrow < 0 && idsIn(seg).length === 0) {
      // a label split by " / " inside it ("ล่าช้า / ย้อนหลัง / ข้ามปีงบ → B03") joins the next part
      carry = carry ? `${carry} / ${seg}` : seg
      continue
    }
    if (carry) {
      seg = `${carry} / ${seg}`
      carry = ""
    }
    const at = seg.indexOf("→")
    const label = at >= 0 ? seg.slice(0, at).trim() : ""
    const rest = at >= 0 ? seg.slice(at + 1) : seg
    const dashed = /เส้นประ/.test(seg)
    const found = idsIn(rest)
    // "A02 · A03 · A04" is a fork to all three; otherwise the first id named is the target
    const targets = found.length > 1 && /·/.test(rest) ? found : found.slice(0, 1)
    if (!targets.length) out.push({ to: null, label, dashed })
    for (const to of targets) out.push({ to, label, dashed })
  }
  // a trailing part with no link at all ("จบ Phase A") ends the work
  if (carry) out.push({ to: null, label: carry, dashed: false })
  return out
}

/** The graph of one system: every box of its flows but the overview pictures. */
export function graphOf(sys: SystemDef): Graph {
  const file = (FLOWS as unknown as Record<string, { flows: FlowFile[] }>)[sys.file ?? sys.key]
  if (!file) throw new Error(`no flows for ${sys.key}`)
  const boxes = new Map<string, Box>()
  const order: string[] = []
  const screens = new Map<string, Screen>()
  const flows: Graph["flows"] = []
  for (const f of file.flows) {
    if (f.overview || (sys.only && !sys.only.includes(f.id))) continue
    flows.push({ id: f.id, title: f.title, source: f.source, version: f.version })
    for (const s of f.steps) {
      boxes.set(s.id, { ...s, flow: f.id })
      order.push(s.id)
    }
    for (const sc of f.screens) for (const id of sc.steps) if (!screens.has(id)) screens.set(id, sc)
  }
  return { sys, boxes, order, screens, flows }
}

export function box(g: Graph, id: string): Box {
  const b = g.boxes.get(id)
  if (!b) throw new Error(`${g.sys.key}: no box ${id}`)
  return b
}

/** Who does a box. A box of the system or of an outside agency, and a connector between pictures, passes by itself. */
export function who(g: Graph, id: string): Who {
  const fixed = g.sys.who?.[id]
  if (fixed) return fixed
  const b = box(g, id)
  if (b.kind === "system") return "sys"
  if (b.kind === "outside") return "out"
  if (b.kind === "start" || b.kind === "end") return "sys"
  // the screen that carries a box says who works it, where the file drew it in the system's lane (pay A05, A09 …)
  const sc = g.screens.get(id)
  const bySc = sc ? g.sys.lanes[sc.role] : undefined
  const byLane = g.sys.lanes[b.lane]
  if (byLane === undefined && bySc === undefined) throw new Error(`${g.sys.key}: lane "${b.lane}" of ${id} has no role`)
  if (byLane === "sys" || byLane === "out") return bySc && bySc !== "sys" && bySc !== "out" ? bySc : byLane
  return byLane ?? (bySc as Who)
}

/** Whether a role may do a box: its own, or one it may record for the person. */
export const mayDo = (g: Graph, id: string, role: Who): boolean => who(g, id) === role || g.sys.records?.[id]?.by === role

export const isPerson = (w: Who): w is RoleKey => w !== "sys" && w !== "out"

/** The links a box goes on by: written fixes first; side arrows (dashed) only when there is nothing else. */
export function exits(g: Graph, id: string): Edge[] {
  const fixed = g.sys.edges?.[id]
  if (fixed) return fixed
  const all = parseNext(box(g, id).next, new Set(g.boxes.keys()))
  const solid = all.filter((e) => !e.dashed)
  return solid.length ? solid : all
}

/** Whether a box asks for a choice among its links. */
export function isChoice(g: Graph, id: string): boolean {
  if (g.sys.forks?.includes(id)) return false
  const ex = exits(g, id)
  if (ex.length < 2) return false
  if (box(g, id).kind === "decision") return true
  const labels = ex.map((e) => e.label)
  return labels.every(Boolean) && new Set(labels).size === labels.length
}

export function choicesOf(g: Graph, id: string): string[] {
  return isChoice(g, id) ? exits(g, id).map((e) => e.label) : []
}

/** The choices a piece of work of a kind is offered at a box: the kind's own way there, if it has one. */
export function choicesFor(g: Graph, kind: KindDef | undefined, id: string): string[] {
  const all = choicesOf(g, id)
  const way = kind?.way?.[id]
  return way && all.includes(way) ? [way] : all
}

/** The usual result of a choice for a piece of work of a kind: the kind's own way there, else the system's usual. */
export function usualFor(g: Graph, kind: KindDef | undefined, id: string): string {
  const way = kind?.way?.[id]
  return way && choicesOf(g, id).includes(way) ? way : usualOf(g, id)
}

/** The usual result of a choice: written, or the one that goes furthest on in the file (a return goes back). */
export function usualOf(g: Graph, id: string): string {
  const fixed = g.sys.usual?.[id]
  if (fixed) return fixed
  const ex = exits(g, id)
  let best = ex[0]!
  let at = -2
  for (const e of ex) {
    const i = e.to ? g.order.indexOf(e.to) : -1
    if (i > at) {
      at = i
      best = e
    }
  }
  return best.label
}

/** The decision a person makes in the same sitting as a step: the decision right after it, in their own hands. */
export function decidedWith(g: Graph, id: string): string | null {
  if (isChoice(g, id)) return id
  const ex = exits(g, id)
  if (ex.length !== 1 || !ex[0]!.to) return null
  const next = ex[0]!.to
  return box(g, next).kind === "decision" && isChoice(g, next) && who(g, next) === who(g, id) ? next : null
}

/** The checks the system makes right after a step (decisions it takes by itself), before anyone else's turn. */
export function checksAfter(g: Graph, id: string): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const from = decidedWith(g, id) ?? id
  const visit = (b: string) => {
    if (seen.has(b)) return
    seen.add(b)
    if (isPerson(who(g, b))) return
    if (isChoice(g, b)) out.push(b)
    for (const e of exits(g, b)) if (e.to) visit(e.to)
  }
  for (const e of exits(g, from)) if (e.to) visit(e.to)
  return out
}

// ── a piece of work ────────────────────────────────────────────────────────────────────────────────────

export interface LogEntry {
  box: string
  by: Who
  /** The person who acted, for a box of a person. */
  byName?: string
  choice?: string
  note?: string
  values?: Record<string, string>
  at: string
  auto?: boolean
}
export interface WorkState {
  active: string[]
  status: "open" | "done"
  log: LogEntry[]
  /** Everything recorded so far, by the field's name. */
  values: Record<string, string>
  /** The label or box the work ended on. */
  ended?: string
}

export class WorkError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

export interface ActInput {
  box: string
  choice?: string
  checks?: Record<string, string>
  values?: Record<string, string>
  note?: string
  byName?: string
}

/** Follow the links out of a box (by a choice, if it asks for one) and return the state after. */
function walk(g: Graph, s: WorkState, from: string, choice: string | undefined, checks: Record<string, string>, at: string): WorkState {
  const active = new Set(s.active)
  const log = [...s.log]
  let ended = s.ended
  let reachedEnd = false
  const seen = new Set<string>()
  const goOut = (id: string, picked?: string) => {
    const ex = exits(g, id)
    const chosen = picked !== undefined ? ex.filter((e) => e.label === picked) : ex
    if (!ex.length && !isPerson(who(g, id))) {
      // a branch ends where its box links nowhere
      ended = id
    }
    for (const e of chosen) {
      if (e.to === null) {
        reachedEnd = true
        if (!g.sys.aside?.includes(id)) ended = e.label || id
        continue
      }
      arrive(e.to)
    }
  }
  const arrive = (id: string) => {
    const w = who(g, id)
    if (isPerson(w)) {
      active.add(id)
      return
    }
    // a box of the system passes once per step taken; a loop of the system's own boxes stops here
    if (seen.has(id)) return
    seen.add(id)
    if (isChoice(g, id)) {
      const opts = choicesOf(g, id)
      const pick = checks[id] && opts.includes(checks[id]!) ? checks[id]! : usualOf(g, id)
      log.push({ box: id, by: w, choice: pick, at, auto: true })
      goOut(id, pick)
    } else {
      log.push({ box: id, by: w, at, auto: true })
      goOut(id)
    }
  }
  if (choice !== undefined) goOut(from, choice)
  else goOut(from)
  const left = [...active]
  return { ...s, active: left, log, ended, status: left.length === 0 || (reachedEnd && left.length === 0) ? "done" : "open" }
}

/** A new piece of work, at its kind's entry. A starter whose own box the entry is does it on starting. */
export function start(g: Graph, kind: KindDef, role: RoleKey, at: string, input?: Omit<ActInput, "box">): WorkState {
  if (!kind.starts.includes(role)) throw new WorkError("not_starter", "บทบาทนี้เริ่มงานประเภทนี้ไม่ได้")
  const about = kind.about && input?.values?.[kind.about.key]?.trim()
  const s0: WorkState = { active: [], status: "open", log: [], values: about ? { [kind.about!.key]: about } : {} }
  const w = who(g, kind.entry)
  if (isPerson(w)) {
    const s1 = { ...s0, active: [kind.entry] }
    return w === role && input ? act(g, s1, role, at, { ...input, box: kind.entry }, kind) : s1
  }
  // the entry is the system's (data that arrives): it is logged as started by the role, then walked
  const s1: WorkState = { ...s0, log: [{ box: kind.entry, by: role, byName: input?.byName, at, note: input?.note, values: input?.values }] }
  const pick = isChoice(g, kind.entry) ? (input?.checks?.[kind.entry] ?? usualOf(g, kind.entry)) : undefined
  return walk(g, s1, kind.entry, pick, input?.checks ?? {}, at)
}

/** A person does a waiting step (of a piece of work of `kind`, whose own way at a choice is the only one offered). */
export function act(g: Graph, s: WorkState, role: RoleKey, at: string, input: ActInput, kind?: KindDef): WorkState {
  if (s.status === "done") throw new WorkError("work_done", "งานนี้เสร็จแล้ว")
  if (!s.active.includes(input.box)) throw new WorkError("not_waiting", "ขั้นนี้ไม่ได้รอดำเนินการอยู่")
  if (!mayDo(g, input.box, role)) throw new WorkError("not_your_turn", "ขั้นนี้เป็นของบทบาทอื่น")
  const decider = decidedWith(g, input.box)
  let choice: string | undefined
  if (decider) {
    const opts = choicesFor(g, kind, decider)
    if (!input.choice || !opts.includes(input.choice)) throw new WorkError("choice_required", `ต้องเลือกหนึ่งใน: ${opts.join(" · ")}`)
    choice = input.choice
  }
  const values = Object.fromEntries(Object.entries(input.values ?? {}).filter(([, v]) => v.trim() !== ""))
  const log: LogEntry[] = [...s.log, { box: input.box, by: role, byName: input.byName, at, values, note: input.note?.trim() || undefined, choice: decider === input.box ? choice : undefined }]
  if (decider && decider !== input.box) log.push({ box: decider, by: role, byName: input.byName, at, choice })
  const s1: WorkState = { ...s, active: s.active.filter((b) => b !== input.box), log, values: { ...s.values, ...values } }
  return walk(g, s1, decider ?? input.box, choice, input.checks ?? {}, at)
}

/** The steps of people that come next by the usual way, after what waits now (at most `n`). */
export function aheadOf(g: Graph, s: WorkState, n = 5, kind?: KindDef): string[] {
  const out: string[] = []
  const seen = new Set<string>(s.active)
  let front = [...s.active]
  while (front.length && out.length < n) {
    const nextFront: string[] = []
    for (const id of front) {
      const decider = decidedWith(g, id)
      const ex = decider ? exits(g, decider).filter((e) => e.label === usualFor(g, kind, decider)) : isChoice(g, id) ? exits(g, id).filter((e) => e.label === usualFor(g, kind, id)) : exits(g, id)
      for (const e of ex) {
        if (!e.to || seen.has(e.to)) continue
        seen.add(e.to)
        if (isPerson(who(g, e.to))) out.push(e.to)
        nextFront.push(e.to)
      }
    }
    front = nextFront
  }
  return out.slice(0, n)
}

/** Every box a kind of work can reach from its entry. */
export function reach(g: Graph, from: string): Set<string> {
  const seen = new Set<string>()
  const go = (id: string) => {
    if (seen.has(id)) return
    seen.add(id)
    for (const e of exits(g, id)) if (e.to) go(e.to)
  }
  go(from)
  return seen
}

/** The pictures of the file a kind of work passes through, in the file's order. */
export function stagesOf(g: Graph, kind: KindDef): string[] {
  const r = reach(g, kind.entry)
  return g.flows.filter((f) => [...r].some((id) => g.boxes.get(id)?.flow === f.id)).map((f) => f.id)
}
