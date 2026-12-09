import { Injectable } from "@nestjs/common"
import { type CaseDetailDto, type CaseSummaryDto, type FlowInfoDto, type PositionDto, type RoleKey, type StepViewDto, type TaskDto, holdLabel, laneName } from "@mofhr/contracts"
import { addDays, today } from "../../shared/dates"
import { DomainError, notFound } from "../../shared/http/domain-error"
import type { Tx } from "../../shared/prisma/prisma.service"
import { OrgService } from "../org"
import { ProfileService, STATUS } from "../profile"
import { FLOW, STAGES, stageOf } from "./flow/flow"
import { type CaseState, type Effect, autoStep, choiceBlocked, choicesOf, complete, current, newCase, settle } from "./flow/machine"
import { ExamService } from "./channels/exam.service"
import { OpeningRepository } from "./channels/opening.repository"
import { SpecialService } from "./channels/special.service"
import { RecruitmentRepository, type Snapshot, snapshot } from "./recruitment.repository"

/** Roles that may open a case from a vacant post: the unit that has the vacancy (A01) and HR (A02). */
const MAY_START: RoleKey[] = ["div", "hr"]

@Injectable()
export class RecruitmentService {
  constructor(
    private readonly repo: RecruitmentRepository,
    private readonly org: OrgService,
    private readonly profile: ProfileService,
    private readonly openings: OpeningRepository,
    private readonly exams: ExamService,
    private readonly special: SpecialService,
  ) {}

  flowInfo(): FlowInfoDto {
    return { source: FLOW.source, boxes: FLOW.steps.length, channels: FLOW.channels.map((c) => ({ ...c, inScope: c.name.startsWith("(ก)") })) }
  }

  async list(): Promise<CaseSummaryDto[]> {
    const [cases, positions] = await Promise.all([this.repo.loadAll(), this.org.positions()])
    return cases.map((k) => summary(k, positions.find((p) => p.no === k.positionNo)!))
  }

  /** For the hub: every case, and the last thing someone did on each. */
  async overview(positions: PositionDto[]): Promise<{ cases: CaseSummaryDto[]; events: { no: string; title: string; at: string; text: string }[] }> {
    const cases = await this.repo.loadAll()
    const post = (k: CaseState) => positions.find((p) => p.no === k.positionNo)
    return {
      cases: cases.flatMap((k) => (post(k) ? [summary(k, post(k)!)] : [])),
      events: cases.flatMap((k) => {
        const last = [...k.log].reverse().find((e) => e.by !== "auto")
        return last && post(k) ? [{ no: k.no, title: post(k)!.fullTitle, at: last.at, text: FLOW.byId.get(last.box)!.text + (last.choice ? ` → ${last.choice}` : "") }] : []
      }),
    }
  }

  async tasks(role: RoleKey): Promise<TaskDto[]> {
    const [cases, positions] = await Promise.all([this.repo.loadAll(), this.org.positions()])
    return cases.flatMap((k) =>
      k.tokens.map((t) => {
        const s = FLOW.byId.get(t)!
        return { caseNo: k.no, positionTitle: positions.find((p) => p.no === k.positionNo)!.fullTitle, step: { id: s.id, text: s.text, lane: s.lk, laneName: laneName(s.lk) }, mine: s.lk === role }
      }),
    )
  }

  async detail(no: string, role: RoleKey): Promise<CaseDetailDto> {
    const [k, positions] = await Promise.all([this.repo.load(no), this.org.positions()])
    if (!k) throw notFound("งานสรรหา")
    const position = positions.find((p) => p.no === k.positionNo)!
    // the appointee holds the post, so the positions read already carries the name and status
    const holder = position.occupant?.id === k.personId ? position.occupant : null
    const people = k.personId && !holder ? await this.profile.summaries([k.personId]) : new Map(holder ? [[holder.id, holder]] : [])
    const reached = k.log.reduce((m, e) => Math.max(m, stageOf(e.box)), 0)
    const now = k.tokens.map(stageOf)
    return {
      ...summary(k, position),
      stages: STAGES.map((s, i) => ({ ...s, state: now.includes(i) ? "now" : i <= reached ? "done" : "todo" })),
      active: k.tokens.map((t) => stepView(k, t, role)),
      lists: k.lists,
      listIdx: k.listIdx,
      listsSearched: k.log.some((e) => e.box === "A07"),
      candidates: k.cands,
      currentRank: current(k)?.rank ?? null,
      appointee: k.personId ? (people.get(k.personId) ?? null) : null,
      log: [...k.log].reverse().map((e) => ({ box: e.box, text: FLOW.byId.get(e.box)!.text, by: e.by, byName: laneName(e.by), at: e.at, choice: e.choice })),
    }
  }

