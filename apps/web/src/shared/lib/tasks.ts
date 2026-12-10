import "server-only"
import type { TaskDto } from "@mofhr/contracts"
import { api } from "./api"

/**
 * Everything that waits for someone: steps of recruitment cases, of e-records (M1A) and of requests to change a post
 * (M2B). Each task carries the screen it is done on. One feed failing does not empty the list.
 */
export async function allTasks(): Promise<TaskDto[]> {
  const feeds = await Promise.all(["/recruitment/tasks", "/profile/records/tasks", "/org/changes/tasks"].map((path) => api<TaskDto[]>(path).catch(() => [] as TaskDto[])))
  return feeds.flat()
}
