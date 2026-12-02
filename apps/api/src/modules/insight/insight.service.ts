import { Injectable } from "@nestjs/common"
import type { DashboardDto, MatchDto } from "@mofhr/contracts"
import { beYear, today } from "../../shared/dates"
import { OrgService } from "../org"
import { ProfileService, STATUS } from "../profile"
import { RecruitmentService } from "../recruitment"

/**
 * Concept pages from the ideation deck (executive dashboard, position matching).
 * They are not in the SA's flow. Figures are counted from demo data; match scores are invented.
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

  async match(positionNo?: string): Promise<MatchDto> {
    const [positions, people] = await Promise.all([this.org.positions(), this.profile.list()])
    const vacancies = positions.filter((p) => !p.occupant)
    const position = vacancies.find((p) => p.no === positionNo) ?? vacancies[0] ?? null
    if (!position) return { position: null, vacancies, picks: [], mock: true }
    const pool = positions.filter((p) => p.occupant && p.unitId !== position.unitId && p.level.startsWith("ปฏิบัติ") && p.occupant.status === STATUS.active)
    // [mock] Invented scores. No matching model exists yet.
    const scores = [92, 88, 85]
    const picks = pool.slice(0, 3).map((p, i) => ({ person: people.find((x) => x.id === p.occupant!.id)!, title: p.fullTitle, unitName: p.unitName, score: scores[i]! }))
    return { position, vacancies, picks, mock: true }
  }
}
