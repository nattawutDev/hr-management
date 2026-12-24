import type { RoleKey, TaskDto } from "@mofhr/contracts"
import { House } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { TOP_CRUMBS_ID } from "@/shared/lib/slots"
import { CommandPalette } from "./command-palette"
import { MobileNav } from "./mobile-nav"
import { type LaneLoad, MyTasks } from "./my-tasks"
import { systemFor } from "./nav-items"
import { ROLE_VIEWS } from "./role-views"
import { SystemMenu } from "./system-menu"
import { UserMenu } from "./user-menu"

/**
 * The top bar of the team's Figma side layout B (applied 21 Dec 2026), over the page beside the side menu:
 * the page's breadcrumb, then search, "งานของฉัน", System's gear and the person signed in, as frosted glass so
 * the page scrolls by underneath. "งานของฉัน" and the gear were menus of the side menu until the lead moved them
 * here the same day; "งานของฉัน" took the place of the Figma's bell, which did the same work without a name.
 * Below 1280px the side menu is gone: the bar starts with the drawer's button and the seal instead.
 */
export function TopBar({ role, mine, fresh, elsewhere, load, badges }: { role: RoleKey; mine: TaskDto[]; fresh: string[]; elsewhere: LaneLoad[]; load: Record<string, number>; badges: Record<string, number> }) {
  return (
    // Each role has its colour (its lane's colour in the SA flow): a thin band on top says whose screen this is.
    <header className="glass border-glass-line sticky top-0 z-20 border-b print:hidden" data-space={ROLE_VIEWS[role].space}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[var(--role)]" />
      <div className="flex h-16 items-center gap-2 px-4 lg:px-8 xl:gap-3">
        <span className="flex items-center xl:hidden">
          <MobileNav role={role} badges={badges} />
        </span>
        <Link href="/" data-tip="หน้าหลัก" aria-label="MOF-HR หน้าหลัก" className="flex shrink-0 items-center gap-3 rounded-control xl:hidden">
          <Image src="/brand/mof-seal.png" alt="ตรากระทรวงการคลัง" width={36} height={36} priority />
          <span className="hidden sm:block">
            <span className="text-primary block text-[15px] leading-[1.3] font-bold">MOF-HR</span>
            <span className="text-muted block text-xs">สำนักงานปลัดกระทรวงการคลัง</span>
          </span>
        </Link>
        {/* The page puts its breadcrumb here (shared/ui/top-crumbs.tsx); a page without one shows หน้าหลัก. */}
        <div id={TOP_CRUMBS_ID} className="hidden min-w-0 flex-1 items-center xl:flex">
          <span data-crumbs-fallback className="text-muted flex items-center gap-1 text-sm">
            <House className="size-3.5" aria-hidden />
            หน้าหลัก
          </span>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1 xl:ml-0 xl:gap-2">
          <CommandPalette role={role} />
          <MyTasks mine={mine} fresh={fresh} elsewhere={elsewhere} />
          {systemFor(role) ? <SystemMenu role={role} badges={badges} /> : null}
          <span className="bg-line mx-1 hidden h-7 w-px sm:block" aria-hidden />
          <UserMenu role={role} load={load} />
        </div>
      </div>
    </header>
  )
}
