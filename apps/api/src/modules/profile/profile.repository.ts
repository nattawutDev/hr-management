import { Injectable } from "@nestjs/common"
import { PrismaService, type Tx } from "../../shared/prisma/prisma.service"

/** The only place that queries profile_* tables. No rules here. */
@Injectable()
export class ProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  list(tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.findMany({ orderBy: [{ sort: "asc" }, { id: "asc" }] })
  }
  find(id: string, tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.findUnique({ where: { id }, include: { ledger: { orderBy: { at: "desc" } } } })
  }
  findMany(ids: string[], tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.findMany({ where: { id: { in: ids } } })
  }
  count(tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.count()
  }
  create(data: { id: string; name: string; bornBe: number; startedAt: Date; education: string; skills: string[]; otherDept: string | null; status: string; viaCaseNo: string | null; avatarUrl: string | null; sort: number }, tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.create({ data })
  }
  setStatus(id: string, status: string, tx?: Tx) {
    return (tx ?? this.prisma).profilePerson.update({ where: { id }, data: { status } })
  }
  addLedger(personId: string, entry: { at: Date; type: string; text: string }, tx?: Tx) {
    return (tx ?? this.prisma).profileLedgerEntry.create({ data: { personId, ...entry } })
  }
  async clear(tx?: Tx) {
    await (tx ?? this.prisma).profileLedgerEntry.deleteMany()
    await (tx ?? this.prisma).profilePerson.deleteMany()
  }
}
