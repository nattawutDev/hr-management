import { Injectable } from "@nestjs/common"
import { type CaseDetailDto, type CaseSummaryDto, type FlowInfoDto, type PositionDto, type RoleKey, type StartFormDto, type StepViewDto, type TaskDto, holdLabel, laneName, postBlock } from "@mofhr/contracts"
import { addDays, today } from "../../shared/dates"
import { DomainError, notFound } from "../../shared/http/domain-error"
import type { Tx } from "../../shared/prisma/prisma.service"
import { OrgService } from "../org"
import { ProfileService, STATUS } from "../profile"
import { EXAM_STAGES, FLOW, STAGES, stageOf } from "./flow/flow"
import { dateProblem, dueOf } from "./flow/deadlines"
import { backOf, findingOf, valueProblem } from "./flow/findings"
import { best, judge, searchLists } from "./flow/lists"
import { marksOf, ranking, rulesOf, sheetOf } from "./flow/marks"
import { rightsOf } from "./flow/rights"
import { type CaseState, type Effect, autoStep, calledAt, channelOf, choiceBlocked, choicesOf, complete, current, examPassed, newCase, partsOf, settle, skipToList } from "./flow/machine"

/** The stages of a case, in the words of the channel it runs through. */
const stagesFor = (k: CaseState): { name: string; note: string }[] => (channelOf(k) === "exam" ? EXAM_STAGES : STAGES)
import { type TaskContext, askedWith, cleanFields, endNote, fieldsOf, fill, guideOf, labelled, longDate, nextText, noticePreview, reasonOwed, samplesOf, taskOf } from "./flow/task-view"
import { GUIDES } from "./flow/task-guide"
import { ExamService } from "./channels/exam.service"
import { OpeningRepository } from "./channels/opening.repository"
import { SpecialService } from "./channels/special.service"
import { RecruitmentRepository, type Snapshot, snapshot } from "./recruitment.repository"

