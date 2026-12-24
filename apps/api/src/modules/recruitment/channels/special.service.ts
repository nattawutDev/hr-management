import { Injectable } from "@nestjs/common"
import { type ExpertApplicantDto, type ExpertDto, type PositionDto, type RoleKey, type ScholarDto, type SpecialDto, type UnitDto, holdLabel } from "@mofhr/contracts"
import { addDays, thDate, toDate, today } from "../../../shared/dates"
import { DomainError, notFound } from "../../../shared/http/domain-error"
import type { Tx } from "../../../shared/prisma/prisma.service"
import { OrgService } from "../../org"
import { ProfileService } from "../../profile"
import { RecruitmentRepository } from "../recruitment.repository"
import { MAY_MANAGE } from "./exam.service"
import { OpeningRepository, type OpeningRow } from "./opening.repository"
import { EXPERTS, EXPERT_APPLICANTS, EXPERT_CRITERIA, EXPERT_FIELD, EXPERT_INTERVIEWS, EXPERT_MUSTS, type MockScholar, SCHOLARS } from "./special.mock"

type Event = { at: string; text: string }
interface ExpertData {
  closedAt: string
  /** Key of the person chosen, once the selection is done. */
  picked: string | null
  events: Event[]
}
interface ScholarData {
  placed: Record<string, { positionNo: string; personId: string; at: string }>
  /** Day the home unit was asked for a post, by scholar. */
  asked: Record<string, string>
  events: Event[]
}
/** The one batch of government scholars in the demo. */
const BATCH = "G001"
const NO_BATCH: ScholarData = { placed: {}, asked: {}, events: [] }

/**
 * (ค) Special selection, on the SANHA guide's screens 03 (experts: must-have criteria, then weighted scores) and
 * 03b (government scholars matched to a vacant post of the unit their contract names). Not in the SA's flow.
 * WAITS FOR A FLOW (11 Dec 2026): the SA's drawing only holds this channel's place (M3A A35–A36, "รอจาก สป.กค.");
 * the steps here are the prototype's own until the office's flow comes.
 * [mock] The applicants, their scores and the scholars are invented (special.mock.ts); the posts are the chart's.
 */
@Injectable()
export class SpecialService {
  constructor(
    private readonly repo: OpeningRepository,
    private readonly numbers: RecruitmentRepository,
    private readonly org: OrgService,
    private readonly profile: ProfileService,
  ) {}

  async view(role: RoleKey): Promise<SpecialDto> {
    const [rows, chart] = await Promise.all([this.repo.list(["expert", "scholar"]), this.org.chart()])
    const positions = chart.units.flatMap((u) => u.positions)
    // newest selection of experts first; a finished one stays on screen until another is opened
    const expertRow = rows.find((r) => r.kind === "expert" && r.status === "open") ?? rows.find((r) => r.kind === "expert")
    const own = role === "cand"
    const scholars = own ? [] : scholarsOf(batchOf(rows), chart.units, positions)
    const expert = expertRow ? expertOf(expertRow, positions) : null
    // [mock] the applicant's own application is the first of those interviewed: its state goes out to them, no marks, and nobody else's
    const mine = expert?.passed[0]
    return {
      expert: expert && own ? { ...expert, appointee: null, passed: mine ? [{ ...mine, rank: 0, scores: [], weighted: 0 }] : [] } : expert,
      own,
      scholars,
      scholarStats: { graduated: scholars.length, ready: scholars.filter((s) => s.state === "ready").length, waiting: scholars.filter((s) => ["busy", "no-seat", "asked"].includes(s.state)).length, placed: scholars.filter((s) => s.state === "placed").length },
      canManage: MAY_MANAGE.includes(role), mock: true,
    }
  }

  /** For the hub: how much is under way, and what happened. */
  async summary(chart: { units: UnitDto[] }): Promise<{ openPosts: number; people: number; holds: { no: string; detail: string; progress: { at: number; of: number; label: string } }[]; events: { no: string; title: string; at: string; text: string }[] }> {
    const rows = await this.repo.list(["expert", "scholar"])
    const positions = chart.units.flatMap((u) => u.positions)
    const experts = rows.filter((r) => r.kind === "expert")
    const open = experts.filter((r) => r.status === "open")
    const scholars = scholarsOf(batchOf(rows), chart.units, positions)
    return {
      openPosts: open.length,
      people: open.length * EXPERTS.length + scholars.filter((s) => s.state !== "placed").length,
      // the funnel's four boxes are the steps: applicants, must-haves met, interviewed, chosen
      holds: open.map((r) => ({ no: r.no, detail: `ผู้ผ่านเกณฑ์จำเป็น ${EXPERTS.length} คน · เชิญสัมภาษณ์ ${EXPERT_INTERVIEWS} คน`, progress: { at: 3, of: 4, label: "สัมภาษณ์แล้ว รอคณะกรรมการคัดเลือก" } })),
      events: [
        ...experts.flatMap((r) => (r.data as unknown as ExpertData).events.map((e) => ({ no: r.no, title: positions.find((p) => p.no === r.positionNo)?.fullTitle ?? "", at: e.at, text: e.text }))),
        ...batchOf(rows).events.map((e) => ({ no: BATCH, title: "นักเรียนทุนรัฐบาล", at: e.at, text: e.text })),
      ],
    }
  }

