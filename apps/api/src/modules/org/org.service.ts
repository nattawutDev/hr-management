import { Injectable } from "@nestjs/common"
import {
  type OrgChangeActInput, type OrgChangeDetailDto, type OrgChangeFormDto, type OrgChangeInput, type OrgChangeKind, type OrgChangeStep, type OrgChangeSummaryDto, type OrgChangeTaskDto, type OrgChartDto,
  type OrgOrderDto, type PositionDto, type PostShape, ROLES, type RoleKey, type TaskDto, type UnitDto, type VacancyState, holdLabel, orgChangeLabel,
} from "@mofhr/contracts"
import { addDays, iso, thDate, toDate, today } from "../../shared/dates"
import { DomainError, notFound } from "../../shared/http/domain-error"
import type { Tx } from "../../shared/prisma/prisma.service"
import { ProfileService } from "../profile"
import { CHANGE_TASKS, ChangeError, type ChangeData, type ChangeState, M2B, MAY_REQUEST, STAGE_COUNT, STEP_ROLE, act, historyLine, newChange, stageAt, stagesOf } from "./change/change"
import { OrgRepository } from "./org.repository"
import { CHANGES_SEED, CHART_SOURCE, POSTS_SEED, STAFF_SLOTS, UNITS_SEED } from "./org.seed"

type PositionRow = NonNullable<Awaited<ReturnType<OrgRepository["position"]>>>
type UnitRow = Awaited<ReturnType<OrgRepository["units"]>>[number]
type ChangeRow = Awaited<ReturnType<OrgRepository["changes"]>>[number]

/** Operational grades are written joined to the title ("นิติกรปฏิบัติการ"); management titles stand alone. */
export function fullTitle(title: string, level: string): string {
  return /^(ปฏิบัติ|ชำนาญ|เชี่ยวชาญ|ทรงคุณวุฒิ|อาวุโส|ทักษะพิเศษ)/.test(level) ? `${title}${level}` : title
}

/** The levels a request may ask a post to be set at, by the ladder the post is on. */
const LADDERS: string[][] = [
  ["ปฏิบัติการ", "ชำนาญการ", "ชำนาญการพิเศษ", "เชี่ยวชาญ", "ทรงคุณวุฒิ"],
  ["ปฏิบัติงาน", "ชำนาญงาน", "อาวุโส", "ทักษะพิเศษ"],
]
/** Who records that a vacant post has its budget (the lane of the SA's box A03). */
const MAY_FUND: RoleKey[] = ["hr"]
const STATUS_LABEL: Record<ChangeState["status"], string> = { open: "อยู่ระหว่างดำเนินการ", done: "มีผลแล้ว", rejected: "ไม่อนุมัติ" }

@Injectable()
export class OrgService {
  constructor(
    private readonly repo: OrgRepository,
    private readonly profile: ProfileService,
  ) {}

  /** Every position with its unit and holder. The base of the chart and of every lookup below. */
  async positions(tx?: Tx): Promise<PositionDto[]> {
    // three reads side by side: one round trip to the database instead of two
    // (the requests ride along: a post given up by one that went through is closed for good, see `givenUp`)
    const [units, rows, people, changes] = await Promise.all([this.repo.units(tx), this.repo.positions(tx), this.profile.summaries("all", tx), this.repo.changes(tx)])
    const unitName = new Map(units.map((u) => [u.id, u.name]))
    const gone = givenUp(changes)
    return rows.map((r) => toDto(r, unitName.get(r.unitId) ?? "", r.occupantId ? (people.get(r.occupantId) ?? null) : null, gone))
  }

  async position(no: string, tx?: Tx): Promise<PositionDto> {
    const found = (await this.positions(tx)).find((p) => p.no === no)
    if (!found) throw notFound("ตำแหน่ง")
    return found
  }

