import type { DashboardDto, PerfRoundDto, PerfRoundSummaryDto } from "@mofhr/contracts"
import { homeFacts } from "@/features/home/data"
import { buildInsights } from "@/features/home/insights"
import { CasesCard, CornerLink, DashCard, FillCard, InsightCard, PeopleCard, ScoreCard, TasksCard } from "@/features/insight/dash-cards"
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
 * sizes, see `features/insight/dash-cards.tsx`). Every figure is counted from the prototype's data.
 */
export default async function DashboardPage() {
  const role = await currentRole()
  const [d, round, feed, facts] = await Promise.all([api<DashboardDto>("/insight/dashboard"), scoredRound(), tasksWithHealth(), homeFacts(role)])
  const mine = feed.tasks.filter((t) => t.mine)
  const insight = buildInsights(role, facts, 1)[0] ?? null
  const now = new Date()
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(now)
  const date = new Intl.DateTimeFormat("th-TH", { dateStyle: "full", timeZone: "Asia/Bangkok" }).format(now)
  return (
    <>
      <PageHeader crumbs={[{ label: "ภาพรวมผู้บริหาร" }]} title="ภาพรวมผู้บริหาร" meta={<span>{date}</span>} actions={<MockTag>ข้อมูลสาธิต</MockTag>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-12">
        <ScoreCard round={round} className="xl:col-span-4" />
        <CasesCard cases={d.cases} vacant={d.vacant} vacancy={d.vacancy} canOpenList={can(role, "recruitment")} className="xl:col-span-4" />
        <FillCard d={d} className="md:col-span-2 xl:col-span-4" />
        <PeopleCard d={d} className="xl:col-span-4" />
        <DashCard title={`ผู้จะครบเกษียณ ภายใน พ.ศ. ${d.retiringWithinBe}`} aside={can(role, "people") ? <CornerLink href="/people" label="ดูทะเบียนประวัติทั้งหมด" /> : null} className="md:col-span-2 xl:col-span-5">
          <RetiringTable rows={d.retiring} withinBe={d.retiringWithinBe} today={today} canOpen={can(role, "people")} />
        </DashCard>
        <div className="flex flex-col gap-4 md:col-span-2 md:grid md:grid-cols-2 xl:col-span-3 xl:flex">
          <TasksCard tasks={mine} />
          <InsightCard insight={insight} className="xl:flex-1" />
        </div>
      </div>
    </>
  )
}
