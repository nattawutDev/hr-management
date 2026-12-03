import type { MatchVacancyDto } from "@mofhr/contracts"
import { Briefcase } from "lucide-react"
import Link from "next/link"
import { cn } from "@/shared/lib/cn"
import { LinkPending } from "@/shared/ui/link-pending"
import { Pill } from "@/shared/ui/pill"
import { matchHref } from "./match-ui"

/** Every vacant post as a card to pick, each already saying how well the best person fits it. */
export function VacancyStrip({ vacancies, at }: { vacancies: MatchVacancyDto[]; at: string }) {
  return (
    <section aria-label="ตำแหน่งว่าง">
      <p className="text-muted mb-2 text-[13px]">
        ตำแหน่งว่าง <b className="text-ink font-semibold">{vacancies.length}</b> ตำแหน่ง · เลือกเพื่อดูผู้ที่เหมาะสม
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {vacancies.map((v) => {
          const on = v.no === at
          return (
            <li key={v.no}>
              <Link
                href={matchHref(v.no)}
                scroll={false}
                aria-current={on ? "true" : undefined}
                data-tip={v.best !== null ? `ผู้เหมาะสมที่สุด: ${v.bestName} (${v.best}%)` : "ยังไม่มีใครเข้าเกณฑ์"}
                className={cn(
                  "relative flex h-full flex-col gap-2 overflow-hidden rounded-card border px-4 py-3 transition-[background-color,border-color,box-shadow] duration-200",
                  on ? "border-primary bg-selected shadow-soft" : "border-line bg-surface hover:border-line-strong hover:shadow-soft",
                )}
              >
                <span className="flex items-start gap-3">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-full xl:hidden 2xl:grid", on ? "bg-primary text-primary-fg" : "bg-info-bg text-primary")}>
                    <Briefcase className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{v.fullTitle}</span>
                    <span className="text-muted block truncate text-xs">
                      {v.unitName} · เลขที่ {v.no}
                    </span>
                  </span>
                </span>
                <span className="mt-auto flex flex-wrap items-center justify-between gap-2">
                  {v.caseNo ? <Pill tone="warn">กำลังสรรหา {v.caseNo}</Pill> : <Pill tone="neutral">ยังไม่เริ่มสรรหา</Pill>}
                  <span className="text-xs">
                    {v.best !== null ? (
                      <>
                        <span className="text-muted">สูงสุด </span>
                        <b className={cn("tabular-nums", v.best >= 80 ? "text-ok" : v.best >= 65 ? "text-primary" : "text-warn")}>{v.best}%</b>
                      </>
                    ) : (
                      <span className="text-muted">ไม่มีผู้เข้าเกณฑ์</span>
                    )}
                  </span>
                </span>
                <LinkPending />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
