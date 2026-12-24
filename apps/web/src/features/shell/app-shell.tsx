import { type TaskDto, laneName } from "@mofhr/contracts"
import { cookies } from "next/headers"
import type React from "react"
import type { ReactNode } from "react"
import { currentRole } from "@/shared/lib/api"
import { allTasks } from "@/shared/lib/tasks"
import { NAV_COOKIE, badgesFor } from "./nav-items"
import { ROLE_VIEWS } from "./role-views"
import { SEEN_COOKIE, readSeen, taskKey, taskPath } from "./seen"
import { SeenTracker } from "./seen-tracker"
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
  // the menus count the steps this browser has not opened yet (`seen.ts`); "งานของฉัน" in the top bar the role's whole
  // waiting work. A browser's first visit takes every step waiting now as its starting point, read as สบค., who sees all.
  const seen = readSeen(jar.get(SEEN_COOKIE)?.value)
  const known = seen ? [] : (role === "hr" ? tasks : await allTasks("hr")).map(taskKey)
  const fresh = seen ? mine.filter((t) => !seen.has(taskKey(t))) : []
  const badges = { ...badgesFor(role, fresh.map((t) => t.href)), "/tasks": mine.length }

  return (
    <div className="xl:flex" style={{ "--role": `var(--lane-${role})` } as React.CSSProperties}>
      {/* first in the tab order: past the menu and the top bar, to the page itself; off the screen until focused */}
      <a href="#content" className="bg-primary text-primary-fg shadow-float fixed top-3 left-3 z-[100] -translate-y-24 rounded-control px-4 py-2 text-sm font-semibold focus:translate-y-0">
        ข้ามไปเนื้อหา
      </a>
      <SeenTracker known={known} mine={mine.map((t) => ({ key: taskKey(t), path: taskPath(t.href) }))} fresh={fresh.map(taskKey)} />
      <SideNav role={role} badges={badges} folded={jar.get(NAV_COOKIE)?.value === "folded"} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar role={role} mine={mine} fresh={fresh.map(taskKey)} elsewhere={elsewhere} load={load} badges={badges} />
        <div id="content" tabIndex={-1} className="flex flex-1 scroll-mt-20 flex-col outline-none">
          {children}
        </div>
      </div>
    </div>
  )
}
