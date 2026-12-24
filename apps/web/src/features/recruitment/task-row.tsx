import type { TaskDto } from "@mofhr/contracts"
import { ArrowLeftRight, ChevronRight, ClipboardList, FileClock, IdCard, ListChecks, type LucideIcon, MonitorSmartphone } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"
import { LaneTag } from "@/shared/ui/lane"
import { DueLine } from "./due-note"
import { LinkPending } from "@/shared/ui/link-pending"
import { NameOrText } from "@/shared/ui/person-name"

const KIND: Record<TaskDto["kind"], { icon: LucideIcon; name: string }> = {
  recruit: { icon: ClipboardList, name: "สรรหาและบรรจุ" },
  record: { icon: IdCard, name: "ทะเบียนประวัติ" },
  upkeep: { icon: FileClock, name: "ปรับปรุงทะเบียนประวัติ" },
  change: { icon: ArrowLeftRight, name: "โครงสร้างและอัตรากำลัง" },
  // the seven systems of the work engine: the row names its system from the task's screen
  work: { icon: ListChecks, name: "" },
}

/**
 * One waiting task: what to do, what it is about, and the screen it is done on. The whole row opens that screen.
 * (Until 9 Dec 2026 the row showed the flow's box number and text; the reviewers asked for the task instead.)
 */
export function TaskRow({ task: t, muted }: { task: TaskDto; muted?: boolean }) {
  const k = KIND[t.kind]
  return (
    <li>
      <Link href={t.href} className={cn("group hover:bg-selected relative -mx-3 flex items-start gap-3 rounded-control px-3 py-3 transition-colors")}>
        <span className="bg-info-bg text-primary mt-0.5 grid size-9 shrink-0 place-items-center rounded-control" data-tip={k.name || t.screen}>
          <k.icon className="size-[18px]" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14.5px] leading-[1.5] font-semibold">{t.title}</span>
          <span className="text-muted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px]">
            <span>
              <NameOrText text={t.positionTitle} />
            </span>
            <span className="inline-flex items-center gap-1" data-tip="หน้าจอที่ใช้ทำงานนี้">
              <MonitorSmartphone className="size-3.5" aria-hidden />
              ทำที่หน้าจอ {t.screen}
            </span>
            {t.due ? <DueLine due={t.due} /> : null}
          </span>
        </span>
        <span className="mt-1 hidden shrink-0 sm:block">
          <LaneTag lane={t.step.lane} name={t.step.laneName} />
        </span>
        <span className="text-primary mt-1 flex shrink-0 items-center gap-0.5 text-[13px] font-semibold whitespace-nowrap">
          {muted ? "เปิดดู" : "ไปทำงานนี้"}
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
        <TaskRow key={`${t.kind}-${t.caseNo}-${t.step.id}`} task={t} muted={muted} />
      ))}
    </ul>
  )
}
