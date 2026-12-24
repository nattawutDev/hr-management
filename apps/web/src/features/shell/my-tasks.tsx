"use client"

import type { TaskDto } from "@mofhr/contracts"
import { ChevronRight, Inbox, ListTodo } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect } from "react"
import { cn } from "@/shared/lib/cn"
import { useAnchoredPopover } from "@/shared/ui/use-anchored-popover"
import { taskKey } from "./seen"

export interface LaneLoad {
  lane: string
  laneName: string
  count: number
}

/**
 * "งานของฉัน" in the top bar (the lead, 21 Dec 2026: "เอาเมนูงานของฉัน ไปใส่ header ดีกว่า"; until then it was the
 * second entry of the side menu, and the Figma's bell beside the search did the same work without a name). A named
 * button with the count of steps waiting for the current role; it opens their list, each a link to its screen, and
 * the page itself. With none, it says which roles the work waits on. It is lit on that page, as the menu entry was.
 * It does not change the role: that lives in the account menu only. On a phone it is the icon and the count.
 * Steps this browser has not opened yet (`fresh`, the keys of `seen.ts`, what the menu's badges count) come first and say
 * "ใหม่", on the button too (22 Dec 2026): a role whose menu lacks the system has no badge there, so work that reached a
 * director or the civil servant only made the count one larger.
 */
export function MyTasks({ mine, fresh, elsewhere }: { mine: TaskDto[]; fresh: string[]; elsewhere: LaneLoad[] }) {
  const isNew = (t: TaskDto) => fresh.includes(taskKey(t))
  const news = mine.filter(isNew).length
  const { id, anchor, pop, open, close } = useAnchoredPopover()
  const path = usePathname()
  const here = path === "/tasks"
  useEffect(close, [path, close])
  return (
    <>
      <button
        ref={anchor}
        type="button"
        popoverTarget={id}
        aria-expanded={open}
        aria-label={mine.length ? `งานของฉัน รอคุณ ${mine.length} งาน${news ? ` เข้ามาใหม่ ${news} งาน` : ""}` : "งานของฉัน ไม่มีงานรอคุณ"}
        data-tip={mine.length ? `งานของฉัน\nมี ${mine.length} งานรอคุณอยู่${news ? ` เข้ามาใหม่ ${news} งาน` : ""} คลิกเพื่อดู` : "งานของฉัน\nยังไม่มีงานรอคุณ"}
        className={cn(
          "relative grid size-10 shrink-0 place-items-center rounded-full transition-colors sm:flex sm:h-9 sm:w-auto sm:gap-2 sm:rounded-lg sm:pr-2 sm:pl-2.5",
          open ? "bg-selected text-primary" : here ? "bg-highlight-bg text-highlight" : "text-ink-2 hover:bg-surface-muted/80 hover:text-ink",
        )}
      >
        <ListTodo className="size-5 shrink-0" strokeWidth={here || open ? 2 : 1.75} aria-hidden />
        <span className={cn("hidden text-sm leading-[22px] whitespace-nowrap sm:inline", here ? "font-semibold" : "font-medium")}>งานของฉัน</span>
        {news ? <span className="bg-warn-bg text-warn hidden h-5 items-center rounded-full px-2 text-xs font-semibold whitespace-nowrap sm:inline-flex">ใหม่ {news}</span> : null}
        {mine.length ? (
          <span className="bg-danger-dot text-primary-fg ring-surface absolute -top-0.5 -right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[12px] leading-none font-bold tabular-nums ring-2 sm:static sm:h-5 sm:min-w-5 sm:px-1.5 sm:text-xs sm:ring-0">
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
              {mine.toSorted((a, b) => Number(isNew(b)) - Number(isNew(a))).map((t) => (
                <li key={`${t.kind}-${t.caseNo}-${t.step.id}`}>
                  <Link href={t.href} onClick={close} className="group hover:bg-selected flex items-start gap-3 rounded-control px-3 py-2.5 transition-colors">
                    <span className="bg-primary mt-1.5 size-2 shrink-0 rounded-full" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] leading-[1.5] font-medium">
                        {t.title}
                        {isNew(t) ? <span className="bg-warn-bg text-warn ml-1.5 inline-block rounded-full px-1.5 text-[12px] leading-[18px] font-semibold">ใหม่</span> : null}
                      </span>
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