  /** Choose one of the people interviewed: they are appointed to the post and the selection ends. */
  async selectExpert(no: string, key: string, role: RoleKey): Promise<{ personId: string }> {
    this.mayManage(role)
    const row = await this.repo.find(no)
    if (!row || row.kind !== "expert" || !row.positionNo) throw notFound("การคัดเลือกนี้")
    if (row.status !== "open") throw new DomainError("selection_state", 409, "การคัดเลือกนี้จบแล้ว")
    const ranked = rankedExperts()
    const at = ranked.findIndex((e) => e.key === key)
    if (at < 0) throw new DomainError("not_a_candidate", 422, "บุคคลนี้ไม่อยู่ในผู้ผ่านเกณฑ์จำเป็น")
    if (at >= EXPERT_INTERVIEWS) throw new DomainError("not_interviewed", 422, "เลือกได้เฉพาะผู้ที่เข้าสัมภาษณ์แล้ว")
    const e = ranked[at]!
    const pos = await this.org.position(row.positionNo)
    const day = today()
    const d = row.data as unknown as ExpertData
    const personId = `n${no}`
    await this.repo.transaction(async (tx) => {
      const data: ExpertData = { ...d, picked: key, events: [...d.events, { at: day, text: `คณะกรรมการคัดเลือก ${e.name} · บรรจุเข้าตำแหน่ง` }] }
      if (!(await this.repo.move(no, { status: "open", stage: row.stage }, { status: "done", data, personId }, tx))) throw new DomainError("selection_state", 409, "การคัดเลือกนี้ถูกดำเนินการไปแล้ว")
      await this.profile.createFromAppointment(
        { id: personId, name: e.name, at: day, caseNo: no, bornBe: e.bornBe, education: e.education, skills: e.skills, orderText: `บรรจุและแต่งตั้ง ตำแหน่ง${pos.fullTitle} ที่ สป.กค. จากการคัดเลือกกรณีพิเศษ (${no}) คะแนนถ่วงน้ำหนัก ${weighted(e.scores)}` },
        tx,
      )
      await this.org.setOccupant(pos.no, personId, tx)
      await this.org.detachCase(pos.no, tx)
    })
    return { personId }
  }

  /** Appoint a scholar to the free vacant post their contract and degree lead to. */
  async placeScholar(id: string, role: RoleKey): Promise<{ personId: string }> {
    this.mayManage(role)
    const s = SCHOLARS.find((x) => x.id === id)
    if (!s) throw notFound("นักเรียนทุนนี้")
    const [rows, chart] = await Promise.all([this.repo.list(["scholar"]), this.org.chart()])
    const batch = batchOf(rows)
    const now = scholarsOf(batch, chart.units, chart.units.flatMap((u) => u.positions)).find((x) => x.id === id)!
    if (now.state !== "ready" || !now.match) throw new DomainError("scholar_state", 409, now.state === "placed" ? "บรรจุนักเรียนทุนคนนี้แล้ว" : now.note)
    const day = today()
    const personId = `n${id}`
    const target = now.match.position
    await this.repo.transaction(async (tx) => {
      const pos = await this.org.position(target.no, tx)
      if (pos.occupant || pos.caseNo || pos.vacancy === "blocked") throw new DomainError("post_blocked", 409, "ตำแหน่งนี้ไม่ว่างแล้ว หรือมีการสรรหาช่องทางอื่นเปิดอยู่")
      await this.saveBatch(rows, { ...batch, placed: { ...batch.placed, [id]: { positionNo: pos.no, personId, at: day } }, events: [...batch.events, { at: day, text: `บรรจุ ${s.name} (${s.fund}) เข้าตำแหน่ง${pos.fullTitle} ${pos.unitName}` }] }, tx)
      await this.profile.createFromAppointment(
        { id: personId, name: s.name, at: day, caseNo: BATCH, bornBe: s.bornBe, education: `${s.education} · ${s.school}`, skills: s.skills, orderText: `บรรจุและแต่งตั้ง ตำแหน่ง${pos.fullTitle} ที่ สป.กค. ตามสัญญา${s.fund} (คัดเลือกกรณีพิเศษ)` },
        tx,
      )
      await this.org.setOccupant(pos.no, personId, tx)
    })
    return { personId }
  }

