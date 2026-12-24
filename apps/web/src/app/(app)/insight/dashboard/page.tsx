import type { DashboardDto, PerfRoundDto, PerfRoundSummaryDto } from "@mofhr/contracts"
import { cookies } from "next/headers"
import { homeFacts } from "@/features/home/data"
import { buildInsights } from "@/features/home/insights"
import { DashBoard, DashEdit, DashEditButton } from "@/features/insight/dash-board"
import { CasesCard, CornerLink, DashCard, FillCard, InsightCard, PeopleCard, ScoreCard, TasksCard } from "@/features/insight/dash-cards"
import { dashCookie, readLayout } from "@/features/insight/dash-layout"
import { RetiringTable } from "@/features/insight/dash-retiring"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { tasksWithHealth } from "@/shared/lib/tasks"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

/** A round all of whose forms are through: from the committee's screening on, its scores stand. */
const SCORED = new Set(["screening", "approval", "filing", "announce", "done"])

/** The newest round with its scores, or null when no round has got that far (or the evaluation cannot be read). */
async function scoredRound(): Promise<PerfRoundDto | null> {
  const list = await api<{ rounds: PerfRoundSummaryDto[] }>("/perf").catch(() => null)
  const at = list?.rounds.find((r) => SCORED.has(r.stage))
  return at ? api<PerfRoundDto>(`/perf/${at.no}`).catch(() => null) : null
}

/**
 * The executive dashboard, laid out after the lead's reference of 21 Dec 2026 (an HR overview of cards of mixed
 * sizes, see `features/insight/dash-cards.tsx`). Every figure is counted from the prototype's data. Each role arranges
 * its own page as an iPhone's widgets (`dash-board.tsx`), so every card is drawn here in each size it comes in.
 */
export default async function DashboardPage() {
  const role = await currentRole()
  const [d, round, feed, facts] = await Promise.all([api<DashboardDto>("/insight/dashboard"), scoredRound(), tasksWithHealth(), homeFacts(role)])
  // a director's overview is of their own division: its people's scores only, as the figures beside them
  const units = d.scope ? new Set(d.scope.units) : null
  const scoped = round && units ? { ...round, formsList: round.formsList.filter((f) => units.has(f.person.unit)), results: round.results && { ...round.results, byUnit: round.results.byUnit.filter((u) => units.has(u.unit)) } } : round
  const mine = feed.tasks.filter((t) => t.mine)
  const insight = buildInsights(role, facts, 1)[0] ?? null
  const now = new Date()
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(now)
  const date = new Intl.DateTimeFormat("th-TH", { dateStyle: "full", timeZone: "Asia/Bangkok" }).format(now)
  const score = scoped?.formsList.length ? scoped : null
  const cases = { cases: d.cases, vacant: d.vacant, vacancy: d.vacancy, canOpenList: can(role, "cases") }
  const retiring = (size: "m" | "l" | "w") => (
    <DashCard title={`ผู้จะครบเกษียณ ภายใน พ.ศ. ${d.retiringWithinBe}`} aside={can(role, "profile") ? <CornerLink href="/people" label="ดูทะเบียนประวัติทั้งหมด" /> : null}>
      <RetiringTable rows={d.retiring} withinBe={d.retiringWithinBe} today={today} canOpen={can(role, "profile")} size={size} />
    </DashCard>
  )
  const start = readLayout((await cookies()).get(dashCookie(role))?.value)
  return (
    <DashEdit key={role} role={role} start={start}>
      <PageHeader crumbs={[{ label: "ภาพรวมผู้บริหาร" }]} title="ภาพรวมผู้บริหาร" meta={<span>{d.scope ? `${d.scope.name} · ${date}` : date}</span>} actions={<><MockTag>ข้อมูลสาธิต</MockTag><DashEditButton /></>} />
      <DashBoard
        views={{
          score: { s: <ScoreCard round={score} size="s" />, m: <ScoreCard round={score} size="m" /> },
          cases: { s: <CasesCard {...cases} size="s" />, m: <CasesCard {...cases} size="m" /> },
          fill: { s: <FillCard d={d} size="s" />, m: <FillCard d={d} size="m" />, w: <FillCard d={d} size="w" /> },
          people: { s: <PeopleCard d={d} size="s" />, m: <PeopleCard d={d} size="m" /> },
          retiring: { m: retiring("m"), l: retiring("l"), w: retiring("w") },
          tasks: { s: <TasksCard tasks={mine} size="s" />, m: <TasksCard tasks={mine} size="m" />, l: <TasksCard tasks={mine} size="l" /> },
          insight: { s: <InsightCard insight={insight} />, b: <InsightCard insight={insight} /> },
        }}
      />
    </DashEdit>
  )
}
