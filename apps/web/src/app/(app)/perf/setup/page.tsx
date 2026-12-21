import type { PerfFormSummaryDto, PerfRoundDto, PerfRoundSummaryDto } from "@mofhr/contracts"
import { redirect } from "next/navigation"
import { api, currentRole } from "@/shared/lib/api"

/**
 * The menu's "ตั้งค่าตัวชี้วัด/ข้อตกลง (KPI)" (the SA's sheet "Side Bar", 21 Dec 2026: the first of the three periods of a
 * round) opens the part of it that is the role's: สบค. the next set-up step of the round being set up (else the
 * indicators of the round under way, else a new round); the person evaluated their own form, where the agreement is
 * made; anyone else the indicators passed down this round.
 */
export default async function PerfSetupPage() {
  const [{ rounds, mine }, role] = await Promise.all([api<{ rounds: PerfRoundSummaryDto[]; mine: PerfFormSummaryDto[] }>("/perf"), currentRole()])
  const current = rounds.find((r) => r.forms > 0 && r.stage !== "done") ?? rounds[0]
  if (role === "hr") {
    const setting = rounds.find((r) => r.stage === "setup")
    if (setting) {
      const r = await api<PerfRoundDto>(`/perf/${setting.no}`)
      const next = (["criteria", "kpis", "competencies", "forms"] as const).find((k) => !r.setup[k]) ?? "kpis"
      redirect(`/perf/${r.no}/${next}`)
    }
    redirect(current ? `/perf/${current.no}/kpis` : "/perf/new")
  }
  if (!current) redirect("/perf")
  const own = mine.find((f) => f.no.startsWith(`${current.no}-`))
  redirect(own ? `/perf/${current.no}/${own.person.id}` : `/perf/${current.no}/kpis`)
}
