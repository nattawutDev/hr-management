"use client"

import type { RoleKey } from "@mofhr/contracts"
import { ChevronRight, Menu, X } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useId, useRef } from "react"
import { cn } from "@/shared/lib/cn"
import { MockTag } from "@/shared/ui/pill"
import { type NavLeaf, isActive, navFor } from "./nav-items"
import { ROLE_VIEWS } from "./role-views"

/** Below 1280px the menu folds into a sheet that slides in from the left, grouped as on the bar, a line per page. */
export function MobileNav({ role, badges }: { role: RoleKey; badges: Record<string, number> }) {
  const id = useId()
  const sheet = useRef<HTMLDivElement>(null)
  const path = usePathname()
  const close = () => {
    if (sheet.current?.matches(":popover-open")) sheet.current.hidePopover()
  }
  useEffect(close, [path])
  const entries = navFor(role)

  const row = (item: NavLeaf, label = item.label) => {
    const on = isActive(item.href, path)
    const Icon = item.icon
    const badge = badges[item.href] ?? 0
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          onClick={close}
          aria-current={on ? "page" : undefined}
          className={cn("group flex items-center gap-3 rounded-card px-3 py-3 transition-colors", on ? "bg-primary text-primary-fg shadow-raised" : "hover:bg-surface/80")}
        >
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-control", on ? "bg-glass-dark-edge" : "bg-info-bg text-primary")}>
            <Icon className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 font-semibold">
              {label}
              {item.concept ? <MockTag>แนวคิด</MockTag> : null}
            </span>
            <span className={cn("block truncate text-xs", on ? "text-lavender-300" : "text-muted")}>{item.hint}</span>
          </span>
          {badge ? <span className="bg-danger-dot text-primary-fg grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold">{badge}</span> : null}
          <ChevronRight className={cn("size-4 shrink-0 transition-transform group-hover:translate-x-0.5", on ? "text-lavender-300" : "text-faint")} aria-hidden />
        </Link>
      </li>
    )
  }

  return (
    <>
      <button type="button" popoverTarget={id} aria-label="เปิดเมนู" className="text-ink-2 hover:bg-surface-muted/80 -ml-1.5 grid size-10 shrink-0 place-items-center rounded-full transition-colors xl:hidden">
        <Menu className="size-5" aria-hidden />
      </button>
      <div ref={sheet} id={id} popover="auto" className="sheet xl:hidden" aria-label="เมนูหลัก">
        <nav className="glass-strong border-glass-edge shadow-float flex h-full flex-col border-r">
          <div className="flex h-[68px] shrink-0 items-center gap-3 px-4">
            <Image src="/brand/mof-seal.png" alt="" width={36} height={36} />
            <span className="min-w-0 flex-1">
              <span className="text-primary block text-[15px] leading-[1.3] font-bold">MOF-HR</span>
              <span className="text-muted block truncate text-xs">{ROLE_VIEWS[role].short} · สำนักงานปลัดกระทรวงการคลัง</span>
            </span>
            <button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label="ปิดเมนู" className="hover:bg-surface-muted grid size-10 place-items-center rounded-full">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-6">
            {entries.map((e) =>
              e.kind === "leaf" ? (
                <ul key={e.href}>{row(e)}</ul>
              ) : (
                <section key={e.id} aria-label={e.label}>
                  <p className="text-muted px-3 pb-1 text-xs font-semibold">{e.label}</p>
                  <ul className="flex flex-col gap-1">{e.children.map((c) => row(c))}</ul>
                </section>
              ),
            )}
          </div>
        </nav>
      </div>
    </>
  )
}