  /** [mock] Tell the unit named in the contract that it has no post for this scholar. No message is really sent. */
  async askSeat(id: string, role: RoleKey): Promise<void> {
    this.mayManage(role)
    const s = SCHOLARS.find((x) => x.id === id)
    if (!s) throw notFound("นักเรียนทุนนี้")
    const [rows, chart] = await Promise.all([this.repo.list(["scholar"]), this.org.chart()])
    const batch = batchOf(rows)
    const now = scholarsOf(batch, chart.units, chart.units.flatMap((u) => u.positions)).find((x) => x.id === id)!
    if (now.state !== "no-seat") throw new DomainError("scholar_state", 409, now.state === "asked" ? "บันทึกคำขอไปแล้ว" : "นักเรียนทุนคนนี้มีตำแหน่งรองรับแล้ว")
    const day = today()
    await this.saveBatch(rows, { ...batch, asked: { ...batch.asked, [id]: day }, events: [...batch.events, { at: day, text: `บันทึกคำขออัตรา${s.line}จาก${now.unitName} สำหรับ ${s.name}` }] })
  }

  /** Demo data: a selection of an expert with the interviews done, and this year's scholars. */
  async seed(tx: Tx): Promise<void> {
    const t = today()
    const pos = await this.org.position("402", tx)
    const no = `S${String(await this.numbers.nextNumber("recruit_special", tx)).padStart(3, "0")}`
    const data: ExpertData = {
      closedAt: addDays(t, -12), picked: null,
      events: [
        { at: addDays(t, -33), text: `เปิดคัดเลือกพิเศษ ตำแหน่ง${pos.fullTitle} ${EXPERT_FIELD}` },
        { at: addDays(t, -12), text: `ปิดรับสมัคร ผู้สมัคร ${EXPERT_APPLICANTS} คน ผ่านเกณฑ์จำเป็น ${EXPERTS.length} คน` },
        { at: addDays(t, -4), text: `สัมภาษณ์ผู้ได้คะแนนสูงสุด ${EXPERT_INTERVIEWS} คนแล้ว รอคณะกรรมการคัดเลือก` },
      ],
    }
    await this.repo.create({ no, kind: "expert", positionNo: pos.no, status: "open", stage: 0, data, createdAt: toDate(addDays(t, -33)), sort: -Math.floor(Date.now() / 1000) }, tx)
    await this.org.attachCase(pos.no, no, tx)
    const batch: ScholarData = { placed: {}, asked: {}, events: [{ at: addDays(t, -5), text: `นักเรียนทุนรัฐบาล ${SCHOLARS.length} คน สำเร็จการศึกษา พร้อมเข้ารับการคัดเลือก` }] }
    await this.repo.create({ no: BATCH, kind: "scholar", positionNo: null, status: "open", stage: 0, data: batch, createdAt: toDate(addDays(t, -5)), sort: 0 }, tx)
  }

  /** The batch row is made the first time something is written, so a database seeded before it existed still works. */
  private async saveBatch(rows: OpeningRow[], data: ScholarData, tx?: Tx): Promise<void> {
    if (rows.some((r) => r.no === BATCH)) await this.repo.move(BATCH, { status: "open", stage: 0 }, { data }, tx)
    else await this.repo.create({ no: BATCH, kind: "scholar", positionNo: null, status: "open", stage: 0, data, createdAt: toDate(today()), sort: 0 }, tx)
  }

  private mayManage(role: RoleKey): void {
    if (!MAY_MANAGE.includes(role)) throw new DomainError("role_not_allowed", 403, "ดำเนินการคัดเลือกพิเศษได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.)")
  }
}

function batchOf(rows: OpeningRow[]): ScholarData {
  const row = rows.find((r) => r.no === BATCH)
  return row ? (row.data as unknown as ScholarData) : NO_BATCH
}

function weighted(scores: number[]): number {
  return Math.round(EXPERT_CRITERIA.reduce((sum, c, i) => sum + (scores[i] ?? 0) * c.weight, 0) / 100)
}
function rankedExperts() {
  return [...EXPERTS].sort((a, b) => weighted(b.scores) - weighted(a.scores))
}

