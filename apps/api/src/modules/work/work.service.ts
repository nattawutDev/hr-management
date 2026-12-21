import { Injectable } from "@nestjs/common"
import {
  type LaneKey, type NewWorkInput, ROLES, type RoleKey, type TaskDto, type WorkActInput, type WorkDetailDto, type WorkFieldDto, type WorkFormDto, type WorkKindDto, type WorkLogDto,
  type WorkSummaryDto, type WorkSystemDto, type WorkSystemKey, type WorkTaskDto, WORK_SYSTEMS, laneName,
} from "@mofhr/contracts"
import { DomainError, notFound } from "../../shared/http/domain-error"
import { iso, toDate, today } from "../../shared/dates"
import type { Tx } from "../../shared/prisma/prisma.service"
import { OrgService } from "../org"
import { ProfileService, STATUS } from "../profile"
import {
  type Graph, type KindDef, type LogEntry, type SystemDef, type WorkState, WorkError, act, aheadOf, box, checksAfter, choicesOf, decidedWith, graphOf, isPerson, stagesOf, start, usualOf, who,
} from "./engine"
import { SYSTEMS } from "./systems"
import { WorkRepository, type WorkRow } from "./work.repository"

/** What a piece of work keeps: the engine's state, a version for safe moves, and who started it. */
type Stored = WorkState & { v: number }

const GRAPHS = new Map<string, Graph>(WORK_SYSTEMS.map((k) => [k, graphOf(SYSTEMS[k])]))
const graph = (k: string): Graph => {
  const g = GRAPHS.get(k)
  if (!g) throw new DomainError("system_unknown", 404, "ไม่มีระบบนี้")
  return g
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
    .replace(/\s+/g, " ")
    .trim()
}
/** [mock] The person the role "ข้าราชการ (เจ้าของประวัติ)" stands for: a seeded clerk (p05), named as the role's persona in contracts. */
export const EMP_PERSON = "p05"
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
/** The headline of a step: its screen's title (this system's words), else the box itself. */
const titleOf = (g: Graph, id: string): string => {
  const sc = g.screens.get(id)
  return sc ? plain(sc.title) : plain(box(g, id).text)
}
const stageTitle = (g: Graph, flow: string) => {
  const t = g.flows.find((f) => f.id === flow)?.title ?? flow
  // "ภาพ G-1 …" and "Phase A: …" name the picture of the file; the screen keeps the words after them
  return plain(t.includes(" · ") ? t.slice(t.indexOf(" · ") + 3) : t).replace(/^ภาพ [A-Z0-9-]+\s*/, "").replace(/^Phase [A-Z0-9]+:\s*/, "").replace(/^ช่วง [A-Z]\s*/, "")
}

/**
 * A field of a screen's spec, read for the form: its name, the rule in brackets after it, and the kind of input.
 * "ประเภทสมรรถนะ (สมรรถนะหลักที่ ก.พ. กำหนด / สมรรถนะที่ สป.กค. กำหนด)" is a choice of the two; a field the spec marks
 * "(ระบบคำนวณ)", "(ระบบตรวจ)" or "(แสดงประกอบ)" is filled in by the system and only shown.
 */
export function fieldOf(raw: string, value = ""): WorkFieldDto {
  const key = plain(raw)
  const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(key)
  const label = m?.[1]?.trim() || key
  const hint = m?.[1]?.trim() ? (m[2] ?? "") : ""
  if (/ระบบคำนวณ|ระบบตรวจ|แสดงประกอบ|ระบบดึง|ระบบเติม/.test(key)) return { key, label, hint: hint.replace(/^(ระบบคำนวณ|ระบบตรวจ|แสดงประกอบ)$/, ""), kind: "auto", options: [], value }
  const opts = hint.split(" / ").map((o) => o.trim()).filter(Boolean)
  if (opts.length >= 2 && opts.every((o) => o.length <= 40)) return { key, label, hint: "", kind: "select", options: opts, value: value || opts[0]! }
  return { key, label, hint, kind: fieldKind(label), options: [], value }
}

function fieldKind(label: string): WorkFieldDto["kind"] {
  if (/^(ไฟล์|แนบ)/.test(label)) return "file"
  if (/^วัน|วันที่|วันรับ|วันยื่น|กำหนดวัน/.test(label)) return "date"
  if (/^(จำนวน|คะแนน|ร้อยละ|ยอด|วงเงิน)|\(บาท\)|\(คะแนน\)/.test(label)) return "number"
  if (/เหตุผล|ความเห็น|รายละเอียด|สรุป|ข้อเท็จจริง|คำชี้แจง|ข้อเสนอ|ผลงาน|แผน|บันทึก/.test(label)) return "long"
  return "text"
}

