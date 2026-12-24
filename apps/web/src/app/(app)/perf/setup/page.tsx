import type { PerfFormSummaryDto, PerfRoundSummaryDto } from "@mofhr/contracts"
import { redirect } from "next/navigation"
import { roundsNow } from "@/features/perf/setup"
import { api, currentRole } from "@/shared/lib/api"

/**
 * The menu's "ตั้งค่าตัวชี้วัด/ข้อตกลง (KPI)" (the SA's sheet "Side Bar", 21 Dec 2026: the first of the three periods of a
 * round) opens the part of it that is the role's: สบค. the indicators of the round being set up, or its forms once the
 * competencies are set as well (they have an entry of their own, `setup/competencies`); with none being set up, the
 * indicators of the round under way, else a new round. The person evaluated opens their own form, where the agreement is
 * made; anyone else the indicators passed down this round.
 */
export default async function PerfSetupPage() {
  const [{ rounds, mine }, role] = await Promise.all([api<{ rounds: PerfRoundSummaryDto[]; mine: PerfFormSummaryDto[] }>("/perf"), currentRole()])
  const { setting, current } = roundsNow(rounds)
  if (role === "hr") {
    if (setting) redirect(`/perf/${setting.no}/${setting.waiting.some((w) => w.key === "forms") ? "forms" : "kpis"}`)
    redirect(current ? `/perf/${current.no}/kpis` : "/perf/new")
  }
  if (!current) redirect("/perf")
  const own = mine.find((f) => f.no.startsWith(`${current.no}-`))
  redirect(own ? `/perf/${current.no}/${own.person.id}` : `/perf/${current.no}/kpis`)
}