  /** Open a case for a vacant post. A01 ("the unit has a vacancy") is recorded as done. */
  async start(positionNo: string, role: RoleKey, at = today()): Promise<{ no: string }> {
    if (!MAY_START.includes(role)) throw new DomainError("role_mismatch", 403, "เริ่มงานสรรหาได้เฉพาะ กอง / สำนัก และ สบค.")
    return this.repo.transaction((tx) => this.open(positionNo, at, tx))
  }

  private async open(positionNo: string, at: string, tx: Tx): Promise<{ no: string }> {
    const pos = await this.org.position(positionNo, tx)
    if (pos.occupant) throw new DomainError("position_filled", 409, "ตำแหน่งนี้มีผู้ครองแล้ว")
    if (pos.caseNo) throw new DomainError("case_exists", 409, `ตำแหน่งนี้มี${holdLabel(pos.caseNo)} เปิดอยู่แล้ว`)
    const no = `R${String(await this.repo.nextNumber("recruit_case", tx)).padStart(3, "0")}`
    // [mock] Lists found in the OCSC system: invented agencies and figures.
    const k = newCase(no, positionNo, at, [
      { agency: "กรม ก (สมมติ)", title: pos.fullTitle, remain: 42, expires: addDays(today(), 300) },
      { agency: "กรม ข (สมมติ)", title: pos.fullTitle, remain: 18, expires: addDays(today(), 140) },
    ])
    settle(FLOW, k, at)
    await this.repo.create(k, tx)
    await this.org.attachCase(positionNo, no, tx)
    return { no }
  }

  /** Complete one waiting box. Only the lane that owns the box may do it; the system lane is open to all in the demo. */
  async complete(no: string, box: string, choice: number | null, role: RoleKey): Promise<void> {
    // Read and check before opening the transaction; the conditional write in save() catches a race.
    const k = await this.mustLoad(no)
    const s = FLOW.byId.get(box)
    if (!s || !k.tokens.includes(box)) throw new DomainError("step_not_waiting", 409, `ขั้นตอน ${box} ไม่ได้รออยู่ในงานสรรหานี้`)
    if (s.lk !== "sys" && s.lk !== role) throw new DomainError("role_mismatch", 403, `ขั้นตอน ${box} เป็นงานของ ${laneName(s.lk)}`)
    if (choicesOf(FLOW, box)) {
      if (choice === null) throw new DomainError("choice_required", 400, `ขั้นตอน ${box} ต้องเลือกทางใดทางหนึ่ง`)
      const blocked = choiceBlocked(FLOW, k, box, choice)
      if (blocked) throw new DomainError("choice_blocked", 409, blocked)
    }
    const before = snapshot(k)
    const effects = complete(FLOW, k, box, choice, today())
    // an appointment order names the post; read it before the transaction opens
    const title = effects.some((e) => e.type === "appoint") ? (await this.org.position(k.positionNo)).fullTitle : undefined
    await this.repo.transaction(async (tx) => {
      await this.apply(k, effects, tx, title)
      await this.finish(k, before, tx)
    })
  }

  /** [mock] Presenter's shortcut: move the case along the first allowed choice, without the role check. */
  async auto(no: string, until: "one" | "appoint" | "end", at = today(), spreadDays = false): Promise<void> {
    await this.repo.transaction((tx) => this.run(no, (k) => (until === "appoint" ? k.tokens.includes("B21") : false), until === "one" ? 1 : 300, at, spreadDays, tx))
  }

  private async run(no: string, stop: (k: CaseState) => boolean, max: number, at: string, spreadDays: boolean, tx: Tx): Promise<void> {
    const k = await this.mustLoad(no, tx)
    const before = snapshot(k)
    for (let i = 0; i < max && k.tokens.length && !stop(k); i += 1) {
      const done = autoStep(FLOW, k, spreadDays ? addDays(at, Math.floor(i / 2)) : at)
      if (!done) break
      await this.apply(k, done.effects, tx)
    }
    await this.finish(k, before, tx)
  }

