import { Injectable } from "@nestjs/common"
import {
  MOVEMENT_ITEMS, type NewUpkeepInput, type PersonalDto, RECORD_CATEGORIES, ROLES, type RetireRowDto, type RoleKey, type ServiceRecordDto, type TaskDto, type UpkeepActInput, type UpkeepDetailDto, type UpkeepFieldDto,
  type UpkeepFormDto, type UpkeepKind, type UpkeepPersonRef, type UpkeepStep, type UpkeepSummaryDto, type UpkeepTaskDto, personalDone, retireDate, upkeepLabel,
} from "@mofhr/contracts"
import { addWorkingDays, beYear, iso, thDate, toDate, today } from "../../../shared/dates"
import { DomainError, notFound } from "../../../shared/http/domain-error"
import { ProfileRepository } from "../profile.repository"
import { SEES_ID, STATUS, clock, count, maskId, personalOf, pictureOf, signName, stamp, toDto } from "../profile.service"
import {
  EDIT_ITEMS, type FieldDef, M1B, MAY_START, STEP_ROLE, UPKEEP_TASKS, UpkeepError, type UpkeepData, type UpkeepLog, type UpkeepState, act, applyEdit, categoryName, editItem, fiscalBeOf, headingOf, laneLabel, logLine, movementCategory,
  movementLabel, movementShort, newEdit, newMovement, newRetire, retireDayOf, sendByOf, stagesOf,
} from "./upkeep"

type Row = NonNullable<Awaited<ReturnType<ProfileRepository["upkeep"]>>>
type PersonRow = Awaited<ReturnType<ProfileRepository["list"]>>[number]
type FullRow = NonNullable<Awaited<ReturnType<ProfileRepository["find"]>>>

const ISO = /^\d{4}-\d{2}-\d{2}$/
/** A stored value as a person reads it: a date in words, anything else as it is. */
const human = (v: string): string => (ISO.test(v) ? thDate(v) : v)
const pad3 = (n: number): string => String(n).padStart(3, "0")
const WHO_STARTS: Record<UpkeepKind, string> = {
  movement: "ผู้จัดทำทะเบียนประวัติ (สบค.) เป็นผู้บันทึกความเคลื่อนไหว บทบาทนี้ติดตามได้",
  edit: "เจ้าของประวัติเป็นผู้ยื่นคำขอแก้ไขข้อมูลของตนเอง บทบาทนี้ติดตามและดำเนินการตามขั้นของตนได้",
  retire: "ผู้จัดทำทะเบียนประวัติ (สบค.) เป็นผู้เริ่มรอบควบคุมเกษียณอายุ บทบาทนี้ติดตามได้",
}
/** Ledger tags that say where in part 2 of the record a line belongs (the heading's number). Others are left out of it. */
// (leaving the service is a line of the history of posts held, as the SEIS handbook records it)
const LEDGER_CATEGORY: Record<string, number> = { บรรจุ: 10, ย้าย: 10, เลื่อนระดับ: 10, รับโอน: 10, ออกจากราชการ: 10, ...Object.fromEntries(MOVEMENT_ITEMS.map((_, i) => [movementShort(i + 1), movementCategory(i + 1)])) }

/**
 * Work on a record that already exists (the SA's M1B): movements, requests to change personal data, and the yearly
 * retirement round. Rules live in `upkeep.ts`; this class reads and writes, and says who may do what.
 */
@Injectable()
export class UpkeepService {
  constructor(private readonly repo: ProfileRepository) {}

  /** Every item, the ones that still wait first, then newest first. */
  async list(role: RoleKey): Promise<UpkeepSummaryDto[]> {
    const [rows, people] = await Promise.all([this.repo.upkeeps(), this.repo.list()])
    const who = new Map(people.map((p) => [p.id, ref(p)]))
    const day = today()
    return rows.map((r) => summary(toState(r), who, role, day)).sort((a, b) => Number(a.status === "done") - Number(b.status === "done"))
  }

