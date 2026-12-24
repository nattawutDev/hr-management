import { Injectable } from "@nestjs/common"
import type { Prisma } from "../../generated/prisma/client"
import { PrismaService, type Tx } from "../../shared/prisma/prisma.service"

export interface UnitCreate {
  id: string
  parentId: string | null
  name: string
  kind: string
  headTitle: string
  headPosNo: string | null
  frameEmp: number | null
  framePerm: number | null
  frameTemp: number | null
  sort: number
}
export interface PositionCreate {
  no: string
  title: string
  level: string
  unitId: string
  occupantId: string | null
  roleTitle: string | null
  blockNote: string | null
  sort: number
}
export interface ChangeCreate {
  no: string
  kind: string
  positionNo: string | null
  unitId: string
  status: string
  step: string | null
  data: object
  effectiveAt: Date | null
  createdAt: Date
  sort: number
}

/** The only place that queries org_* tables. No rules here. */
@Injectable()
export class OrgRepository {
  constructor(private readonly prisma: PrismaService) {}

  units(tx?: Tx) {
    return (tx ?? this.prisma).orgUnit.findMany({ orderBy: { sort: "asc" } })
  }
  positions(tx?: Tx) {
    return (tx ?? this.prisma).orgPosition.findMany({ orderBy: { sort: "asc" } })
  }
  position(no: string, tx?: Tx) {
    return (tx ?? this.prisma).orgPosition.findUnique({ where: { no } })
  }
  countUnits(tx?: Tx) {
    return (tx ?? this.prisma).orgUnit.count()
  }
  update(no: string, data: { occupantId?: string | null; caseNo?: string | null; blockNote?: string | null; changeNo?: string | null; title?: string; level?: string; unitId?: string }, tx?: Tx) {
    return (tx ?? this.prisma).orgPosition.update({ where: { no }, data })
  }
  /** Keep a post by its note, only while nothing else is under way on it; false when something is. */
  async keep(no: string, note: string, tx: Tx): Promise<boolean> {
    const done = await tx.orgPosition.updateMany({ where: { no, caseNo: null, changeNo: null, OR: [{ blockNote: null }, { blockNote: note }] }, data: { blockNote: note } })
    return done.count === 1
  }
  async unkeep(no: string, note: string, tx: Tx): Promise<void> {
    await tx.orgPosition.updateMany({ where: { no, blockNote: note }, data: { blockNote: null } })
  }
  /** Take a vacant, free post for a request; false when it was taken meanwhile. */
  async holdForChange(no: string, changeNo: string, tx: Tx): Promise<boolean> {
    const done = await tx.orgPosition.updateMany({ where: { no, caseNo: null, changeNo: null }, data: { changeNo } })
    return done.count === 1
  }
  releaseChange(changeNo: string, tx: Tx) {
    return tx.orgPosition.updateMany({ where: { changeNo }, data: { changeNo: null } })
  }
  /** Seed: every row in one statement, so a reset over a slow link stays short. */
  createUnits(rows: UnitCreate[], tx?: Tx) {
    return (tx ?? this.prisma).orgUnit.createMany({ data: rows })
  }
  createPositions(rows: PositionCreate[], tx?: Tx) {
    return (tx ?? this.prisma).orgPosition.createMany({ data: rows })
  }

  // ── changes of the structure (M2B) ──
  changes(tx?: Tx) {
    return (tx ?? this.prisma).orgChange.findMany({ orderBy: [{ sort: "asc" }, { no: "asc" }] })
  }
  change(no: string, tx?: Tx) {
    return (tx ?? this.prisma).orgChange.findUnique({ where: { no } })
  }
  createChange(row: ChangeCreate, tx?: Tx) {
    return (tx ?? this.prisma).orgChange.create({ data: { ...row, data: row.data as Prisma.InputJsonValue } })
  }
  createChanges(rows: ChangeCreate[], tx?: Tx) {
    return (tx ?? this.prisma).orgChange.createMany({ data: rows.map((r) => ({ ...r, data: r.data as Prisma.InputJsonValue })) })
  }
  /** Move a request on, only if it still waits where it was read. */
  async moveChange(no: string, fromStep: string, to: { status: string; step: string | null; data: object; effectiveAt: Date | null }, tx: Tx): Promise<boolean> {
    const done = await tx.orgChange.updateMany({ where: { no, status: "open", step: fromStep }, data: { ...to, data: to.data as Prisma.InputJsonValue } })
    return done.count === 1
  }
  /** The next running number of a series, taken under a row lock so two requests never share one. */
  async nextNumber(key: string, tx: Tx): Promise<number> {
    await tx.$executeRaw`INSERT INTO number_series (key, next) VALUES (${key}, 1) ON CONFLICT (key) DO NOTHING`
    const rows = await tx.$queryRaw<{ next: number }[]>`SELECT next FROM number_series WHERE key = ${key} FOR UPDATE`
    const next = rows[0]!.next
    await tx.numberSeries.update({ where: { key }, data: { next: next + 1 } })
    return next
  }

  async clear(tx?: Tx) {
    const db = tx ?? this.prisma
    await db.orgChange.deleteMany()
    await db.orgPosition.deleteMany()
    await db.orgUnit.deleteMany()
  }
  transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work, { timeout: 60_000, maxWait: 20_000 })
  }
}
