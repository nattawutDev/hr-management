import { Injectable } from "@nestjs/common"
import {
  type ChannelKey, type DashboardDto, EXAM_STEPS, type HoldRef, type MatchCandidateDto, type MatchDto, type MatchPersonDto, type NominateInput, type NominationDto, type NominationStatus, OTHER_DEPTS, type PersonDto, POST_TYPES,
  type PositionDto, ROLES, type RecruitActivityDto, type RecruitOverviewDto, type RoleKey, TALENT_ROLES, type TalentHitDto, type TalentScope, type TalentSearchDto, type VacancyRowDto, holdKind, holdLabel, postBlock, postTypeOf,
} from "@mofhr/contracts"
import { beYear, iso, toDate, today } from "../../shared/dates"
import { DomainError, notFound } from "../../shared/http/domain-error"
import { OrgService } from "../org"
import { ProfileService, STATUS } from "../profile"
import { ExamService, RecruitmentService, SpecialService } from "../recruitment"
import { InsightRepository, type NominationRow } from "./insight.repository"
import { FIT, LADDERS, type Person, type Ranking, type Seat, WEIGHTS, channels, kindOf, needDto, rank, splitTitle } from "./matching/rules"
import { MOF_DEPTS, OTHER_DEPT_STAFF } from "./talent.mock"

/** Bands of age for the dashboard's picture of the workforce: a civil servant leaves at 60. */
const AGE_BANDS: { label: string; holds: (age: number) => boolean }[] = [
  { label: "ต่ำกว่า 30 ปี", holds: (a) => a < 30 },
  { label: "30–39 ปี", holds: (a) => a >= 30 && a < 40 },
  { label: "40–49 ปี", holds: (a) => a >= 40 && a < 50 },
  { label: "50 ปีขึ้นไป", holds: (a) => a >= 50 },
]

/** [mock] The person whose division the demo's director looks after: the work engine's `EMP_PERSON`, as its overviews do. */
const DIRECTOR_OF = "p05"
/** The code a division's units begin with ("stt" for stt, stt3, stt4a), or null when that person holds no post. */
const divisionOf = (positions: PositionDto[]): string | null => {
  const unitId = positions.find((p) => p.occupant?.id === DIRECTOR_OF)?.unitId
  return unitId ? (/^[a-z]+/.exec(unitId)?.[0] ?? unitId) : null
}

/** Only the office's personnel division puts people forward and imports them (the SANHA guide's คัดสรร). */
const MAY_NOMINATE: RoleKey[] = ["hr"]
/** A nomination still holding the post's one seat. */
const LIVE: NominationStatus[] = ["consent", "approved"]

interface MatchContext {
  positions: PositionDto[]
  nominations: NominationRow[]
  crossDept: boolean
  ranked: { v: PositionDto; r: Ranking }[]
  /** The post in view: the one asked for, else the first that can still be filled from here, else the first. */
  at: { v: PositionDto; r: Ranking } | undefined
}

/**
 * Concept pages from the ideation deck (executive dashboard, position matching).
 * They are not in the SA's flow. Figures are counted from demo data; match scores come from open rules over it.
 */
@Injectable()
export class InsightService {
  constructor(
    private readonly org: OrgService,
    private readonly profile: ProfileService,
    private readonly recruitment: RecruitmentService,
    private readonly repo: InsightRepository,
    private readonly exams: ExamService,
    private readonly special: SpecialService,
  ) {}