  /** What waits on these items, as tasks: each one names the screen it is done on. */
  async tasks(role: RoleKey): Promise<TaskDto[]> {
    const [rows, people] = await Promise.all([this.repo.upkeeps(), this.repo.list()])
    const name = new Map(people.map((p) => [p.id, p.name]))
    return rows.flatMap((r) => {
      const k = toState(r)
      if (!k.step) return []
      const lane = STEP_ROLE[k.step]
      return [{
        kind: "upkeep" as const, caseNo: k.no, title: UPKEEP_TASKS[k.step].title, href: `/upkeep/${k.no}`, screen: `ปรับปรุงทะเบียนประวัติ ${k.no}`,
        positionTitle: k.personId ? (name.get(k.personId) ?? "—") : `ปีงบประมาณ พ.ศ. ${k.data.retire?.fiscalBe ?? ""}`, step: { id: `M1B-${k.step}`, text: M1B.text(k.step), lane, laneName: laneLabel(lane) }, mine: lane === role,
      }]
    })
  }

  async detail(no: string, role: RoleKey): Promise<UpkeepDetailDto> {
    const row = await this.repo.upkeep(no)
    if (!row) throw notFound("รายการปรับปรุงทะเบียนประวัติ")
    const k = toState(row)
    const person = k.personId ? await this.repo.find(k.personId) : null
    const who = new Map(person ? [[person.id, ref(person)] as const] : [])
    const day = today()
    const seesId = SEES_ID.includes(role)
    const d = k.data
    const item = d.edit ? editItem(d.edit.item) : undefined
    const entry = (step: string): { name: string; at: string } | null => {
      const e = [...d.log].reverse().find((x) => x.step === step)
      return e ? { name: e.byName ?? laneLabel(e.by), at: stamp(e.at, e.time) } : null
    }
    return {
      ...summary(k, who, role, day),
      task: k.step ? taskOf(k, role, person, day) : null,
      stages: stagesOf(k),
      log: [...d.log].reverse().map((e) => ({ step: e.step, ...logLine(e), text: M1B.text(e.step), byName: laneLabel(e.by), at: e.at })),
      facts: factsOf(k),
      change: d.edit && item ? { item: item.label, before: human(d.edit.before), after: human(d.edit.after), category: `หมวด ${item.category} ${categoryName(item.category)}` } : null,
      returned: k.step === "03" ? (d.edit?.returned ?? null) : null,
      retire: d.retire
        ? {
            fiscalBe: d.retire.fiscalBe, rows: d.retire.rows.map((r): RetireRowDto => ({ ...r, nationalId: seesId ? r.nationalId : maskId(r.nationalId) })), meeting: d.retire.meeting, resolvedAt: d.retire.resolvedAt,
            // a list the committee did not agree to carries no signature: box 11 was passed, but nothing was certified
            preparedBy: entry("10"), signedBy: d.retire.refused ? null : entry("11"), refused: d.retire.refused ?? null, sentNo: d.retire.sentNo, sentAt: d.retire.sentAt, sendBy: sendByOf(d.retire.fiscalBe),
          }
        : null,
      seesId,
    }
  }

  /** What a "new" form offers, and whether this caller may send it. */
  async form(kind: UpkeepKind, personId: string | undefined, role: RoleKey): Promise<UpkeepFormDto> {
    const [people, rows] = await Promise.all([this.repo.list(), this.repo.upkeeps()])
    const day = today()
    const canCreate = MAY_START[kind] === role
    const inService = people.filter((p) => p.status !== STATUS.left)
    // a request to change data is for a record whose part 1 is certified: before that the owner still fills it in
    const pool = kind === "edit" ? inService.filter((p) => p.personalDone > 0 && !recordStepOf(p)) : inService
    const picked = personId ? pool.find((p) => p.id === personId) : undefined
    const full = kind === "edit" && picked ? await this.repo.find(picked.id) : null
    const personal = (full?.personal ?? null) as PersonalDto | null
    const next = fiscalBeOf(day) + 1
    return {
      canCreate, blocked: canCreate ? null : WHO_STARTS[kind], people: kind === "retire" ? [] : pool.map(ref), person: picked ? ref(picked) : null,
      movementItems: kind === "movement" ? MOVEMENT_ITEMS.map((label, i) => ({ no: i + 1, label })) : [],
      editItems: personal
        ? EDIT_ITEMS.map((i) => {
            const was = i.read(personal)
            const n = i.key === "education" ? personal.education.length : personal.licences.length
            return { key: i.key, label: i.label, note: i.note ?? null, before: i.adds ? `มีอยู่ ${n} รายการ` : human(i.show(was)), fields: i.fields.map((f) => fieldDto(f, was[f.key] ?? "")) }
          })
        : [],
      // a round the committee did not agree with leaves its fiscal year free for a new one
      fiscalYears: kind === "retire" ? [next, next + 1].map((be) => ({ be, count: inService.filter((p) => retireOf(p) === retireDayOf(be)).length, taken: roundsOf(rows.map(toState), be).find((x) => x.status !== "rejected")?.no ?? null, sendBy: sendByOf(be) })) : [],
      today: day,
    }
  }

