import { Injectable } from "@nestjs/common"
import {
  type AccountDto, type AccountListDto, type AccountPolicyInput, OTHER_DEPTS, PERSONAL_ITEMS, type PersonDetailDto, type PersonDto, type PersonRef, type PersonalDto, type PersonalInput, ROLES,
  type RecordActInput, type RecordDto, type RecordStep, type RecordSummaryDto, type RecordTaskDto, type RoleKey, type TaskDto, personalDone, retireDate,
} from "@mofhr/contracts"
import { addDays, addWorkingDays, iso, toDate, today } from "../../shared/dates"
import { DomainError, notFound } from "../../shared/http/domain-error"
import type { Tx } from "../../shared/prisma/prisma.service"
import { type PersonCreate, ProfileRepository } from "./profile.repository"
import { PEOPLE_SEED, type PersonSeed, type StaffSlot, generatedStaff, mockPersonal } from "./profile.seed"
import { M1A, RECORD_TASKS, RecordError, type RecordState, act, laneLabel, laneOf, newRecord, stagesOf } from "./record/record"

export const STATUS = { active: "รับราชการ", probation: "ทดลองปฏิบัติหน้าที่ราชการ", left: "ออกจากราชการ" } as const

type ListRow = Awaited<ReturnType<ProfileRepository["list"]>>[number]
type FullRow = NonNullable<Awaited<ReturnType<ProfileRepository["find"]>>>
type AccountRow = Awaited<ReturnType<ProfileRepository["accounts"]>>[number]

/** The registrar's lane makes the accounts (the SA's M1A box 02); the setting can add roles, never take this one away. */
const REGISTRAR: RoleKey = "hr"
const CREATORS_KEY = "user_creators"
/** Roles the right to make accounts may be given to: the office's own side. Outside agencies and applicants never. */
const CREATOR_OPTIONS: RoleKey[] = ["hr", "div", "head"]
/** Roles that see a national id in full: the registrar who checks it against the papers, and the owner. */
const SEES_ID: RoleKey[] = ["hr", "cand"]
const ACCOUNT_STATUS: Record<string, string> = { invited: "รอยืนยันตัวตน", active: "ใช้งานอยู่", closed: "ปิดการใช้งาน" }
const ITEM_LABEL = Object.fromEntries(PERSONAL_ITEMS.map((i) => [i.key, i.label])) as Record<string, string>

@Injectable()
export class ProfileService {
  constructor(private readonly repo: ProfileRepository) {}

  async list(): Promise<PersonDto[]> {
    return (await this.repo.list()).map(toDto)
  }

  async detail(id: string, role?: RoleKey): Promise<PersonDetailDto> {
    const [row, account] = await Promise.all([this.repo.find(id), this.repo.accountOf(id)])
    if (!row) throw notFound("บุคลากร")
    const seesId = !!role && SEES_ID.includes(role)
    const personal = personalOf(row, seesId)
    const items = personalDone(personal)
    return {
      ...toDto(row), ledger: row.ledger.map((e) => ({ at: iso(e.at), type: e.type, text: e.text })),
      completeness: Math.round((Object.values(items).filter(Boolean).length / PERSONAL_ITEMS.length) * 100),
      personal, items, account: account ? accountDto(account, row.name) : null, seesId,
    }
  }

  /** Names and statuses for the people other modules point at by id. */
  async summaries(ids: string[] | "all", tx?: Tx): Promise<Map<string, PersonRef>> {
    const rows = ids === "all" ? await this.repo.list(tx) : ids.length ? await this.repo.findMany(ids, tx) : []
    return new Map(rows.map((r) => [r.id, { id: r.id, name: r.name, status: r.status, avatarUrl: r.avatarUrl }]))
  }

