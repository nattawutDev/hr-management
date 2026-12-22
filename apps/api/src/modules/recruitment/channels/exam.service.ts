import { Injectable } from "@nestjs/common"
import {
  type ExamAction, type ExamDetailDto, type ExamDraftDto, type ExamFields, type ExamFormDto, type ExamInput, type ExamListDto, type ExamStatus, type ExamSummaryDto, type PersonRef,
  type PositionDto, type RoleKey, examProblems, holdLabel, postBlock,
} from "@mofhr/contracts"
import { addDays, iso, toDate, today } from "../../../shared/dates"
import { DomainError, notFound } from "../../../shared/http/domain-error"
import type { Tx } from "../../../shared/prisma/prisma.service"
import { OrgService } from "../../org"
import { ProfileService } from "../../profile"
import { RecruitmentRepository } from "../recruitment.repository"
import { type ExamData, examAct, examNext, examParts, examStatus, examView, thirdFigure } from "./exam"
import { lineExam } from "./exam.mock"
import { OpeningRepository, type OpeningRow } from "./opening.repository"

/** Only the office's personnel division opens exams and moves them on. */
export const MAY_MANAGE: RoleKey[] = ["hr"]

interface Draft {
  input: ExamFields
  savedAt: string
}

/**
 * (ข) Competitive exam, on the SANHA guide's screens 02, 02b and 02c. Not in the SA's flow, which names the channel
 * at A06 and stops there. An exam holds its vacant post from publication until the result or a cancellation.
 */
@Injectable()
export class ExamService {
  constructor(
    private readonly repo: OpeningRepository,
    private readonly numbers: RecruitmentRepository,
    private readonly org: OrgService,
    private readonly profile: ProfileService,
  ) {}

  async list(role: RoleKey): Promise<ExamListDto> {
    const [rows, positions] = await Promise.all([this.repo.list(["exam"]), this.org.positions()])
    const day = today()
    return {
      exams: rows.filter((r) => r.status !== "draft").flatMap((r) => summaryOf(r, positions, day) ?? []).map((e) => (role === "cand" ? { ...e, appointee: null } : e)),
      drafts: MAY_MANAGE.includes(role) ? rows.filter((r) => r.status === "draft").map((r) => draftOf(r, positions)) : [],
      canManage: MAY_MANAGE.includes(role), mock: true,
    }
  }

  /** Every exam that was published, for the hub and the activity feed. */
  async summaries(positions: PositionDto[]): Promise<{ exams: ExamSummaryDto[]; events: { no: string; title: string; at: string; text: string }[] }> {
    const rows = await this.repo.list(["exam"])
    const day = today()
    const published = rows.filter((r) => r.status !== "draft")
    return {
      exams: published.flatMap((r) => summaryOf(r, positions, day) ?? []),
      events: published.flatMap((r) => (r.data as unknown as ExamData).events.map((e) => ({ no: r.no, title: positions.find((p) => p.no === r.positionNo)?.fullTitle ?? "", at: e.at, text: e.text }))),
    }
  }

  /** What the form needs: every vacant post with why it can or cannot be opened, and the draft being edited. */
  async form(draftNo: string | null, role: RoleKey): Promise<ExamFormDto> {
    const [positions, draft] = await Promise.all([this.org.positions(), draftNo ? this.repo.find(draftNo) : null])
    return {
      posts: positions.filter((p) => !p.occupant).map((p) => {
        const line = lineExam(p.title)
        return { position: p, blocked: p.caseNo ? `มี${holdLabel(p.caseNo)} เปิดอยู่ หนึ่งตำแหน่งดำเนินการได้ทีละช่องทาง` : postBlock(p), degrees: line.options, salary: "ตามอัตราแรกบรรจุที่ ก.พ. กำหนด", quals: line.quals }
      }),
      draft: draft && draft.kind === "exam" && draft.status === "draft" && MAY_MANAGE.includes(role) ? draftOf(draft, positions) : null,
      today: today(), canManage: MAY_MANAGE.includes(role),
    }
  }

  async detail(no: string, role: RoleKey): Promise<ExamDetailDto> {
    const [row, positions] = await Promise.all([this.mustFind(no), this.org.positions()])
    if (row.status === "draft") throw notFound("ตำแหน่งสอบ")
    const position = positions.find((p) => p.no === row.positionNo)
    if (!position) throw notFound("ตำแหน่งของการสอบนี้")
    const day = today()
    const d = row.data as unknown as ExamData
    const status = row.status as ExamStatus
    const v = examView(row.no, position.title, status, row.stage, d, day)
    const canManage = MAY_MANAGE.includes(role)
    const own = role === "cand"
    // [mock] the applicant's own application: the first who has the general exam (ภาค ก). Nobody else's goes out to them.
    const mine = v.list.find((a) => a.partA) ?? v.list[0]
    const summary = summaryOf(row, positions, day)!
    return {
      ...summary,
      appointee: own ? null : summary.appointee,
      parts: examParts(d), own, list: own ? (mine ? [{ ...mine, fit: 0, fitWhy: [], ...(status === "done" ? {} : { rank: null, total: null }) }] : []) : v.list, counts: v.counts,
      next: canManage ? examNext(position.fullTitle, status, row.stage, d, v, day) : [],
      canManage, events: own ? [] : [...d.events].reverse(), mock: true,
    }
  }