  /** Start an item: box 01 (a movement), 03 (a request to change data) or 09 (the yearly round). */
  async create(input: NewUpkeepInput, role: RoleKey): Promise<{ no: string }> {
    if (MAY_START[input.kind] !== role) throw new DomainError("role_mismatch", 403, WHO_STARTS[input.kind])
    const day = today()
    const by = ROLES.find((r) => r.key === role)!
    const time = clock()
    const person = input.kind === "retire" ? null : await this.repo.find(input.personId ?? "")
    if (input.kind !== "retire") {
      if (!person) throw notFound("บุคลากร")
      if (person.status === STATUS.left) throw new DomainError("person_left", 409, `${person.name} ออกจากราชการแล้ว`)
    }
    return this.repo.transaction(async (tx) => {
      let k: UpkeepState
      try {
        if (input.kind === "movement") {
          k = newMovement(`MV${pad3(await this.repo.nextNumber("profile_movement", tx))}`, person!.id, input.fields, day)
        } else if (input.kind === "edit") {
          const personal = (person!.personal ?? null) as PersonalDto | null
          if (!personal || recordStepOf(person!)) throw new DomainError("record_under_way", 409, "ทะเบียนประวัติ ส่วนที่ 1 ของบุคคลนี้ยังจัดทำไม่เสร็จ ข้อมูลส่วนบุคคลแก้ไขได้ในขั้นบันทึกข้อมูล 9 รายการ")
          const open = (await this.repo.upkeepsOf(person!.id, tx)).map(toState).find((x) => x.kind === "edit" && x.status === "open" && x.data.edit?.item === input.fields.item)
          if (open) throw new DomainError("request_open", 409, `มีคำขอแก้ไขรายการนี้รออยู่แล้ว (${open.no})`)
          k = newEdit(`ED${pad3(await this.repo.nextNumber("profile_edit", tx))}`, person!.id, input.fields.item ?? "", input.fields, personal, day)
        } else {
          const be = Number(input.fields.fiscalBe)
          const next = fiscalBeOf(day) + 1
          if (![next, next + 1].includes(be)) throw new DomainError("fiscal_invalid", 422, "เลือกปีงบประมาณของบัญชีจากรายการ")
          const rounds = roundsOf((await this.repo.upkeeps(tx)).map(toState), be)
          if (rounds.some((x) => x.status !== "rejected")) throw new DomainError("round_exists", 409, `มีรอบควบคุมเกษียณอายุของปีงบประมาณ พ.ศ. ${be} อยู่แล้ว`)
          const due = (await this.repo.list(tx)).filter((p) => p.status !== STATUS.left && retireOf(p) === retireDayOf(be))
          if (!due.length) throw new DomainError("nobody_retires", 422, `ไม่มีผู้ที่จะอายุครบ 60 ปีในปีงบประมาณ พ.ศ. ${be}`)
          const rows = (await this.repo.findManyFull(due.map((p) => p.id), tx))
            .map((p) => ({ id: p.id, name: p.name, nationalId: ((p.personal ?? null) as PersonalDto | null)?.nationalId ?? "", bornAt: p.bornAt ? iso(p.bornAt) : "", retireAt: retireDayOf(be), note: "" }))
            .sort((a, b) => a.bornAt.localeCompare(b.bornAt) || a.name.localeCompare(b.name, "th"))
          k = newRetire(rounds.length ? `RT${be}-${rounds.length + 1}` : `RT${be}`, be, rows, day)
        }
      } catch (e) {
        if (e instanceof UpkeepError) throw new DomainError(e.code, e.status, e.message)
        throw e
      }
      signed(k.data.log, 0, time, input.kind === "edit" ? person!.name : signName(by.persona))
      await this.repo.createUpkeep({ no: k.no, kind: k.kind, personId: k.personId, status: k.status, step: k.step, data: k.data, createdAt: toDate(k.createdAt), sort: -Math.floor(Date.now() / 1000) }, tx)
      return { no: k.no }
    })
  }