  /**
   * The hub of the recruitment menu (the SANHA guide's screen 00): every vacant post with what is under way on it,
   * a pair of figures per channel, and what happened last. Counted from what the other modules hold; nothing is kept.
   */
  async recruiting(role: RoleKey): Promise<RecruitOverviewDto> {
    const [chart, people, nominations] = await Promise.all([this.org.chart(), this.profile.list(), this.repo.nominations()])
    const positions = chart.units.flatMap((u) => u.positions)
    const [cases, exams, special] = await Promise.all([this.recruitment.overview(positions), this.exams.summaries(positions), this.special.summary(chart)])
    const { ranked, crossDept } = rankVacancies(positions, people, nominations, role)
    const ops = MOF_DEPTS[0]!.key
    const poolIn = new Set<string>()
    const poolOut = new Set<string>()

    const vacancies: VacancyRowDto[] = ranked.map(({ v, r }) => {
      // a score under 50 is "not recommended yet": listed by the matching, but not counted as someone to bring in
      const worth = r.candidates.filter((c) => c.tier !== "weak")
      for (const c of worth) (c.inOrg ? poolIn : poolOut).add(c.key)
      const counts = { poolIn: worth.filter((c) => c.inOrg).length, poolOut: worth.filter((c) => !c.inOrg).length }
      const live = liveFor(nominations, v.no)
      if (v.caseNo) {
        const kind = holdKind(v.caseNo)
        const k = cases.cases.find((c) => c.no === v.caseNo)
        const e = exams.exams.find((x) => x.no === v.caseNo)
        const s = special.holds.find((h) => h.no === v.caseNo)
        // a case says what is to be done now and by whom, not which box it stands on
        const detail = kind === "case" ? (k ? `รอ ${k.waitingFor.join(" · ")}: ${k.nextTask ?? k.stageName}` : "") : kind === "exam" ? (e?.statusLabel ?? "") : (s?.detail ?? "")
        const progress =
          kind === "case" ? (k ? { at: k.stageAt, of: k.stageCount, label: k.stageName } : null)
          : kind === "exam" ? (e ? { at: Math.min(e.step + 1, EXAM_STEPS.length), of: EXAM_STEPS.length, label: EXAM_STEPS[Math.min(e.step, EXAM_STEPS.length - 1)]! } : null)
          : (s?.progress ?? null)
        return { position: v, channel: kind === "case" ? "list" : kind, ref: { kind, no: v.caseNo }, detail, progress, blocked: null, ...counts }
      }
      // closed to recruitment for now (no budget, or the post is being changed): nothing can be started on it
      const closed = postBlock(v)
      if (closed) return { position: v, channel: null, ref: null, detail: closed, progress: null, blocked: closed, ...counts }
      if (live) {
        const consent = live.status === "consent"
        const where = consent ? `รอความยินยอมจาก${live.deptName}` : "ต้นสังกัดยินยอมแล้ว รอยืนยันตำแหน่ง"
        // the three steps of a nomination: consent asked, consent given, imported
        return { position: v, channel: live.deptKey === ops ? "select" : "transfer", ref: { kind: "match", no: v.no }, detail: `${live.personName} · ${where}`, progress: { at: consent ? 1 : 2, of: 3, label: consent ? "ขอความยินยอมจากต้นสังกัด" : "ต้นสังกัดยินยอมแล้ว รอยืนยันตำแหน่ง" }, blocked: null, ...counts }
      }
      return { position: v, channel: null, ref: null, detail: "ยังไม่เริ่มสรรหา", progress: null, blocked: null, ...counts }
    })

    const openCases = cases.cases.filter((c) => c.status === "open")
    const openExams = exams.exams.filter((e) => e.status === "open")
    const liveOut = nominations.filter((n) => LIVE.includes(n.status as NominationStatus) && n.deptKey !== ops)
    const closed = vacancies.filter((x) => x.blocked)
    const idle = vacancies.filter((x) => !x.channel && !x.blocked)
    const title = (no: string) => positions.find((p) => p.no === no)?.fullTitle ?? `เลขที่ ${no}`
    const activity: RecruitActivityDto[] = [
      ...cases.events.map((e) => ({ at: e.at, channel: "list" as const, title: `${e.no} · ${e.title}`, text: e.text, flow: true, ref: { kind: "case", no: e.no } as HoldRef })),
      ...[...exams.events].reverse().map((e) => ({ at: e.at, channel: "exam" as const, title: `${e.no} · ${e.title}`, text: e.text, flow: false, ref: { kind: "exam", no: e.no } as HoldRef })),
      ...[...special.events].reverse().map((e) => ({ at: e.at, channel: "special" as const, title: `${e.no} · ${e.title}`, text: e.text, flow: false, ref: { kind: "special", no: e.no } as HoldRef })),
      ...nominations.flatMap((n) => {
        const base = { channel: (n.deptKey === ops ? "select" : "transfer") as ChannelKey, title: `เลขที่ ${n.positionNo} · ${title(n.positionNo)}`, flow: false, ref: { kind: "match", no: n.positionNo } as HoldRef }
        const out = [{ ...base, at: iso(n.createdAt), text: `เสนอ ${n.personName} เข้าตำแหน่ง ขอความยินยอมจาก${n.deptName}` }]
        if (n.decidedAt) out.unshift({ ...base, at: iso(n.decidedAt), text: `${n.deptName}${n.status === "declined" ? "ไม่ยินยอม" : "ยินยอม"}ให้ ${n.personName} มาดำรงตำแหน่ง` })
        if (n.importedAt) out.unshift({ ...base, at: iso(n.importedAt), text: `นำ ${n.personName} เข้าตำแหน่งแล้ว` })
        return out
      }),
    ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)

    return {
      asOf: today(),
      totals: {
        vacant: vacancies.length, units: new Set(vacancies.map((x) => x.position.unitId)).size, recruiting: vacancies.length - idle.length - closed.length,
        channelsInUse: new Set(vacancies.flatMap((x) => (x.channel ? [x.channel] : []))).size, idle: idle.length, blocked: closed.length,
        appointed: people.filter((p) => p.viaCaseNo && p.status !== STATUS.left).length + nominations.filter((n) => n.status === "imported").length,
      },
      channels: [
        { key: "select", a: { label: "รอเลือกช่องทาง", value: idle.length }, b: { label: "ผู้เหมาะสม", value: poolIn.size } },
        { key: "list", a: { label: "งานที่เปิดอยู่", value: openCases.length }, b: { label: "รายชื่อในบัญชี", value: openCases.reduce((sum, c) => sum + c.candidateCount, 0) } },
        { key: "exam", a: { label: "กำลังดำเนินการ", value: openExams.length }, b: { label: "ผู้สมัคร", value: openExams.reduce((sum, e) => sum + e.applicants, 0) } },
        { key: "special", a: { label: "ตำแหน่งที่เปิด", value: special.openPosts }, b: { label: "รอคัดเลือก", value: special.people } },
        { key: "transfer", a: { label: "คำขอเดินอยู่", value: liveOut.length }, b: { label: "ผู้เหมาะสม", value: crossDept ? poolOut.size : 0 } },
      ],
      vacancies, activity, canStart: ["div", "hr"].includes(role), canManage: MAY_NOMINATE.includes(role), mock: true,
    }
  }

