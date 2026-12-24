import { Injectable } from "@nestjs/common"
import {
  type NewPerfRoundInput, PERF_COMP_KINDS, PERF_LEVEL_NAMES, PERF_POST_LEVELS, type PerfActInput, type PerfCompetenciesInput, type PerfFormDto, type PerfFormSummaryDto, type PerfKpiDetailDto, type PerfKpisInput, type PerfLogDto,
  type PerfRoundActInput, type PerfRoundDto, type PerfRoundSummaryDto, type PerfStepDto, type PlanPickDto, ROLES, type RoleKey, type SkillGapDto, type TaskDto, inService, laneName,
} from "@mofhr/contracts"
import { DomainError, notFound } from "../../../shared/http/domain-error"
import { toDate, today } from "../../../shared/dates"
import type { Tx } from "../../../shared/prisma/prisma.service"
import { OrgService } from "../../org"
import { ProfileService } from "../../profile"
import FLOWS from "../work-flows.json"
import { levelAfter } from "../boards/board.data"
import { WorkRepository, type WorkRow } from "../work.repository"
import {
  type FormState, LOG_TITLE, PerfError, ROUND_STEPS, type RoundState, type RoundStep, SITTINGS, STAGE_NAMES, type Step, actForm, bestOf, checkCompetencies, checkCriteria, checkKpis,
  criteriaOf, formStage, gapOf, inputOf, newForm, openEnd, roundDates, roundStage, roundSteps, waiting,
} from "./perf.machine"
import { type BoardForm, COLUMNS, board, columnOf, kpiDetail } from "./perf.board"
import { coursesFor } from "./courses"
import { planOptions } from "../develop/develop"
import { DEFAULT_SCALE, SEED_UNITS, defaultCriteria, formNo, newRound, roundNo, seedRounds } from "./perf.seed"

const SYSTEM = "perf"
type Flows = Record<string, { flows: { steps: { id: string; text: string; lane: string }[] }[] }>
/** The SA's boxes of Work Flow KPI, Competency and OM01, as built from its files (rule 4: never retyped). */
const BOX = new Map((FLOWS as unknown as Flows)[SYSTEM]!.flows.flatMap((f) => f.steps.map((s) => [s.id, s] as const)))
const boxText = (id: string) => BOX.get(id)?.text ?? ""
const boxesOf = (ids: string[]) => Object.fromEntries(ids.filter((id) => BOX.has(id)).map((id) => [id, boxText(id)]))
const persona = (r: RoleKey) => ROLES.find((x) => x.key === r)?.persona ?? laneName(r)
const names = Object.fromEntries(ROLES.map((r) => [r.key, r.persona])) as Record<RoleKey, string>
/** Newest first: seconds since 2026. */
const sortKey = () => Math.floor(Date.now() / 1000) - 1_767_225_600
const roundTitle = (r: Pick<RoundState, "fiscalYear" | "round">) => `รอบที่ ${r.round}/${r.fiscalYear}`
/** [mock] The person the role "ข้าราชการ (เจ้าของประวัติ)" stands for (the work engine's `EMP_PERSON`). */
const EMP_PERSON = "p05"
/** The kind of the core competencies, A08's "Soft". */
const DEFAULT_KIND: string = PERF_COMP_KINDS[0]
/** Levels of post a form can be made for: those the competencies have an expected level for. */
const DEFAULT_LEVELS = new Set<string>(PERF_POST_LEVELS)

interface Staff {
  id: string
  name: string
  title: string
  level: string
  unitId: string
  unit: string
  photo: string | null
}

@Injectable()
export class PerfService {
  constructor(
    private readonly repo: WorkRepository,
    private readonly profile: ProfileService,
    private readonly org: OrgService,
  ) {}

  /**
   * The civil servants in service with their posts, and the units in the chart's order with how many hold a post in each.
   * `named` has whoever has left as well, with that for a post: their form stays in its round.
   */
  private async staff(tx?: Tx): Promise<{ people: Map<string, Staff>; named: Map<string, Staff>; units: { id: string; name: string; people: number }[] }> {
    const [list, posts] = await Promise.all([this.profile.list(tx), this.org.positions(tx)])
    const inOffice = new Map(list.filter((p) => inService(p.status)).map((p) => [p.id, p]))
    const people = new Map<string, Staff>()
    const units = new Map<string, { id: string; name: string; people: number }>()
    for (const p of posts) {
      const u = units.get(p.unitId) ?? { id: p.unitId, name: p.unitName, people: 0 }
      units.set(p.unitId, u)
      const who = p.occupant ? inOffice.get(p.occupant.id) : undefined
      if (!who) continue
      u.people++
      people.set(who.id, { id: who.id, name: who.name, title: p.fullTitle, level: p.level, unitId: p.unitId, unit: p.unitName, photo: who.avatarUrl })
    }
    const gone = list.flatMap((p): [string, Staff][] => (people.has(p.id) ? [] : [[p.id, { id: p.id, name: p.name, title: inService(p.status) ? "ไม่ได้ครองตำแหน่ง" : p.status, level: "", unitId: "", unit: "", photo: p.avatarUrl }]]))
    return { people, named: new Map([...people, ...gone]), units: [...units.values()] }
  }