  /** Complete the waiting box of an item. Each box belongs to one lane. */
  async act(no: string, input: UpkeepActInput, role: RoleKey): Promise<void> {
    const row = await this.repo.upkeep(no)
    if (!row) throw notFound("รายการปรับปรุงทะเบียนประวัติ")
    const k = toState(row)
    if (!k.step) throw new DomainError("step_not_waiting", 409, "รายการนี้ไม่มีขั้นตอนที่รออยู่")
    const from = k.step
    if (STEP_ROLE[from] !== role) throw new DomainError("role_mismatch", 403, `ขั้นตอนนี้เป็นงานของ${laneLabel(STEP_ROLE[from])}`)
    const day = today()
    const before = k.data.log.length
    // the owner's own steps are signed with the owner's name; a request put right is checked against their data as it stands
    const owner = role === "cand" && k.personId ? await this.repo.find(k.personId) : null
    let effects: ReturnType<typeof act>
    try {
      effects = act(k, input.step, input.choice, input.fields, day, (owner?.personal ?? null) as PersonalDto | null)
    } catch (e) {
      if (e instanceof UpkeepError) throw new DomainError(e.code, e.status, e.message)
      throw e
    }
    signed(k.data.log, before, clock(), owner?.name ?? signName(ROLES.find((r) => r.key === role)!.persona))
    await this.repo.transaction(async (tx) => {
      if (!(await this.repo.moveUpkeep(no, from, { status: k.status, step: k.step, data: k.data }, tx))) throw new DomainError("step_not_waiting", 409, "มีผู้ดำเนินการขั้นตอนนี้ไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง")
      for (const e of effects) {
        if (e === "movement") {
          // box 07: the movement is written into the career history, with the order it rests on
          const m = k.data.movement!
          // a correction (20) is tagged so that part 2 shows it under the heading of the order it corrects
          const type = m.item === 20 && m.category && m.category !== 10 ? `${movementShort(m.item)} · หมวด ${m.category}` : movementShort(m.item)
          await this.repo.addLedger(k.personId!, { at: toDate(m.effectiveAt!), type, text: `${m.detail} (คำสั่งที่ ${m.orderNo} ลงวันที่ ${thDate(m.orderDate)})` }, tx)
        } else {
          // box 07 for a request: the item changes in the record, and the change is kept in the history
          const person = await this.repo.find(k.personId!, tx)
          const personal = (person?.personal ?? null) as PersonalDto | null
          const edit = k.data.edit!
          const item = editItem(edit.item)!
          if (!person || !personal) throw new DomainError("no_personal", 409, "ไม่พบข้อมูลส่วนบุคคลของเจ้าของประวัติ")
          const next = applyEdit(personal, edit)
          const name = `${next.prefix}${next.firstName} ${next.lastName}`
          await this.repo.setPersonal(person.id, { personal: next, personalDone: count(next), ...(item.key === "name" ? { name } : {}), ...(item.dob ? { bornAt: toDate(next.bornAt), bornBe: beYear(next.bornAt) } : {}) }, tx)
          await this.repo.addLedger(person.id, { at: toDate(day), type: "แก้ไขข้อมูล", text: `แก้ไข${item.label}: ${human(edit.before)} → ${human(edit.after)} (คำขอ ${no}${edit.approvalNo ? ` · หนังสืออนุมัติที่ ${edit.approvalNo}` : ""})` }, tx)
        }
      }
    })
  }

  /**
   * Part 2 of someone's e-record as this system holds it: the twenty-nine headings of the OCSC's form, each with the
   * rows this prototype can fill. [mock] The real part 2 is kept by the OCSC's SEIS.
   */
  async serviceRecord(personId: string, role: RoleKey): Promise<ServiceRecordDto> {
    const [row, items] = await Promise.all([this.repo.find(personId), this.repo.upkeepsOf(personId)])
    if (!row) throw notFound("บุคลากร")
    const seesId = SEES_ID.includes(role)
    const personal = personalOf(row, seesId)
    const states = items.map(toState)
    const categories = partTwo(row, personal, states)
    const who = new Map([[row.id, ref(row)] as const])
    const day = today()
    return { person: toDto(row), personal, seesId, asOf: day, categories, filled: categories.filter((c) => c.rows.length).length, open: states.filter((k) => k.status === "open").map((k) => summary(k, who, role, day)) }
  }
}