  /** The executive overview: the whole office, or a director's own division (the sheet "Side Bar", 22 Dec 2026). */
  async dashboard(role: RoleKey): Promise<DashboardDto> {
    const [chart, everyone, allCases] = await Promise.all([this.org.chart(), this.profile.list(), this.recruitment.list()])
    const all = chart.units.flatMap((u) => u.positions)
    const division = role === "div" ? divisionOf(all) : null
    const mine = (unitId: string) => !division || unitId.startsWith(division)
    const positions = all.filter((p) => mine(p.unitId))
    const held = new Set(positions.flatMap((p) => (p.occupant ? [p.occupant.id] : [])))
    const active = everyone.filter((p) => p.status !== STATUS.left && (!division || held.has(p.id)))
    const cases = allCases.filter((c) => mine(c.position.unitId))
    const vacant = positions.filter((p) => !p.occupant)
    const at = (state: PositionDto["vacancy"]) => vacant.filter((p) => p.vacancy === state).length
    const horizon = beYear(today()) + 2
    // the year a person leaves is the fiscal year their 60th year is complete in (contracts retireDate), not simply birth + 60
    const retiring = active
      .filter((p) => beYear(p.retireAt) <= horizon)
      .map((p) => {
        const post = positions.find((x) => x.occupant?.id === p.id)
        return { id: p.id, name: p.name, title: post?.fullTitle ?? "—", unitName: post?.unitName ?? "—", avatarUrl: p.avatarUrl, yearBe: beYear(p.retireAt), retireAt: p.retireAt }
      })
    const byType = POST_TYPES.map((type) => {
      const posts = positions.filter((x) => postTypeOf(x.level) === type)
      const filled = posts.filter((x) => x.occupant).length
      return { type, posts: posts.length, filled, vacant: posts.length - filled }
    }).filter((t) => t.posts > 0)
    const thisYear = beYear(today())
    const ages = AGE_BANDS.map((b) => ({ label: b.label, count: active.filter((p) => b.holds(thisYear - p.bornBe)).length }))
    return {
      scope: division ? { name: chart.units.find((u) => u.id === division)?.name ?? "", units: chart.units.filter((u) => mine(u.id)).map((u) => u.name) } : null,
      people: active.length, vacant: vacant.length, posts: positions.length,
      vacancy: { ready: at("ready"), recruiting: at("recruiting"), blocked: at("blocked") },
      openCases: cases.filter((c) => c.status === "open").length,
      retiringWithinBe: horizon, retiring: retiring.sort((a, b) => a.retireAt.localeCompare(b.retireAt) || a.name.localeCompare(b.name, "th")),
      byUnit: chart.units.filter((u) => (division ? u.parentId === division : u.parentId) && (division !== null || !chart.units.find((x) => x.id === u.parentId)?.parentId)).map((u) => ({ unitName: u.name, filled: u.filled, vacant: u.vacant })),
      byType, ages,
      cases: cases.filter((c) => c.status === "open"), mock: true,
    }
  }

