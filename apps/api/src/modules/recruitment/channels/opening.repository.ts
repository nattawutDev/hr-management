import { Injectable } from "@nestjs/common"
import { PrismaService, type Tx } from "../../../shared/prisma/prisma.service"

export type OpeningRow = Awaited<ReturnType<OpeningRepository["list"]>>[number]
export type OpeningKind = "exam" | "expert" | "scholar"

/** The only place that queries recruit_opening. No rules here. */
@Injectable()
export class OpeningRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Newest first: the sort key is the negated time of creation. */
  list(kinds: OpeningKind[], tx?: Tx) {
    return (tx ?? this.prisma).recruitOpening.findMany({ where: { kind: { in: kinds } }, orderBy: [{ sort: "asc" }, { no: "asc" }] })
  }
  find(no: string, tx?: Tx) {
    return (tx ?? this.prisma).recruitOpening.findUnique({ where: { no } })
  }
  create(data: { no: string; kind: OpeningKind; positionNo: string | null; status: string; stage: number; data: object; createdAt: Date; sort: number }, tx?: Tx) {
    return (tx ?? this.prisma).recruitOpening.create({ data })
  }
  /** Changes a row only while it is still at `from`: two clicks racing cannot both win. */
  async move(no: string, from: { status: string; stage: number }, to: { status?: string; stage?: number; data?: object; positionNo?: string | null; personId?: string }, tx?: Tx): Promise<boolean> {
    const r = await (tx ?? this.prisma).recruitOpening.updateMany({ where: { no, status: from.status, stage: from.stage }, data: to })
    return r.count === 1
  }
  remove(no: string, tx?: Tx) {
    return (tx ?? this.prisma).recruitOpening.deleteMany({ where: { no } })
  }
  clear(tx?: Tx) {
    return (tx ?? this.prisma).recruitOpening.deleteMany()
  }
  transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work, { timeout: 60_000, maxWait: 20_000 })
  }
}