  /**
   * The chart as it stands on `at` (today when left out). The posts are today's rows with every change that takes
   * effect after `at` undone, for the changes whose "before" is known exactly; holders are always today's.
   */
  async chart(at?: string): Promise<OrgChartDto> {
    const day = today()
    const asOf = at && at < day ? at : day
    const [units, rows, people, changes] = await Promise.all([this.repo.units(), this.repo.positions(), this.profile.summaries("all"), this.repo.changes()])
    const unitName = new Map(units.map((u) => [u.id, u.name]))
    const inForce = changes.filter((c) => c.effectiveAt).sort((a, b) => iso(b.effectiveAt!).localeCompare(iso(a.effectiveAt!)) || b.no.localeCompare(a.no))
    const then = new Map(rows.map((r) => [r.no, { ...r }]))
    const gone = givenUp(changes)
    for (const c of inForce) {
      const before = beforeOf(c)
      if (iso(c.effectiveAt!) <= asOf || !before || !c.positionNo) continue
      const p = then.get(c.positionNo)
      if (p) Object.assign(p, before)
    }
    const positions = rows.map((r) => {
      const p = then.get(r.no)!
      return toDto(p, unitName.get(p.unitId) ?? "", p.occupantId ? (people.get(p.occupantId) ?? null) : null, gone)
    })
    const own = new Map<string, PositionDto[]>()
    for (const p of positions) own.set(p.unitId, [...(own.get(p.unitId) ?? []), p])
    const kids = new Map<string, string[]>()
    for (const u of units) if (u.parentId) kids.set(u.parentId, [...(kids.get(u.parentId) ?? []), u.id])
    // counts roll up: a unit's figures cover itself and everything below it
    const rollup = (id: string): PositionDto[] => [...(own.get(id) ?? []), ...(kids.get(id) ?? []).flatMap(rollup)]
    const count = (list: PositionDto[], state: VacancyState): number => list.filter((p) => p.vacancy === state).length
    const dto: UnitDto[] = units.map((u) => {
      const all = rollup(u.id)
      const head = u.headPosNo ? positions.find((p) => p.no === u.headPosNo) : undefined
      return {
        id: u.id, parentId: u.parentId, name: u.name, kind: u.kind, headTitle: u.headTitle, headName: head?.occupant?.name ?? null, headAvatarUrl: head?.occupant?.avatarUrl ?? null, positions: own.get(u.id) ?? [],
        total: all.length, filled: all.filter((p) => p.occupant).length, vacant: all.filter((p) => !p.occupant).length, ready: count(all, "ready"), recruiting: count(all, "recruiting"), blocked: count(all, "blocked"),
        staff: staffOf(u),
      }
    })
    const vacant = positions.filter((p) => !p.occupant)
    const root = units.find((u) => !u.parentId)
    const orders = inForce.map((c) => orderDto(c, unitName))
    return {
      asOf, today: day, frame: CHART_SOURCE, basis: orders.find((o) => o.effectiveAt <= asOf) ?? null, orders, units: dto,
      totals: {
        total: positions.length, filled: positions.length - vacant.length, vacant: vacant.length, recruiting: count(vacant, "recruiting"), ready: count(vacant, "ready"), blocked: count(vacant, "blocked"),
        emp: root?.frameEmp ?? 0, perm: root?.framePerm ?? 0, temp: root?.frameTemp ?? 0,
      },
      openChanges: changes.filter((c) => c.status === "open").length, mock: true,
    }
  }