  /**
   * People by skill, in สป.กค. only or across the ministry. Picked skills must all be held; free text matches
   * a skill, a name or a title. [mock] People of other departments come from talent.mock.ts.
   */
  async talent(input: { q: string; skills: string[]; scope: TalentScope; dept: string | null }): Promise<TalentSearchDto> {
    const [positions, people] = await Promise.all([this.org.positions(), this.profile.list()])
    const now = today()
    const ops = MOF_DEPTS[0]!
    const own: Omit<TalentHitDto, "matched">[] = people
      .filter((p) => p.status !== STATUS.left)
      .map((p) => {
        const pos = positions.find((x) => x.occupant?.id === p.id)
        return { personId: p.id, name: p.name, avatarUrl: p.avatarUrl, title: pos?.fullTitle ?? "—", unitName: pos?.unitName ?? "—", deptKey: ops.key, deptName: ops.name, inOrg: true, skills: p.skills, years: Math.max(0, beYear(now) - beYear(p.startedAt)) }
      })
    const others: Omit<TalentHitDto, "matched">[] =
      input.scope === "mof"
        ? OTHER_DEPT_STAFF.map((m) => ({ personId: null, name: m.name, avatarUrl: `/avatars/pool/${m.avatar}.jpg`, title: m.title, unitName: m.unitName, deptKey: m.dept, deptName: MOF_DEPTS.find((d) => d.key === m.dept)?.name ?? m.dept, inOrg: false, skills: m.skills, years: m.years }))
        : []
    const pool = [...own, ...others]

    const counts = new Map<string, number>()
    for (const p of pool) for (const k of p.skills) counts.set(k, (counts.get(k) ?? 0) + 1)
    const skillCounts = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "th"))

    const q = input.q.trim().toLowerCase()
    const hits: TalentHitDto[] = []
    for (const p of pool) {
      if (!input.skills.every((k) => p.skills.includes(k))) continue
      const bySkill = q ? p.skills.filter((k) => k.toLowerCase().includes(q)) : []
      if (q && !bySkill.length && !`${p.name} ${p.title} ${p.unitName}`.toLowerCase().includes(q)) continue
      hits.push({ ...p, matched: [...new Set([...input.skills, ...bySkill])] })
    }
    hits.sort((a, b) => b.matched.length - a.matched.length || Number(b.inOrg) - Number(a.inOrg) || b.years - a.years)

    const depts = MOF_DEPTS.filter((d) => input.scope === "mof" || d.key === ops.key).map((d) => ({ key: d.key, name: d.name, count: hits.filter((h) => h.deptKey === d.key).length }))
    const shown = input.dept ? hits.filter((h) => h.deptKey === input.dept) : hits
    return { q: input.q, skills: input.skills, scope: input.scope, dept: input.dept, hits: shown, skillCounts, depts, mock: true }
  }

  /**
   * Who could fill a vacant post, ranked by open rules (matching/rules.ts), with the reasons, the gaps, the ก.พ. checks
   * this system can make, the way to fill it, and where each person stands if they were put forward.
   * [mock] The post profiles and the other departments' staff are invented; the rules are not a model.
   */
  async match(positionNo: string | undefined, pickKey: string | undefined, role: RoleKey): Promise<MatchDto> {
    const ctx = await this.context(positionNo, role)
    const canNominate = MAY_NOMINATE.includes(role)
    const vacancies = ctx.ranked.map(({ v, r }) => ({ ...v, best: r.candidates[0]?.score ?? null, bestName: r.candidates[0]?.name ?? null, fits: r.candidates.filter((c) => c.score >= FIT).length, others: r.candidates.filter((c) => !c.inOrg && c.tier !== "weak").length }))
    if (!ctx.at) return { position: null, vacancies: [], need: null, candidates: [], pick: null, excluded: [], channels: [], ladder: [], crossDept: ctx.crossDept, weights: WEIGHTS, canNominate, blocked: null, active: null, transferred: [], mock: true }
    const { v, r } = ctx.at
    const candidates = withNominations(r.candidates, ctx.nominations, v.no)
    const active = liveFor(ctx.nominations, v.no)
    return {
      position: v,
      vacancies,
      need: needDto(seatOf(v), r.need),
      candidates,
      pick: candidates.find((c) => c.key === pickKey) ?? candidates[0] ?? null,
      excluded: r.excluded,
      channels: channels(candidates, this.recruitment.flowInfo().channels, ctx.crossDept),
      ladder: LADDERS[kindOf(v.level).kind],
      crossDept: ctx.crossDept,
      weights: WEIGHTS,
      canNominate,
      blocked: blockedReason(v, active),
      active: active ? toNomination(active) : null,
      transferred: ctx.nominations.filter((n) => n.status === "imported" && n.deptKey !== MOF_DEPTS[0]!.key).map(toNomination),
      mock: true,
    }
  }

  /** One person against one vacant post, in depth: the SANHA guide's screen 01c. */
  async person(positionNo: string, key: string, role: RoleKey): Promise<MatchPersonDto> {
    const ctx = await this.context(positionNo, role)
    if (!ctx.at || ctx.at.v.no !== positionNo) throw notFound("ตำแหน่งว่างนี้")
    const { v, r } = ctx.at
    const candidates = withNominations(r.candidates, ctx.nominations, v.no)
    const i = candidates.findIndex((c) => c.key === key)
    if (i < 0) throw notFound("บุคคลนี้ในผู้เข้าเกณฑ์ของตำแหน่งนี้")
    const c = candidates[i]!
    const active = liveFor(ctx.nominations, v.no)
    let profile: MatchPersonDto["profile"] = null
    if (c.personId) {
      const d = await this.profile.detail(c.personId)
      // The ledger is newest first: the first promotion found is the latest. Entry levels count from the start.
      const promoted = d.ledger.find((e) => e.type === "เลื่อนระดับ")
      const entryLevel = kindOf(c.level).rank === 0
      profile = {
        positionNo: ctx.positions.find((p) => p.occupant?.id === c.personId)?.no ?? null,
        bornBe: d.bornBe, startedAt: d.startedAt, education: d.education, status: d.status,
        levelSince: promoted?.at ?? (entryLevel ? d.startedAt : null), ledger: d.ledger,
      }
    }
    return {
      position: v, need: needDto(seatOf(v), r.need), candidate: c, rank: i + 1, total: candidates.length,
      ladder: LADDERS[kindOf(v.level).kind], weights: WEIGHTS, canNominate: MAY_NOMINATE.includes(role),
      blocked: blockedReason(v, active), active: active ? toNomination(active) : null, profile, mock: true,
    }
  }

  /**
   * Put one person forward for a vacant post: the first step after choosing (the SANHA guide's "นำเข้าตำแหน่งว่าง").
   * The post has one seat, so one live nomination at a time; a person is put forward for one post at a time.
   */
  async nominate(input: NominateInput, role: RoleKey): Promise<{ id: string }> {
    this.mayNominate(role)
    const ctx = await this.context(input.positionNo, role)
    if (!ctx.at || ctx.at.v.no !== input.positionNo) throw notFound("ตำแหน่งว่างนี้")
    const { v, r } = ctx.at
    const blocked = blockedReason(v, liveFor(ctx.nominations, v.no))
    if (blocked) throw new DomainError("post_blocked", 409, blocked)
    const c = r.candidates.find((x) => x.key === input.key)
    if (!c) throw new DomainError("not_a_candidate", 422, "บุคคลนี้ไม่อยู่ในผู้เข้าเกณฑ์ของตำแหน่งนี้")
    const failed = c.checks.filter((x) => x.state === "fail")
    if (failed.length) throw new DomainError("checks_failed", 422, `ยังไม่ผ่านคุณสมบัติตามหลักเกณฑ์ ก.พ.: ${failed.map((x) => x.label).join(", ")}`)
    const busy = ctx.nominations.find((n) => n.personKey === c.key && LIVE.includes(n.status as NominationStatus))
    if (busy) throw new DomainError("person_busy", 409, `${c.name} อยู่ระหว่างยืนยันตำแหน่งเลขที่ ${busy.positionNo}`)
    const row = await this.repo.create({
      positionNo: v.no, personKey: c.key, personName: c.name, deptKey: c.deptKey, deptName: c.deptName, score: c.score,
      status: "consent", byRole: role, createdAt: toDate(today()), sort: -Math.floor(Date.now() / 1000),
    })
    return { id: row.id }
  }

  /** [mock] The home agency's answer to the consent request. The real system would receive it through the Integration Hub. */
  async reply(id: string, agree: boolean, role: RoleKey): Promise<void> {
    this.mayNominate(role)
    const ok = await this.repo.advance(id, ["consent"], { status: agree ? "approved" : "declined", decidedAt: toDate(today()) })
    if (!ok) throw await this.stateError(id, "ตอบคำขอนี้ไปแล้ว")
  }

  /** Take back a nomination that is still live, so the seat can go to someone else. */
  async withdraw(id: string, role: RoleKey): Promise<void> {
    this.mayNominate(role)
    const ok = await this.repo.advance(id, LIVE, { status: "withdrawn" })
    if (!ok) throw await this.stateError(id, "รายการนี้ยกเลิกไม่ได้แล้ว")
  }

  /**
   * After consent: put the person in the post. Staff of สป.กค. move (their old post falls vacant, the move goes on
   * their ledger); [mock] staff of another department get a new profile by transfer. Not done while a case is open.
   */
  async importNomination(id: string, role: RoleKey): Promise<{ personId: string }> {
    this.mayNominate(role)
    const n = await this.repo.nomination(id)
    if (!n) throw notFound("รายการนำเข้า")
    if (n.status !== "approved") throw new DomainError("nomination_state", 409, n.status === "consent" ? "ยังรอความยินยอมจากต้นสังกัด" : "รายการนี้นำเข้าไม่ได้")
    const ctx = await this.context(n.positionNo, role)
    if (!ctx.at || ctx.at.v.no !== n.positionNo) throw new DomainError("post_filled", 409, "ตำแหน่งนี้ไม่ว่างแล้ว")
    const v = ctx.at.v
    if (v.caseNo || postBlock(v)) throw new DomainError("post_blocked", 409, blockedReason(v, undefined)!)
    const c = ctx.at.r.candidates.find((x) => x.key === n.personKey)
    if (!c) throw new DomainError("not_a_candidate", 409, `${n.personName} ไม่อยู่ในผู้เข้าเกณฑ์ของตำแหน่งนี้แล้ว`)
    const day = today()
    const note = "(คัดสรรผ่านระบบจับคู่ตำแหน่งว่าง)"
    if (c.inOrg && c.personId) {
      const personId = c.personId
      const from = ctx.positions.find((p) => p.occupant?.id === personId)
      if (!from) throw new DomainError("no_current_post", 409, `ไม่พบตำแหน่งปัจจุบันของ ${c.name}`)
      await this.repo.transaction(async (tx) => {
        if (!(await this.repo.advance(n.id, ["approved"], { status: "imported", importedAt: toDate(day), personId }, tx))) throw new DomainError("nomination_state", 409, "รายการนี้ถูกดำเนินการไปแล้ว")
        await this.org.setOccupant(from.no, null, tx)
        await this.org.setOccupant(v.no, personId, tx)
        await this.profile.changeStatus(personId, STATUS.active, { at: day, type: "ย้าย", text: `ย้ายจาก${from.fullTitle} ${from.unitName} มาดำรงตำแหน่ง${v.fullTitle} ${v.unitName} ${note}` }, tx)
      })
      return { personId }
    }
    const m = OTHER_DEPT_STAFF.find((x) => x.id === n.personKey)
    if (!m) throw new DomainError("not_a_candidate", 409, `ไม่พบข้อมูลของ ${n.personName}`)
    const dept = MOF_DEPTS.find((d) => d.key === m.dept)?.name ?? m.dept
    const personId = `t${v.no}${m.id}`
    await this.repo.transaction(async (tx) => {
      if (!(await this.repo.advance(n.id, ["approved"], { status: "imported", importedAt: toDate(day), personId }, tx))) throw new DomainError("nomination_state", 409, "รายการนี้ถูกดำเนินการไปแล้ว")
      await this.profile.createFromTransfer(
        {
          id: personId, name: m.name, bornBe: m.bornBe, startedAt: `${Number(day.slice(0, 4)) - m.years}-10-01`, education: m.education, skills: m.skills,
          avatarUrl: `/avatars/pool/${m.avatar}.jpg`, otherDept: OTHER_DEPTS[m.dept] ? m.dept : null, fromDept: dept, at: day,
          text: `รับโอนจาก${dept} มาดำรงตำแหน่ง${v.fullTitle} ${v.unitName} สป.กค. ${note}`,
        },
        tx,
      )
      await this.org.setOccupant(v.no, personId, tx)
    })
    return { personId }
  }

  clear(tx: Parameters<InsightRepository["clear"]>[0]): Promise<unknown> {
    return this.repo.clear(tx)
  }

  /** Every read the matching needs, side by side: one round trip to the database. */
  private async context(positionNo: string | undefined, role: RoleKey): Promise<MatchContext> {
    const [positions, people, nominations] = await Promise.all([this.org.positions(), this.profile.list(), this.repo.nominations()])
    const { ranked, crossDept } = rankVacancies(positions, people, nominations, role)
    const free = (v: PositionDto) => !v.caseNo && !postBlock(v) && !liveFor(nominations, v.no)
    const at = ranked.find((x) => x.v.no === positionNo) ?? ranked.find((x) => free(x.v)) ?? ranked[0]
    return { positions, nominations, crossDept, ranked, at }
  }

  private mayNominate(role: RoleKey): void {
    if (!MAY_NOMINATE.includes(role)) throw new DomainError("role_not_allowed", 403, "เสนอชื่อและยืนยันตำแหน่งได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.)")
  }

  private async stateError(id: string, message: string): Promise<DomainError> {
    return (await this.repo.nomination(id)) ? new DomainError("nomination_state", 409, message) : notFound("รายการนำเข้า")
  }
}