  /** Whether any round is kept: a database seeded before the evaluation had its own pages gets the demo rounds on start. */
  async seeded(): Promise<boolean> {
    return (await this.rows()).rounds.length > 0
  }
  private async rows(tx?: Tx): Promise<{ rounds: WorkRow[]; forms: WorkRow[] }> {
    const all = await this.repo.all(SYSTEM, tx)
    return { rounds: all.filter((r) => r.kind === "round"), forms: all.filter((r) => r.kind === "form") }
  }
  private async roundRow(no: string): Promise<{ row: WorkRow; r: RoundState; forms: { row: WorkRow; f: FormState }[] }> {
    const { rounds, forms } = await this.rows()
    const row = rounds.find((x) => x.no === no)
    if (!row) throw notFound("รอบการประเมินนี้")
    return { row, r: row.data as RoundState, forms: forms.filter((x) => (x.data as FormState).round === no).map((x) => ({ row: x, f: x.data as FormState })) }
  }

  private stepDto(key: string, boxes: string[], role: RoleKey, def: { who: RoleKey; title: string; purpose: string }, acts = true): PerfStepDto {
    return { key, boxes, title: def.title, purpose: def.purpose, lane: def.who, laneName: BOX.get(boxes[0]!)?.lane ?? laneName(def.who), mine: def.who === role && acts }
  }
  /**
   * [mock] Whose forms the demo's roles act on: "ข้าราชการ" is p05, so only p05's form; the evaluator of the demo directs
   * p05's unit, so only that unit's forms when p05 has one in the round (the other units' evaluators are not in the demo);
   * every other role acts on every form. The steps of the rest show who they wait for, and are not listed as tasks.
   */
  private actsOn(role: RoleKey, personId: string | null, f: FormState, demoUnit: string | null): boolean {
    if (role === "emp") return personId === EMP_PERSON
    if (role === "div") return !demoUnit || f.unit === demoUnit
    return true
  }
  private demoUnit(forms: { personId: string | null; f: FormState }[]): string | null {
    return forms.find((x) => x.personId === EMP_PERSON)?.f.unit ?? null
  }
  private formWaiting(f: FormState, role: RoleKey, acts = true): PerfStepDto[] {
    return waiting(f).map((w) => this.stepDto(w.step, w.boxes, role, SITTINGS[w.step], acts))
  }
  private roundWaiting(r: RoundState, forms: FormState[], role: RoleKey): PerfStepDto[] {
    return roundSteps(r, forms).map((s) => this.stepDto(s, ROUND_STEPS[s].boxes, role, ROUND_STEPS[s]))
  }
  private logDto(l: RoundState["log"]): PerfLogDto[] {
    return l.map((e) => ({ box: e.box, title: LOG_TITLE[e.box] ?? boxText(e.box), by: e.byName, at: e.at, note: e.note }))
  }
  private formSummary(row: WorkRow, f: FormState, people: Map<string, Staff>, role: RoleKey, acts = true): PerfFormSummaryDto {
    const p = row.personId ? people.get(row.personId) : undefined
    const reported = f.rows.flatMap((x) => (x.pct === null ? [] : [x.pct]))
    const stages = ["จัดทำข้อตกลง", "ระหว่างรอบ", "ประเมินสิ้นรอบ", "แจ้งผลและรับทราบ", "รอความเห็นชอบ", "ผ่านความเห็นชอบแล้ว"]
    return {
      no: row.no,
      person: { id: row.personId ?? "", name: p?.name ?? row.title, title: p?.title ?? "", unit: p?.unit ?? "", photo: p?.photo ?? null },
      waiting: this.formWaiting(f, role, acts),
      stage: f.waitEnd && !f.active.length ? "รอสิ้นรอบ" : stages[formStage(f)]!,
      status: f.status,
      column: COLUMNS[columnOf(f)]!.key,
      pct: reported.length ? Math.round(reported.reduce((a, x) => a + x, 0) / reported.length) : null,
      total: f.total,
      level: f.level,
    }
  }
  private summary(row: WorkRow, r: RoundState, forms: FormState[], role: RoleKey): PerfRoundSummaryDto {
    const stage = roundStage(r, forms)
    return { no: row.no, title: roundTitle(r), from: r.from, to: r.to, stage, stageName: STAGE_NAMES[stage], forms: forms.length, formsDone: forms.filter((f) => f.status === "done").length, waiting: this.roundWaiting(r, forms, role) }
  }