function expertOf(row: OpeningRow, positions: PositionDto[]): ExpertDto | null {
  const position = positions.find((p) => p.no === row.positionNo)
  if (!position) return null
  const d = row.data as unknown as ExpertData
  const done = row.status === "done"
  const passed: ExpertApplicantDto[] = rankedExperts().map((e, i) => ({
    key: e.key, rank: i + 1, name: e.name, background: e.background, musts: EXPERT_MUSTS.map(() => true), works: e.works, years: e.years, scores: e.scores, weighted: weighted(e.scores),
    status: done && d.picked === e.key ? "appointed" : i < EXPERT_INTERVIEWS ? "interview" : "reserve",
  }))
  return {
    no: row.no, position, field: EXPERT_FIELD, closesAt: d.closedAt, status: done ? "done" : "open", musts: EXPERT_MUSTS, criteria: EXPERT_CRITERIA,
    funnel: { applicants: EXPERT_APPLICANTS, passed: passed.length, interview: Math.min(EXPERT_INTERVIEWS, passed.length), selected: done ? 1 : 0 },
    passed, appointee: row.personId && position.occupant?.id === row.personId ? position.occupant : null,
  }
}

/** A unit and everything below it. */
function subtree(units: UnitDto[], id: string): Set<string> {
  const out = new Set([id])
  for (let grew = true; grew; ) {
    grew = false
    for (const u of units) if (u.parentId && out.has(u.parentId) && !out.has(u.id)) (out.add(u.id), (grew = true))
  }
  return out
}

/**
 * Each scholar against the chart. The order of the conditions is the guide's: the unit the contract names, then a
 * post of the line of work the degree leads to, then a seat that is free to fill.
 */
function scholarsOf(batch: ScholarData, units: UnitDto[], positions: PositionDto[]): ScholarDto[] {
  // one post per scholar: a seat offered to one is not offered to the next
  const taken = new Set<string>()
  return SCHOLARS.map((s) => {
    const unitName = units.find((u) => u.id === s.unitId)?.name ?? ""
    const base = { id: s.id, name: s.name, fund: s.fund, unitName, degree: s.degree, school: s.school, graduated: s.graduated, bondYears: s.bondYears, line: s.line }
    const fit = (p: PositionDto) => ({ position: p, fit: 80 + 10 + s.merit, why: [`${unitName} ตรงกับหน่วยงานในสัญญาทุน`, `${s.degree} ตรงกับสายงาน${s.line}`, "วุฒิปริญญาโท สูงกว่าวุฒิแรกบรรจุของตำแหน่ง", `ผลการศึกษา ${s.merit}/10`] })
    const placed = batch.placed[s.id]
    if (placed) {
      const p = positions.find((x) => x.no === placed.positionNo)
      return { ...base, match: p ? fit(p) : null, state: "placed" as const, note: `บรรจุแล้วเมื่อ ${thDate(placed.at)}`, person: p?.occupant?.id === placed.personId ? p.occupant : null }
    }
    return { ...base, ...openMatch(s, unitName, fit, batch, units, positions, taken), person: null }
  })
}

function openMatch(s: MockScholar, unitName: string, fit: (p: PositionDto) => NonNullable<ScholarDto["match"]>, batch: ScholarData, units: UnitDto[], positions: PositionDto[], taken: Set<string>): Pick<ScholarDto, "match" | "state" | "note"> {
  const inUnit = subtree(units, s.unitId)
  // a post closed to recruitment (no budget, a change of the post under way) is not a seat to offer
  const seats = positions.filter((p) => !p.occupant && p.vacancy !== "blocked" && p.title === s.line && inUnit.has(p.unitId) && !taken.has(p.no))
  const free = seats.find((p) => !p.caseNo)
  if (free) {
    taken.add(free.no)
    return { match: fit(free), state: "ready", note: "ตำแหน่งว่างและยังไม่มีการสรรหาช่องทางอื่น บรรจุได้ทันที" }
  }
  const busy = seats[0]
  if (busy) return { match: fit(busy), state: "busy", note: `ตำแหน่งนี้มี${holdLabel(busy.caseNo!)} เปิดอยู่ ต้องรอผลของช่องทางนั้นก่อน` }
  const asked = batch.asked[s.id]
  return asked
    ? { match: null, state: "asked", note: `บันทึกคำขออัตราจาก${unitName}แล้วเมื่อ ${thDate(asked)} รอคำตอบ` }
    : { match: null, state: "no-seat", note: `${unitName}ยังไม่มีตำแหน่ง${s.line}ที่ว่าง` }
}
