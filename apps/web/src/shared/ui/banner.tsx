import { Info, TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"

/** A note set off from the page: lavender for information, sand for something that needs a decision. */
export function Banner({ tone = "info", children, className }: { tone?: "info" | "warn"; children: ReactNode; className?: string }) {
  const warn = tone === "warn"
  const Icon = warn ? TriangleAlert : Info
  return (
    <div className={cn("flex items-start gap-3 rounded-control border-l-4 px-4 py-3 text-[13px]", warn ? "bg-sand border-warn-dot text-warn" : "bg-info-bg border-primary text-primary", className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 font-medium">{children}</div>
    </div>
  )
}