  // ── reading ──────────────────────────────────────────────────────────────────────────────────────────────────

  async rounds(role: RoleKey): Promise<{ rounds: PerfRoundSummaryDto[]; canCreate: boolean; mine: PerfFormSummaryDto[] }> {
    const [{ rounds, forms }, { named: people }] = await Promise.all([this.rows(), this.staff()])
    const formsOf = (no: string) => forms.filter((x) => (x.data as FormState).round === no)
    const list = rounds.map((row) => this.summary(row, row.data as RoundState, formsOf(row.no).map((x) => x.data as FormState), role)).sort((a, b) => b.from.localeCompare(a.from))
    // the civil servant's own forms, newest round first
    const mine = role === "emp" ? forms.filter((x) => x.personId === EMP_PERSON).map((x) => this.formSummary(x, x.data as FormState, people, role)).sort((a, b) => b.no.localeCompare(a.no)) : []
    return { rounds: list, canCreate: role === "hr", mine }
  }

  private boardForms(forms: { row: WorkRow; f: FormState }[], people: Map<string, Staff>, unitNames: Map<string, string>): BoardForm[] {
    return forms.map(({ row, f }) => {
      const p = row.personId ? people.get(row.personId) : undefined
      return { no: row.no, personId: row.personId ?? "", f, name: p?.name ?? row.title, title: p?.title ?? "", photo: p?.photo ?? null, unitName: unitNames.get(f.unit) ?? p?.unit ?? "" }
    })
  }

  async round(no: string, role: RoleKey, unit?: string): Promise<PerfRoundDto> {
    const [{ row, r, forms }, { named: people, units }] = await Promise.all([this.roundRow(no), this.staff()])
    const fs = forms.map((x) => x.f)
    const demo = this.demoUnit(forms.map((x) => ({ personId: x.row.personId, f: x.f })))
    const acts = (x: { row: WorkRow; f: FormState }) => this.actsOn(role, x.row.personId, x.f, demo)
    const unitNames = new Map(units.map((u) => [u.id, u.name]))
    const bf = this.boardForms(forms, people, unitNames)
    const chosen = unit && r.units.includes(unit) ? unit : null
    const list = forms.map((x) => this.formSummary(x.row, x.f, people, role, acts(x))).sort((a, b) => Number(b.waiting.some((w) => w.mine)) - Number(a.waiting.some((w) => w.mine)) || a.person.name.localeCompare(b.person.name, "th"))
    const through = fs.length > 0 && fs.every((f) => f.status === "done")
    const results = through
      ? {
          byUnit: [...new Set(list.map((x) => x.person.unit))].map((unit) => {
            const of = list.filter((x) => x.person.unit === unit)
            return { unit, count: of.length, avg: Math.round((of.reduce((a, x) => a + (x.total ?? 0), 0) / of.length) * 100) / 100, levels: Object.fromEntries(PERF_LEVEL_NAMES.map((l) => [l, of.filter((x) => x.level === l).length])) }
          }),
          best: bestOf(list).map((x) => ({ name: x.person.name, unit: x.person.unit, level: x.level!, total: x.total! })),
        }
      : null
    const unitOf = new Map(units.map((u) => [u.id, u]))
    return {
      ...this.summary(row, r, fs, role),
      fiscalYear: r.fiscalYear,
      round: r.round,
      criteria: r.criteria,
      kpis: r.kpis,
      competencies: r.competencies,
      scale: r.scale,
      expected: r.expected,
      // the units of the round first, then every other, so the page can offer them
      units: [...r.units.map((id) => unitOf.get(id)).filter((u) => !!u).map((u) => ({ ...u, inRound: true })), ...units.filter((u) => !r.units.includes(u.id)).map((u) => ({ ...u, inRound: false }))],
      setup: { criteria: !!r.done.criteria, kpis: !!r.done.kpis, competencies: !!r.done.competencies, forms: !!r.done.forms },
      closingOpen: r.closingOpen,
      formsList: list,
      results,
      log: this.logDto(r.log),
      boxes: boxesOf(["KPI-01", "KPI-02", "CMP-01", "CMP-02", "OM01-02", "OM01-03", "OM01-04", "OM01-07", "KPI-03", "CMP-03", "KPI-09", "KPI-17", "KPI-18", "KPI-19", "CMP-10", "KPI-20"]),
      board: board(r, bf, unitNames, chosen, today(), (x) => waiting(x.f).some((w) => SITTINGS[w.step].who === role) && this.actsOn(role, x.personId, x.f, demo)),
    }
  }