function toState(r: Row): UpkeepState {
  return { no: r.no, kind: r.kind as UpkeepKind, personId: r.personId, status: r.status as UpkeepState["status"], step: (r.step as UpkeepStep | null) ?? null, createdAt: iso(r.createdAt), data: r.data as unknown as UpkeepData }
}
const ref = (p: { id: string; name: string; bornBe: number; avatarUrl: string | null }): UpkeepPersonRef => ({ id: p.id, name: p.name, avatarUrl: pictureOf(p) })
/** The rounds made for one fiscal year, in the order they were made. */
const roundsOf = (all: UpkeepState[], be: number): UpkeepState[] => all.filter((x) => x.kind === "retire" && x.data.retire?.fiscalBe === be).sort((a, b) => a.no.localeCompare(b.no))
const recordStepOf = (p: { record?: unknown }): string | null => (p.record as { step?: string | null } | null)?.step ?? null
/** The day a person leaves on reaching 60, as the staff list works it out. */
const retireOf = (p: PersonRow | FullRow): string => (p.bornAt ? retireDate(iso(p.bornAt)) : `${p.bornBe - 543 + 60}-09-30`)

/** Put who did it, and at what time, on the log lines an action added. The systems' own lines carry only the time. */
function signed(log: UpkeepLog[], from: number, time: string, name: string): void {
  for (const e of log.slice(from)) {
    e.time = time
    if (e.by !== "sys") e.byName = name
  }
}

/** The day the waiting step is due: five working days for boxes 02 and 05, the end of July for box 12. */
function dueOf(k: UpkeepState): string | null {
  if (!k.step) return null
  if (k.step === "12") return sendByOf(k.data.retire!.fiscalBe)
  const days = UPKEEP_TASKS[k.step].days
  return days ? addWorkingDays(k.data.since, days) : null
}

function subjectOf(k: UpkeepState): string {
  const d = k.data
  if (d.movement) return `${movementLabel(d.movement.item)} · คำสั่งที่ ${d.movement.orderNo}`
  if (d.edit) return `ขอแก้ไข${editItem(d.edit.item)?.label ?? ""}`
  return `บัญชีผู้จะอายุครบ 60 ปี ปีงบประมาณ พ.ศ. ${d.retire?.fiscalBe ?? ""} · ${d.retire?.rows.length ?? 0} ราย`
}

function summary(k: UpkeepState, who: Map<string, UpkeepPersonRef>, role: RoleKey, day: string): UpkeepSummaryDto {
  const dueAt = dueOf(k)
  return {
    no: k.no, kind: k.kind, kindLabel: upkeepLabel(k.kind), status: k.status, subject: subjectOf(k), person: k.personId ? (who.get(k.personId) ?? null) : null, createdAt: k.createdAt,
    taskTitle: k.step ? UPKEEP_TASKS[k.step].title : null, waitingFor: k.step ? laneLabel(STEP_ROLE[k.step]) : null, mine: !!k.step && STEP_ROLE[k.step] === role, dueAt, late: !!dueAt && day > dueAt,
  }
}

const fieldDto = (f: FieldDef, value: string): UpkeepFieldDto => ({ key: f.key, label: f.label, kind: f.kind, options: f.options ?? [], required: f.required, hint: f.hint ?? null, value })

function taskOf(k: UpkeepState, role: RoleKey, person: FullRow | null, day: string): UpkeepTaskDto {
  const step = k.step!
  const def = UPKEEP_TASKS[step]
  const lane = STEP_ROLE[step]
  const canAct = lane === role
  // [mock] the demo offers a value for each field; only the person whose task it is gets them
  const sample = canAct ? samples(k, person, day) : {}
  return {
    step, title: def.title, todo: def.todo, lane, laneName: laneLabel(lane), canAct, dueAt: dueOf(k),
    dueNote: step === "12" ? "บัญชีต้องส่งภายในเดือนกรกฎาคม ก่อนปีงบประมาณของบัญชีเริ่ม" : def.days ? `นับ ${def.days} วันทำการจาก${step === "02" ? "วันที่ได้รับแจ้งคำสั่ง" : "วันที่เจ้าของประวัติยื่นคำขอ"} ไม่นับเสาร์ อาทิตย์ (ต้นแบบยังไม่นับวันหยุดราชการ)` : null,
    choices: [{ index: 0, label: def.button, tone: "primary" as const }, ...(def.other ? [{ index: 1, label: def.other.label, tone: def.other.tone }] : [])],
    // the heading of the corrected order is asked for a correction or cancellation only (movement 20)
    fields: step === "03" ? resendFields(k) : def.fields.filter((f) => f.key !== "category" || k.data.movement?.item === 20).map((f) => fieldDto(f, sample[f.key] ?? "")), sign: def.sign ?? null, mock: def.mock ?? null,
  }
}