/** Every vacant post with the people who could fill it, best first. */
function rankVacancies(positions: PositionDto[], people: PersonDto[], nominations: NominationRow[], role: RoleKey): { ranked: { v: PositionDto; r: Ranking }[]; crossDept: boolean } {
  const nowBe = beYear(today())
  const crossDept = TALENT_ROLES.includes(role)
  // [mock] Staff of other departments already brought in by transfer are staff of สป.กค. now.
  const transferred = new Set(nominations.filter((n) => n.status === "imported" && n.deptKey !== MOF_DEPTS[0]!.key).map((n) => n.personKey))
  const pool = matchPool(positions, people, crossDept, nowBe, transferred)
  return { ranked: positions.filter((p) => !p.occupant).map((v) => ({ v, r: rank(seatOf(v), pool, nowBe) })), crossDept }
}

function seatOf(p: PositionDto): Seat {
  return { no: p.no, title: p.title, level: p.level, fullTitle: p.fullTitle, unitId: p.unitId }
}

/** Why no one can be put forward for this post now, or null. */
function blockedReason(v: PositionDto, live: NominationRow | undefined): string | null {
  if (v.caseNo) return `ตำแหน่งนี้มี${holdLabel(v.caseNo)} เปิดอยู่ หนึ่งตำแหน่งดำเนินการได้ทีละช่องทาง`
  const closed = postBlock(v)
  if (closed) return `ตำแหน่งนี้ยังสรรหาไม่ได้: ${closed}`
  if (live) return `อยู่ระหว่างยืนยันตำแหน่ง ${live.personName} (${live.status === "consent" ? "รอความยินยอมจากต้นสังกัด" : "ต้นสังกัดยินยอมแล้ว รอยืนยันตำแหน่ง"})`
  return null
}

