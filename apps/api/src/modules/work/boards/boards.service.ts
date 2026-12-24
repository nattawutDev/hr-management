import { Injectable } from "@nestjs/common"
import type { BoardDto, PersonMonthDto, RoleKey } from "@mofhr/contracts"
import { notFound } from "../../../shared/http/domain-error"
import { OrgService } from "../../org"
import { ProfileService, STATUS } from "../../profile"
import type { WorkState } from "../engine"
import { SYSTEMS } from "../systems"
import { WorkRepository, type WorkRow } from "../work.repository"
import { EMP_PERSON, fits } from "../work.service"
import { bangkokNow } from "./board.data"
import { BOARDS, type Ctx, type Post, type Staff, type Work } from "./boards"
import { personMonth } from "./person-month"

const OFFICE = "สำนักงานปลัดกระทรวงการคลัง"

const lite = (r: WorkRow): Work => {
  const s = r.data as WorkState
  return { no: r.no, kind: r.kind, personId: r.personId, open: r.status === "open", active: s.active ?? [], passed: (s.log ?? []).map((l) => l.box), values: s.values, startedAt: r.createdAt.toISOString().slice(0, 10) }
}

/** The figures above the list of the six systems built on 21 Dec 2026 night and the two of 22 Dec (`boards.ts`). */
@Injectable()
export class BoardsService {
  constructor(
    private readonly repo: WorkRepository,
    private readonly profile: ProfileService,
    private readonly org: OrgService,
  ) {}

  async board(system: string, role: RoleKey): Promise<BoardDto> {
    const build = BOARDS[system]
    if (!build) throw notFound("แผงข้อมูลของระบบนี้")
    return build(await this.context(system, role))
  }

  /**
   * One person's month of time and leave, for the panel the time and leave pages open beside them (the lead's
   * reference of 22 Dec 2026). The civil servant opens only their own; a director the people of their division.
   */
  async person(id: string, role: RoleKey, month?: string): Promise<PersonMonthDto> {
    const m = personMonth(await this.context("time", role), id, month)
    if (!m) throw notFound("บุคลากร")
    return m
  }

  /** Who the role looks after, the chart and the system's work, as the pure builders take them. */
  private async context(system: string, role: RoleKey): Promise<Ctx> {
    const sys = (SYSTEMS as Record<string, (typeof SYSTEMS)[keyof typeof SYSTEMS]>)[system]
    if (!sys) throw notFound("แผงข้อมูลของระบบนี้")
    const [list, posts, rows, results, related] = await Promise.all([this.profile.list(), this.org.positions(), this.repo.all(system), system === "career" ? this.repo.results() : undefined, system === "leave" ? this.repo.all("exit") : system === "time" ? this.repo.all("leave") : Promise.resolve([])])
    const people = new Map(list.filter((p) => p.status !== STATUS.left).map((p) => [p.id, p]))
    const staff: Staff[] = []
    for (const post of posts) {
      const p = post.occupant ? people.get(post.occupant.id) : undefined
      if (!p) continue
      staff.push({ id: p.id, name: p.name, photo: p.avatarUrl, post: post.fullTitle, level: post.level, unitId: post.unitId, unit: post.unitName, startedAt: p.startedAt, retireAt: p.retireAt, bornAt: p.bornAt, education: p.education })
    }
    const self = staff.find((p) => p.id === EMP_PERSON) ?? staff[0]
    if (!self) throw notFound("บุคลากร")
    // [mock] a director looks after the division of the demo's person (the units whose code begins as theirs);
    // every other role the whole office
    const division = /^[a-z]+/.exec(self.unitId)?.[0] ?? self.unitId
    const mine = role === "div" ? staff.filter((p) => p.unitId.startsWith(division)) : staff
    const inScope = (unitId: string) => role !== "div" || unitId.startsWith(division)
    const chart: Post[] = posts
      .filter((p) => inScope(p.unitId))
      .map((p) => ({ no: p.no, title: p.title, fullTitle: p.fullTitle, level: p.level, unitId: p.unitId, unit: p.unitName, holder: p.occupant?.id ?? null, vacancy: p.occupant ? null : p.vacancy, blockKind: p.blockKind }))
    const scopeName = role === "div" ? (posts.find((p) => p.unitId === division)?.unitName ?? self.unit) : OFFICE
    return {
      role,
      now: bangkokNow(),
      self,
      scope: mine,
      scopeName,
      posts: chart,
      // work an earlier draft of the flow left behind is read by nothing (`fits`)
      work: rows.filter(fits).map(lite),
      kindName: Object.fromEntries(sys.kinds.map((k) => [k.key, k.name])),
      related: related.filter(fits).map(lite),
      results,
    }
  }
}