/** What a request sent back asks for again: the item's values as the owner gave them, the reason and the paper. */
function resendFields(k: UpkeepState): UpkeepFieldDto[] {
  const e = k.data.edit!
  return [
    ...(editItem(e.item)?.fields ?? []).map((f) => fieldDto(f, e.values[f.key] ?? "")),
    fieldDto({ key: "reason", label: "เหตุผลที่ขอแก้ไข", kind: "area", required: true }, e.reason),
    fieldDto({ key: "evidence", label: "เอกสารหลักฐาน", kind: "file", required: true }, e.evidence),
  ]
}

/** [mock] What the demo fills a box's fields with. */
function samples(k: UpkeepState, _person: FullRow | null, day: string): Record<string, string> {
  const m = k.data.movement
  const r = k.data.retire
  const n = [...k.no].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  return {
    effectiveAt: m?.orderDate ?? day,
    // the order's number and date are added to the line by the system: the sample says only what happened
    detail: m ? `${movementLabel(m.item).replace(/^การ/, "")}ตามคำสั่ง สป.กค.` : "",
    evidence: m ? `คำสั่ง-${m.orderNo.replace(/[^\dก-๙A-Za-z]+/g, "-")}.pdf` : "",
    approvalNo: `นร 1006/${1000 + (n % 800)}`,
    approvalDate: day,
    meeting: r ? `${1 + (n % 9)}/${beYear(day)}` : "",
    resolvedAt: day,
    sentNo: `กค 0201.3/${1000 + (n % 800)}`,
    sentAt: day,
  }
}

/** What an item holds, labelled for the screen. */
function factsOf(k: UpkeepState): { label: string; value: string }[] {
  const d = k.data
  const out: [string, string | null | undefined][] = []
  if (d.movement) {
    const m = d.movement
    out.push(["ประเภทความเคลื่อนไหว", `(${m.item}) ${movementLabel(m.item)}`], ["เลขที่คำสั่งหรือประกาศ", m.orderNo], ["ลงวันที่", thDate(m.orderDate)], ["วันที่ได้รับแจ้ง", thDate(d.log[0]?.at ?? k.createdAt)])
    out.push(["วันที่มีผล", m.effectiveAt ? thDate(m.effectiveAt) : null], ["ข้อความที่ลงในทะเบียนประวัติ", m.detail], ["หลักฐานที่แนบ", m.evidence], ["ลงในส่วนที่ 2", `หมวด ${headingOf(m)} ${categoryName(headingOf(m))}`])
  } else if (d.edit) {
    const e = d.edit
    out.push(["เหตุผลที่ขอแก้ไข", e.reason], ["หลักฐานที่แนบ", e.evidence], ["หนังสืออนุมัติให้แก้ไข", e.approvalNo ? `${e.approvalNo} ลงวันที่ ${thDate(e.approvalDate!)}` : null])
  } else if (d.retire) {
    const r = d.retire
    out.push(["ปีงบประมาณของบัญชี", `พ.ศ. ${r.fiscalBe} (พ้นจากราชการ ${thDate(retireDayOf(r.fiscalBe))})`], ["จำนวนรายชื่อ", `${r.rows.length} ราย`], ["มติ อ.ก.พ. กรม", r.meeting ? `ครั้งที่ ${r.meeting} วันที่ ${thDate(r.resolvedAt!)} ${r.refused ? `ไม่เห็นชอบ: ${r.refused}` : "เห็นชอบ"}` : null])
    out.push(["ส่งให้เจ้ากระทรวงและกระทรวงการคลัง", r.sentNo ? `หนังสือที่ ${r.sentNo} วันที่ ${thDate(r.sentAt!)}` : null], ["กำหนดส่ง", `ภายใน ${thDate(sendByOf(r.fiscalBe))}`])
  }
  return out.flatMap(([label, value]) => (value ? [{ label, value }] : []))
}