  /** A post can carry one open recruitment case at a time. */
  async attachCase(no: string, caseNo: string, tx?: Tx): Promise<void> {
    await this.repo.update(no, { caseNo }, tx)
  }
  async detachCase(no: string, tx?: Tx): Promise<void> {
    await this.repo.update(no, { caseNo: null }, tx)
  }
  async setOccupant(no: string, personId: string | null, tx?: Tx): Promise<void> {
    await this.repo.update(no, { occupantId: personId }, tx)
  }
  /** Mark a vacant post as not open to recruitment, with the reason; null opens it again. */
  async setBlock(no: string, note: string | null, tx?: Tx): Promise<void> {
    await this.repo.update(no, { blockNote: note }, tx)
  }
  /** The personnel division records that a vacant post now has its budget: it is open to recruitment again. */
  async fund(no: string, role: RoleKey): Promise<void> {
    if (!MAY_FUND.includes(role)) throw new DomainError("role_mismatch", 403, "บันทึกว่าตำแหน่งมีงบประมาณแล้วได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.)")
    const p = await this.raw(no)
    if (p.occupantId) throw new DomainError("position_filled", 409, "ตำแหน่งนี้มีผู้ครองแล้ว")
    if (!p.blockNote) throw new DomainError("not_blocked", 409, "ตำแหน่งนี้ไม่ได้ติดเรื่องงบประมาณ")
    // A post given up to pay for another post's change is closed by a resolution, not for want of money: recording a
    // budget must not open it again (found on 11 Dec 2026: the button did).
    const by = givenUp(await this.repo.changes()).get(no)
    if (by) throw new DomainError("post_abolished", 409, `ตำแหน่งนี้ถูกนำไปยุบเลิกตามคำขอ ${by} แล้ว จึงเปิดสรรหาอีกไม่ได้`)
    await this.repo.update(no, { blockNote: null })
  }
  async raw(no: string, tx?: Tx): Promise<PositionRow> {
    const row = await this.repo.position(no, tx)
    if (!row) throw notFound("ตำแหน่ง")
    return row
  }
  async isEmpty(): Promise<boolean> {
    return (await this.repo.countUnits()) === 0
  }

  // ── requests to change a post (M2B) ──────────────────────────────────────────────────────────
  async changeForm(role: RoleKey): Promise<OrgChangeFormDto> {
    const [positions, units] = await Promise.all([this.positions(), this.repo.units()])
    return {
      posts: positions.map((p) => ({ position: p, blocked: cannotChange(p) })),
      units: units.filter((u) => u.parentId).map((u) => ({ id: u.id, name: u.name })),
      titles: [...new Set(positions.filter((p) => ladderOf(p.level)).map((p) => p.title))].sort((a, b) => a.localeCompare(b, "th")),
      levels: LADDERS.flat(),
      canCreate: MAY_REQUEST.includes(role),
    }
  }

  async changes(role: RoleKey): Promise<{ requests: OrgChangeSummaryDto[]; canCreate: boolean }> {
    const [rows, positions] = await Promise.all([this.repo.changes(), this.positions()])
    return { requests: rows.filter((c) => c.no.startsWith("C")).map((c) => summaryOf(toState(c), c, positions)), canCreate: MAY_REQUEST.includes(role) }
  }

  async change(no: string, role: RoleKey): Promise<OrgChangeDetailDto> {
    const [row, positions] = await Promise.all([this.repo.change(no), this.positions()])
    if (!row || !row.no.startsWith("C")) throw notFound("คำขอเปลี่ยนตำแหน่ง")
    const k = toState(row)
    const d = k.data
    return {
      ...summaryOf(k, row, positions), reason: d.reason, duty: d.duty, costMore: d.costMore, offsetNo: d.offsetNo, resolution: d.resolution, order: d.order,
      task: k.step ? taskOf(k.step, role, positions, row.positionNo) : null, stages: stagesOf(k),
      log: [...d.log].reverse().map((e) => ({ step: e.step, title: historyLine(e.step), text: M2B.text(e.step), by: e.by === "sys" ? "sys" : e.by, byName: e.by === "sys" ? "ระบบ" : M2B.laneOfBox(e.step), at: e.at, note: e.note })),
    }
  }