  /** Save the form: as a draft (anything may be missing), or published (every rule must hold; the post is held). */
  async save(input: ExamInput, role: RoleKey): Promise<{ no: string; status: ExamStatus }> {
    this.mayManage(role)
    const day = today()
    const { draftNo, publish, ...fields } = input
    if (!publish) {
      const draft: Draft = { input: fields, savedAt: day }
      if (draftNo) {
        if (!(await this.repo.move(draftNo, { status: "draft", stage: 0 }, { data: draft, positionNo: fields.positionNo || null }))) throw new DomainError("exam_state", 409, "ร่างนี้เผยแพร่หรือลบไปแล้ว")
        return { no: draftNo, status: "draft" }
      }
      return this.repo.transaction(async (tx) => {
        const no = await this.nextNo(tx)
        await this.repo.create({ no, kind: "exam", positionNo: fields.positionNo || null, status: "draft", stage: 0, data: draft, createdAt: toDate(day), sort: -Math.floor(Date.now() / 1000) }, tx)
        return { no, status: "draft" as const }
      })
    }
    const problems = Object.values(examProblems(fields, day))
    if (problems.length) throw new DomainError("exam_incomplete", 422, `ยังเผยแพร่ไม่ได้: ${problems.join(" · ")}`)
    return this.repo.transaction(async (tx) => {
      const pos = await this.org.position(fields.positionNo, tx)
      if (pos.occupant) throw new DomainError("position_filled", 409, "ตำแหน่งนี้มีผู้ครองแล้ว")
      if (pos.caseNo) throw new DomainError("post_blocked", 409, `ตำแหน่งนี้มี${holdLabel(pos.caseNo)} เปิดอยู่ หนึ่งตำแหน่งดำเนินการได้ทีละช่องทาง`)
      const closed = postBlock(pos)
      if (closed) throw new DomainError("post_blocked", 409, `ตำแหน่งนี้ยังสรรหาไม่ได้: ${closed}`)
      const data: ExamData = {
        degree: fields.degree.trim(), quals: fields.quals.trim(), seats: 1,
        schedule: { applyFrom: fields.applyFrom, applyTo: fields.applyTo, eligibleAt: fields.eligibleAt || null, writtenAt: fields.writtenAt, interviewAt: fields.interviewAt || null, resultAt: fields.resultAt },
        fullB: fields.fullB, fullC: fields.fullC, checked: 0, closedAt: null,
        events: [{ at: day, text: `เผยแพร่ประกาศรับสมัครสอบแข่งขัน ตำแหน่ง${pos.fullTitle} 1 อัตรา` }],
      }
      let no = draftNo ?? null
      if (no) {
        if (!(await this.repo.move(no, { status: "draft", stage: 0 }, { status: "open", data, positionNo: pos.no }, tx))) throw new DomainError("exam_state", 409, "ร่างนี้เผยแพร่หรือลบไปแล้ว")
      } else {
        no = await this.nextNo(tx)
        await this.repo.create({ no, kind: "exam", positionNo: pos.no, status: "open", stage: 0, data, createdAt: toDate(day), sort: -Math.floor(Date.now() / 1000) }, tx)
      }
      await this.org.attachCase(pos.no, no, tx)
      return { no, status: "open" as const }
    })
  }

  /** Move an exam on by one action. Appointing fills the post and ends the exam. */
  async act(no: string, action: ExamAction, role: RoleKey): Promise<void> {
    this.mayManage(role)
    const row = await this.mustFind(no)
    if (!row.positionNo) throw new DomainError("exam_state", 409, "การสอบนี้ยังไม่ได้เผยแพร่")
    const pos = await this.org.position(row.positionNo)
    const day = today()
    const from = { status: row.status, stage: row.stage }
    const move = examAct(row.no, pos.title, row.status as ExamStatus, row.stage, row.data as unknown as ExamData, action, day)
    if (!move.ok) throw new DomainError("exam_blocked", 409, move.reason)
    if (!move.appoint) {
      if (!(await this.repo.move(no, from, { status: move.status, stage: move.stage, data: move.data }))) throw moved()
      return
    }
    const winner = move.appoint
    const personId = `n${no}`
    await this.repo.transaction(async (tx) => {
      if (!(await this.repo.move(no, from, { status: move.status, stage: move.stage, data: move.data, personId }, tx))) throw moved()
      await this.profile.createFromAppointment(
        { id: personId, name: winner.name, at: day, caseNo: no, education: `${winner.degree} · ${winner.school}`, skills: ["สอบแข่งขันได้ลำดับที่ 1"], orderText: `บรรจุและแต่งตั้ง ตำแหน่ง${pos.fullTitle} ที่ สป.กค. จากการสอบแข่งขัน (${no}) ได้ลำดับที่ 1` },
        tx,
      )
      await this.org.setOccupant(pos.no, personId, tx)
      await this.org.detachCase(pos.no, tx)
    })
  }

