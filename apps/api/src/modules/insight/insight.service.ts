import { Injectable } from "@nestjs/common"
import { type DashboardDto, type MatchDto, type PersonDto, type PositionDto, type RoleKey, TALENT_ROLES, type TalentHitDto, type TalentScope, type TalentSearchDto } from "@mofhr/contracts"
import { beYear, today } from "../../shared/dates"
import { OrgService } from "../org"
import { ProfileService, STATUS } from "../profile"
import { RecruitmentService } from "../recruitment"
import { FIT, LADDERS, type Person, type Seat, WEIGHTS, channels, kindOf, needDto, rank, splitTitle } from "./matching/rules"
import { MOF_DEPTS, OTHER_DEPT_STAFF } from "./talent.mock"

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
  ) {}

  async dashboard(): Promise<DashboardDto> {
    const [chart, people, cases] = await Promise.all([this.org.chart(), this.profile.list(), this.recruitment.list()])
    const positions = chart.units.flatMap((u) => u.positions)
    const active = people.filter((p) => p.status !== STATUS.left)
    const horizon = beYear(today()) + 2
    const retiring = active.filter((p) => p.bornBe + 60 <= horizon).map((p) => ({ id: p.id, name: p.name, title: positions.find((x) => x.occupant?.id === p.id)?.fullTitle ?? "—", yearBe: p.bornBe + 60 }))
    return {
      people: active.length, vacant: chart.totals.vacant, openCases: cases.filter((c) => c.status === "open").length,
      retiringWithinBe: horizon, retiring: retiring.sort((a, b) => a.yearBe - b.yearBe),
      byUnit: chart.units.filter((u) => u.parentId === "u0").map((u) => ({ unitName: u.name, filled: u.filled, vacant: u.vacant })),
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
   * Who could fill a vacant post, ranked by open rules (matching/rules.ts), with the reasons, the gaps and the
   * way to fill it. [mock] The post profiles and the other departments' staff are invented; the rules are not a model.
   */
  async match(positionNo: string | undefined, pickKey: string | undefined, role: RoleKey): Promise<MatchDto> {
    const [positions, people] = await Promise.all([this.org.positions(), this.profile.list()])
    const nowBe = beYear(today())
    const vacancies = positions.filter((p) => !p.occupant)
    const crossDept = TALENT_ROLES.includes(role)
    const pool = matchPool(positions, people, crossDept, nowBe)
    const ranked = vacancies.map((v) => ({ v, r: rank(seatOf(v), pool, nowBe) }))
    const at = ranked.find((x) => x.v.no === positionNo) ?? ranked[0]
    const vacancyDtos = ranked.map(({ v, r }) => ({ ...v, best: r.candidates[0]?.score ?? null, bestName: r.candidates[0]?.name ?? null, fits: r.candidates.filter((c) => c.score >= FIT).length }))
    if (!at) return { position: null, vacancies: [], need: null, candidates: [], pick: null, excluded: [], channels: [], ladder: [], crossDept, weights: WEIGHTS, mock: true }
    const { candidates, excluded, need } = at.r
    return {
      position: at.v,
      vacancies: vacancyDtos,
      need: needDto(seatOf(at.v), need),
      candidates,
      pick: candidates.find((c) => c.key === pickKey) ?? candidates[0] ?? null,
      excluded,
      channels: channels(candidates, this.recruitment.flowInfo().channels, crossDept),
      ladder: LADDERS[kindOf(at.v.level).kind],
      crossDept,
      weights: WEIGHTS,
      mock: true,
    }
  }
}

function seatOf(p: PositionDto): Seat {
  return { no: p.no, title: p.title, level: p.level, fullTitle: p.fullTitle, unitId: p.unitId }
}

/** สป.กค. staff in post, and [mock] other departments' staff when the role may see them. */
function matchPool(positions: PositionDto[], people: PersonDto[], crossDept: boolean, nowBe: number): Person[] {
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
      years: Math.max(0, nowBe - beYear(person.startedAt)), retireBe: person.bornBe + 60, onProbation: person.status === STATUS.probation, vacantInUnit: vacant.get(pos.unitId) ?? 0,
    }]
  })
  if (!crossDept) return own
  const others: Person[] = OTHER_DEPT_STAFF.map((m) => {
    const t = splitTitle(m.title)
    return {
      key: m.id, personId: null, name: m.name, avatarUrl: `/avatars/pool/${m.avatar}.jpg`, title: t.title, level: t.level, fullTitle: m.title,
      unitId: null, unitName: m.unitName, deptKey: m.dept, deptName: MOF_DEPTS.find((d) => d.key === m.dept)?.name ?? m.dept, inOrg: false,
      skills: m.skills, education: m.education, years: m.years, retireBe: null, onProbation: false, vacantInUnit: 0,
    }
  })
  return [...own, ...others]
}
