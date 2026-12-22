import "server-only"
import type { RoleKey, TaskDto } from "@mofhr/contracts"
import { mayOpen } from "./access"
import { api, currentRole } from "./api"

// the requests to change a post (M2B, "/org/changes/tasks") are set aside since 22 Dec 2026 (`SET_ASIDE` in role-views)
const FEEDS = ["/recruitment/tasks", "/profile/records/tasks", "/profile/upkeep/tasks", "/work/tasks", "/perf/tasks"]

/** The same list, with how many of its feeds could not be read: a page that says "nothing waits" must know it is so. */
export async function tasksWithHealth(as?: RoleKey): Promise<{ tasks: TaskDto[]; failed: number; feeds: number }> {
  let failed = 0
  const feeds = await Promise.all(
    FEEDS.map((path) =>
      api<TaskDto[]>(path, { as }).catch(() => {
        failed += 1
        return [] as TaskDto[]
      }),
    ),
  )
  // a step that waits for someone else is listed only where the role may open it; the role's own steps always are
  const role = as ?? (await currentRole())
  return { tasks: feeds.flat().filter((t) => t.mine || mayOpen(role, t.href)), failed, feeds: FEEDS.length }
}

/**
 * Everything that waits for someone: steps of recruitment cases, of e-records (M1A), of their upkeep (M1B) and of
 * requests to change a post (M2B). Each task carries the screen it is done on. One feed failing does not empty the list.
 */
export async function allTasks(as?: RoleKey): Promise<TaskDto[]> {
  return (await tasksWithHealth(as)).tasks
}
