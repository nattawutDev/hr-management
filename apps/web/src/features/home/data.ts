import "server-only"
import type { DashboardDto, OrgChangeSummaryDto, OrgChartDto, RecruitOverviewDto, RoleKey, TaskDto } from "@mofhr/contracts"
import { cache } from "react"
import { can } from "@/features/shell/role-views"
import { api } from "@/shared/lib/api"
import { tasksWithHealth } from "@/shared/lib/tasks"
import type { HomeFacts } from "./insights"

// What the home page reads. Each part of the page asks for what it needs and streams in when that has come, so
// every read is made once per request however many parts ask for it (React's cache). A read that fails gives null:
// the part that needed it leaves itself out and the rest of the page stands.

/** Every waiting task, and `down` when not one of the task feeds answered (the API cannot be reached). */
export const homeTasks = cache(async (): Promise<{ tasks: TaskDto[]; down: boolean }> => {
  const { tasks, failed, feeds } = await tasksWithHealth()
  return { tasks, down: failed === feeds }
})

const chart = cache(() => api<OrgChartDto>("/org/chart").catch(() => null))
const recruiting = cache(() => api<RecruitOverviewDto>("/insight/recruiting").catch(() => null))
const dashboard = cache(() => api<DashboardDto>("/insight/dashboard").catch(() => null))
const changes = cache(() =>
  api<{ requests: OrgChangeSummaryDto[] }>("/org/changes")
    .then((r) => r.requests)
    .catch(() => null),
)

/** The figures behind "สิ่งที่ควรรู้วันนี้" and the module cards: only what the role's own pages show. */
export const homeFacts = cache(async (role: RoleKey): Promise<HomeFacts> => {
  const [c, r, k, d] = await Promise.all([
    can(role, "org") ? chart() : null,
    can(role, "recruitment") ? recruiting() : null,
    can(role, "changes") ? changes() : null,
    can(role, "dashboard") ? dashboard() : null,
  ])
  const asked = [can(role, "org"), can(role, "recruitment"), can(role, "changes"), can(role, "dashboard")].filter(Boolean).length
  const got = [c, r, k, d].filter((x) => x !== null).length
  return { chart: c, recruiting: r, changes: k, dash: d, missing: asked - got, asked }
})
