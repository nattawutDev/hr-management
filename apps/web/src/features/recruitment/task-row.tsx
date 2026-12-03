import type { TaskDto } from "@mofhr/contracts"
import { ChevronRight } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"
import { BoxChip, LaneTag } from "@/shared/ui/lane"
import { LinkPending } from "@/shared/ui/link-pending"

/** One waiting step. The whole row opens its case — not just the small link at the end. */
export function TaskRow({ task: t, muted }: { task: TaskDto; muted?: boolean }) {
  return (
    <li>
      <Link
        href={`/recruitment/${t.caseNo}`}
        className={cn("group hover:bg-selected relative -mx-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-control px-3 py-3 transition-colors", muted && "opacity-90")}
      >
        <BoxChip id={t.step.id} />
        <span className="flow-text min-w-[240px] flex-1 font-medium" dangerouslySetInnerHTML={{ __html: t.step.text }} />
        <span className="text-muted text-[13px]">{t.positionTitle}</span>
        <LaneTag lane={t.step.lane} name={t.step.laneName} />
        <span className="text-primary flex items-center gap-0.5 text-[13px] font-semibold whitespace-nowrap">
          {muted ? "ดูงาน" : "เปิดงาน"} {t.caseNo}
          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </span>
        <LinkPending />
      </Link>
    </li>
  )
}

export function TaskList({ tasks, empty, muted }: { tasks: TaskDto[]; empty: ReactNode; muted?: boolean }) {
  if (!tasks.length) return <div className="text-muted text-[13px]">{empty}</div>
  return (
    <ul className="divide-line flex flex-col divide-y">
      {tasks.map((t) => (
        <TaskRow key={`${t.caseNo}-${t.step.id}`} task={t} muted={muted} />
      ))}
    </ul>
  )
}
