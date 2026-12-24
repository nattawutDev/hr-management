import type { PerfRoundSummaryDto } from "@mofhr/contracts"
import { redirect } from "next/navigation"
import { roundsNow } from "@/features/perf/setup"
import { api, currentRole } from "@/shared/lib/api"

/**
 * The menu's "ตั้งค่าสมรรถนะ (Competency)", an entry of its own beside the indicators' (the meeting of 22 Dec 2026): สบค.
 * sets the competencies of the round being set up; with none, and for the evaluator, those of the round under way, to
 * read. With no round yet สบค. sets one up first.
 */
export default async function CompetencySetupPage() {
  const [{ rounds }, role] = await Promise.all([api<{ rounds: PerfRoundSummaryDto[] }>("/perf"), currentRole()])
  const { setting, current } = roundsNow(rounds)
  const round = role === "hr" ? (setting ?? current) : current
  redirect(round ? `/perf/${round.no}/competencies` : role === "hr" ? "/perf/new" : "/perf")
}
