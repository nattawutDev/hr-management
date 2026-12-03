"use client"

import type { RoleKey, TaskDto } from "@mofhr/contracts"
import { Bell, ChevronRight, Inbox, LoaderCircle } from "lucide-react"
import Link from "next/link"
import { useState, useTransition } from "react"
import { cn } from "@/shared/lib/cn"
import { BoxChip } from "@/shared/ui/lane"
import { useAnchoredPopover } from "@/shared/ui/use-anchored-popover"
import { useSwitchRole } from "./use-switch-role"

export interface LaneLoad {
  lane: string
  laneName: string
  count: number
}

/** The bell of the Figma, made real: it counts the steps waiting for the current role and lists them. */
export function TaskBell({ mine, elsewhere }: { mine: TaskDto[]; elsewhere: LaneLoad[] }) {
  const { id, anchor, pop, open, close } = useAnchoredPopover()
  const switchRole = useSwitchRole()
  const [pending, start] = useTransition()
  const [target, setTarget] = useState<string | null>(null)
  const go = (lane: string) => {
    setTarget(lane)
    start(async () => {
      await switchRole(lane as RoleKey)
      setTarget(null)
    })
  }
  return (
    <>
      <button
        ref={anchor}
        type="button"
        popoverTarget={id}
        aria-label={mine.length ? `งานที่รอคุณ ${mine.length} งาน` : "งานที่รอคุณ ไม่มี"}
        data-tip={mine.length ? `มี ${mine.length} ขั้นตอนรอคุณอยู่ · คลิกเพื่อดู` : "ยังไม่มีงานรอคุณ"}
        className={cn("text-ink-2 hover:bg-surface-muted/80 relative grid size-10 place-items-center rounded-full transition-colors", open && "bg-selected text-primary")}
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
            <p className="font-semibold">งานที่รอคุณ</p>
            <Link href="/tasks" onClick={close} className="text-primary text-[13px] font-semibold hover:underline">
              ดูทั้งหมด
            </Link>
          </div>
          {mine.length ? (
            <ul className="max-h-[60vh] overflow-y-auto p-1.5">
              {mine.map((t) => (
                <li key={`${t.caseNo}-${t.step.id}`}>
                  <Link href={`/recruitment/${t.caseNo}`} onClick={close} className="group hover:bg-selected flex items-start gap-3 rounded-control px-3 py-2.5 transition-colors">
                    <BoxChip id={t.step.id} />
                    <span className="min-w-0 flex-1">
                      <span className="flow-text block text-[13px] leading-[1.5] font-medium" dangerouslySetInnerHTML={{ __html: t.step.text }} />
                      <span className="text-muted block text-xs">
                        งานสรรหา {t.caseNo} · {t.positionTitle}
                      </span>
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
                  <p className="text-muted text-[13px]">ขั้นตอนถัดไปรอบทบาทอื่นอยู่ สลับไปทำต่อได้เลย</p>
                  <ul className="mt-1 flex w-full flex-col gap-1.5">
                    {elsewhere.slice(0, 3).map((l) => (
                      <li key={l.lane}>
                        <button type="button" onClick={() => go(l.lane)} disabled={pending} className="bg-surface/70 border-line hover:border-line-strong hover:bg-surface flex w-full items-center gap-3 rounded-control border px-3 py-2 text-left transition-colors disabled:cursor-wait">
                          <span className="size-2.5 shrink-0 rounded-full" style={{ background: `var(--lane-${l.lane})` }} aria-hidden />
                          <span className="min-w-0 flex-1 text-[13px]">
                            <span className="block font-medium">{l.laneName}</span>
                            <span className="text-muted text-xs">รอ {l.count} งาน</span>
                          </span>
                          <span className="text-primary flex items-center gap-1 text-[13px] font-semibold">
                            {pending && target === l.lane ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
                            สลับไป
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-muted text-[13px]">ไม่มีงานสรรหาที่ค้างอยู่ในระบบ</p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