  /** One indicator of a round, unit by unit and person by person. */
  async kpi(no: string, id: string): Promise<PerfKpiDetailDto> {
    const [{ row, r, forms }, { named: people, units }] = await Promise.all([this.roundRow(no), this.staff()])
    const unitNames = new Map(units.map((u) => [u.id, u.name]))
    const d = kpiDetail(r, this.boardForms(forms, people, unitNames), unitNames, id, today())
    if (!d) throw notFound("ตัวชี้วัดนี้")
    return { round: { no: row.no, title: roundTitle(r), from: r.from, to: r.to }, ...d }
  }

  /**
   * A person's skill gap for the IDP (M4A A07–A09): the evaluator's levels (S3) on their newest form with every
   * competency assessed, against the level expected of their post; the courses of each gap ([mock] `courses.ts`). The
   * civil servant opens their own only, as A01 lets them; a partner from outside opens none.
   */
  async skillGap(personId: string, role: RoleKey): Promise<SkillGapDto> {
    if (role === "emp" ? personId !== EMP_PERSON : !["hr", "div", "head", "board"].includes(role)) throw new DomainError("forbidden", 403, "ดูช่องว่างสมรรถนะได้เฉพาะของตนเอง หรือผู้บังคับบัญชาและ สบค.")
    const { p, latest, r, plan } = await this.levelsOf(personId)
    if (!p) throw notFound("บุคลากรนี้")
    const groupOf = (kind: string): SkillGapDto["skills"][number]["group"] => (/บริหาร|ผู้นำ/.test(kind) ? "Leadership" : kind === DEFAULT_KIND ? "Soft" : "Hard")
    const skills = (latest?.f.comps ?? []).map((c) => ({ id: c.id, name: c.name, kind: c.kind, group: groupOf(c.kind), target: c.expected, level: c.level!, self: c.self, gap: gapOf(c) ?? 0 }))
    return {
      person: { id: p.id, name: p.name, title: p.title, unit: p.unit, photo: p.photo },
      source: latest ? { form: latest.row.no, round: r ? roundTitle(r) : latest.f.round } : null,
      scale: r?.scale ?? DEFAULT_SCALE,
      skills,
      courses: skills
        .filter((x) => x.gap > 0)
        .toSorted((a, b) => b.gap - a.gap)
        .flatMap((x) => coursesFor(x.name)),
      plan,
    }
  }

  /** What a person's development plan is chosen from, for the step of the IDP that fills it (`develop/`). */
  async planFor(personId: string): Promise<PlanPickDto> {
    return (await this.levelsOf(personId)).plan
  }

  /**
   * A person's newest form with every competency levelled, its round, and what a plan is chosen from: that form's levels,
   * or, for a person without one, the newest round's library with the level it asks of their post.
   */
  private async levelsOf(personId: string): Promise<{ p?: Staff; latest?: { row: WorkRow; f: FormState }; r?: RoundState; plan: PlanPickDto }> {
    const [{ people }, { rounds, forms }] = await Promise.all([this.staff(), this.rows()])
    const p = people.get(personId)
    const latest = forms
      .filter((x) => x.personId === personId)
      .map((x) => ({ row: x, f: x.data as FormState }))
      .filter((x) => x.f.comps.length && x.f.comps.every((c) => c.level !== null && c.level > 0))
      .toSorted((a, b) => b.f.round.localeCompare(a.f.round))[0]
    const r = latest ? (rounds.find((x) => x.no === latest.f.round)?.data as RoundState | undefined) : undefined
    const newest = rounds.map((x) => x.data as RoundState).filter((x) => x.done.competencies).toSorted((a, b) => b.from.localeCompare(a.from))[0]
    const skills = latest
      ? latest.f.comps.map((c) => ({ name: c.name, behavior: c.behavior, level: c.level, target: c.expected }))
      : (newest?.competencies ?? []).map((c) => ({ name: c.name, behavior: c.behavior, level: null, target: (p && newest?.expected[p.level]) || 0 }))
    const round = latest ? (r ? roundTitle(r) : latest.f.round) : null
    const next = p && levelAfter(p.level)
    const expected = next ? r?.expected[next] : undefined
    return { p, latest, r, plan: planOptions({ round, scale: (r ?? newest)?.scale ?? DEFAULT_SCALE, skills, ...(next && expected ? { ahead: { level: next, expected } } : {}) }, today()) }
  }

