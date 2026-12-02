import type { StageDto } from "@mofhr/contracts"
import { Check } from "lucide-react"
import { cn } from "@/shared/lib/cn"

/** Six stages across the top of a case, as the stepper on the team's W15 screen. */
export function StageStepper({ stages }: { stages: StageDto[] }) {
  return (
    <ol className="bg-surface border-line rounded-card grid grid-cols-2 gap-x-3 gap-y-4 border p-4 md:grid-cols-3 xl:grid-cols-6">
      {stages.map((s, i) => (
        <li key={s.name} className="min-w-0">
          <span className={cn("block h-1 rounded-full", s.state === "done" ? "bg-ok-dot" : s.state === "now" ? "bg-primary" : "bg-line")} />
          <span className="mt-2.5 flex items-start gap-2">
            <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold", s.state === "done" ? "bg-ok-dot text-primary-fg" : s.state === "now" ? "bg-primary text-primary-fg" : "border-line-strong text-muted border")}>
              {s.state === "done" ? <Check className="size-3.5" aria-label="เสร็จแล้ว" /> : i + 1}
            </span>
            <span className="min-w-0">
              <span className={cn("block text-[13px] leading-[1.45]", s.state === "todo" ? "text-muted" : "font-semibold")}>{s.name}</span>
              <span className="text-muted block text-xs">{s.note}</span>
            </span>
          </span>
        </li>
      ))}
    </ol>
  )
}