  /** Boxes 01–02: the unit writes the request. The post is held from now on: it is not recruited while it may change. */
  async createChange(input: OrgChangeInput, role: RoleKey): Promise<{ no: string }> {
    if (!MAY_REQUEST.includes(role)) throw new DomainError("role_mismatch", 403, "ขอเปลี่ยนตำแหน่งได้เฉพาะหน่วยงานเจ้าของตำแหน่ง (กอง / สำนัก)")
    const [positions, units] = await Promise.all([this.positions(), this.repo.units()])
    const p = positions.find((x) => x.no === input.positionNo)
    if (!p) throw notFound("ตำแหน่ง")
    const blocked = cannotChange(p)
    if (blocked) throw new DomainError("post_blocked", 409, blocked)
    const from: PostShape = { title: p.title, level: p.level, unitId: p.unitId, unitName: p.unitName }
    const to: PostShape = { ...from }
    if (input.kind === "improve") {
      const ladder = ladderOf(p.level)
      if (!input.toLevel || !ladder?.includes(input.toLevel)) throw new DomainError("invalid_target", 422, "เลือกระดับที่ขอ ในประเภทตำแหน่งเดียวกับตำแหน่งเดิม")
      to.level = input.toLevel
    } else if (input.kind === "retitle") {
      if (!input.toTitle?.trim()) throw new DomainError("invalid_target", 422, "ระบุชื่อตำแหน่งในสายงานที่ขอเปลี่ยนเป็น")
      to.title = input.toTitle.trim()
      if (input.toLevel) {
        if (!LADDERS.flat().includes(input.toLevel)) throw new DomainError("invalid_target", 422, "ระดับที่ขอไม่ถูกต้อง")
        to.level = input.toLevel
      }
    } else {
      const unit = units.find((u) => u.id === input.toUnitId && u.parentId)
      if (!unit) throw new DomainError("invalid_target", 422, "เลือกหน่วยงานที่จะย้ายตำแหน่งไป")
      to.unitId = unit.id
      to.unitName = unit.name
    }
    if (to.title === from.title && to.level === from.level && to.unitId === from.unitId) throw new DomainError("no_change", 422, "ตำแหน่งที่ขอเหมือนตำแหน่งเดิม ไม่มีอะไรเปลี่ยน")
    const day = today()
    return this.repo.transaction(async (tx) => {
      const no = `C${String(await this.repo.nextNumber("org_change", tx)).padStart(3, "0")}`
      if (!(await this.repo.holdForChange(p.no, no, tx))) throw new DomainError("post_blocked", 409, "ตำแหน่งนี้เพิ่งถูกเปิดสรรหาหรือมีคำขออื่นเข้ามา โหลดหน้าใหม่แล้วลองอีกครั้ง")
      const k = newChange(no, { reason: input.reason, duty: input.duty, from, to }, day)
      await this.repo.createChange({ no, kind: input.kind, positionNo: p.no, unitId: p.unitId, status: k.status, step: k.step, data: k.data, effectiveAt: null, createdAt: toDate(day), sort: -Math.floor(Date.now() / 1000) }, tx)
      return { no }
    })
  }

  /** Complete the waiting box of a request. Each box belongs to one lane of the SA's drawing. */
  async changeAct(no: string, input: OrgChangeActInput, role: RoleKey): Promise<void> {
    const [row, positions] = await Promise.all([this.repo.change(no), this.positions()])
    if (!row || !row.no.startsWith("C")) throw notFound("คำขอเปลี่ยนตำแหน่ง")
    const k = toState(row)
    if (!k.step) throw new DomainError("step_not_waiting", 409, "คำขอนี้สิ้นสุดแล้ว")
    const from = k.step
    if (STEP_ROLE[from] !== role) throw new DomainError("role_mismatch", 403, `ขั้นตอนนี้เป็นงานของ ${M2B.laneOfBox(from)}`)
    const day = today()
    let effects: ReturnType<typeof act>
    try {
      effects = act(k, input.step, input.choice, input.fields, day, offsetsFor(positions, row.positionNo).map((p) => p.no))
    } catch (e) {
      if (e instanceof ChangeError) throw new DomainError(e.code, e.status, e.message)
      throw e
    }
    await this.repo.transaction(async (tx) => {
      if (!(await this.repo.moveChange(no, from, { status: k.status, step: k.step, data: k.data, effectiveAt: k.effectiveAt ? toDate(k.effectiveAt) : null }, tx))) throw new DomainError("step_not_waiting", 409, "มีผู้ดำเนินการขั้นตอนนี้ไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง")
      for (const e of effects) {
        if (e.type === "hold") {
          if (!(await this.repo.holdForChange(e.no, no, tx))) throw new DomainError("post_blocked", 409, `ตำแหน่งเลขที่ ${e.no} ถูกใช้ไปแล้ว เลือกตำแหน่งอื่น`)
        } else if (e.type === "release") {
          await this.repo.releaseChange(no, tx)
        } else if (row.positionNo) {
          // box 12: the system changes the post at once; the request stops holding it
          const d = k.data
          await this.repo.update(row.positionNo, { title: d.to.title, level: d.to.level, unitId: d.to.unitId, changeNo: null }, tx)
          // the post given up stays on the chart, closed to recruitment: removing a post from the establishment is not built
          if (d.offsetNo) await this.repo.update(d.offsetNo, { changeNo: null, blockNote: `ยุบเลิกเพื่อชดเชยค่าใช้จ่าย ตาม${d.order} (คำขอ ${no})` }, tx)
        }
      }
    })
  }