function liveFor(nominations: NominationRow[], positionNo: string): NominationRow | undefined {
  return nominations.find((n) => n.positionNo === positionNo && LIVE.includes(n.status as NominationStatus))
}

/** Each candidate with their latest nomination for this post (a withdrawn one no longer counts). */
function withNominations(candidates: MatchCandidateDto[], nominations: NominationRow[], positionNo: string): MatchCandidateDto[] {
  return candidates.map((c) => {
    const n = nominations.find((x) => x.positionNo === positionNo && x.personKey === c.key && x.status !== "withdrawn")
    return n ? { ...c, nomination: toNomination(n) } : c
  })
}

function toNomination(n: NominationRow): NominationDto {
  const by = ROLES.find((r) => r.key === n.byRole)
  return {
    id: n.id, positionNo: n.positionNo, key: n.personKey, name: n.personName, deptName: n.deptName, score: n.score, status: n.status as NominationStatus,
    createdAt: iso(n.createdAt), byName: by ? `${by.persona} · ${by.name}` : n.byRole, decidedAt: n.decidedAt ? iso(n.decidedAt) : null,
    importedAt: n.importedAt ? iso(n.importedAt) : null, personId: n.personId,
  }
}

/** สป.กค. staff in post, and [mock] other departments' staff when the role may see them. */
function matchPool(positions: PositionDto[], people: PersonDto[], crossDept: boolean, nowBe: number, transferred: Set<string>): Person[] {
  const byId = new Map(people.map((p) => [p.id, p]))
  const vacant = new Map<string, number>()
  for (const p of positions) if (!p.occupant) vacant.set(p.unitId, (vacant.get(p.unitId) ?? 0) + 1)
  const ops = MOF_DEPTS[0]!
  const own: Person[] = positions.flatMap((pos) => {
    const person = pos.occupant ? byId.get(pos.occupant.id) : undefined
    if (!person || person.status === STATUS.left) return []
    return [{
      key: person.id, personId: person.id, name: person.name, avatarUrl: person.avatarUrl, title: pos.title, level: pos.level, fullTitle: pos.fullTitle,
      unitId: pos.unitId, unitName: pos.unitName, deptKey: ops.key, deptName: ops.name, inOrg: true, skills: person.skills, education: person.education,
      years: Math.max(0, nowBe - beYear(person.startedAt)), bornBe: person.bornBe, retireBe: beYear(person.retireAt), onProbation: person.status === STATUS.probation, vacantInUnit: vacant.get(pos.unitId) ?? 0,
    }]
  })
  if (!crossDept) return own
  const others: Person[] = OTHER_DEPT_STAFF.filter((m) => !transferred.has(m.id)).map((m) => {
    const t = splitTitle(m.title)
    return {
      key: m.id, personId: null, name: m.name, avatarUrl: `/avatars/pool/${m.avatar}.jpg`, title: t.title, level: t.level, fullTitle: m.title,
      unitId: null, unitName: m.unitName, deptKey: m.dept, deptName: MOF_DEPTS.find((d) => d.key === m.dept)?.name ?? m.dept, inOrg: false,
      skills: m.skills, education: m.education, years: m.years, bornBe: m.bornBe, retireBe: m.bornBe + 60, onProbation: false, vacantInUnit: 0,
    }
  })
  return [...own, ...others]
}