const address = (a: PersonalDto["homeAddress"]): string => [a.line, a.subdistrict && `ตำบล/แขวง ${a.subdistrict}`, a.district && `อำเภอ/เขต ${a.district}`, a.province && `จังหวัด ${a.province}`, a.postcode].filter(Boolean).join(" ")
const beSpan = (from: string, to: string): string => [from, to].filter(Boolean).map((x) => Number(x.slice(0, 4)) + 543).join(" - ")

/** The twenty-nine headings of part 2, each with the rows this prototype holds for the person. */
function partTwo(row: FullRow, p: PersonalDto | null, items: UpkeepState[]): ServiceRecordDto["categories"] {
  const done = items.filter((k) => k.status === "done")
  const edits = done.filter((k) => k.data.edit).map((k) => ({ no: k.no, e: k.data.edit!, at: k.data.log.at(-1)?.at ?? k.createdAt }))
  const ledger = [...row.ledger].sort((a, b) => a.at.getTime() - b.at.getTime())
  // a line's heading: the one its tag carries (a correction says "· หมวด N"), else its kind's
  const headingOfLine = (type: string): number | undefined => {
    const tagged = / · หมวด (\d+)$/.exec(type)
    return tagged ? Number(tagged[1]) : LEDGER_CATEGORY[type]
  }
  const moved = (no: number): string[][] => ledger.filter((e) => headingOfLine(e.type) === no).map((e) => [thDate(iso(e.at)), e.type.replace(/ · หมวด \d+$/, ""), e.text])
  const MOVE_HEAD = ["วันเดือนปี", "รายการ", "รายละเอียดและเอกสารอ้างอิง"]
  const tables: Record<number, { head: string[]; rows: string[][] }> = {
    1: { head: ["รูปถ่าย"], rows: p?.photo || row.avatarUrl ? [[p?.photo ? `รูปถ่ายสี ความละเอียด ${p.photo.dpi} DPI` : "มีรูปถ่ายในทะเบียนประวัติ"]] : [] },
    2: { head: ["ประเภทความพิการ"], rows: p?.disability && p.disability !== "ไม่มี" ? [[p.disability]] : [] },
    3: { head: ["วันเดือนปี", "จากเดิม", "แก้ไขเป็น", "เอกสารอ้างอิง"], rows: edits.filter((x) => x.e.item === "name").map((x) => [thDate(x.at), x.e.before, x.e.after, x.e.evidence]) },
    4: { head: ["จากเดิม", "แก้ไขเป็น", "เอกสารอ้างอิง"], rows: edits.filter((x) => x.e.item === "bornAt").map((x) => [human(x.e.before), human(x.e.after), `หนังสืออนุมัติที่ ${x.e.approvalNo ?? "-"}`]) },
    5: { head: ["ความสัมพันธ์", "ชื่อ – นามสกุล"], rows: p ? [["บิดา", p.father], ["มารดา", p.mother], ...(p.spouse ? [["คู่สมรส", p.spouse]] : []), ...p.children.map((c) => ["บุตร", c])].filter((r) => r[1]) : [] },
    7: { head: ["ประเภท", "ที่อยู่"], rows: p ? [["ปัจจุบัน", address(p.currentAddress)], ["ทะเบียนบ้าน", address(p.homeAddress)]].filter((r) => r[1]) : [] },
    8: { head: ["สถานศึกษา", "ตั้งแต่ - ถึง", "วุฒิ (สาขาวิชาเอก)"], rows: (p?.education ?? []).map((e) => [e.school, beSpan(e.from, e.to), `${e.degree}${e.major ? ` (${e.major})` : ""}`]) },
    9: { head: ["ชื่อใบอนุญาต", "เลขที่ใบอนุญาต", "วันที่มีผล"], rows: (p?.licences ?? []).map((l) => [l.name, l.no, l.issuedAt ? thDate(l.issuedAt) : "-"]) },
    10: { head: MOVE_HEAD, rows: moved(10) },
    11: { head: MOVE_HEAD, rows: moved(11) },
    12: { head: MOVE_HEAD, rows: moved(12) },
    13: { head: MOVE_HEAD, rows: moved(13) },
    22: { head: MOVE_HEAD, rows: moved(22) },
    25: { head: ["ด้าน", "รายการ"], rows: row.skills.map((s) => ["ทักษะในงาน", s]) },
    28: { head: MOVE_HEAD, rows: moved(28) },
  }
  return RECORD_CATEGORIES.map((name, i) => ({ no: i + 1, name, head: tables[i + 1]?.head ?? [], rows: tables[i + 1]?.rows ?? [] }))
}
