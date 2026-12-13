import { Injectable } from "@nestjs/common"
import { Prisma } from "../../generated/prisma/client"
import { PrismaService, type Tx } from "../../shared/prisma/prisma.service"

export interface PersonCreate {
  id: string
  name: string
  bornBe: number
  bornAt: Date | null
  startedAt: Date
  education: string
  skills: string[]
  otherDept: string | null
  status: string
  viaCaseNo: string | null
  avatarUrl: string | null
  sort: number
  personal?: object | null
  personalDone?: number
  record?: object | null
}

/** The only place that queries profile_* tables. No rules here. */
@Injectable()
export class ProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Every person, without the nine items of personal data: a list needs only how many of them are filled. */
  list(tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.findMany({ omit: { personal: true }, orderBy: [{ sort: "asc" }, { id: "asc" }] })
  }
  find(id: string, tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.findUnique({ where: { id }, include: { ledger: { orderBy: { at: "desc" } } } })
  }
  /** The person whose finished e-record carries this verification code. */
  findByVerifyCode(code: string, tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.findFirst({ where: { record: { path: ["verify", "code"], equals: code } }, omit: { personal: true } })
  }
  /** Whoever already has this national id: in a record brought in with the old data, or typed when an account was made. */
  async holderOfNationalId(nationalId: string, tx?: Tx): Promise<{ id: string; name: string } | null> {
    const db = tx ?? this.prisma
    const old = await db.profilePerson.findFirst({ where: { personal: { path: ["nationalId"], equals: nationalId } }, select: { id: true, name: true } })
    if (old) return old
    const made = await db.profilePerson.findMany({ where: { record: { not: Prisma.DbNull } }, select: { id: true, name: true, record: true } })
    return made.find((p) => ((p.record as { log?: { step: string; data?: { nationalId?: string } }[] } | null)?.log ?? []).some((e) => e.step === "02" && e.data?.nationalId === nationalId)) ?? null
  }
  findMany(ids: string[], tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.findMany({ where: { id: { in: ids } }, omit: { personal: true } })
  }
  /** People whose e-record is being made, or was made, in this system. */
  withRecord(tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.findMany({ where: { record: { not: Prisma.DbNull } }, omit: { personal: true }, orderBy: [{ sort: "asc" }, { id: "asc" }] })
  }
  count(tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.count()
  }
  create(data: PersonCreate, tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.create({ data: toRow(data) })
  }
  /** Seed: every row in one statement, so a reset over a slow link stays short. */
  createMany(rows: PersonCreate[], tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.createMany({ data: rows.map(toRow) })
  }
  setStatus(id: string, status: string, tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.update({ where: { id }, data: { status } })
  }
  setPersonal(id: string, data: { personal: object; personalDone: number; name?: string; bornAt?: Date; bornBe?: number; avatarUrl?: string | null }, tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.update({ where: { id }, data: { ...data, personal: data.personal as Prisma.InputJsonValue } })
  }
  /**
   * Move a record on. The write is conditional on the step still being the one that was read: when someone else
   * moved it meanwhile, nothing is written and false comes back.
   */
  async moveRecord(id: string, fromStep: string, record: object, tx?: Tx): Promise<boolean> {
    const done = await (tx ?? this.prisma).profilePerson.updateMany({ where: { id, record: { path: ["step"], equals: fromStep } }, data: { record: record as Prisma.InputJsonValue } })
    return done.count === 1
  }
  /** Move the profile's own steps on (M1A-PF), only if it still waits at the box that was read. */
  async moveSetup(id: string, fromStep: string, record: object, tx?: Tx): Promise<boolean> {
    const done = await (tx ?? this.prisma).profilePerson.updateMany({ where: { id, record: { path: ["pf", "step"], equals: fromStep } }, data: { record: record as Prisma.InputJsonValue } })
    return done.count === 1
  }
  /** Bring a profile back into use for someone who returns: the row stays, with its history (M1A-PF box P05). */
  relink(id: string, data: { name: string; status: string; startedAt: Date; record: object }, tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.update({ where: { id }, data: { ...data, record: data.record as Prisma.InputJsonValue } })
  }
  addLedger(personId: string, entry: { at: Date; type: string; text: string }, tx?: Tx) {
    return (tx ?? this.prisma).profileLedgerEntry.create({ data: { personId, ...entry } })
  }
  addLedgerMany(rows: { personId: string; at: Date; type: string; text: string }[], tx?: Tx) {
    return (tx ?? this.prisma).profileLedgerEntry.createMany({ data: rows })
  }

  // ── work on a record after it was made (M1B) ──
  /** People with the nine items of personal data, for a list that prints them (the retirement list). */
  findManyFull(ids: string[], tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.findMany({ where: { id: { in: ids } } })
  }
  upkeeps(tx?: Tx) {
    return (tx ?? this.prisma).profileUpkeep.findMany({ orderBy: [{ sort: "asc" }, { no: "asc" }] })
  }
  upkeepsOf(personId: string, tx?: Tx) {
    return (tx ?? this.prisma).profileUpkeep.findMany({ where: { personId }, orderBy: [{ sort: "asc" }, { no: "asc" }] })
  }
  upkeep(no: string, tx?: Tx) {
    return (tx ?? this.prisma).profileUpkeep.findUnique({ where: { no } })
  }
  createUpkeep(data: { no: string; kind: string; personId: string | null; status: string; step: string | null; data: object; createdAt: Date; sort: number }, tx?: Tx) {
    return (tx ?? this.prisma).profileUpkeep.create({ data: { ...data, data: data.data as Prisma.InputJsonValue } })
  }
  /** Move an item on, only if it still waits at the step that was read: false when someone else moved it meanwhile. */
  async moveUpkeep(no: string, fromStep: string, next: { status: string; step: string | null; data: object }, tx?: Tx): Promise<boolean> {
    const done = await (tx ?? this.prisma).profileUpkeep.updateMany({ where: { no, step: fromStep }, data: { status: next.status, step: next.step, data: next.data as Prisma.InputJsonValue } })
    return done.count === 1
  }

  // ── user accounts ──
  accounts(tx?: Tx) {
    return (tx ?? this.prisma).profileAccount.findMany({ orderBy: [{ sort: "asc" }, { username: "asc" }] })
  }
  accountOf(personId: string, tx?: Tx) {
    return (tx ?? this.prisma).profileAccount.findUnique({ where: { personId } })
  }
  createAccount(data: { personId: string; username: string; status: string; createdBy: string; createdByName: string; createdAt: Date; sort: number }, tx?: Tx) {
    return (tx ?? this.prisma).profileAccount.create({ data })
  }
  createAccounts(rows: { personId: string; username: string; status: string; createdBy: string; createdByName: string; createdAt: Date; sort: number }[], tx?: Tx) {
    return (tx ?? this.prisma).profileAccount.createMany({ data: rows })
  }
  setAccountStatus(personId: string, status: string, tx?: Tx) {
    return (tx ?? this.prisma).profileAccount.updateMany({ where: { personId }, data: { status } })
  }
  async setting<T>(key: string, tx?: Tx): Promise<T | null> {
    const row = await (tx ?? this.prisma).profileSetting.findUnique({ where: { key } })
    return row ? (row.value as T) : null
  }
  setSetting(key: string, value: object, tx?: Tx) {
    return (tx ?? this.prisma).profileSetting.upsert({ where: { key }, create: { key, value: value as Prisma.InputJsonValue }, update: { value: value as Prisma.InputJsonValue } })
  }
  /** The next running number of a series, taken under a row lock so two requests never share one. */
  async nextNumber(key: string, tx: Tx): Promise<number> {
    await tx.$executeRaw`INSERT INTO number_series (key, next) VALUES (${key}, 1) ON CONFLICT (key) DO NOTHING`
    const rows = await tx.$queryRaw<{ next: number }[]>`SELECT next FROM number_series WHERE key = ${key} FOR UPDATE`
    const next = rows[0]!.next
    await tx.numberSeries.update({ where: { key }, data: { next: next + 1 } })
    return next
  }
  setNumber(key: string, next: number, tx: Tx) {
    return tx.numberSeries.upsert({ where: { key }, create: { key, next }, update: { next } })
  }

  async clear(tx?: Tx) {
    const db = tx ?? this.prisma
    await db.profileUpkeep.deleteMany()
    await db.profileAccount.deleteMany()
    await db.profileSetting.deleteMany()
    await db.profileLedgerEntry.deleteMany()
    await db.profilePerson.deleteMany()
  }
  transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work, { timeout: 60_000, maxWait: 20_000 })
  }
}

/** A JSON column left out is NULL in the database; an object is stored as it is. */
function toRow(d: PersonCreate) {
  const { personal, record, ...rest } = d
  return { ...rest, ...(personal ? { personal: personal as Prisma.InputJsonValue } : {}), ...(record ? { record: record as Prisma.InputJsonValue } : {}) }
}
