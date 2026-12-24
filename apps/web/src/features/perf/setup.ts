import type { PerfRoundDto, PerfRoundSummaryDto } from "@mofhr/contracts"

/**
 * The set-up of a round as its pages, steps and buttons name it. `entry` is the name of the step's entry in the menu,
 * which its page's title and breadcrumb repeat; `name` is what a step or a button says of it. Not a client file: the
 * pages, which run on the server, read it.
 */
export const SETUP = {
  kpis: { name: "ตั้งค่าตัวชี้วัด", entry: "ตั้งค่าตัวชี้วัด/ข้อตกลง (KPI)" },
  competencies: { name: "ตั้งค่าสมรรถนะ", entry: "ตั้งค่าสมรรถนะ (Competency)" },
  forms: { name: "สร้างใบประเมิน", entry: "สร้างใบประเมินรายบุคคล" },
} as const
export type SetupStep = keyof typeof SETUP

/**
 * What is still to set before a round's forms can be made. The indicators and the competencies are free in order (the
 * meeting of 22 Dec 2026: whichever first, only that both are done), so while neither is done both are next.
 */
export const setupLeft = (r: Pick<PerfRoundDto, "setup">): ("kpis" | "competencies")[] => (["kpis", "competencies"] as const).filter((k) => !r.setup[k])

/** Where saving one of the two leads: to the other while it waits, else to the forms. */
export const setupAfter = (r: Pick<PerfRoundDto, "setup">, saved: "kpis" | "competencies"): SetupStep => setupLeft(r).find((k) => k !== saved) ?? "forms"

/** The round being set up, if any, and the one under way (else the newest), of `GET /perf`, which lists the newest first. */
export const roundsNow = (rounds: PerfRoundSummaryDto[]) => ({ setting: rounds.find((r) => r.stage === "setup"), current: rounds.find((r) => r.forms > 0 && r.stage !== "done") ?? rounds[0] })
