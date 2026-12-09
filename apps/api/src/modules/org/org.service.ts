import { Injectable } from "@nestjs/common"
import type { OrgChartDto, PositionDto, UnitDto } from "@mofhr/contracts"
import { today } from "../../shared/dates"
import { notFound } from "../../shared/http/domain-error"
import type { Tx } from "../../shared/prisma/prisma.service"
import { ProfileService } from "../profile"
import { OrgRepository } from "./org.repository"
import { POSITIONS_SEED, UNITS_SEED } from "./org.seed"

type PositionRow = NonNullable<Awaited<ReturnType<OrgRepository["position"]>>>

/** Operational grades are written joined to the title ("นิติกรปฏิบัติการ"); management titles stand alone. */
export function fullTitle(title: string, level: string): string {
  return /^(ปฏิบัติ|ชำนาญ|เชี่ยวชาญ|ทรงคุณวุฒิ|อาวุโส|ทักษะพิเศษ)/.test(level) ? `${title}${level}` : title
}

@Injectable()
export class OrgService {
  constructor(
    private readonly repo: OrgRepository,
    private readonly profile: ProfileService,
  ) {}

  /** Every position with its unit and holder. The base of the chart and of every lookup below. */
  async positions(tx?: Tx): Promise<PositionDto[]> {
    // three reads side by side: one round trip to the database instead of two
    const [units, rows, people] = await Promise.all([this.repo.units(tx), this.repo.positions(tx), this.profile.summaries("all", tx)])
    const unitName = new Map(units.map((u) => [u.id, u.name]))
    return rows.map((r) => toDto(r, unitName.get(r.unitId) ?? "", r.occupantId ? (people.get(r.occupantId) ?? null) : null))
  }

  async position(no: string, tx?: Tx): Promise<PositionDto> {
    const found = (await this.positions(tx)).find((p) => p.no === no)
    if (!found) throw notFound("ตำแหน่ง")
    return found
  }

  async chart(): Promise<OrgChartDto> {
    const [units, positions] = await Promise.all([this.repo.units(), this.positions()])
    const own = new Map<string, PositionDto[]>()
    for (const p of positions) own.set(p.unitId, [...(own.get(p.unitId) ?? []), p])
    const kids = new Map<string, string[]>()
    for (const u of units) if (u.parentId) kids.set(u.parentId, [...(kids.get(u.parentId) ?? []), u.id])
    // counts roll up: a unit's figures cover itself and everything below it
    const rollup = (id: string): PositionDto[] => [...(own.get(id) ?? []), ...(kids.get(id) ?? []).flatMap(rollup)]
    const dto: UnitDto[] = units.map((u) => {
      const all = rollup(u.id)
      const head = u.headPosNo ? positions.find((p) => p.no === u.headPosNo) : undefined
      return { id: u.id, parentId: u.parentId, name: u.name, headTitle: u.headTitle, headName: head?.occupant?.name ?? null, headAvatarUrl: head?.occupant?.avatarUrl ?? null, positions: own.get(u.id) ?? [], total: all.length, filled: all.filter((p) => p.occupant).length, vacant: all.filter((p) => !p.occupant).length }
    })
    const vacant = positions.filter((p) => !p.occupant)
    return { asOf: today(), units: dto, totals: { total: positions.length, filled: positions.length - vacant.length, vacant: vacant.length, recruiting: vacant.filter((p) => p.caseNo).length }, mock: true }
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
  async raw(no: string, tx?: Tx): Promise<PositionRow> {
    const row = await this.repo.position(no, tx)
    if (!row) throw notFound("ตำแหน่ง")
    return row
  }
  async isEmpty(): Promise<boolean> {
    return (await this.repo.countUnits()) === 0
  }

  async seed(tx: Tx): Promise<void> {
    let sort = 0
    for (const u of UNITS_SEED) await this.repo.createUnit({ ...u, sort: (sort += 1) }, tx)
    sort = 0
    for (const [no, title, level, unitId, occupantId] of POSITIONS_SEED) await this.repo.createPosition({ no, title, level, unitId, occupantId, sort: (sort += 1) }, tx)
  }
  clear(tx: Tx): Promise<void> {
    return this.repo.clear(tx)
  }
}

function toDto(r: PositionRow, unitName: string, occupant: PositionDto["occupant"]): PositionDto {
  return { no: r.no, title: r.title, level: r.level, fullTitle: fullTitle(r.title, r.level), unitId: r.unitId, unitName, occupant, caseNo: r.caseNo }
}
