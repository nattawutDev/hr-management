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
  /** The results of the evaluation forms that have one, by person and round (form PR2569-2-p05 → p05, "2569-2"). */
  async results(personId?: string, tx?: Tx): Promise<Map<string, Record<string, string>>> {
    const rows = await (tx ?? this.prisma).workCase.findMany({ where: { system: "perf", kind: "form", personId: personId ?? { not: null } }, select: { no: true, personId: true, data: true } })
    const out = new Map<string, Record<string, string>>()
    for (const r of rows) {
      const round = /^PR(\d{4}-\d)-/.exec(r.no)?.[1]
      const level = (r.data as { level?: string | null } | null)?.level
      if (round && level && r.personId) out.set(r.personId, { ...out.get(r.personId), [round]: level })
    }
    return out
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
  transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work, { timeout: 60_000, maxWait: 20_000 })
  }
  /**
   * Write the post a person is leaving into every piece of work about them that names none yet, so that its papers go on
   * saying the post it was done in. One statement, whatever the number; a step taken from an older reading is refused.
   */
  async keepPost(personId: string, was: object, tx: Tx): Promise<void> {
    await tx.$executeRaw`UPDATE work_case SET data = jsonb_set(jsonb_set(data, '{was}', ${JSON.stringify(was)}::jsonb), '{v}', to_jsonb(COALESCE((data->>'v')::int, 0) + 1)) WHERE person_id = ${personId} AND system <> 'perf' AND NOT jsonb_exists(data, 'was')`
  }
  /** The systems that hold any work. */
  async systems(): Promise<string[]> {
    return (await this.prisma.workCase.findMany({ distinct: ["system"], select: { system: true } })).map((r) => r.system)
  }
  clear(tx: Tx) {
    return tx.workCase.deleteMany({})
  }
}