  /** What waits on the requests, as tasks: each one names the screen it is done on. */
  async changeTasks(role: RoleKey): Promise<TaskDto[]> {
    const rows = await this.repo.changes()
    return rows.flatMap((c) => {
      const k = toState(c)
      if (!c.no.startsWith("C") || !k.step) return []
      const lane = STEP_ROLE[k.step]
      return [{
        kind: "change" as const, caseNo: c.no, title: CHANGE_TASKS[k.step].title, href: `/org/changes/${c.no}`, screen: `คำขอเปลี่ยนตำแหน่ง ${c.no}`,
        positionTitle: `${fullTitle(k.data.from.title, k.data.from.level)}${c.positionNo ? ` เลขที่ ${c.positionNo}` : ""}`, step: { id: `M2B-${k.step}`, text: M2B.text(k.step), lane, laneName: M2B.laneOfBox(k.step) }, mine: lane === role,
      }]
    })
  }

  // ── demo data ────────────────────────────────────────────────────────────────────────────────
  /** The posts whose holders the profile module is to invent. */
  staffSlots() {
    return STAFF_SLOTS
  }

  /** The office's chart, the changes it notes, and one request under way so the screens open mid-story. */
  async seed(tx: Tx): Promise<void> {
    await this.repo.createUnits(UNITS_SEED.map((u, i) => ({ id: u.id, parentId: u.parentId, name: u.name, kind: u.kind, headTitle: u.headTitle, headPosNo: u.headPosNo, frameEmp: u.staff?.emp ?? null, framePerm: u.staff?.perm ?? null, frameTemp: u.staff?.temp ?? null, sort: i + 1 })), tx)
    await this.repo.createPositions(POSTS_SEED.map((p, i) => ({ no: p.no, title: p.title, level: p.level, unitId: p.unitId, occupantId: p.occupantId, roleTitle: p.roleTitle, blockNote: p.blockNote, sort: i + 1 })), tx)
    const unitName = new Map(UNITS_SEED.map((u) => [u.id, u.name]))
    const shape = (no: string): PostShape => {
      const p = POSTS_SEED.find((x) => x.no === no)!
      return { title: p.title, level: p.level, unitId: p.unitId, unitName: unitName.get(p.unitId)! }
    }
    await this.repo.createChanges(
      CHANGES_SEED.map((c, i) => {
        const now = c.positionNo ? shape(c.positionNo) : { title: "", level: "", unitId: c.unitId, unitName: unitName.get(c.unitId)! }
        const was = c.before ? { ...now, ...c.before, unitName: unitName.get(c.before.unitId ?? now.unitId)! } : now
        const data: ChangeData = { reason: "", duty: "", from: was, to: now, costMore: null, offsetNo: null, score: null, meeting: null, resolvedAt: null, resolution: c.resolution, order: c.order, log: [], subject: c.subject, before: c.before }
        return { no: c.no, kind: c.kind, positionNo: c.positionNo, unitId: c.unitId, status: "done", step: null, data, effectiveAt: toDate(c.effectiveAt), createdAt: toDate(c.effectiveAt), sort: 1000 + i }
      }),
      tx,
    )
    // [mock] one request already with the committee: the planning analyst post of สตป. asked to move to สนย.
    const day = today()
    const post = POSTS_SEED.find((p) => p.unitId === "stp3" && !p.occupantId)
    if (!post) return
    const no = `C${String(await this.repo.nextNumber("org_change", tx)).padStart(3, "0")}`
    const k = newChange(no, { reason: "ภารกิจจัดทำยุทธศาสตร์ระดับกรมเพิ่มขึ้นตามแผนปฏิบัติราชการปี 2570 ขณะที่งานแผนและประเมินผลลดลงหลังรวมระบบรายงาน", duty: "วิเคราะห์และจัดทำยุทธศาสตร์ระดับกรม ติดตามตัวชี้วัด และจัดทำรายงานผลต่อผู้บริหาร", from: shape(post.no), to: { ...shape(post.no), unitId: "sny1", unitName: unitName.get("sny1")! } }, addDays(day, -12))
    act(k, "03", 0, { score: "อยู่ในเกณฑ์ระดับปฏิบัติการ ไม่เปลี่ยนประเภทและระดับ" }, addDays(day, -9), [])
    act(k, "04", 1, {}, addDays(day, -9), [])
    await this.repo.createChange({ no, kind: "move", positionNo: post.no, unitId: post.unitId, status: k.status, step: k.step, data: k.data, effectiveAt: null, createdAt: toDate(addDays(day, -12)), sort: 1 }, tx)
    await this.repo.update(post.no, { changeNo: no }, tx)
  }
  clear(tx: Tx): Promise<void> {
    return this.repo.clear(tx)
  }
}

