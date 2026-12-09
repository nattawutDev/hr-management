import { Injectable } from "@nestjs/common"
import { PrismaService, type Tx } from "../../shared/prisma/prisma.service"

export type NominationRow = Awaited<ReturnType<InsightRepository["nominations"]>>[number]
type NominationChange = Partial<{ status: string; decidedAt: Date; importedAt: Date; personId: string }>

/** The only place that queries insight_* tables. No rules here. */
@Injectable()
export class InsightRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Newest first: the sort key is the negated time of creation. */
  nominations(tx?: Tx) {
    return (tx ?? this.prisma).insightNomination.findMany({ orderBy: [{ sort: "asc" }, { id: "asc" }] })
  }
  nomination(id: string, tx?: Tx) {
    return (tx ?? this.prisma).insightNomination.findUnique({ where: { id } })
  }
  create(data: { positionNo: string; personKey: string; personName: string; deptKey: string; deptName: string; score: number; status: string; byRole: string; createdAt: Date; sort: number }, tx?: Tx) {
    return (tx ?? this.prisma).insightNomination.create({ data })
  }
  /** Changes a row only while it is still in one of `from`: two clicks racing cannot both win. */
  async advance(id: string, from: string[], data: NominationChange, tx?: Tx): Promise<boolean> {
    const r = await (tx ?? this.prisma).insightNomination.updateMany({ where: { id, status: { in: from } }, data })
    return r.count === 1
  }
  clear(tx?: Tx) {
    return (tx ?? this.prisma).insightNomination.deleteMany()
  }
  transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work, { timeout: 60_000, maxWait: 20_000 })
  }
}
