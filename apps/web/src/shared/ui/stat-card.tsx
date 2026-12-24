import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"
import { Card } from "./card"

/**
 * A figure on a white card of its own: the number with its unit, what it counts, then one line more (its change
 * against the month before, or a second fact) on a line of its own, so that cards side by side stay even whatever the
 * length of the number. Its icon stands in a box at the right. First drawn for ค่าล่วงเวลา (22 Dec 2026).
 */
export function StatCard({ value, unit, label, ink = "text-ink", icon: Icon, tip, className, children }: { value: ReactNode; unit?: string; label: string; ink?: string; icon?: LucideIcon; tip?: string; className?: string; children?: ReactNode }) {
  return (
    <Card className={cn("flex items-start justify-between gap-3 max-sm:p-4", className)}>
      <div className="min-w-0 flex-1" data-tip={tip}>
        <p className="flex items-baseline gap-1.5">
          <span className={cn("text-[22px] leading-[1.2] font-bold tabular-nums sm:text-[26px]", ink)}>{value}</span>
          {unit ? <span className="text-muted text-[13px]">{unit}</span> : null}
        </p>
        <p className="text-ink-2 mt-1 text-[14px] leading-[1.4]">{label}</p>
        {children}
      </div>
      {Icon ? (
        <span className="border-line bg-surface shadow-soft grid size-10 shrink-0 place-items-center rounded-control border max-sm:hidden" aria-hidden>
          <Icon className="text-ink-2 size-5" />
        </span>
      ) : null}
    </Card>
  )
}
