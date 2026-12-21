import { Injectable } from "@nestjs/common"
import type { Prisma } from "../../generated/prisma/client"
import { PrismaService, type Tx } from "../../shared/prisma/prisma.service"

export interface WorkRow {
  no: string
  system: string
  kind: string
  title: string
  personId: string | null
  status: string
  data: unknown
  createdAt: Date
  updatedAt: Date
  sort: number
}

/** The table of the work engine. Only this file touches it. */
@Injectable()
export class WorkRepository {
  constructor(private readonly prisma: PrismaService) {}

  all(system?: string, tx?: Tx): Promise<WorkRow[]> {
    return (tx ?? this.prisma).workCase.findMany({ where: system ? { system } : {}, orderBy: [{ sort: "desc" }, { no: "desc" }] })
  }
  one(no: string, tx?: Tx): Promise<WorkRow | null> {
    return (tx ?? this.prisma).workCase.findUnique({ where: { no } })
  }
  async lastNo(prefix: string, tx?: Tx): Promise<string | null> {
    const r = await (tx ?? this.prisma).workCase.findFirst({ where: { no: { startsWith: prefix } }, orderBy: { no: "desc" }, select: { no: true } })
    return r?.no ?? null
  }
  create(row: Omit<WorkRow, "data"> & { data: object }, tx?: Tx) {
    return (tx ?? this.prisma).workCase.create({ data: { ...row, data: row.data as Prisma.InputJsonValue } })
  }
  createMany(rows: (Omit<WorkRow, "data"> & { data: object })[], tx?: Tx) {
    return (tx ?? this.prisma).workCase.createMany({ data: rows.map((r) => ({ ...r, data: r.data as Prisma.InputJsonValue })) })
  }
  /** Move a piece of work on, only if nobody moved it since it was read (its version): false otherwise. */
  async move(no: string, version: number, next: { status: string; data: object; updatedAt: Date }, tx?: Tx): Promise<boolean> {
    const done = await (tx ?? this.prisma).workCase.updateMany({
      where: { no, data: { path: ["v"], equals: version } },
      data: { status: next.status, data: next.data as Prisma.InputJsonValue, updatedAt: next.updatedAt },
    })
    return done.count === 1
  }
  /** The systems that hold any work. */
  async systems(): Promise<string[]> {
    return (await this.prisma.workCase.findMany({ distinct: ["system"], select: { system: true } })).map((r) => r.system)
  }
  clear(tx: Tx) {
    return tx.workCase.deleteMany({})
  }
}
