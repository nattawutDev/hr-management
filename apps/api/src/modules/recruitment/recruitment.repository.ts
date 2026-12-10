import { Injectable } from "@nestjs/common"
import type { LaneKey } from "@mofhr/contracts"
import { iso, toDate } from "../../shared/dates"
import { PrismaService, type Tx } from "../../shared/prisma/prisma.service"
import type { CaseState, EligibleList } from "./flow/machine"

/** The only place that queries recruit_* tables and number_series. Loads and saves a case as a whole. */
@Injectable()
export class RecruitmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Outside a transaction the three reads go out side by side: one round trip instead of three.
  async load(no: string, tx?: Tx): Promise<CaseState | null> {
    const db = tx ?? this.prisma
    const read = [db.recruitCase.findUnique({ where: { no } }), db.recruitCandidate.findMany({ where: { caseNo: no }, orderBy: { no: "asc" } }), db.recruitCaseLog.findMany({ where: { caseNo: no }, orderBy: { seq: "asc" } })] as const
    const [row, candidates, log] = tx ? [await read[0], await read[1], await read[2]] : await Promise.all(read)
    return row ? toState({ ...row, candidates, log }) : null
  }

  async loadAll(): Promise<CaseState[]> {
    const [rows, candidates, log] = await Promise.all([
      this.prisma.recruitCase.findMany({ orderBy: { no: "asc" } }),
      this.prisma.recruitCandidate.findMany({ orderBy: { no: "asc" } }),
      this.prisma.recruitCaseLog.findMany({ orderBy: { seq: "asc" } }),
    ])
    return rows.map((r) => toState({ ...r, candidates: candidates.filter((c) => c.caseNo === r.no), log: log.filter((e) => e.caseNo === r.no) }))
  }

  /** The next running number of a series, taken under a row lock so two requests never share one. */
  async nextNumber(key: string, tx: Tx): Promise<number> {
    await tx.$executeRaw`INSERT INTO number_series (key, next) VALUES (${key}, 1) ON CONFLICT (key) DO NOTHING`
    const rows = await tx.$queryRaw<{ next: number }[]>`SELECT next FROM number_series WHERE key = ${key} FOR UPDATE`
    const next = rows[0]!.next
    await tx.numberSeries.update({ where: { key }, data: { next: next + 1 } })
    return next
  }

  async create(k: CaseState, tx: Tx): Promise<void> {
    await tx.recruitCase.create({ data: { no: k.no, positionNo: k.positionNo, status: k.status, outcome: k.outcome, tokens: k.tokens, lists: k.lists as object[], listIdx: k.listIdx, ptr: k.ptr, personId: k.personId, openedAt: toDate(k.openedAt) } })
    await this.save(k, snapshot(newlyCreated(k)), tx)
  }

  /**
   * Write the case back, touching only what changed since `before` was taken.
   * The update is conditional on the tokens still being what was read: if another request moved the
   * case meanwhile, nothing is written and false comes back. The log is append-only.
   */
  async save(k: CaseState, before: Snapshot, tx: Tx): Promise<boolean> {
    const done = await tx.recruitCase.updateMany({ where: { no: k.no, tokens: { equals: before.tokens } }, data: { status: k.status, outcome: k.outcome, tokens: k.tokens, listIdx: k.listIdx, ptr: k.ptr, personId: k.personId } })
    if (done.count !== 1) return false
    if (JSON.stringify(k.cands) !== before.cands) {
      const was = JSON.parse(before.cands) as CaseState["cands"]
      const sameList = was.length === k.cands.length && was.every((c, i) => c.no === k.cands[i]!.no && c.name === k.cands[i]!.name)
      if (sameList) {
        // the usual case: one or two candidates changed status, so update just those rows
        for (const c of k.cands.filter((c, i) => JSON.stringify(c) !== JSON.stringify(was[i]))) {
          await tx.recruitCandidate.update({ where: { caseNo_no: { caseNo: k.no, no: c.no } }, data: { status: c.status, score: c.score, rank: c.rank } })
        }
      } else {
        await tx.recruitCandidate.deleteMany({ where: { caseNo: k.no } })
        if (k.cands.length) await tx.recruitCandidate.createMany({ data: k.cands.map((c) => ({ caseNo: k.no, ...c })) })
      }
    }
    const fresh = k.log.slice(before.logged)
    if (fresh.length) await tx.recruitCaseLog.createMany({ data: fresh.map((e, i) => ({ caseNo: k.no, seq: before.logged + i + 1, box: e.box, by: e.by, at: toDate(e.at), choice: e.choice, side: e.side, ...(e.data ? { data: e.data } : {}) })) })
    return true
  }

  async clear(tx: Tx): Promise<void> {
    await tx.recruitCaseLog.deleteMany()
    await tx.recruitCandidate.deleteMany()
    await tx.recruitCase.deleteMany()
    await tx.numberSeries.deleteMany()
  }

  transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work, { timeout: 60_000, maxWait: 20_000 })
  }
}

/** What a case looked like when it was read: enough to write back only the difference. */
export interface Snapshot {
  tokens: string[]
  cands: string
  logged: number
}
export function snapshot(k: CaseState): Snapshot {
  return { tokens: [...k.tokens], cands: JSON.stringify(k.cands), logged: k.log.length }
}
/** A case that is not in the database yet has nothing logged and no candidates stored. */
function newlyCreated(k: CaseState): CaseState {
  return { ...k, cands: [], log: [] }
}

type CaseRow = NonNullable<Awaited<ReturnType<PrismaService["recruitCase"]["findUnique"]>>> & {
  candidates: { no: number; name: string; status: string; score: number | null; rank: number | null }[]
  log: { box: string; by: string; at: Date; choice: string | null; side: string[]; data: unknown }[]
}

function toState(row: CaseRow): CaseState {
  return {
    no: row.no, positionNo: row.positionNo, status: row.status as CaseState["status"], outcome: row.outcome, tokens: [...row.tokens],
    lists: row.lists as unknown as EligibleList[], listIdx: row.listIdx, ptr: row.ptr, personId: row.personId, openedAt: iso(row.openedAt),
    cands: row.candidates.map((c) => ({ no: c.no, name: c.name, status: c.status, score: c.score, rank: c.rank })),
    log: row.log.map((e) => ({ box: e.box, by: e.by as LaneKey, at: iso(e.at), choice: e.choice, side: e.side, data: (e.data ?? null) as Record<string, string> | null })),
  }
}
