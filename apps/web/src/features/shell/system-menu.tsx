"use client"

import type { RoleKey } from "@mofhr/contracts"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useMemo } from "react"
import { cn } from "@/shared/lib/cn"
import { useAnchoredPopover } from "@/shared/ui/use-anchored-popover"
import { type NavLeaf, type NavSoon, leafActive, systemFor } from "./nav-items"

/**
 * System as a settings menu: the gear of the top bar (the lead, 21 Dec 2026: "system ย้ายเป็นเมนูเหมือน setting";
 * until then it was the first module of the side menu). The team's Figma drew a gear there, which had been left out
 * while there was no settings page. It opens the pages of System this role may open and, greyed out, its systems
 * not built yet; it is lit while you are on one of its pages. The top bar draws it only for a role that has
 * something in it (`systemFor`).
 */
export function SystemMenu({ role, badges }: { role: RoleKey; badges: Record<string, number> }) {
  const group = useMemo(() => systemFor(role), [role])
  const { id, anchor, pop, open, close } = useAnchoredPopover()
  const path = usePathname()
  useEffect(close, [path, close])
  if (!group) return null
  const Icon = group.icon
  const here = group.children.some((c) => c.kind === "leaf" && leafActive(c, path))
  const count = group.children.reduce((s, c) => s + (c.kind === "leaf" ? (badges[c.href] ?? 0) : 0), 0)
  return (
    <>
      <button
        ref={anchor}
        type="button"
        popoverTarget={id}
        aria-expanded={open}
        aria-label={`${group.label} ตั้งค่าระบบ`}
        data-tip={`${group.label} · ตั้งค่าระบบ\n${group.hint}`}
        className={cn(
          "relative grid size-10 shrink-0 place-items-center rounded-full transition-colors sm:size-9 sm:rounded-lg",
          open ? "bg-selected text-primary" : here ? "bg-highlight-bg text-highlight" : "text-ink-2 hover:bg-surface-muted/80 hover:text-ink",
        )}
      >
        <Icon className="size-5" strokeWidth={here || open ? 2 : 1.75} aria-hidden />
        {count ? (
          <span className="bg-danger-dot text-primary-fg ring-surface absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] leading-none font-bold tabular-nums ring-2">
            {count}
            <span className="sr-only"> งานรออยู่</span>
          </span>
        ) : null}
      </button>
      <div ref={pop} id={id} popover="auto" className="pop">
        <div className="glass-strong border-glass-edge shadow-float w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-card border">
          <p className="border-glass-line flex items-baseline gap-1.5 border-b px-4 py-3">
            <span className="font-semibold">{group.label}</span>
            <span className="text-muted text-[13px]">· ตั้งค่าระบบ</span>
          </p>
          <ul className="flex flex-col gap-0.5 p-1.5">
            {group.children.map((c) => (c.kind === "leaf" ? <PageRow key={c.href} item={c} here={leafActive(c, path)} count={badges[c.href] ?? 0} onPick={close} /> : <SoonRow key={`soon:${c.label}`} item={c} />))}
          </ul>
        </div>
      </div>
    </>
  )
}

function PageRow({ item, here, count, onPick }: { item: NavLeaf; here: boolean; count: number; onPick: () => void }) {
  const Icon = item.icon
  return (
    <li>
      <Link
        href={item.href}
        onClick={onPick}
        aria-current={here ? "page" : undefined}
        className={cn("flex items-start gap-3 rounded-control px-3 py-2.5 transition-colors", here ? "bg-highlight-bg" : "hover:bg-selected")}
      >
        <span className="bg-info-bg text-primary grid size-8 shrink-0 place-items-center rounded-control">
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-[13px] leading-[1.5]", here ? "text-highlight font-semibold" : "font-medium")}>{item.label}</span>
          <span className="text-muted block text-xs">{item.hint}</span>
        </span>
        {count ? <span className="bg-warn-bg text-warn mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums">รอ {count}</span> : null}
      </Link>
    </li>
  )
}

/** A system of the plan not built yet, as in the side menu: greyed out with a "รอพัฒนา" tag, opening nothing. */
function SoonRow({ item }: { item: NavSoon }) {
  const Icon = item.icon
  return (
    <li>
      <span role="link" aria-disabled="true" tabIndex={0} className="text-faint flex cursor-not-allowed items-start gap-3 rounded-control px-3 py-2.5 select-none">
        <span className="bg-surface-muted grid size-8 shrink-0 place-items-center rounded-control">
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] leading-[1.5] font-medium">{item.label}</span>
          <span className="block text-xs">{item.hint}</span>
        </span>
        <span className="border-line mt-0.5 shrink-0 rounded-full border px-1.5 text-[11px] leading-4">รอพัฒนา</span>
      </span>
    </li>
  )
}