/** Roles that may open a case from a vacant post: the unit that has the vacancy (A01) and HR (A02). */
const MAY_START: RoleKey[] = ["div", "hr"]
/** Roles whose list holds only the cases with a step of theirs, done or waiting. */
const OWN_CASES: RoleKey[] = ["owner", "cand"]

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

  /** Every case; for the agency that owns a list and for the applicant, only those that came to them (22 Dec 2026). */
  async list(role?: RoleKey): Promise<CaseSummaryDto[]> {
    const [all, positions] = await Promise.all([this.repo.loadAll(), this.org.positions()])
    const came = (k: CaseState) => k.tokens.some((t) => FLOW.byId.get(t)!.lk === role) || k.log.some((e) => e.by === role)
    const cases = role && OWN_CASES.includes(role) ? all.filter(came) : all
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
        if (!last || !post(k)) return []
        const title = fill(guideOf(FLOW.byId.get(last.box)!).title, contextOf(k, post(k)!))
        return [{ no: k.no, title: post(k)!.fullTitle, at: last.at, text: title + (last.choice ? ` → ${wayTitle(last.box, last.choice)}` : "") }]
      }),
    }
  }

  async tasks(role: RoleKey): Promise<TaskDto[]> {
    const [cases, positions] = await Promise.all([this.repo.loadAll(), this.org.positions()])
    return cases.flatMap((k) =>
      k.tokens.map((t) => {
        const s = FLOW.byId.get(t)!
        const position = positions.find((p) => p.no === k.positionNo)!
        return {
          kind: "recruit" as const, caseNo: k.no, title: fill(guideOf(s).title, contextOf(k, position)), href: `/recruitment/${k.no}`, screen: `งานสรรหา ${k.no}`,
          positionTitle: position.fullTitle, step: { id: s.id, text: s.text, lane: s.lk, laneName: laneName(s.lk) }, mine: s.lk === role,
          // the step's time limit rides with the task, so the list and the bell can say what is late (the SA's box B34)
          due: dueOf(k, t, today()),
        }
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
    const ctx = contextOf(k, position)
    const lists = judge(k, ctx.today)
    const first = best(lists)
    // the marks by each criterion, once the applicants of channel (ก) have them (the exam has its own two parts)
    const marks = channelOf(k) === "list" && k.cands.some((c) => c.score !== null) ? marksOf(k) : null
    // a line of the history names who was being called then, not who is now
    const called = calledAt(k)
    return {
      ...summary(k, position),
      stages: stagesFor(k).map((s, i) => ({ ...s, state: now.includes(i) ? "now" : i <= reached ? "done" : "todo" })),
      active: k.tokens.map((t) => stepView(k, t, role, ctx)),
      lists: lists.map(({ list, points, usable, why, refused, index }) => ({ agency: list.agency, title: list.title, remain: list.remain, expires: list.expires, points, usable, why, refused, best: index === first?.index })),
      listIdx: k.listIdx,
      listsSearched: k.log.some((e) => e.box === "A07"),
      // a case of the competitive exam shows each applicant's two parts beside their sum
      candidates: channelOf(k) === "exam" ? k.cands.map((c) => ({ ...c, b: partsOf(c, k)?.b ?? null, c: partsOf(c, k)?.c ?? null })) : k.cands.map((c) => ({ ...c, marks: c.score === null ? null : (marks?.get(c.no) ?? null) })),
      rules: marks ? rulesOf(k) : null,
      currentRank: current(k)?.rank ?? null,
      appointee: k.personId ? (people.get(k.personId) ?? null) : null,
      log: k.log.map((e, i) => {
        const s = FLOW.byId.get(e.box)!
        const then = called[i]
        return { box: e.box, text: s.text, title: fill(guideOf(s).title, { ...ctx, candidate: then?.name ?? ctx.chosen ?? ctx.candidate, rank: then?.rank ? String(then.rank) : "–" }), by: e.by, byName: laneName(e.by), at: e.at, choice: e.choice, said: e.choice === null ? null : wayTitle(e.box, e.choice), data: labelled(s, e.data) }
      }).reverse(),
    }
  }

  /**
   * What the unit sees before a case exists: the vacant post, and what reporting its vacancy asks for (box A01). The
   * same refusals as opening a case are told here, so the screen can say why a post cannot be started on.
   */
  async startForm(positionNo: string, role: RoleKey): Promise<StartFormDto> {
    const pos = await this.org.position(positionNo)
    const blocked = pos.occupant ? "ตำแหน่งนี้มีผู้ครองแล้ว" : pos.caseNo ? `ตำแหน่งนี้มี${holdLabel(pos.caseNo)} เปิดอยู่แล้ว` : postBlock(pos) ? `ตำแหน่งนี้ยังสรรหาไม่ได้: ${postBlock(pos)}` : null
    const s = FLOW.byId.get("A01")!
    const c = contextOf(newCase("", positionNo, today(), []), pos)
    const g = guideOf(s)
    return { position: pos, title: fill(g.title, c), todo: g.todo.map((t) => fill(t, c)), fields: fieldsOf(s, c), blocked, canStart: MAY_START.includes(role), papers: noticePreview(c) }
  }

  /** Open a case for a vacant post. A01 ("the unit has a vacancy") is recorded as done, with what the unit reported. */
  async start(positionNo: string, role: RoleKey, at = today(), fields?: Record<string, string>, channel?: "list"): Promise<{ no: string }> {
    if (!MAY_START.includes(role)) throw new DomainError("role_mismatch", 403, "เริ่มงานสรรหาได้เฉพาะ กอง / สำนัก และ สบค.")
    return this.repo.transaction((tx) => this.open(positionNo, at, tx, fields, role, channel))
  }

  private async open(positionNo: string, at: string, tx: Tx, fields?: Record<string, string>, by?: RoleKey, channel?: "list"): Promise<{ no: string }> {
    const pos = await this.org.position(positionNo, tx)
    if (pos.occupant) throw new DomainError("position_filled", 409, "ตำแหน่งนี้มีผู้ครองแล้ว")
    if (pos.caseNo) throw new DomainError("case_exists", 409, `ตำแหน่งนี้มี${holdLabel(pos.caseNo)} เปิดอยู่แล้ว`)
    const blocked = postBlock(pos)
    if (blocked) throw new DomainError("post_blocked", 409, `ตำแหน่งนี้ยังสรรหาไม่ได้: ${blocked}`)
    const no = `R${String(await this.repo.nextNumber("recruit_case", tx)).padStart(3, "0")}`
    const k = newCase(no, positionNo, at, searchLists(pos.fullTitle, today()))
    settle(FLOW, k, at)
    // the vacancy as the unit reported it stays with the first line of the case's history
    const first = k.log.find((e) => e.box === "A01")
    // a case of channel (ก) begins at stage 3 (the SA team, 22 Dec 2569): what the unit would have reported is the
    // form's sample, so the papers of the steps after it still read as the real ones
    const reported = fields ?? (channel === "list" ? samplesOf(FLOW.byId.get("A01")!, contextOf(k, pos)) : undefined)
    if (first && reported) {
      first.data = cleanFields(FLOW.byId.get("A01")!, contextOf(k, pos), reported)
      // reported by a person, so it reads as their work in the history, not as a box the system passed
      if (first.data && by) first.by = by
    }
    // [mock] the system passes stages 1 and 2 with their usual answers (there is a budget; the executive chooses (ก)),
    // each with its form's sample values, so the presenter can tell what they do and the case opens at stage 3
    if (channel === "list") skipToList(FLOW, k, at, (box) => samplesOf(FLOW.byId.get(box)!, contextOf(k, pos)))
    await this.repo.create(k, tx)
    await this.org.attachCase(positionNo, no, tx)
    return { no }
  }

  /** Complete one waiting box. Only the lane that owns the box may do it; the system lane is open to all in the demo. */
  async complete(no: string, box: string, choice: number | null, role: RoleKey, fields?: Record<string, string>): Promise<void> {
    // Read and check before opening the transaction; the conditional write in save() catches a race.
    const k = await this.mustLoad(no)
    const s = FLOW.byId.get(box)
    if (!s || !k.tokens.includes(box)) throw new DomainError("step_not_waiting", 409, "ขั้นตอนนี้ไม่ได้รออยู่ หรือมีผู้ดำเนินการไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง")
    if (s.lk !== "sys" && s.lk !== role) throw new DomainError("role_mismatch", 403, `ขั้นตอนนี้เป็นงานของ ${laneName(s.lk)}`)
    if (choicesOf(FLOW, box)) {
      if (choice === null) throw new DomainError("choice_required", 400, "เลือก 1 ทางก่อน แล้วกดอีกครั้ง")
      const blocked = choiceBlocked(FLOW, k, box, choice, today())
      if (blocked) throw new DomainError("choice_blocked", 409, blocked)
    }
    const before = snapshot(k)
    // what the person typed into the step's form is kept with the step, in the case's log
    const ctx = fields ? contextOf(k, await this.org.position(k.positionNo)) : null
    const data = fields ? cleanFields(s, ctx!, fields) : null
    if (ctx) {
      // the list chosen, the criteria and the marks: given and wrong, they are refused; left out, the samples stand
      const bad = valueProblem(k, box, fields!, today())
      if (bad) throw new DomainError(bad.code, 422, bad.title)
      // a person may answer other than the system proposes, and says why; a call with no form at all is not asked
      const owed = choice === null ? null : reasonOwed(s, ctx, choice, findingOf(FLOW, k, box, today())?.propose ?? null, data)
      if (owed) throw new DomainError("reason_required", 422, owed)
    }
    // the limits the box states for the dates on its form (at least 5 days before, open for 3 working days, …)
    const wrong = dateProblem(box, data)
    if (wrong) throw new DomainError("date_rule", 422, wrong)
    const effects = complete(FLOW, k, box, choice, today(), data)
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
      } else if (e.type === "block") {
        await this.org.setBlock(k.positionNo, e.note, tx)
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

  /** Demo data: three cases already under way, so the system opens mid-story. */
  async seed(tx: Tx): Promise<void> {
    const t = today()
    // the first one has announced its list (ten days ago) and not yet sent the announcement to the list's owner: the
    // five working days of box B07 ran out one to four working days ago, whatever the weekday, so the demo opens with
    // one task past its limit (the SA's box B34; `deadlines.spec.ts` holds the arithmetic)
    const a = await this.open("104", addDays(t, -22), tx)
    await this.run(a.no, (k) => k.tokens.includes("B07"), 300, addDays(t, -21), true, tx)
    const b = await this.open("412", addDays(t, -9), tx)
    await this.run(b.no, (k) => k.tokens.includes("A09"), 300, addDays(t, -8), true, tx)
    // a third one past the appointment order: its three branches wait, and the appointee's e-record has begun (M1A box 02)
    const c = await this.open("232", addDays(t, -24), tx)
    await this.run(c.no, (k) => !!k.personId, 300, addDays(t, -23), true, tx)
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
    no: k.no, position, status: k.status, openedAt: k.openedAt, tokens: k.tokens, channel: channelOf(k),
    stageName: k.tokens.length ? stagesFor(k)[stageOf(k.tokens[0]!)]!.name : "ปิดแล้ว",
    waitingFor: waiting,
    nextTask: k.tokens.length ? fill(guideOf(FLOW.byId.get(k.tokens[0]!)!).title, contextOf(k, position)) : null,
    outcome: k.outcome && k.status === "closed" ? { box: k.outcome, text: FLOW.byId.get(k.outcome)!.text, note: endNote(k) } : null,
    candidateCount: k.cands.length,
    stageAt: k.tokens.length ? stageOf(k.tokens[0]!) + 1 : STAGES.length,
    stageCount: STAGES.length,
  }
}

/** The words a task's sentences are filled in with, from the case as it stands. */
function contextOf(k: CaseState, position: PositionDto): TaskContext {
  const cur = current(k)
  const exam = channelOf(k) === "exam"
  // what the unit recorded when it reported the vacancy: the papers the office receives are made from it
  const sent = k.log.find((e) => e.box === "A01")?.data ?? null
  const notice = sent?.cause && sent.memoNo && /^\d{4}-\d{2}-\d{2}$/.test(sent.memoDate ?? "") ? { cause: sent.cause, memoNo: sent.memoNo, memoDate: longDate(sent.memoDate!) } : null
  const lately = (box: string) => [...k.log].reverse().find((e) => e.box === box)?.data ?? null
  const list = k.listIdx === null ? undefined : k.lists[k.listIdx]
  const day = today()
  return {
    why: notice?.cause ?? lately("A02")?.cause ?? null, budget: lately("A03")?.budget ?? null, blockNote: position.blockNote, back: backOf(k),
    expires: list ? longDate(list.expires) : null,
    ranked: k.tokens.includes("B06") ? ranking(k.cands).map((c) => ({ name: c.name, score: c.score ?? 0 })) : null,
    lost: k.tokens.includes("B10") ? rightsOf(k, 1, day).cause : k.tokens.includes("B16") ? rightsOf(k, 2, day).cause : null,
    notice, cause: notice ? (["ลาออก", "ขอโอน"].includes(notice.cause) ? notice.cause : "อื่น ๆ") : "ลาออก", memofile: sent?.memo ?? `หนังสือแจ้งตำแหน่งว่าง-${position.no}.pdf`,
    caseNo: k.no, position: position.fullTitle, no: position.no, unit: position.unitName, agency: list?.agency ?? "ส่วนราชการเจ้าของบัญชี",
    candidate: cur?.name ?? (exam ? "ผู้สอบแข่งขันได้" : "ผู้ได้รับการคัดเลือก"), rank: cur?.rank ? String(cur.rank) : "–", count: String(k.cands.length || (exam ? 12 : 15)), person: k.personId ?? "", today: day,
    passed: exam ? String(k.cands.filter((c) => examPassed(c, k)).length) : "–", chosen: exam ? "ผู้สอบแข่งขันได้" : "ผู้ได้รับการคัดเลือก",
  }
}

function stepView(k: CaseState, box: string, role: RoleKey, ctx: TaskContext): StepViewDto {
  const s = FLOW.byId.get(box)!
  const options = choicesOf(FLOW, box)
  const system = s.lk === "sys"
  const finding = findingOf(FLOW, k, box, ctx.today)
  const g = guideOf(s)
  // box B11 hands the call to the next rank, so what follows it names that person, not the one who lost their right
  const next = box === "B11" ? k.cands.find((c) => c.rank === (k.ptr ?? 0) + 2) : undefined
  const after = next ? { ...ctx, candidate: next.name, rank: String(next.rank) } : ctx
  return {
    id: s.id, spk: s.spk, text: s.text, source: s.tag, lane: s.lk, laneName: laneName(s.lk), pending: s.pend,
    condition: s.t1?.cond ?? null, rule: s.t1?.rule ?? null, issues: s.issues,
    side: s.side.flatMap((l) => {
      const o = FLOW.byId.get(l.to)
      return o ? [{ id: o.id, text: o.text, lane: o.lk, laneName: laneName(o.lk) }] : []
    }),
    canAct: system || s.lk === role, system,
    choices: options ? options.map((c) => {
      const way = g.ways?.[c.index]
      const shut = choiceBlocked(FLOW, k, box, c.index, ctx.today)
      return {
        index: c.index, label: channelLabel(box, c.label) + (c.note ? ` · ${c.note}` : ""), title: wayTitle(box, c.label), note: way?.note ?? null,
        // a channel this case does not follow says which menu it is under, rather than only that it is shut
        blocked: shut && !c.inScope ? (way?.leads ?? shut) : shut,
        next: way?.leads ?? nextText(FLOW, box, c.index, after),
        // what the system proposes with no condition behind it (nobody passed, so nobody is checked) has no cause to give
        fields: finding?.propose === c.index && !finding.lines.length ? [] : askedWith(s, ctx, c.index, finding?.propose ?? null),
      }
    }) : null,
    fork: options ? 0 : s.main.length,
    task: taskOf(FLOW, s, ctx, !!options),
    due: dueOf(k, box, ctx.today),
    facts: g.facts?.(ctx) ?? [], finding,
    lists: box === "A09" ? "pick" : box === "A08" || box === "A15" ? "read" : null,
    rules: box === "A22" ? rulesOf(k) : null,
    sheet: box === "B05" ? { ...rulesOf(k), method: [...k.log].reverse().find((e) => e.box === "A22")?.data?.method ?? null, rows: sheetOf(k) } : null,
  }
}

/** At A06 the SA's branch labels are just "(ก)", "(ข)"…; show the channel's full name instead. */
function channelLabel(box: string, label: string): string {
  if (box !== "A06") return label
  return FLOW.channels.find((c) => c.name.startsWith(label))?.name ?? label
}
/** A way out in this system's words: the guide's, else the channel's name, else the SA's label. */
function wayTitle(box: string, label: string): string {
  const at = (choicesOf(FLOW, box) ?? []).findIndex((c) => c.label === label)
  return GUIDES[box]?.ways?.[at]?.title ?? channelLabel(box, label)
}