/** The title of a new piece of work: the person, and the fiscal year (from October) in the Buddhist era. */
const titleFor = (kind: KindDef, person: string | undefined, day: string) =>
  kind.title.replace("{person}", person ?? "").replace("{year}", String(Number(day.slice(0, 4)) + 543 + (Number(day.slice(5, 7)) >= 10 ? 1 : 0)))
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
  return scored.length ? scored.reduce((x, y) => (y.n > x.n ? y : x)).a : sc.steps.length > 1 && sc.steps[0] !== id ? "บันทึกและส่งต่อ" : fits[0]!
}

@Injectable()
export class WorkService {
  constructor(
    private readonly repo: WorkRepository,
    private readonly profile: ProfileService,
    private readonly org: OrgService,
  ) {}

  /** Each person's name, picture and the post they hold, read once per request (inside the transaction that seeds, if any). */
  private async people(tx?: Tx): Promise<Map<string, { id: string; name: string; title: string; unit: string; photo: string | null; status: string }>> {
    const [list, posts] = await Promise.all([this.profile.list(tx), this.org.positions(tx)])
    const post = new Map(posts.filter((p) => p.occupant).map((p) => [p.occupant!.id, p]))
    return new Map(list.map((p) => [p.id, { id: p.id, name: p.name, title: post.get(p.id)?.title ?? p.status, unit: post.get(p.id)?.unitName ?? "", photo: p.avatarUrl, status: p.status }]))
  }

