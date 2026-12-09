import { Injectable } from "@nestjs/common"
import type { PersonDetailDto, PersonDto, PersonRef } from "@mofhr/contracts"
import { OTHER_DEPTS } from "@mofhr/contracts"
import { addDays, iso, toDate } from "../../shared/dates"
import { notFound } from "../../shared/http/domain-error"
import type { Tx } from "../../shared/prisma/prisma.service"
import { ProfileRepository } from "./profile.repository"
import { PEOPLE_SEED } from "./profile.seed"

export const STATUS = { active: "รับราชการ", probation: "ทดลองปฏิบัติหน้าที่ราชการ", left: "ออกจากราชการ" } as const

type PersonRow = Awaited<ReturnType<ProfileRepository["list"]>>[number]

@Injectable()
export class ProfileService {
  constructor(private readonly repo: ProfileRepository) {}

  async list(): Promise<PersonDto[]> {
    return (await this.repo.list()).map(toDto)
  }

  async detail(id: string): Promise<PersonDetailDto> {
    const row = await this.repo.find(id)
    if (!row) throw notFound("บุคลากร")
    const filled = [row.name, row.education, row.skills.length ? "x" : "", row.startedAt, row.bornBe, row.ledger.length ? "x" : ""].filter(Boolean).length
    return { ...toDto(row), ledger: row.ledger.map((e) => ({ at: iso(e.at), type: e.type, text: e.text })), completeness: Math.round((filled / 6) * 100) }
  }

  /** Names and statuses for the people other modules point at by id. */
  async summaries(ids: string[] | "all", tx?: Tx): Promise<Map<string, PersonRef>> {
    const rows = ids === "all" ? await this.repo.list(tx) : ids.length ? await this.repo.findMany(ids, tx) : []
    return new Map(rows.map((r) => [r.id, { id: r.id, name: r.name, status: r.status, avatarUrl: r.avatarUrl }]))
  }

  /** A new member of staff, created by an appointment order. Starts on probation. */
  async createFromAppointment(input: { id: string; name: string; at: string; caseNo: string; orderText: string; bornBe?: number; education?: string; skills?: string[] }, tx?: Tx): Promise<void> {
    // newest first in the staff list, without a count query: the sort key is the negated time of creation
    const sort = Math.floor(Date.now() / 1000)
    await this.repo.create(
      {
        id: input.id, name: input.name, bornBe: input.bornBe ?? 2542, startedAt: toDate(input.at), education: input.education ?? "ตามหลักฐานการสมัคร (สมมติ)",
        skills: input.skills ?? ["ผ่านการประเมินความเหมาะสมกับตำแหน่ง"], otherDept: null, status: STATUS.probation, viaCaseNo: input.caseNo, avatarUrl: newcomerAvatar(input.name, input.id), sort: -sort,
      },
      tx,
    )
    await this.repo.addLedger(input.id, { at: toDate(input.at), type: "บรรจุ", text: input.orderText }, tx)
  }

  /**
   * A civil servant brought in by transfer from another department: their record comes with them, and they hold the
   * post at once (no probation). Two ledger lines: where they were first appointed, and the transfer.
   */
  async createFromTransfer(input: { id: string; name: string; bornBe: number; startedAt: string; education: string; skills: string[]; avatarUrl: string; otherDept: string | null; fromDept: string; at: string; text: string }, tx?: Tx): Promise<void> {
    const sort = Math.floor(Date.now() / 1000)
    await this.repo.create(
      { id: input.id, name: input.name, bornBe: input.bornBe, startedAt: toDate(input.startedAt), education: input.education, skills: input.skills, otherDept: input.otherDept, status: STATUS.active, viaCaseNo: null, avatarUrl: input.avatarUrl, sort: -sort },
      tx,
    )
    await this.repo.addLedger(input.id, { at: toDate(input.startedAt), type: "บรรจุ", text: `บรรจุและแต่งตั้งเข้ารับราชการ ที่${input.fromDept}` }, tx)
    await this.repo.addLedger(input.id, { at: toDate(input.at), type: "รับโอน", text: input.text }, tx)
  }

  /** A change of status always leaves a line in the career ledger. */
  async changeStatus(id: string, status: string, entry: { at: string; type: string; text: string }, tx?: Tx): Promise<void> {
    await this.repo.setStatus(id, status, tx)
    await this.repo.addLedger(id, { at: toDate(entry.at), type: entry.type, text: entry.text }, tx)
  }

  async seed(tx: Tx): Promise<void> {
    let sort = 0
    for (const p of PEOPLE_SEED) {
      sort += 1
      const dept = p.otherDept ? OTHER_DEPTS[p.otherDept]?.name : null
      await this.repo.create({ id: p.id, name: p.name, bornBe: p.bornBe, startedAt: toDate(p.startedAt), education: p.education, skills: p.skills, otherDept: p.otherDept, status: STATUS.active, viaCaseNo: null, avatarUrl: `/avatars/pool/${p.avatar}.jpg`, sort }, tx)
      await this.repo.addLedger(p.id, { at: toDate(p.startedAt), type: "บรรจุ", text: `บรรจุและแต่งตั้งเข้ารับราชการ ที่${dept ?? " สป.กค."}` }, tx)
      if (dept) await this.repo.addLedger(p.id, { at: toDate(addDays(p.startedAt, 2200)), type: "ย้าย", text: `รับโอนจาก${dept} มาสังกัด สป.กค.` }, tx)
      if (p.promotedTo) await this.repo.addLedger(p.id, { at: toDate(addDays(p.startedAt, 3300)), type: "เลื่อนระดับ", text: `เลื่อนเป็นระดับ${p.promotedTo}` }, tx)
    }
  }

  clear(tx: Tx): Promise<void> {
    return this.repo.clear(tx)
  }
}

/** [mock] A portrait for a newly appointed person, picked from the pool by the title in the name. */
function newcomerAvatar(name: string, id: string): string {
  const pool = /^(นางสาว|นาง)/.test(name) ? ["it-f-3", "prof-f-1", "it-f-1"] : ["it-m-3", "prof-m-1", "it-m-1"]
  const n = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  return `/avatars/pool/${pool[n % pool.length]}.jpg`
}

function toDto(r: PersonRow): PersonDto {
  return { avatarUrl: r.avatarUrl, id: r.id, name: r.name, bornBe: r.bornBe, startedAt: iso(r.startedAt), education: r.education, skills: r.skills, otherDept: r.otherDept, status: r.status, viaCaseNo: r.viaCaseNo }
}
