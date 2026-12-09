"use client"

import { type MatchVacancyDto, holdLabel } from "@mofhr/contracts"
import { ArrowLeftRight, Briefcase } from "lucide-react"
import Link from "next/link"
import { cn } from "@/shared/lib/cn"
import { buttonClass } from "@/shared/ui/button"
import { LinkPending } from "@/shared/ui/link-pending"
import { Pill } from "@/shared/ui/pill"
import { useAnchoredPopover } from "@/shared/ui/use-anchored-popover"
import { listHref } from "./match-ui"

/** "เปลี่ยนตำแหน่ง": every vacant post in a menu, each saying how well its best person fits and whether it is free. */
export function VacancyPicker({ vacancies, at }: { vacancies: MatchVacancyDto[]; at: string }) {
  const { id, anchor, pop, open, close } = useAnchoredPopover(8, "end")
  return (
    <>
      <button ref={anchor} type="button" popoverTarget={id} className={buttonClass("outline", "sm", cn(open && "bg-selected"))} data-tip="เลือกตำแหน่งว่างอื่นมาจับคู่">
        <ArrowLeftRight className="size-4" aria-hidden />
        เปลี่ยนตำแหน่ง
      </button>
      <div ref={pop} id={id} popover="auto" className="pop">
        <div className="glass-strong border-glass-edge shadow-float w-[min(440px,calc(100vw-24px))] overflow-hidden rounded-card border p-2">
          <p className="text-muted px-2 pt-1 pb-2 text-xs font-semibold">ตำแหน่งว่าง {vacancies.length} ตำแหน่ง</p>
          <ul className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto">
            {vacancies.map((v) => (
              <li key={v.no}>
                <Link
                  href={listHref(v.no)}
                  onClick={close}
                  aria-current={v.no === at ? "true" : undefined}
                  className={cn("relative flex items-center gap-3 overflow-hidden rounded-control px-2.5 py-2 transition-colors", v.no === at ? "bg-selected" : "hover:bg-surface-muted")}
                >
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", v.no === at ? "bg-primary text-primary-fg" : "bg-info-bg text-primary")}>
                    <Briefcase className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{v.fullTitle}</span>
                    <span className="text-muted block truncate text-xs">
                      {v.unitName} · เลขที่ {v.no}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    {v.caseNo ? <Pill tone="warn">มี{holdLabel(v.caseNo)}</Pill> : <Pill tone="ok">พร้อมจับคู่</Pill>}
                    <span className="text-muted text-[11px]">{v.best !== null ? `สูงสุด ${v.best}%` : "ไม่มีผู้เข้าเกณฑ์"}</span>
                  </span>
                  <LinkPending />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}