  /** What a new round starts from: the next round after the newest, with its dates and the sample criteria. */
  async newRoundDefaults(): Promise<{ fiscalYear: number; round: 1 | 2; from: string; to: string; criteria: PerfRoundDto["criteria"] }> {
    const { rounds } = await this.rows()
    const last = rounds.map((x) => x.data as RoundState).sort((a, b) => b.from.localeCompare(a.from))[0]
    const fiscalYear = last ? (last.round === 2 ? last.fiscalYear + 1 : last.fiscalYear) : Number(today().slice(0, 4)) + 543 + (Number(today().slice(5, 7)) >= 10 ? 1 : 0)
    const round: 1 | 2 = last ? (last.round === 2 ? 1 : 2) : Number(today().slice(5, 7)) >= 10 || Number(today().slice(5, 7)) <= 3 ? 1 : 2
    const { from, to } = roundDates(fiscalYear, round)
    return { fiscalYear, round, from, to, criteria: last?.criteria ? { ...defaultCriteria(from, to), kpiShare: last.criteria.kpiShare, levels: last.criteria.levels } : defaultCriteria(from, to) }
  }

  async form(no: string, role: RoleKey): Promise<PerfFormDto> {
    const [all, { named: people }] = await Promise.all([this.repo.one(no), this.staff()])
    if (!all || all.system !== SYSTEM || all.kind !== "form") throw notFound("ใบประเมินนี้")
    const f = all.data as FormState
    const roundRow = await this.repo.one(f.round)
    if (!roundRow) throw notFound("รอบการประเมินนี้")
    const r = roundRow.data as RoundState
    const p = all.personId ? people.get(all.personId) : undefined
    const { forms } = await this.roundRow(f.round)
    const acts = this.actsOn(role, all.personId, f, this.demoUnit(forms.map((x) => ({ personId: x.row.personId, f: x.f }))))
    return {
      no: all.no,
      round: { no: f.round, title: roundTitle(r), from: r.from, to: r.to, closingOpen: r.closingOpen, criteria: r.criteria, scale: r.scale },
      person: { id: all.personId ?? "", name: p?.name ?? all.title, title: p?.title ?? "", level: f.postLevel, unit: p?.unit ?? "", photo: p?.photo ?? null },
      status: f.status,
      stage: formStage(f),
      waiting: this.formWaiting(f, role, acts),
      choices: r.kpis.filter((k) => !k.unit || k.unit === f.unit),
      assigned: f.assigned,
      rows: f.rows,
      comps: f.comps.map((c) => ({ ...c, gap: gapOf(c) })),
      idp: f.idp,
      kpiPct: f.kpiPct,
      cmpPct: f.cmpPct,
      total: f.total,
      level: f.level,
      ack: f.ack,
      confirmNote: f.confirmNote,
      returned: f.returned,
      waitEnd: f.waitEnd,
      log: this.logDto(f.log),
      boxes: boxesOf([...Object.values(SITTINGS).flatMap((s): string[] => s.boxes), "KPI-03", "CMP-03", "KPI-06", "KPI-09", "KPI-12", "CMP-09"]),
    }
  }

  /** The import of Work Flow OM01, read before it is confirmed: the people of the round's units and what their forms will expect. */
  async importPreview(no: string): Promise<{ people: { id: string; name: string; title: string; level: string; unit: string; expected: number | null; problem: string }[] }> {
    const [{ r }, { people }] = await Promise.all([this.roundRow(no), this.staff()])
    const of = [...people.values()].filter((p) => r.units.includes(p.unitId))
    return {
      people: of.map((p) => {
        const expected = r.expected[p.level] ?? null
        return { id: p.id, name: p.name, title: p.title, level: p.level, unit: p.unit, expected, problem: expected ? "" : `ยังไม่มีระดับที่คาดหวังของระดับ${p.level}` }
      }),
    }
  }

  async tasks(role: RoleKey): Promise<TaskDto[]> {
    const [{ rounds, forms }, list] = await Promise.all([this.rows(), this.profile.list()])
    const name = new Map(list.map((p) => [p.id, p.name]))
    const out: TaskDto[] = []
    for (const row of rounds) {
      const r = row.data as RoundState
      const fs = forms.filter((x) => (x.data as FormState).round === row.no)
      const demo = this.demoUnit(fs.map((x) => ({ personId: x.personId, f: x.data as FormState })))
      for (const w of this.roundWaiting(r, fs.map((x) => x.data as FormState), role))
        out.push({ kind: "work", caseNo: row.no, title: w.title, href: `/perf/${row.no}${w.key === "kpis" ? "/kpis" : w.key === "competencies" ? "/competencies" : w.key === "forms" ? "/forms" : ""}`, screen: `ประเมินการปฏิบัติราชการ ${roundTitle(r)}`, positionTitle: roundTitle(r), step: { id: w.boxes[0]!, text: boxText(w.boxes[0]!), lane: w.lane, laneName: w.laneName }, mine: w.mine })
      for (const x of fs.filter((y) => this.actsOn(role, y.personId, y.data as FormState, demo)))
        for (const w of this.formWaiting(x.data as FormState, role))
          out.push({ kind: "work", caseNo: x.no, title: w.title, href: `/perf/${row.no}/${x.personId}`, screen: `ใบประเมิน ${roundTitle(r)}`, positionTitle: name.get(x.personId ?? "") ?? x.title, step: { id: w.boxes[0]!, text: boxText(w.boxes[0]!), lane: w.lane, laneName: w.laneName }, mine: w.mine })
    }
    return out
  }