  /** Carry out what the completed boxes asked of the org and profile modules. */
  private async apply(k: CaseState, effects: Effect[], tx: Tx, postTitle?: string): Promise<void> {
    for (const e of effects) {
      if (e.type === "appoint") {
        const title = postTitle ?? (await this.org.position(k.positionNo, tx)).fullTitle
        const id = `n${k.no}`
        await this.profile.createFromAppointment({ id, name: e.name, at: e.at, caseNo: k.no, orderText: `บรรจุและแต่งตั้ง ตำแหน่ง${title} ที่ สป.กค. จากการคัดเลือกจากบัญชี (งานสรรหา ${k.no})` }, tx)
        await this.org.setOccupant(k.positionNo, id, tx)
        k.personId = id
      } else if (k.personId) {
        await this.profile.changeStatus(k.personId, e.status === "active" ? STATUS.active : STATUS.left, { at: e.at, type: e.ledgerType, text: e.ledgerText }, tx)
        if (e.vacate) await this.org.setOccupant(k.positionNo, null, tx)
      }
    }
  }

  private async finish(k: CaseState, before: Snapshot, tx: Tx): Promise<void> {
    if (!(await this.repo.save(k, before, tx))) throw new DomainError("case_moved", 409, "งานสรรหานี้ถูกดำเนินการไปแล้วโดยผู้อื่น โหลดหน้าใหม่แล้วลองอีกครั้ง")
    if (k.status === "closed") await this.org.detachCase(k.positionNo, tx)
  }

  private async mustLoad(no: string, tx?: Tx): Promise<CaseState> {
    const k = await this.repo.load(no, tx)
    if (!k) throw notFound("งานสรรหา")
    return k
  }

  /** Demo data: two cases already under way, so the system opens mid-story. */
  async seed(tx: Tx): Promise<void> {
    const t = today()
    const a = await this.open("104", addDays(t, -41), tx)
    await this.run(a.no, (k) => k.tokens.includes("B05"), 300, addDays(t, -40), true, tx)
    const b = await this.open("412", addDays(t, -9), tx)
    await this.run(b.no, (k) => k.tokens.includes("A09"), 300, addDays(t, -8), true, tx)
    // channels (ข) and (ค): one exam taking applications, one selection of an expert, this year's scholars
    await this.exams.seed(tx)
    await this.special.seed(tx)
  }
  async clear(tx: Tx): Promise<void> {
    await this.openings.clear(tx)
    await this.repo.clear(tx)
  }
}

function summary(k: CaseState, position: PositionDto): CaseSummaryDto {
  const waiting = [...new Set(k.tokens.map((t) => laneName(FLOW.byId.get(t)!.lk)))]
  return {
    no: k.no, position, status: k.status, openedAt: k.openedAt, tokens: k.tokens,
    stageName: k.tokens.length ? STAGES[stageOf(k.tokens[0]!)]!.name : "ปิดแล้ว",
    waitingFor: waiting,
    outcome: k.outcome && k.status === "closed" ? { box: k.outcome, text: FLOW.byId.get(k.outcome)!.text } : null,
    candidateCount: k.cands.length,
    stageAt: k.tokens.length ? stageOf(k.tokens[0]!) + 1 : STAGES.length,
    stageCount: STAGES.length,
  }
}

function stepView(k: CaseState, box: string, role: RoleKey): StepViewDto {
  const s = FLOW.byId.get(box)!
  const options = choicesOf(FLOW, box)
  const system = s.lk === "sys"
  return {
    id: s.id, spk: s.spk, text: s.text, source: s.tag, lane: s.lk, laneName: laneName(s.lk), pending: s.pend,
    condition: s.t1?.cond ?? null, rule: s.t1?.rule ?? null, issues: s.issues,
    side: s.side.flatMap((l) => {
      const o = FLOW.byId.get(l.to)
      return o ? [{ id: o.id, text: o.text, lane: o.lk, laneName: laneName(o.lk) }] : []
    }),
    canAct: system || s.lk === role, system,
    choices: options ? options.map((c) => ({ index: c.index, label: channelLabel(box, c.label) + (c.note ? ` · ${c.note}` : ""), blocked: choiceBlocked(FLOW, k, box, c.index) })) : null,
    fork: options ? 0 : s.main.length,
  }
}

/** At A06 the SA's branch labels are just "(ก)", "(ข)"…; show the channel's full name instead. */
function channelLabel(box: string, label: string): string {
  if (box !== "A06") return label
  return FLOW.channels.find((c) => c.name.startsWith(label))?.name ?? label
}
