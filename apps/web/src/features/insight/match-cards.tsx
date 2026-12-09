import type { MatchCandidateDto, PositionDto } from "@mofhr/contracts"
import { ChevronRight, Star, Users } from "lucide-react"
import Link from "next/link"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Card } from "@/shared/ui/card"
import { LinkPending } from "@/shared/ui/link-pending"
import { Pill } from "@/shared/ui/pill"
import { NOMINATION, compareHref, deptShort, listHref } from "./match-ui"
import { ScoreRing } from "./score-ring"

/**
 * The people being compared (SANHA 01b ②): a card per person; clicking one changes whose match the other columns
 * show, on the same page. "ดูรายชื่อทั้งหมด" goes back to the list.
 */
export function MatchCards({ list, pick, position, keys, rankOf, total }: { list: MatchCandidateDto[]; pick: MatchCandidateDto; position: PositionDto; keys: string[] | null; rankOf: (c: MatchCandidateDto) => number; total: number }) {
  return (
    <Card className="flex flex-col">
      <header className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[17px]">
          <Users className="text-primary size-[18px]" aria-hidden />
          {keys ? "ผู้ที่เลือกมาเปรียบเทียบ" : "ผู้ที่เหมาะสมอันดับต้น"}
        </h2>
        <span className="bg-surface-muted text-muted rounded-full px-2 py-0.5 text-xs">{list.length} คน</span>
      </header>
      <ol className="flex flex-col gap-3">
        {list.map((c) => {
          const on = c.key === pick.key
          return (
            <li key={c.key}>
              <Link
                href={compareHref(position.no, keys, c.key)}
                scroll={false}
                aria-current={on ? "true" : undefined}
                className={cn("relative flex items-center gap-3 overflow-hidden rounded-control border p-3 transition-[background-color,border-color,box-shadow]", on ? "border-primary bg-selected shadow-soft" : "border-line hover:border-line-strong hover:bg-surface-muted/60")}
              >
                <span className="flex flex-col items-center gap-2">
                  <span className={cn("grid h-6 min-w-6 place-items-center rounded-[6px] px-1 text-xs font-bold tabular-nums", on ? "bg-primary text-primary-fg" : "bg-surface-muted text-ink-2")}>{rankOf(c)}</span>
                  <Avatar name={c.name} src={c.avatarUrl} className="size-11 text-sm" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.name}</span>
                  <span className="text-muted block truncate text-xs">{c.line}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    <span className="bg-info-bg text-primary rounded-full px-1.5 py-px text-[10.5px] font-bold">{c.level}</span>
                    <span className={cn("rounded-full px-1.5 py-px text-[10.5px] font-bold", c.inOrg ? "bg-surface-muted text-ink-2" : "bg-sand text-warn")}>{deptShort(c.deptKey, c.deptName)}</span>
                  </span>
                  <span className="text-muted mt-1 flex items-center gap-1 text-xs">
                    <Star className="size-3" aria-hidden />
                    ประสบการณ์ {c.years} ปี
                  </span>
                  {c.nomination ? <Pill tone={NOMINATION[c.nomination.status].tone} className="mt-1">{NOMINATION[c.nomination.status].label}</Pill> : null}
                </span>
                <span className="flex flex-col items-center gap-0.5">
                  <ScoreRing value={c.score} size={60} label="ความเหมาะสม" />
                  <span className="text-muted text-[11px]">ความเหมาะสม</span>
                </span>
                <LinkPending />
              </Link>
            </li>
          )
        })}
      </ol>
      <Link href={listHref(position.no)} className="text-primary hover:bg-selected border-line group mt-auto flex items-center justify-between rounded-control border-t px-2 pt-3 text-[13px] font-semibold">
        ดูรายชื่อผู้เข้าเกณฑ์ทั้งหมด {total} คน
        <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </Card>
  )
}