  // ── the set-up of a round, by ส่วนบริหารงานบุคคล ─────────────────────────────────────────────────────────────

  private hrOnly(role: RoleKey) {
    if (role !== "hr") throw new DomainError("not_your_turn", 403, "ส่วนบริหารงานบุคคลเป็นผู้ตั้งค่ารอบการประเมิน")
  }
  private unlocked(r: RoundState) {
    if (r.done.forms) throw new DomainError("round_locked", 409, "สร้างใบประเมินแล้ว แก้ไขการตั้งค่ารอบนี้ไม่ได้")
  }
  private async save(row: WorkRow, r: RoundState, tx?: Tx) {
    const ok = await this.repo.move(row.no, r.v, { status: "open", data: { ...r, v: r.v + 1 }, updatedAt: toDate(today()) }, tx)
    if (!ok) throw new DomainError("moved_meanwhile", 409, "มีผู้แก้ไขรอบนี้ไปแล้ว กรุณาเปิดหน้าใหม่")
  }
  private run<T>(f: () => T): T {
    try {
      return f()
    } catch (e) {
      if (e instanceof PerfError) throw new DomainError(e.code, e.status, e.message)
      throw e
    }
  }

  /** KPI-01: a round, its criteria announced. The libraries start from the round before it. */
  async createRound(input: NewPerfRoundInput, role: RoleKey): Promise<{ no: string }> {
    this.hrOnly(role)
    const round = input.round as 1 | 2
    const no = roundNo(input.fiscalYear, round)
    if (await this.repo.one(no)) throw new DomainError("round_exists", 409, `มี${roundTitle({ fiscalYear: input.fiscalYear, round })}อยู่แล้ว`)
    const { from, to } = roundDates(input.fiscalYear, round)
    const d = defaultCriteria(from, to)
    const criteria = criteriaOf({ ...input, agreeFrom: input.agreeFrom ?? d.agreeFrom, agreeTo: input.agreeTo ?? d.agreeTo, evalFrom: input.evalFrom ?? d.evalFrom, evalTo: input.evalTo ?? d.evalTo })
    this.run(() => checkCriteria(criteria))
    const { rounds } = await this.rows()
    const base = rounds.map((x) => x.data as RoundState).sort((a, b) => b.from.localeCompare(a.from))[0] ?? null
    const r = newRound(input.fiscalYear, round, criteria, base, persona(role), today())
    await this.repo.create({ no, system: SYSTEM, kind: "round", title: roundTitle(r), personId: null, status: "open", data: r, createdAt: toDate(today()), updatedAt: toDate(today()), sort: sortKey() })
    return { no }
  }

  /** KPI-01 again, before the forms are made. */
  async saveCriteria(no: string, input: NewPerfRoundInput, role: RoleKey): Promise<void> {
    this.hrOnly(role)
    const { row, r } = await this.roundRow(no)
    this.unlocked(r)
    const c = r.criteria
    const criteria = criteriaOf({ ...input, agreeFrom: input.agreeFrom ?? c.agreeFrom, agreeTo: input.agreeTo ?? c.agreeTo, evalFrom: input.evalFrom ?? c.evalFrom, evalTo: input.evalTo ?? c.evalTo })
    this.run(() => checkCriteria(criteria))
    r.criteria = criteria
    r.log.push({ box: "KPI-01", by: role, byName: persona(role), at: today(), note: "แก้ไขหลักเกณฑ์" })
    await this.save(row, r)
  }

