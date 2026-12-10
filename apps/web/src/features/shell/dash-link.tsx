"use client"

import { ChartPie } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/shared/lib/cn"

/**
 * The executives' overview, as an icon beside the search and the bell: it is one page, not a menu, so it stands
 * with the other single things of the bar and leaves the menu to the three modules.
 */
export function DashLink() {
  const on = usePathname().startsWith("/insight/dashboard")
  return (
    <Link
      href="/insight/dashboard"
      aria-label="ภาพรวมผู้บริหาร"
      aria-current={on ? "page" : undefined}
      data-tip={"ภาพรวมผู้บริหาร\nอัตรากำลัง การเกษียณ และงานสรรหา"}
      className={cn("text-ink-2 hover:bg-surface-muted/80 grid size-10 place-items-center rounded-full transition-colors", on && "bg-selected text-primary")}
    >
      <ChartPie className="size-5" aria-hidden />
    </Link>
  )
}
