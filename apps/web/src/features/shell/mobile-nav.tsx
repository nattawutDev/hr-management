"use client"

import type { RoleKey } from "@mofhr/contracts"
import { Menu, X } from "lucide-react"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useEffect, useId, useMemo, useRef } from "react"
import { menuFor } from "./nav-items"
import { ROLE_VIEWS } from "./role-views"
import { NavTree } from "./side-nav"

/**
 * Below 1280px the menu folds into a sheet that slides in from the left. Since 21 Dec 2026 it holds the very tree of
 * the side column (`NavTree`: tiles, one menu open at a time, systems not built yet folded away), with home on top,
 * so a phone, a tablet and a desktop show one menu; until then it listed every page at once as a large card.
 * "งานของฉัน" and System are not in it: the top bar holds them at every width.
 */
export function MobileNav({ role, badges }: { role: RoleKey; badges: Record<string, number> }) {
  const id = useId()
  const sheet = useRef<HTMLDivElement>(null)
  const path = usePathname()
  const close = () => {
    if (sheet.current?.matches(":popover-open")) sheet.current.hidePopover()
  }
  useEffect(close, [path])
  const entries = useMemo(() => menuFor(role), [role])

  return (
    <>
      <button type="button" popoverTarget={id} aria-label="เปิดเมนู" className="text-ink-2 hover:bg-surface-muted/80 -ml-1.5 grid size-10 shrink-0 place-items-center rounded-full transition-colors xl:hidden">
        <Menu className="size-5" aria-hidden />
      </button>
      <div ref={sheet} id={id} popover="auto" className="sheet xl:hidden" aria-label="เมนูหลัก">
        <nav className="bg-surface border-line shadow-float flex h-full flex-col border-r">
          <div className="border-line flex h-16 shrink-0 items-center gap-2.5 border-b pr-2 pl-4">
            <Image src="/brand/mof-seal.png" alt="" width={34} height={34} />
            <span className="min-w-0 flex-1">
              <span className="text-primary block text-base leading-6 font-bold tracking-wide">MOF-HR</span>
              <span className="text-muted block truncate text-xs leading-4">{ROLE_VIEWS[role].short} · สำนักงานปลัดกระทรวงการคลัง</span>
            </span>
            <button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label="ปิดเมนู" className="nav-row text-muted hover:bg-surface-muted hover:text-ink grid size-10 place-items-center rounded-full transition-colors">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div className="nav-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <p className="text-muted px-2 pt-5 pb-2 text-xs leading-4 font-medium tracking-wide">เมนูหลัก</p>
            <NavTree entries={entries} path={path} badges={badges} onGo={close} />
          </div>
        </nav>
      </div>
    </>
  )
}
