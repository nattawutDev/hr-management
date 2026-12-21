import "server-only"
import type { RoleKey, TaskDto } from "@mofhr/contracts"
import { api } from "./api"

const FEEDS = ["/recruitment/tasks", "/profile/records/tasks", "/profile/upkeep/tasks", "/org/changes/tasks", "/work/tasks", "/perf/tasks"]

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
  return { tasks: feeds.flat(), failed, feeds: FEEDS.length }
}

/**
 * Everything that waits for someone: steps of recruitment cases, of e-records (M1A), of their upkeep (M1B) and of
 * requests to change a post (M2B). Each task carries the screen it is done on. One feed failing does not empty the list.
 */
export async function allTasks(as?: RoleKey): Promise<TaskDto[]> {
  return (await tasksWithHealth(as)).tasks
}
