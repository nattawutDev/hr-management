import { Injectable } from "@nestjs/common"
import { type AwayTodayDto, type BoardDto, type CareerAheadDto, GONE, type LastPaidDto, type PersonMonthDto, type RoleKey, inService, postBlock } from "@mofhr/contracts"
import { DomainError, notFound } from "../../../shared/http/domain-error"
import { OrgService, homeDivision } from "../../org"
import { ProfileService, STATUS } from "../../profile"
import type { WorkState } from "../engine"
import { leaveAsked } from "../leave/leave"
import { targets } from "../move/move"
import { postTitle } from "../papers"
import type { RoundState } from "../perf/perf.machine"
import { PerfService } from "../perf/perf.service"
import { SYSTEMS } from "../systems"
import { WorkRepository, type WorkRow } from "../work.repository"
import { EMP_PERSON, fits, waitingOf } from "../work.service"
import { bangkokNow } from "./board.data"
import { BOARDS, type Ctx, type Post, type Staff, type Work, goneBoard } from "./boards"
import { type Levelled, careerPerson } from "./career-person"
import { awayToday, lastPaid } from "./overview-cards"
import { personMonth } from "./person-month"

const OFFICE = "สำนักงานปลัดกระทรวงการคลัง"

const lite = (r: WorkRow): Work => {
  const s = r.data as WorkState
  const passed = (s.log ?? []).map((l) => l.box)
  const startedAt = r.createdAt.toISOString().slice(0, 10)
  return { no: r.no, kind: r.kind, personId: r.personId, open: r.status === "open", active: s.active ?? [], passed, values: s.values, startedAt, ...(r.system === "leave" ? { leave: leaveAsked(r.kind, s.values, startedAt, passed) } : {}) }
}

/** The systems of another module a board reads: whose work it points at, and where the evaluation's results count. */
const RELATED: Record<string, string> = { leave: "exit", time: "leave", hipps: "discipline" }
const RESULTS = new Set(["career", "hipps"])

/** The figures above the list of the six systems built on 21 Dec 2026 night and the two of 22 Dec (`boards.ts`). */
@Injectable()
export class BoardsService {
  constructor(
    private readonly repo: WorkRepository,
    private readonly profile: ProfileService,
    private readonly org: OrgService,
    private readonly perf: PerfService,
  ) {}

  async board(system: string, role: RoleKey): Promise<BoardDto> {
    const build = BOARDS[system]
    if (!build) throw notFound("แผงข้อมูลของระบบนี้")
    const c = await this.context(system, role)
    return c.gone ? goneBoard(c.gone) : build(c)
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

  /** What is ahead of one person, for "ก้าวต่อไป" on their profile. Who may see whom is as in `person`. */
  async ahead(id: string, role: RoleKey): Promise<CareerAheadDto> {
    const [c, levelled, list] = await Promise.all([this.context("career", role), this.levelled(id, role), this.profile.list()])
    const a = careerPerson(c, id, levelled, list.find((p) => p.id === id)?.status === STATUS.probation)
    if (!a) throw notFound("บุคลากร")
    return a
  }

  /** Who is absent, on leave or late today among the people the role looks after, for the executive dashboard. */
  async today(role: RoleKey): Promise<AwayTodayDto> {
    const a = awayToday(await this.context("time", role))
    if (!a) throw notFound("เวลาของวันนี้")
    return a
  }

  /** What those people were paid last, for the executive dashboard. */
  async lastPaid(role: RoleKey): Promise<LastPaidDto> {
    const p = lastPaid(await this.context("pay", role))
    if (!p) throw notFound("เดือนที่จ่ายแล้วในปีงบประมาณนี้")
    return p
  }

  /** A person's competencies as last levelled, with what that round expects of each level; null when none are, or the role may not read them. */
  private async levelled(id: string, role: RoleKey): Promise<Levelled | null> {
    const gap = await this.perf.skillGap(id, role).catch((e: unknown) => {
      if (e instanceof DomainError) return null
      throw e
    })
    if (!gap?.source) return null
    // a form is numbered after its round and its person: PR2569-2-p05
    const round = await this.repo.one(gap.source.form.slice(0, -id.length - 1))
    return { round: gap.source.round, rows: gap.skills.map((x) => ({ name: x.name, level: x.level, target: x.target })), expected: (round?.data as RoundState | undefined)?.expected ?? {} }
  }

  /** Who the role looks after, the chart and the system's work, as the pure builders take them. */
  private async context(system: string, role: RoleKey): Promise<Ctx> {
    const sys = (SYSTEMS as Record<string, (typeof SYSTEMS)[keyof typeof SYSTEMS]>)[system]
    if (!sys) throw notFound("แผงข้อมูลของระบบนี้")
    const [list, posts, rows, results, related] = await Promise.all([this.profile.list(), this.org.positions(), this.repo.all(system), RESULTS.has(system) ? this.repo.results() : undefined, RELATED[system] ? this.repo.all(RELATED[system]) : Promise.resolve([])])
    const people = new Map(list.filter((p) => inService(p.status)).map((p) => [p.id, p]))
    const postOf = new Map(posts.filter((p) => p.occupant).map((p) => [p.occupant!.id, p]))
    // a piece of work with whom it is about, someone with no post included, and what it waits for
    const told = (r: WorkRow): Work => {
      const p = list.find((x) => x.id === r.personId)
      const post = p && postOf.get(p.id)
      const about = sys.kinds.find((k) => k.key === r.kind)?.about
      const subject = about && (r.data as WorkState).values[about.key]
      return { ...lite(r), waits: waitingOf(r, role, p?.name), ...(subject ? { about: subject } : {}), ...(p ? { who: { id: p.id, name: p.name, photo: p.avatarUrl, title: post ? `${postTitle(post.title, post.level)} · ${post.unitName}` : p.status } } : {}) }
    }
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
    const division = homeDivision(posts, EMP_PERSON) ?? self.unitId
    const mine = role === "div" ? staff.filter((p) => p.unitId.startsWith(division)) : staff
    const inScope = (unitId: string) => role !== "div" || unitId.startsWith(division)
    const chart: Post[] = posts
      .filter((p) => inScope(p.unitId))
      .map((p) => ({ no: p.no, title: p.title, fullTitle: p.fullTitle, level: p.level, unitId: p.unitId, unit: p.unitName, holder: p.occupant?.id ?? null, vacancy: p.occupant ? null : p.vacancy, blockKind: p.blockKind, caseNo: p.caseNo, note: p.occupant ? null : postBlock(p) }))
    const scopeName = role === "div" ? (posts.find((p) => p.unitId === division)?.unitName ?? self.unit) : OFFICE
    return {
      role,
      now: bangkokNow(),
      self,
      scope: mine,
      scopeName,
      posts: chart,
      // work an earlier draft of the flow left behind is read by nothing (`fits`)
      work: rows.filter(fits).map(told),
      kindName: Object.fromEntries(sys.kinds.map((k) => [k.key, k.name])),
      related: related.filter(fits).map(lite),
      results,
      ...(system === "relocate" ? { targets: targets(posts.find((p) => p.occupant?.id === self.id), posts) } : {}),
      ...(role === "emp" && self.id !== EMP_PERSON ? { gone: { id: EMP_PERSON, status: list.find((p) => p.id === EMP_PERSON)?.status ?? GONE.left } } : {}),
    }
  }
}
