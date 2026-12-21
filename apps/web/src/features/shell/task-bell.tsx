"use client"

import type { TaskDto } from "@mofhr/contracts"
import { Bell, ChevronRight, Inbox } from "lucide-react"
import Link from "next/link"
import { cn } from "@/shared/lib/cn"
import { useAnchoredPopover } from "@/shared/ui/use-anchored-popover"

export interface LaneLoad {
  lane: string
  laneName: string
  count: number
}

/**
 * The bell of the Figma, made real, and the way to "งานของฉัน" now that the menu holds the modules only: it counts
 * the steps waiting for the current role and lists them. With none, it
 * says which roles the work waits on. It does not change the role: that lives in the account menu only.
 */
export function TaskBell({ mine, elsewhere }: { mine: TaskDto[]; elsewhere: LaneLoad[] }) {
  const { id, anchor, pop, open, close } = useAnchoredPopover()
  return (
    <>
      <button
        ref={anchor}
        type="button"
        popoverTarget={id}
        aria-label={mine.length ? `งานของฉัน รอคุณ ${mine.length} งาน` : "งานของฉัน ไม่มีงานรอคุณ"}
        data-tip={mine.length ? `งานของฉัน\nมี ${mine.length} งานรอคุณอยู่ คลิกเพื่อดู` : "งานของฉัน\nยังไม่มีงานรอคุณ"}
        className={cn("text-ink-2 hover:bg-surface-muted/80 relative grid size-10 place-items-center rounded-full transition-colors xl:rounded-lg", open && "bg-selected text-primary")}
      >
        <Bell className={cn("size-5", mine.length > 0 && "bell-ring")} aria-hidden />
        {mine.length ? (
          <span className="bg-danger-dot text-primary-fg ring-surface absolute top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] leading-none font-bold tabular-nums ring-2">
            {mine.length}
          </span>
        ) : null}
      </button>
      <div ref={pop} id={id} popover="auto" className="pop">
        <div className="glass-strong border-glass-edge shadow-float w-[min(400px,calc(100vw-24px))] overflow-hidden rounded-card border">
          <div className="border-glass-line flex items-center justify-between border-b px-4 py-3">
            <p className="font-semibold">งานของฉัน</p>
            <Link href="/tasks" onClick={close} className="text-primary text-[13px] font-semibold hover:underline">
              เปิดหน้างานของฉัน
            </Link>
          </div>
          {mine.length ? (
            <ul className="max-h-[60vh] overflow-y-auto p-1.5">
              {mine.map((t) => (
                <li key={`${t.kind}-${t.caseNo}-${t.step.id}`}>
                  <Link href={t.href} onClick={close} className="group hover:bg-selected flex items-start gap-3 rounded-control px-3 py-2.5 transition-colors">
                    <span className="bg-primary mt-1.5 size-2 shrink-0 rounded-full" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] leading-[1.5] font-medium">{t.title}</span>
                      <span className="text-muted block text-xs">
                        {t.positionTitle} · ทำที่หน้าจอ {t.screen}
                      </span>
                      {t.due && t.due.state !== "ok" ? <span className={cn("mt-0.5 block text-xs font-semibold", t.due.state === "late" ? "text-danger" : "text-warn")}>{t.due.text}</span> : null}
                    </span>
                    <ChevronRight className="text-faint group-hover:text-primary mt-0.5 size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 px-5 py-6 text-center">
              <span className="bg-ok-bg text-ok grid size-11 place-items-center rounded-full">
                <Inbox className="size-5" aria-hidden />
              </span>
              <p className="font-semibold">ไม่มีงานรอคุณ</p>
              {elsewhere.length ? (
                <>
                  <p className="text-muted text-[13px]">ขั้นตอนถัดไปรอบทบาทอื่นอยู่</p>
                  <ul className="mt-1 flex w-full flex-col gap-1.5">
                    {elsewhere.slice(0, 3).map((l) => (
                      <li key={l.lane} className="bg-surface/70 border-line flex items-center gap-3 rounded-control border px-3 py-2 text-left">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: `var(--lane-${l.lane})` }} aria-hidden />
                        <span className="min-w-0 flex-1 text-[13px] font-medium">{l.laneName}</span>
                        <span className="text-muted text-xs">รอ {l.count} งาน</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-muted text-[13px]">ระบบจะแจ้งที่นี่เมื่อถึงขั้นของคุณ</p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