  /** KPI-02: the library of indicators and the units it is passed down to. */
  async saveKpis(no: string, input: PerfKpisInput, role: RoleKey): Promise<void> {
    this.hrOnly(role)
    const { row, r } = await this.roundRow(no)
    this.unlocked(r)
    // an indicator without a period is worked in the whole round
    const kpis = input.kpis.filter((k) => k.name.trim()).map((k, i) => ({ id: `k${i + 1}`, group: k.group.trim(), name: k.name.trim(), target: k.target.trim(), criteria: k.criteria.trim(), weight: k.weight, unit: k.unit || null, from: k.from ?? r.from, to: k.to ?? r.to }))
    this.run(() => checkKpis(kpis, input.units))
    r.kpis = kpis
    r.units = input.units
    r.done.kpis = today()
    r.log.push({ box: "KPI-02", by: role, byName: persona(role), at: today(), note: `${kpis.length} ตัวชี้วัด · ${input.units.length} หน่วยงาน` })
    await this.save(row, r)
  }

  /** CMP-01 and CMP-02: the scale, the competencies and the level each level of post is expected to show. */
  async saveCompetencies(no: string, input: PerfCompetenciesInput, role: RoleKey): Promise<void> {
    this.hrOnly(role)
    const { row, r } = await this.roundRow(no)
    this.unlocked(r)
    const competencies = input.competencies.filter((c) => c.name.trim()).map((c, i) => ({ id: `c${i + 1}`, kind: c.kind, name: c.name.trim(), behavior: c.behavior.trim() }))
    const scale = input.scale.map((s) => s.trim())
    this.run(() => checkCompetencies(competencies, scale, input.expected))
    r.competencies = competencies
    r.scale = scale
    r.expected = input.expected
    r.done.competencies = today()
    r.log.push({ box: "CMP-01", by: role, byName: persona(role), at: today(), note: "" }, { box: "CMP-02", by: role, byName: persona(role), at: today(), note: `${competencies.length} สมรรถนะ` })
    await this.save(row, r)
  }

  /** OM01-02 to OM01-07, then KPI-03 and CMP-03: the people of the round's units are imported and each gets a form. */
  async generate(no: string, role: RoleKey): Promise<{ forms: number }> {
    this.hrOnly(role)
    const { row, r } = await this.roundRow(no)
    this.unlocked(r)
    if (!r.done.kpis || !r.done.competencies) throw new DomainError("setup_first", 422, "ตั้งค่าตัวชี้วัดและสมรรถนะให้ครบก่อนสร้างใบประเมิน")
    const { people } = await this.importPreview(no)
    if (!people.length) throw new DomainError("nobody", 422, "หน่วยงานที่เลือกยังไม่มีข้าราชการ")
    // OM01-04-D: "พบ → OM01-05 แสดงรายการข้อผิดพลาด"; the forms are made only once nothing is wrong
    const wrong = people.filter((p) => p.problem)
    if (wrong.length) throw new DomainError("import_errors", 422, `พบข้อผิดพลาด ${wrong.length} รายการ: ${wrong[0]!.problem}`)
    const at = today()
    const staff = (await this.staff()).people
    const rows = people.map((p, i) => {
      const f = newForm(no, r, { unit: staff.get(p.id)!.unitId, postLevel: p.level }, at)
      return { no: formNo(no, p.id), system: SYSTEM, kind: "form", title: `ใบประเมิน ${roundTitle(r)} · ${p.name}`, personId: p.id, status: "open", data: f, createdAt: toDate(at), updatedAt: toDate(at), sort: sortKey() - i }
    })
    await this.repo.createMany(rows)
    r.done.forms = at
    r.log.push(
      { box: "OM01-02", by: role, byName: persona(role), at, note: `${people.length} คน` },
      { box: "OM01-04", by: "sys", byName: "ระบบ", at, note: "" },
      { box: "OM01-07", by: role, byName: persona(role), at, note: "" },
      { box: "KPI-03", by: "sys", byName: "ระบบ", at, note: `${people.length} ใบ` },
      { box: "CMP-03", by: "sys", byName: "ระบบ", at, note: "" },
    )
    await this.save(row, r)
    return { forms: rows.length }
  }

  // ── the steps of a round after its set-up, and of a form ───────────────────────────────────────────────────

