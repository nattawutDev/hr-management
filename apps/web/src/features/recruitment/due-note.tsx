import type { StepDueDto } from "@mofhr/contracts"
import { AlarmClock, CalendarClock, TriangleAlert } from "lucide-react"
import { cn } from "@/shared/lib/cn"

const TONE: Record<StepDueDto["state"], string> = { late: "bg-danger-bg text-danger", soon: "bg-warn-bg text-warn", ok: "bg-info-bg text-primary" }
const WORD: Record<Exclude<StepDueDto["state"], "late">, string> = { soon: "ใกล้ถึงกำหนด", ok: "กำหนดเวลา" }

/**
 * A step's time limit in one line, for a row of a task list: the day, and how long is left or how far it has passed.
 * The flow asks the system to remind of these limits (the SA's M3B box B34); the prototype sends no e-mail, so the
 * task itself says it. The tone is never carried by colour alone: a late limit reads "เกินกำหนด" in its own words.
 */
export function DueLine({ due, className }: { due: StepDueDto; className?: string }) {
  const Icon = due.state === "late" ? TriangleAlert : due.kind === "event" ? CalendarClock : AlarmClock
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", TONE[due.state], className)} data-tip={due.basis}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {due.text}
    </span>
  )
}

/** The same limit on the task's own card, with the rule it comes from spelled out. */
export function DueBanner({ due }: { due: StepDueDto }) {
  const Icon = due.state === "late" ? TriangleAlert : due.kind === "event" ? CalendarClock : AlarmClock
  return (
    <div className={cn("flex items-start gap-3 rounded-control px-4 py-3 text-[13px]", TONE[due.state])} role="note" data-due={due.state}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p className="min-w-0">
        {/* a late limit already begins with the word: "เกินกำหนด 1 วันทำการ · …" */}
        <span className="font-semibold">{due.state === "late" ? due.text : `${WORD[due.state]}: ${due.text}`}</span>
        <span className="text-ink-2 block text-xs font-normal">{due.basis}</span>
      </p>
    </div>
  )
}
