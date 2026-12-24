// Every system's papers, by box. A system without a file here has no papers yet. Pure.
import type { DocSampleDto, WorkSystemKey } from "@mofhr/contracts"
import { CAREER, DECOR, EXIT, QUAL, RELOCATE, WORKFORCE } from "./career"
import { DEVELOP, HIPPS, PAY, PROBATION } from "./develop"
import { APPEAL, DISCIPLINE_PAPERS, GRIEVANCE } from "./discipline"
import { LEAVE, TIME } from "./leave"
import { OVERTIME } from "./overtime"
import { type PaperCtx, type SystemPapers, dress } from "./paper"

export { type PaperCtx, careerOrderNo, exitOrderNo, longDate, moveOrderNo, postTitle } from "./paper"

const PAPERS: Partial<Record<WorkSystemKey, SystemPapers>> = {
  develop: DEVELOP,
  probation: PROBATION,
  hipps: HIPPS,
  pay: PAY,
  discipline: DISCIPLINE_PAPERS,
  grievance: GRIEVANCE,
  appeal: APPEAL,
  time: TIME,
  leave: LEAVE,
  career: CAREER,
  qual: QUAL,
  decor: DECOR,
  exit: EXIT,
  workforce: WORKFORCE,
  relocate: RELOCATE,
  overtime: OVERTIME,
}

/** The papers of one box of one system, dressed as signed papers are; none for a box without papers. */
export function papersOf(system: WorkSystemKey, box: string, c: PaperCtx): DocSampleDto[] {
  const fn = PAPERS[system]?.[box]
  return fn ? fn(c, box).map((d) => dress(d, c)) : []
}

/** The boxes of a system that have papers (for the spec). */
export const paperBoxes = (system: WorkSystemKey): string[] => Object.keys(PAPERS[system] ?? {})
