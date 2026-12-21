import { type TaskDto, laneName } from "@mofhr/contracts"
import { cookies } from "next/headers"
import type React from "react"
import type { ReactNode } from "react"
import { currentRole } from "@/shared/lib/api"
import { allTasks } from "@/shared/lib/tasks"
import { NAV_COOKIE, badgesFor } from "./nav-items"
import { ROLE_VIEWS } from "./role-views"
import { SideNav } from "./side-nav"
import type { LaneLoad } from "./my-tasks"
import { TopBar } from "./top-bar"

/**
 * The frame of every page: the side menu on the left, and beside it the top bar over the page (the team's Figma,
 * "Direction · Side Menu B", applied 21 Dec 2026; until then the menu ran across the top bar). The role and its
 * waiting work are read once here for both.
 */
export async function AppShell({ children }: { children: ReactNode }) {
  const [role, tasks, jar]: [Awaited<ReturnType<typeof currentRole>>, TaskDto[], Awaited<ReturnType<typeof cookies>>] = await Promise.all([currentRole(), allTasks(), cookies()])
  const mine = tasks.filter((t) => t.mine)
  const load: Record<string, number> = {}
  for (const t of tasks) load[t.step.lane] = (load[t.step.lane] ?? 0) + 1
  // Whom the work waits on, for the bell: only for roles that may see other roles' queues.
  const elsewhere: LaneLoad[] = Object.entries(load)
    .filter(([lane]) => lane !== role && ROLE_VIEWS[role].seesOthersQueue)
    .map(([lane, count]) => ({ lane, laneName: laneName(lane as TaskDto["step"]["lane"]), count }))
    .sort((a, b) => b.count - a.count)
  // the count on "งานของฉัน" in the top bar, and on each page of the menus that holds some of that work
  const badges = { ...badgesFor(role, mine.map((t) => t.href)), "/tasks": mine.length }

  return (
    <div className="xl:flex" style={{ "--role": `var(--lane-${role})` } as React.CSSProperties}>
      <SideNav role={role} badges={badges} folded={jar.get(NAV_COOKIE)?.value === "folded"} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar role={role} mine={mine} elsewhere={elsewhere} load={load} badges={badges} />
        {children}
      </div>
    </div>
  )
}