  /** Cancel an exam under way (its post is free again), or throw a draft away. */
  async cancel(no: string, role: RoleKey): Promise<void> {
    this.mayManage(role)
    const row = await this.mustFind(no)
    if (row.status === "draft") {
      await this.repo.remove(no)
      return
    }
    if (row.status !== "open") throw new DomainError("exam_state", 409, "การสอบนี้จบแล้ว ยกเลิกไม่ได้")
    const d = row.data as unknown as ExamData
    await this.repo.transaction(async (tx) => {
      if (!(await this.repo.move(no, { status: "open", stage: row.stage }, { status: "cancelled", data: { ...d, events: [...d.events, { at: today(), text: "ยกเลิกการสอบ" }] } }, tx))) throw moved()
      if (row.positionNo) await this.org.detachCase(row.positionNo, tx)
    })
  }

  /** Demo data: one exam two weeks into its application window, half of the applications checked. */
  async seed(tx: Tx): Promise<void> {
    const t = today()
    const pos = await this.org.position("202", tx)
    const no = await this.nextNo(tx)
    const line = lineExam(pos.title)
    const data: ExamData = {
      degree: line.options[0]!, quals: line.quals, seats: 1,
      schedule: { applyFrom: addDays(t, -14), applyTo: addDays(t, 7), eligibleAt: addDays(t, 14), writtenAt: addDays(t, 25), interviewAt: addDays(t, 46), resultAt: addDays(t, 60) },
      fullB: 200, fullC: 100, checked: 0, closedAt: null,
      events: [{ at: addDays(t, -21), text: `เผยแพร่ประกาศรับสมัครสอบแข่งขัน ตำแหน่ง${pos.fullTitle} 1 อัตรา` }],
    }
    data.checked = Math.floor(examView(no, pos.title, "open", 0, data, t).counts.all / 2)
    data.events.push({ at: addDays(t, -2), text: `ตรวจคุณสมบัติผู้สมัคร ${data.checked} คนแรก` })
    await this.repo.create({ no, kind: "exam", positionNo: pos.no, status: "open", stage: 0, data, createdAt: toDate(addDays(t, -21)), sort: -Math.floor(Date.now() / 1000) }, tx)
    await this.org.attachCase(pos.no, no, tx)
  }

  private async nextNo(tx: Tx): Promise<string> {
    return `E${String(await this.numbers.nextNumber("recruit_exam", tx)).padStart(3, "0")}`
  }

  private mayManage(role: RoleKey): void {
    if (!MAY_MANAGE.includes(role)) throw new DomainError("role_not_allowed", 403, "เปิดและดำเนินการสอบแข่งขันได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.)")
  }

  private async mustFind(no: string): Promise<OpeningRow> {
    const row = await this.repo.find(no)
    if (!row || row.kind !== "exam") throw notFound("ตำแหน่งสอบ")
    return row
  }
}

const moved = () => new DomainError("exam_moved", 409, "การสอบนี้ถูกดำเนินการไปแล้วโดยผู้อื่น โหลดหน้าใหม่แล้วลองอีกครั้ง")

/** Null when the post is gone from the chart (the opening is then left out of the lists). */
function summaryOf(row: OpeningRow, positions: PositionDto[], day: string): ExamSummaryDto | null {
  const position = positions.find((p) => p.no === row.positionNo)
  if (!position) return null
  const d = row.data as unknown as ExamData
  const status = row.status as ExamStatus
  const v = examView(row.no, position.title, status, row.stage, d, day)
  const state = examStatus(status, row.stage, d, v, day)
  const appointee: PersonRef | null = row.personId && position.occupant?.id === row.personId ? position.occupant : null
  return {
    no: row.no, position, status, step: row.stage, statusLabel: state.label, tone: state.tone, degree: d.degree, quals: d.quals, seats: d.seats, schedule: d.schedule,
    applicants: v.counts.all, third: thirdFigure(status, row.stage, d, v), appointee, createdAt: iso(row.createdAt),
  }
}

function draftOf(row: OpeningRow, positions: PositionDto[]): ExamDraftDto {
  const d = row.data as unknown as Draft
  return { no: row.no, title: positions.find((p) => p.no === d.input.positionNo)?.fullTitle ?? "ยังไม่ได้เลือกตำแหน่ง", savedAt: d.savedAt, input: d.input }
}