/**
 * The posts given up for good, each with the request that gave it up: the offset (M2B box 05) of a request whose
 * resolution has been carried out. That happens at box 09, when the day it takes effect is set, while the request
 * still waits for the central agencies' copy; a refused request never gets that day. The request is the record of
 * it; the post's `blockNote` only says so in words.
 */
function givenUp(changes: { no: string; status: string; effectiveAt: Date | null; data: unknown }[]): Map<string, string> {
  const gone = new Map<string, string>()
  for (const c of changes) {
    const offset = (c.data as { offsetNo?: string | null } | null)?.offsetNo
    if (c.status !== "rejected" && c.effectiveAt && offset) gone.set(offset, c.no)
  }
  return gone
}

function toDto(r: PositionRow, unitName: string, occupant: PositionDto["occupant"], gone: Map<string, string>): PositionDto {
  const abolishedBy = gone.get(r.no) ?? null
  const vacancy: VacancyState | null = occupant ? null : r.caseNo ? "recruiting" : r.changeNo || r.blockNote || abolishedBy ? "blocked" : "ready"
  const blockKind = vacancy !== "blocked" ? null : r.changeNo ? "change" : abolishedBy ? "abolished" : "budget"
  return { no: r.no, title: r.title, level: r.level, fullTitle: fullTitle(r.title, r.level), roleTitle: r.roleTitle, unitId: r.unitId, unitName, occupant, caseNo: r.caseNo, blockNote: r.blockNote, changeNo: r.changeNo, vacancy, blockKind, abolishedBy: blockKind === "abolished" ? abolishedBy : null }
}

function staffOf(u: UnitRow): UnitDto["staff"] {
  return u.frameEmp === null && u.framePerm === null && u.frameTemp === null ? null : { emp: u.frameEmp ?? 0, perm: u.framePerm ?? 0, temp: u.frameTemp ?? 0 }
}

function toState(c: ChangeRow): ChangeState {
  return { no: c.no, status: c.status as ChangeState["status"], step: c.step as OrgChangeStep | null, effectiveAt: c.effectiveAt ? iso(c.effectiveAt) : null, data: c.data as unknown as ChangeData }
}

/** What the post was before the change: the chart's note for a history row, the request's own "from" otherwise. */
function beforeOf(c: ChangeRow): { unitId?: string; title?: string; level?: string } | null {
  const d = c.data as unknown as ChangeData
  if (c.no.startsWith("H")) return d.before ?? null
  return { unitId: d.from.unitId, title: d.from.title, level: d.from.level }
}