  async roundAct(no: string, input: PerfRoundActInput, role: RoleKey): Promise<void> {
    const { row, r, forms } = await this.roundRow(no)
    const at = today()
    const fs = forms.map((x) => x.f)
    if (input.step === "close") {
      // KPI-09 is the system's: it opens the forms on the day set at KPI-01. [mock] สบค. may open them sooner for the demo
      this.hrOnly(role)
      if (roundStage(r, fs) !== "running" || r.closingOpen) throw new DomainError("not_waiting", 422, "เปิดแบบประเมินสิ้นรอบไม่ได้ในขั้นนี้")
      r.closingOpen = true
      r.log.push({ box: "KPI-09", by: "sys", byName: "ระบบ", at, note: "" })
      await this.save(row, r)
      for (const x of forms) {
        const next = openEnd(x.f, true, at)
        if (next !== x.f) await this.repo.move(x.row.no, x.f.v, { status: next.status, data: { ...next, v: x.f.v + 1 }, updatedAt: toDate(at) })
      }
      return
    }
    if (input.step === "confirmAll") {
      // KPI-16 for a whole unit at once: every form waiting on it whose person did not ask for a review
      if (role !== "head") throw new DomainError("not_your_turn", 403, "ขั้นนี้ไม่ใช่ของบทบาทนี้")
      const ready = forms.filter((x) => x.f.active.includes("KPI-16") && !x.f.ack?.review)
      if (!ready.length) throw new DomainError("not_waiting", 422, "ไม่มีใบประเมินที่รอความเห็นชอบโดยไม่มีคำขอทบทวน")
      for (const x of ready) {
        const next = this.run(() => actForm(x.f, r, "confirm", role, persona(role), at, inputOf({ note: input.note })))
        await this.repo.move(x.row.no, x.f.v, { status: next.status, data: { ...next, v: x.f.v + 1 }, updatedAt: toDate(at) })
      }
      return
    }
    const want: RoundStep = input.step
    if (!roundSteps(r, fs).includes(want)) {
      // KPI R6: the Permanent Secretary sees the results only after the committee has screened them
      if (want === "approve" && !r.screened) throw new DomainError("screen_first", 422, "ผลการประเมินยังไม่ผ่านคณะกรรมการกลั่นกรอง จึงเสนอปลัดกระทรวงไม่ได้")
      throw new DomainError("not_waiting", 422, "ขั้นนี้ไม่ได้รอดำเนินการอยู่")
    }
    const def = ROUND_STEPS[want]
    if (def.who !== role) throw new DomainError("not_your_turn", 403, "ขั้นนี้ไม่ใช่ของบทบาทนี้")
    const note = input.note.trim()
    if (want === "screen") r.screened = at
    if (want === "approve") r.approved = at
    if (want === "file") r.filed = at
    if (want === "announce") {
      const { people } = await this.staff()
      r.announced = bestOf(fs).map((f) => people.get(forms.find((x) => x.f === f)!.row.personId ?? "")?.name ?? "")
    }
    for (const b of def.boxes) r.log.push({ box: b, by: role, byName: persona(role), at, note: b === def.boxes[0] ? note : "" })
    await this.save(row, r)
  }

  async formAct(no: string, input: PerfActInput, role: RoleKey): Promise<void> {
    const row = await this.repo.one(no)
    if (!row || row.system !== SYSTEM || row.kind !== "form") throw notFound("ใบประเมินนี้")
    const f = row.data as FormState
    const roundRow = await this.repo.one(f.round)
    if (!roundRow) throw notFound("รอบการประเมินนี้")
    const r = roundRow.data as RoundState
    const step = input.step as Step
    const next = this.run(() => actForm(f, r, step, role, persona(role), today(), inputOf(input), r.kpis.filter((k) => !k.unit || k.unit === f.unit)))
    const ok = await this.repo.move(no, f.v, { status: next.status, data: { ...next, v: f.v + 1 }, updatedAt: toDate(today()) })
    if (!ok) throw new DomainError("moved_meanwhile", 409, "มีผู้ดำเนินการใบประเมินนี้ไปแล้ว กรุณาเปิดหน้าใหม่")
  }

  /** [mock] The demo's two rounds (see `seedRounds`), written at once. Runs inside the reset's transaction. */
  async seed(tx: Tx): Promise<void> {
    const { people } = await this.staff(tx)
    const self = people.get(EMP_PERSON) ?? [...people.values()][0]
    if (!self) return
    const units = [self.unitId, ...SEED_UNITS.filter((u) => u !== self.unitId)]
    const of = [...people.values()].filter((p) => units.includes(p.unitId) && DEFAULT_LEVELS.has(p.level)).map((p) => ({ id: p.id, unit: p.unitId, postLevel: p.level }))
    const rows: Parameters<WorkRepository["createMany"]>[0] = []
    const at = today()
    for (const { no, round, forms } of seedRounds(of, self.unitId, names, self.id)) {
      rows.push({ no, system: SYSTEM, kind: "round", title: roundTitle(round), personId: null, status: "open", data: round, createdAt: toDate(at), updatedAt: toDate(at), sort: sortKey() + rows.length })
      for (const x of forms) rows.push({ no: x.no, system: SYSTEM, kind: "form", title: `ใบประเมิน ${roundTitle(round)} · ${people.get(x.personId)?.name ?? ""}`, personId: x.personId, status: x.form.status, data: x.form, createdAt: toDate(at), updatedAt: toDate(at), sort: sortKey() + rows.length })
    }
    await this.repo.createMany(rows, tx)
  }
}