  private task(g: Graph, s: Stored, id: string, role: RoleKey): WorkTaskDto {
    const sc = g.screens.get(id)
    const decider = decidedWith(g, id)
    const type = sc?.type ?? "form"
    const asks = type === "form" || type === "settings" ? (sc?.fields ?? []).filter((f) => plain(f)).map((f) => fieldOf(f, s.values[plain(f)] ?? "")) : []
    const shown = Object.entries(s.values).map(([key, value]) => ({ ...fieldOf(key, value), kind: "text" as const, options: [] }))
    return {
      box: id,
      title: titleOf(g, id),
      purpose: plain(sc?.purpose ?? ""),
      lane: laneOf(g, id),
      laneName: laneText(g, id),
      mine: who(g, id) === role,
      type,
      fields: asks,
      shows: type === "form" ? [] : shown,
      choices: decider ? choicesOf(g, decider) : [],
      choiceBox: decider,
      send: sendOf(g, id),
      checks: checksAfter(g, id).map((c) => ({ box: c, text: plain(box(g, c).text), options: choicesOf(g, c), usual: usualOf(g, c) })),
      boxes: [id, ...(decider && decider !== id ? [decider] : [])].map((b) => ({ id: b, text: plain(box(g, b).text) })),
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
    return {
      no: row.no,
      system: row.system as WorkSystemKey,
      kind: row.kind,
      kindName: kind?.name ?? row.kind,
      title: row.title,
      person: p ? { id: p.id, name: p.name, title: p.title, photo: p.photo } : null,
      status: s.status,
      waiting: s.active.map((b) => ({ box: b, title: titleOf(g, b), lane: laneOf(g, b), laneName: laneText(g, b) })),
      stage: stages.length > 1 && now ? stageTitle(g, now) : null,
      startedAt: iso(row.createdAt),
      updatedAt: iso(row.updatedAt),
      ended: s.status === "done" ? (s.ended && g.boxes.has(s.ended) ? plain(box(g, s.ended).text) : (s.ended ?? "เสร็จสิ้น")) : null,
      mine: s.active.some((b) => who(g, b) === role),
    }
  }

  private kindDto(k: KindDef, role: RoleKey): WorkKindDto {
    return { key: k.key, name: k.name, hint: k.hint, canStart: k.starts.includes(role), startedBy: k.starts.map(laneName).join(" หรือ "), starter: k.starts[0]!, subject: k.subject }
  }

  async system(key: string, role: RoleKey): Promise<WorkSystemDto> {
    const g = graph(key)
    const sys = g.sys
    const [rows, people] = await Promise.all([this.repo.all(key), this.people()])
    const lanes = (Object.entries(sys.does ?? {}) as [RoleKey, string][]).map(([lane, does]) => ({ lane: lane as LaneKey, laneName: laneName(lane), does }))
    return {
      key: key as WorkSystemKey,
      name: sys.name,
      module: sys.module,
      hint: sys.hint,
      kinds: sys.kinds.map((k) => this.kindDto(k, role)),
      items: rows.map((r) => this.summary(r, people, role)),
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
    return rows.filter((r) => GRAPHS.has(r.system)).flatMap((r) => {
      const g = graph(r.system)
      const s = r.data as Stored
      const p = r.personId ? people.get(r.personId) : undefined
      return s.active.map((b) => ({
        kind: "work" as const,
        caseNo: r.no,
        title: titleOf(g, b),
        href: `/work/${r.system}/${r.no}`,
        screen: `${g.sys.name} ${r.no}`,
        positionTitle: p?.name ?? r.title,
        step: { id: b, text: plain(box(g, b).text), lane: laneOf(g, b), laneName: laneText(g, b) },
        mine: who(g, b) === role,
      }))
    })
  }

  async form(key: string, kindKey: string, role: RoleKey): Promise<WorkFormDto> {
    const g = graph(key)
    const kind = kindOf(g.sys, kindKey)
    const people = [...(await this.people()).values()].filter((p) => p.status !== STATUS.left && p.unit)
    const blank: Stored = { active: [], status: "open", log: [], values: {}, v: 0 }
    const first = isPerson(who(g, kind.entry)) && who(g, kind.entry) === role ? this.task(g, blank, kind.entry, role) : null
    // [mock] a civil servant starts work about themself
    const pool = role === "emp" ? people.filter((p) => p.id === EMP_PERSON) : people
    return { system: key as WorkSystemKey, systemName: g.sys.name, kind: this.kindDto(kind, role), people: pool.map(({ status: _, ...p }) => p), first }
  }

  async create(key: string, input: NewWorkInput, role: RoleKey, tx?: Tx): Promise<{ no: string }> {
    const g = graph(key)
    const kind = kindOf(g.sys, input.kind)
    if (!kind.starts.includes(role)) throw new DomainError("not_starter", 403, `${laneName(role)}เริ่มงานประเภทนี้ไม่ได้`)
    const people = await this.people(tx)
    const p = input.personId ? people.get(input.personId) : undefined
    if (kind.subject === "person" && !p) throw new DomainError("person_required", 422, "ต้องเลือกบุคลากรที่งานนี้เกี่ยวข้อง")
    const day = today()
    const s = this.run(() => start(g, kind, role, day, { values: input.values, choice: input.choice, checks: input.checks, note: input.note, byName: persona(role) }))
    const last = await this.repo.lastNo(g.sys.prefix, tx)
    const no = `${g.sys.prefix}${String(Number(last?.slice(g.sys.prefix.length) ?? 0) + 1).padStart(3, "0")}`
    await this.repo.create({ no, system: key, kind: kind.key, title: titleFor(kind, p?.name, day), personId: p?.id ?? null, status: s.status, data: { ...s, v: 1 }, createdAt: toDate(day), updatedAt: toDate(day), sort: sortKey() }, tx)
    return { no }
  }

  async detail(key: string, no: string, role: RoleKey): Promise<WorkDetailDto> {
    const [row, people] = await Promise.all([this.repo.one(no), this.people()])
    if (!row || row.system !== key) throw notFound("งานนี้")
    const g = graph(key)
    const s = row.data as Stored
    const kind = g.sys.kinds.find((k) => k.key === row.kind)
    const flows = kind ? stagesOf(g, kind) : []
    const now = s.active[0] ? box(g, s.active[0]).flow : null
    const at = now ? flows.indexOf(now) : flows.length
    const connector = (e: LogEntry, i: number) => e.auto && ["start", "end"].includes(box(g, e.box).kind) && !(s.status === "done" && i === s.log.length - 1)
    const log: WorkLogDto[] = s.log.filter((e, i) => !connector(e, i)).map((e: LogEntry) => ({
      box: e.box,
      title: e.auto ? plain(box(g, e.box).text) : titleOf(g, e.box),
      text: plain(box(g, e.box).text),
      laneName: isPerson(e.by) ? laneText(g, e.box) : e.by === "out" ? plain(box(g, e.box).lane) : "ระบบ",
      byName: e.byName ?? (isPerson(e.by) ? persona(e.by) : e.by === "out" ? plain(box(g, e.box).lane) : "ระบบ"),
      choice: e.choice ?? null,
      note: e.note ?? null,
      values: Object.entries(e.values ?? {}).map(([label, value]) => ({ label, value })),
      at: e.at,
      auto: !!e.auto,
    }))
    return {
      ...this.summary(row, people, role),
      tasks: s.active.map((b) => this.task(g, s, b, role)),
      log,
      stages: flows.length > 1 ? flows.map((f, i) => ({ title: stageTitle(g, f), state: s.status === "done" || i < at ? "done" : i === at ? "now" : "next" })) : [],
      // boxes on one screen share its title: each is listed once
      ahead: s.status === "done" ? [] : [...new Map(aheadOf(g, s, 8).map((b) => [titleOf(g, b), { title: titleOf(g, b), laneName: laneText(g, b) }])).values()].filter((a) => !s.active.some((b) => titleOf(g, b) === a.title)).slice(0, 5),
      source: [...new Set(g.flows.filter((f) => flows.includes(f.id)).map((f) => f.source))],
    }
  }

  async act(key: string, no: string, input: WorkActInput, role: RoleKey, tx?: Tx): Promise<void> {
    const row = await this.repo.one(no, tx)
    if (!row || row.system !== key) throw notFound("งานนี้")
    const g = graph(key)
    const s = row.data as Stored
    const next = this.run(() => act(g, s, role, today(), { ...input, byName: persona(role) }))
    const ok = await this.repo.move(no, s.v, { status: next.status, data: { ...next, v: s.v + 1 }, updatedAt: toDate(today()) }, tx)
    if (!ok) throw new DomainError("moved_meanwhile", 409, "มีผู้ดำเนินการงานนี้ไปแล้ว กรุณาเปิดหน้าใหม่")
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

  /** The systems with no work at all: a database seeded before a system was added gets that system's demo work on start. */
  async unseeded(): Promise<WorkSystemKey[]> {
    const have = new Set(await this.repo.systems())
    return WORK_SYSTEMS.filter((k) => !have.has(k))
  }

  /**
   * [mock] Demo work: each kind of each system once, moved on by the usual way a few steps so every role has
   * something waiting. Work about a civil servant whose own steps come up is about the role's persona (`EMP_PERSON`).
   * Worked out in memory and written in one statement: the database is ~200 ms away, and a reset must stay quick.
   * Runs on systems with no work only (all of them after a reset; on start, those a database has none of), so numbers
   * start at 001.
   */
  async seed(tx: Tx, only: readonly WorkSystemKey[] = WORK_SYSTEMS): Promise<void> {
    const people = [...(await this.people(tx)).values()].filter((p) => p.status !== STATUS.left && p.unit)
    if (!people.length) return
    // the persona's own record; any person in service if the data were changed and it is gone
    const self = people.find((p) => p.id === EMP_PERSON) ?? people[0]!
    const steps: Record<string, number> = { "develop/idp": 4, "probation/prb": 3, "hipps/join": 0, "hipps/leave": 0, "pay/round": 7, "pay/claim": 0, "pay/defer": 0, "discipline/case": 5, "grievance/case": 1, "appeal/case": 3 }
    const day = today()
    const rows: Parameters<WorkRepository["createMany"]>[0] = []
    let i = 0
    for (const key of only) {
      const g = graph(key)
      g.sys.kinds.forEach((kind, n) => {
        const starter = kind.starts[0]!
        const p = kind.subject === "person" ? (starter === "emp" || key === "discipline" || key === "probation" || key === "hipps" ? self : people[(++i * 7) % people.length]!) : undefined
        let s = start(g, kind, starter, day, { values: {}, checks: {}, byName: persona(starter) })
        for (let step = 0; step < (steps[`${key}/${kind.key}`] ?? 0) && s.active[0]; step++) {
          const b = s.active[0]
          const d = decidedWith(g, b)
          const r = who(g, b) as RoleKey
          s = act(g, s, r, day, { box: b, choice: d ? usualOf(g, d) : undefined, byName: persona(r) })
        }
        rows.push({ no: `${g.sys.prefix}${String(n + 1).padStart(3, "0")}`, system: key, kind: kind.key, title: titleFor(kind, p?.name, day), personId: p?.id ?? null, status: s.status, data: { ...s, v: 1 }, createdAt: toDate(day), updatedAt: toDate(day), sort: sortKey() + rows.length })
      })
    }
    await this.repo.createMany(rows, tx)
  }
}