function orderDto(c: ChangeRow, unitName: Map<string, string>): OrgOrderDto {
  const d = c.data as unknown as ChangeData
  const request = c.no.startsWith("C")
  const subject = d.subject ?? `${orgChangeLabel(c.kind)}: ${fullTitle(d.from.title, d.from.level)}${c.positionNo ? ` ตำแหน่งเลขที่ ${c.positionNo}` : ""} ${describe(d)}`
  return {
    no: c.no, kind: c.kind as OrgChangeKind, kindLabel: orgChangeLabel(c.kind), subject, unitId: c.unitId, unitName: unitName.get(c.unitId) ?? "", positionNo: c.positionNo,
    resolution: d.resolution ?? "", order: d.order ?? "", effectiveAt: iso(c.effectiveAt!), source: request ? "request" : "chart", reversible: !!beforeOf(c) && !!c.positionNo,
  }
}

/** "จากส่วน ก ไปส่วน ข" · "เป็นนักจัดการงานทั่วไปปฏิบัติการ" */
function describe(d: ChangeData): string {
  if (d.from.unitId !== d.to.unitId) return `จาก${d.from.unitName} ไป${d.to.unitName}`
  return `เป็น${fullTitle(d.to.title, d.to.level)}`
}

function ladderOf(level: string): string[] | undefined {
  return LADDERS.find((l) => l.includes(level))
}

/** Why a request cannot be made on this post now, or null. */
function cannotChange(p: PositionDto): string | null {
  if (p.changeNo) return `มีคำขอเปลี่ยนตำแหน่ง ${p.changeNo} อยู่แล้ว`
  if (p.caseNo) return `มี${holdLabel(p.caseNo)} เปิดอยู่ ต้องรอให้การสรรหาสิ้นสุดก่อน`
  if (!ladderOf(p.level)) return "ตำแหน่งประเภทบริหารและอำนวยการ ขอเปลี่ยนผ่านหน้านี้ไม่ได้"
  return null
}

/** Vacant posts with money that nothing is under way on: what may be given up at box 05. */
function offsetsFor(positions: PositionDto[], own: string | null): PositionDto[] {
  return positions.filter((p) => p.vacancy === "ready" && p.no !== own)
}

function taskOf(step: OrgChangeStep, role: RoleKey, positions: PositionDto[], own: string | null): OrgChangeTaskDto {
  const def = CHANGE_TASKS[step]
  const lane = STEP_ROLE[step]
  const persona = ROLES.find((r) => r.key === lane)!
  return {
    step, title: def.title, todo: def.todo, lane, laneName: `${M2B.laneOfBox(step)} · ในต้นแบบใช้บทบาท ${persona.name}`, canAct: lane === role,
    choices: def.choices.map((c, index) => ({ index, label: c.label, tone: c.tone })), fields: def.fields,
    offsets: step === "05" ? offsetsFor(positions, own).map((p) => ({ no: p.no, label: `เลขที่ ${p.no} · ${p.fullTitle} · ${p.unitName}` })) : [],
  }
}

function summaryOf(k: ChangeState, c: ChangeRow, positions: PositionDto[]): OrgChangeSummaryDto {
  const d = k.data
  return {
    no: k.no, kind: c.kind as OrgChangeKind, kindLabel: orgChangeLabel(c.kind), status: k.status, statusLabel: k.status === "done" && k.effectiveAt ? `มีผลแล้ว ${thDate(k.effectiveAt)}` : STATUS_LABEL[k.status],
    position: positions.find((p) => p.no === c.positionNo) ?? null, unitId: c.unitId, unitName: d.from.unitName, from: d.from, to: d.to, createdAt: iso(c.createdAt), effectiveAt: k.effectiveAt,
    waitingFor: k.step ? M2B.laneOfBox(k.step) : null, stepAt: Math.min(stageAt(k) + 1, STAGE_COUNT), stepCount: STAGE_COUNT,
  }
}

