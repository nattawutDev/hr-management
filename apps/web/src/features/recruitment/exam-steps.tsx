import { EXAM_STEPS, type ExamStatus } from "@mofhr/contracts"
import { Check } from "lucide-react"
import { cn } from "@/shared/lib/cn"

/**
 * The five steps of a competitive exam (the SANHA guide's strip on screen 02), in our stepper's colours:
 * done green with a tick, the step under way navy with its number, the rest grey. Display only.
 */
export function ExamSteps({ step, status, className }: { step: number; status: ExamStatus; className?: string }) {
  const stopped = status === "cancelled"
  return (
    <ol className={cn("grid grid-cols-5", className)} aria-label="ขั้นตอนการสอบ">
      {EXAM_STEPS.map((name, i) => {
        const done = !stopped && (status === "done" || i < step)
        const now = !stopped && status === "open" && i === step
        return (
          <li key={name} className="relative flex flex-col items-center gap-1.5 px-1 text-center" aria-current={now ? "step" : undefined}>
            {i ? <span className={cn("absolute top-3 right-1/2 -left-1/2 h-0.5 -translate-y-1/2", done || now ? "bg-ok-dot" : "bg-line")} aria-hidden /> : null}
            {/* above the next step's connector, which starts at this circle's centre */}
            <span className={cn("relative z-[1] grid size-6 place-items-center rounded-full text-xs font-bold", done ? "bg-ok-dot text-primary-fg" : now ? "bg-primary text-primary-fg ring-selected ring-4" : "bg-surface border-line-strong text-muted border")}>
              {done ? <Check className="size-3.5" aria-label="เสร็จแล้ว" /> : i + 1}
            </span>
            <span className={cn("text-xs leading-snug", now ? "text-primary font-bold" : done ? "text-ink-2" : "text-muted")}>{name}</span>
          </li>
        )
      })}
    </ol>
  )
}