  /**
   * A new member of staff, created by an appointment order. Starts on probation, and their e-record begins (M1A box
   * 01): the registrar's first task is to make their user account.
   */
  async createFromAppointment(input: { id: string; name: string; at: string; caseNo: string; orderText: string; bornBe?: number; education?: string; skills?: string[] }, tx?: Tx): Promise<void> {
    // newest first in the staff list, without a count query: the sort key is the negated time of creation
    const sort = Math.floor(Date.now() / 1000)
    await this.repo.create(
      {
        id: input.id, name: input.name, bornBe: input.bornBe ?? 2542, bornAt: null, startedAt: toDate(input.at), education: input.education ?? "ตามหลักฐานการสมัคร (สมมติ)",
        skills: input.skills ?? ["ผ่านการประเมินความเหมาะสมกับตำแหน่ง"], otherDept: null, status: STATUS.probation, viaCaseNo: input.caseNo, avatarUrl: newcomerAvatar(input.name, input.id), sort: -sort,
        record: newRecord(input.at),
      },
      tx,
    )
    await this.repo.addLedger(input.id, { at: toDate(input.at), type: "บรรจุ", text: input.orderText }, tx)
  }

  /**
   * A civil servant brought in by transfer from another department: they hold the post at once (no probation). Two
   * ledger lines: where they were first appointed, and the transfer. A transfer also begins an e-record here (M1A).
   */
  async createFromTransfer(input: { id: string; name: string; bornBe: number; startedAt: string; education: string; skills: string[]; avatarUrl: string; otherDept: string | null; fromDept: string; at: string; text: string }, tx?: Tx): Promise<void> {
    const sort = Math.floor(Date.now() / 1000)
    await this.repo.create(
      { id: input.id, name: input.name, bornBe: input.bornBe, bornAt: null, startedAt: toDate(input.startedAt), education: input.education, skills: input.skills, otherDept: input.otherDept, status: STATUS.active, viaCaseNo: null, avatarUrl: input.avatarUrl, sort: -sort, record: newRecord(input.at) },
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
  async addLedger(id: string, entry: { at: string; type: string; text: string }, tx?: Tx): Promise<void> {
    await this.repo.addLedger(id, { at: toDate(entry.at), type: entry.type, text: entry.text }, tx)
  }

  // ── the e-record (M1A) ───────────────────────────────────────────────────────────────────────
  /** Every record made in this system, the ones still under way first. */
  async records(role: RoleKey): Promise<RecordSummaryDto[]> {
    const [rows, creators] = await Promise.all([this.repo.withRecord(), this.creators()])
    return rows
      .map((r) => {
        const k = r.record as unknown as RecordState
        return { person: toDto(r), step: k.step, taskTitle: k.step ? RECORD_TASKS[k.step].title : null, laneName: k.step ? laneLabel(laneOf(k.step)) : null, mine: !!k.step && mayAct(k.step, role, creators), done: !k.step, startedAt: k.startedAt }
      })
      .sort((a, b) => Number(a.done) - Number(b.done))
  }

  async record(id: string, role: RoleKey, positions?: { title: string | null; unit: string | null }): Promise<RecordDto> {
    const [row, account, creators] = await Promise.all([this.repo.find(id), this.repo.accountOf(id), this.creators()])
    if (!row) throw notFound("บุคลากร")
    if (!row.record) throw new DomainError("no_record", 404, "ทะเบียนประวัติของบุคคลนี้จัดทำไว้ก่อนมีระบบนี้ ไม่มีขั้นตอนให้ดำเนินการ")
    const k = row.record as unknown as RecordState
    const seesId = SEES_ID.includes(role)
    const personal = personalOf(row, seesId)
    return {
      person: toDto(row), positionTitle: positions?.title ?? null, unitName: positions?.unit ?? null,
      task: k.step ? taskOf(k, role, creators) : null, done: !k.step, stages: stagesOf(k),
      log: [...k.log].reverse().map((e) => ({ step: e.step, text: M1A.text(e.step), byName: laneLabel(e.by), at: e.at, note: e.note })),
      account: account ? accountDto(account, row.name) : null, returned: k.returned, personal, items: personalDone(personal),
      // the owner fills the nine items in at box 05; nobody else types into them
      canEdit: k.step === "05" && role === "cand", appointedAt: iso(row.startedAt),
    }
  }

  /** The owner saves the nine items (box 05). What the civil registry gave at box 04 stays as it came. */
  async savePersonal(id: string, input: PersonalInput, role: RoleKey): Promise<void> {
    const row = await this.repo.find(id)
    if (!row) throw notFound("บุคลากร")
    const k = row.record as unknown as RecordState | null
    if (!k || k.step !== "05") throw new DomainError("not_editable", 409, "แก้ไขข้อมูลส่วนบุคคลได้เฉพาะในขั้นบันทึกข้อมูล 9 รายการ")
    if (role !== "cand") throw new DomainError("role_mismatch", 403, "ข้อมูลส่วนบุคคล 9 รายการ เจ้าของประวัติเป็นผู้บันทึกเอง")
    const was = row.personal as unknown as PersonalDto | null
    if (!was) throw new DomainError("not_verified", 409, "ต้องยืนยันตัวตนก่อน ระบบจึงจะดึงข้อมูลจากทะเบียนราษฎรมาให้")
    // items 1–3 and the registered address come from the civil registry; only a middle name may be added to them
    const next: PersonalDto = { ...input, prefix: was.prefix, firstName: was.firstName, lastName: was.lastName, nationalId: was.nationalId, bornAt: was.bornAt, homeAddress: was.homeAddress }
    await this.repo.setPersonal(id, { personal: next, personalDone: count(next), avatarUrl: next.photo?.url || row.avatarUrl })
  }

  /** Complete the waiting box of someone's record. Each box belongs to one lane; box 02 to whoever may make accounts. */
  async recordAct(id: string, input: RecordActInput, role: RoleKey): Promise<void> {
    const [row, creators] = await Promise.all([this.repo.find(id), this.creators()])
    if (!row) throw notFound("บุคลากร")
    const k = row.record as unknown as RecordState | null
    if (!k?.step) throw new DomainError("step_not_waiting", 409, "ทะเบียนประวัตินี้ไม่มีขั้นตอนที่รออยู่")
    const from = k.step
    if (!mayAct(from, role, creators)) throw new DomainError("role_mismatch", 403, from === "02" ? "บทบาทนี้ไม่มีสิทธิ์สร้างผู้ใช้งาน" : `ขั้นตอนนี้เป็นงานของ${laneLabel(laneOf(from))}`)
    const personal = row.personal as unknown as PersonalDto | null
    const items = personalDone(personal)
    const missing = Object.entries(items).filter(([, ok]) => !ok).map(([key]) => ITEM_LABEL[key]!)
    const day = today()
    let effects: ReturnType<typeof act>
    try {
      effects = act(k, input.step, input.choice, input.note, day, missing)
    } catch (e) {
      if (e instanceof RecordError) throw new DomainError(e.code, e.status, e.message)
      throw e
    }
    const by = ROLES.find((r) => r.key === role)!
    await this.repo.transaction(async (tx) => {
      if (!(await this.repo.moveRecord(id, from, k, tx))) throw new DomainError("step_not_waiting", 409, "มีผู้ดำเนินการขั้นตอนนี้ไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง")
      for (const e of effects) {
        if (e === "account") {
          const n = await this.repo.nextNumber("profile_account", tx)
          await this.repo.createAccount({ personId: id, username: username(n), status: "invited", createdBy: role, createdByName: `${by.persona} · ${by.name}`, createdAt: toDate(day), sort: -Math.floor(Date.now() / 1000) }, tx)
        } else if (e === "activate") {
          await this.repo.setAccountStatus(id, "active", tx)
        } else if (e === "prefill") {
          // [mock] box 04: what the civil registry would return for this person
          const first = registryData(row)
          await this.repo.setPersonal(id, { personal: first, personalDone: count(first), bornAt: toDate(first.bornAt), bornBe: Number(first.bornAt.slice(0, 4)) + 543 }, tx)
        } else {
          await this.repo.addLedger(id, { at: toDate(day), type: "ทะเบียนประวัติ", text: "ทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ 1 สมบูรณ์ เจ้าของประวัติ ผู้จัดทำ และผู้ควบคุมทะเบียนประวัติลงนามครบ" }, tx)
        }
      }
    })
  }

  /** What waits on the records, as tasks: each one names the screen it is done on. */
  async recordTasks(role: RoleKey): Promise<TaskDto[]> {
    const [rows, creators] = await Promise.all([this.repo.withRecord(), this.creators()])
    return rows.flatMap((r) => {
      const k = r.record as unknown as RecordState
      if (!k.step) return []
      const lane = laneOf(k.step)
      return [{ kind: "record" as const, caseNo: r.id, title: RECORD_TASKS[k.step].title, href: `/records/${r.id}`, screen: "จัดทำทะเบียนประวัติ", positionTitle: r.name, step: { id: `M1A-${k.step}`, text: M1A.text(k.step), lane, laneName: laneLabel(lane) }, mine: mayAct(k.step, role, creators) }]
    })
  }

  // ── user accounts ────────────────────────────────────────────────────────────────────────────
  async accounts(role: RoleKey): Promise<AccountListDto> {
    const [rows, people, creators] = await Promise.all([this.repo.accounts(), this.repo.list(), this.creators()])
    const name = new Map(people.map((p) => [p.id, p.name]))
    const has = new Set(rows.map((a) => a.personId))
    return {
      accounts: rows.map((a) => accountDto(a, name.get(a.personId) ?? "—")),
      waiting: people.filter((p) => !has.has(p.id) && p.status !== STATUS.left).map((p) => ({ person: toDto(p), recordStep: (p.record as unknown as RecordState | null)?.step ?? null })),
      creators,
      options: CREATOR_OPTIONS.map((r) => ({
        role: r, name: ROLES.find((x) => x.key === r)!.name, fixed: r === REGISTRAR,
        note: r === REGISTRAR ? "ผู้จัดทำทะเบียนประวัติ เป็นผู้สร้างผู้ใช้งานตามขั้นตอนจัดทำทะเบียนประวัติ สิทธิ์นี้ปิดไม่ได้" : r === "div" ? "ให้กอง / สำนักสร้างผู้ใช้งานให้คนในหน่วยงานของตนได้" : "ให้ผู้บริหารสร้างผู้ใช้งานได้",
      })),
      canCreate: creators.includes(role), canSetPolicy: role === REGISTRAR, mock: true,
    }
  }

  /** Who may make user accounts. [mock] In the real system only the system administrator sets this. */
  async setPolicy(input: AccountPolicyInput, role: RoleKey): Promise<void> {
    if (role !== REGISTRAR) throw new DomainError("role_mismatch", 403, "กำหนดสิทธิ์การสร้างผู้ใช้งานได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.)")
    const creators = [...new Set<RoleKey>([REGISTRAR, ...input.creators.filter((r) => CREATOR_OPTIONS.includes(r))])]
    await this.repo.setSetting(CREATORS_KEY, { roles: creators })
  }

  private async creators(): Promise<RoleKey[]> {
    return (await this.repo.setting<{ roles: RoleKey[] }>(CREATORS_KEY))?.roles ?? [REGISTRAR]
  }

  // ── demo data ────────────────────────────────────────────────────────────────────────────────
  /** The hand-written staff, then one generated person per held post of the chart. `slots` comes from the org seed. */
  async seed(tx: Tx, slots: StaffSlot[] = []): Promise<void> {
    const all: PersonSeed[] = [...PEOPLE_SEED, ...generatedStaff(slots)]
    const day = today()
    const rows: PersonCreate[] = []
    const ledger: { personId: string; at: Date; type: string; text: string }[] = []
    all.forEach((p, i) => {
      const personal = mockPersonal(p, i)
      rows.push({
        id: p.id, name: p.name, bornBe: Number(p.bornAt.slice(0, 4)) + 543, bornAt: toDate(p.bornAt), startedAt: toDate(p.startedAt), education: p.education, skills: p.skills, otherDept: p.otherDept,
        status: STATUS.active, viaCaseNo: null, avatarUrl: p.avatar ? `/avatars/pool/${p.avatar}.jpg` : null, sort: i + 1, personal, personalDone: count(personal),
      })
      const dept = p.otherDept ? OTHER_DEPTS[p.otherDept]?.name : null
      ledger.push({ personId: p.id, at: toDate(p.startedAt), type: "บรรจุ", text: `บรรจุและแต่งตั้งเข้ารับราชการ ที่${dept ?? " สป.กค."}` })
      if (dept) ledger.push({ personId: p.id, at: toDate(addDays(p.startedAt, 2200)), type: "ย้าย", text: `รับโอนจาก${dept} มาสังกัด สป.กค.` })
      // a promotion never dated after today: a young officer promoted early keeps the entry on the day before
      if (p.promotedTo) ledger.push({ personId: p.id, at: toDate(min(addDays(p.startedAt, 3300), addDays(day, -30))), type: "เลื่อนระดับ", text: `เลื่อนเป็นระดับ${p.promotedTo}` })
    })
    await this.repo.createMany(rows, tx)
    await this.repo.addLedgerMany(ledger, tx)
    // [mock] staff whose record predates the system already have their account
    await this.repo.createAccounts(all.map((p, i) => ({ personId: p.id, username: username(i + 1), status: "active", createdBy: "import", createdByName: "นำเข้าพร้อมทะเบียนประวัติเดิม", createdAt: toDate(p.startedAt), sort: i + 1 })), tx)
    await this.repo.setNumber("profile_account", all.length + 1, tx)
    await this.repo.setSetting(CREATORS_KEY, { roles: [REGISTRAR] }, tx)
  }

  clear(tx: Tx): Promise<void> {
    return this.repo.clear(tx)
  }
}

const min = (a: string, b: string): string => (a < b ? a : b)
const count = (p: PersonalDto | null): number => Object.values(personalDone(p)).filter(Boolean).length
/** [mock] A staff code as the user name; the real system signs people in with Digital ID. */
const username = (n: number): string => `sp${String(n).padStart(5, "0")}`

function mayAct(step: RecordStep, role: RoleKey, creators: RoleKey[]): boolean {
  return step === "02" ? creators.includes(role) : laneOf(step) === role
}

function taskOf(k: RecordState, role: RoleKey, creators: RoleKey[]): RecordTaskDto {
  const step = k.step!
  const def = RECORD_TASKS[step]
  const lane = laneOf(step)
  return { step, title: def.title, todo: def.todo, lane, laneName: laneLabel(lane), canAct: mayAct(step, role, creators), dueAt: def.days ? addWorkingDays(k.since, def.days) : null, choices: def.choices.map((c, index) => ({ index, ...c })) }
}

/** "1-1037-0XXXX-XX-X": enough to tell two people apart, not enough to use. */
function maskId(id: string): string {
  return /^\d{13}$/.test(id) ? `${id[0]}-${id.slice(1, 5)}-${id[5]}XXXX-XX-X` : id
}

function personalOf(row: { personal?: unknown }, seesId: boolean): PersonalDto | null {
  const p = (row.personal ?? null) as PersonalDto | null
  return p ? { ...p, nationalId: seesId ? p.nationalId : maskId(p.nationalId) } : null
}

/** [mock] Box 04: name, national id, date of birth and registered address as the civil registry would give them. */
function registryData(row: FullRow): PersonalDto {
  const seed: PersonSeed = { id: row.id, name: row.name, bornAt: row.bornAt ? iso(row.bornAt) : `${row.bornBe - 543}-06-15`, startedAt: iso(row.startedAt), education: row.education, skills: row.skills, otherDept: null, promotedTo: null, avatar: null }
  const full = mockPersonal(seed, [...row.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0))
  const blank = { line: "", subdistrict: "", district: "", province: "", postcode: "" }
  return { ...full, currentAddress: blank, photo: null, father: "", mother: "", spouse: "", children: [], disability: "", education: [], licences: [] }
}

function accountDto(a: AccountRow, personName: string): AccountDto {
  return { id: a.id, personId: a.personId, personName, username: a.username, status: a.status as AccountDto["status"], statusLabel: ACCOUNT_STATUS[a.status] ?? a.status, createdByName: a.createdByName, createdAt: iso(a.createdAt) }
}

/** [mock] A portrait for a newly appointed person, picked from the pool by the title in the name. */
function newcomerAvatar(name: string, id: string): string {
  const pool = /^(นางสาว|นาง)/.test(name) ? ["it-f-3", "prof-f-1", "it-f-1"] : ["it-m-3", "prof-m-1", "it-m-1"]
  const n = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  return `/avatars/pool/${pool[n % pool.length]}.jpg`
}

function toDto(r: ListRow | FullRow): PersonDto {
  const bornAt = r.bornAt ? iso(r.bornAt) : null
  return {
    avatarUrl: r.avatarUrl, id: r.id, name: r.name, bornBe: r.bornBe, bornAt,
    // without a date of birth only the year is known: the end of the fiscal year the person turns 60 in
    retireAt: bornAt ? retireDate(bornAt) : `${r.bornBe - 543 + 60}-09-30`,
    startedAt: iso(r.startedAt), education: r.education, skills: r.skills, otherDept: r.otherDept, status: r.status, viaCaseNo: r.viaCaseNo,
    personalDone: r.personalDone, recordStep: (r.record as unknown as RecordState | null)?.step ?? null,
  }
}
