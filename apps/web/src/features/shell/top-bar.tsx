import { type TaskDto, laneName } from "@mofhr/contracts"
import Image from "next/image"
import Link from "next/link"
import type React from "react"
import { currentRole } from "@/shared/lib/api"
import { allTasks } from "@/shared/lib/tasks"
import { CommandPalette } from "./command-palette"
import { DashLink } from "./dash-link"
import { MobileNav } from "./mobile-nav"
import { NavLinks } from "./nav-links"
import { type LaneLoad, TaskBell } from "./task-bell"
import { ROLE_VIEWS, can } from "./role-views"
import { UserMenu } from "./user-menu"

/**
 * The top bar of the team's Figma — seal and name, horizontal menu, then the person signed in — as frosted
 * glass, so the page scrolls by underneath it. The menu holds the modules only: the seal is the way home, the
 * bell is "งานของฉัน" (it counts and lists the steps that wait for the current role), and the executives' overview
 * is an icon beside them.
 */
export async function TopBar() {
  const [role, tasks]: [Awaited<ReturnType<typeof currentRole>>, TaskDto[]] = await Promise.all([currentRole(), allTasks()])
  const mine = tasks.filter((t) => t.mine)
  const load: Record<string, number> = {}
  for (const t of tasks) load[t.step.lane] = (load[t.step.lane] ?? 0) + 1
  // Whom the work waits on, for the bell: only for roles that may see other roles' queues.
  const elsewhere: LaneLoad[] = Object.entries(load)
    .filter(([lane]) => lane !== role && ROLE_VIEWS[role].seesOthersQueue)
    .map(([lane, count]) => ({ lane, laneName: laneName(lane as TaskDto["step"]["lane"]), count }))
    .sort((a, b) => b.count - a.count)
  const badges = { "/tasks": mine.length }

  return (
    // Each role has its colour (its lane's colour in the SA flow): a thin band on top says whose screen this is.
    <header className="glass border-glass-line sticky top-0 z-40 border-b print:hidden" style={{ "--role": `var(--lane-${role})` } as React.CSSProperties} data-space={ROLE_VIEWS[role].space}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[var(--role)]" />
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-stretch gap-2 px-4 lg:px-6 xl:gap-4">
        <span className="flex items-center xl:hidden">
          <MobileNav role={role} badges={badges} />
        </span>
        <Link href="/" data-tip="หน้าหลัก" aria-label="MOF-HR หน้าหลัก" className="flex shrink-0 items-center gap-3 rounded-control">
          <Image src="/brand/mof-seal.png" alt="ตรากระทรวงการคลัง" width={40} height={40} priority />
          <span className="hidden sm:block">
            <span className="text-primary block text-[15px] leading-[1.3] font-bold">MOF-HR</span>
            <span className="text-muted block text-xs">สำนักงานปลัดกระทรวงการคลัง</span>
          </span>
        </Link>
        <NavLinks role={role} badges={badges} />
        <div className="ml-auto flex shrink-0 items-center gap-1 xl:ml-0">
          <CommandPalette role={role} />
          {can(role, "dashboard") ? <DashLink /> : null}
          <TaskBell mine={mine} elsewhere={elsewhere} />
          <span className="bg-line mx-1 hidden h-7 w-px sm:block" aria-hidden />
          <UserMenu role={role} load={load} />
        </div>
      </div>
    </header>
  )
}
