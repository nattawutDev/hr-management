import { Injectable } from "@nestjs/common"
import { PrismaService, type Tx } from "../../shared/prisma/prisma.service"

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
  update(no: string, data: { occupantId?: string | null; caseNo?: string | null }, tx?: Tx) {
    return (tx ?? this.prisma).orgPosition.update({ where: { no }, data })
  }
  createUnit(data: { id: string; parentId: string | null; name: string; headTitle: string; headPosNo: string | null; sort: number }, tx?: Tx) {
    return (tx ?? this.prisma).orgUnit.create({ data })
  }
  createPosition(data: { no: string; title: string; level: string; unitId: string; occupantId: string | null; sort: number }, tx?: Tx) {
    return (tx ?? this.prisma).orgPosition.create({ data })
  }
  async clear(tx?: Tx) {
    await (tx ?? this.prisma).orgPosition.deleteMany()
    await (tx ?? this.prisma).orgUnit.deleteMany()
  }
}
