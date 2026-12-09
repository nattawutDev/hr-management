import type { MatchCandidateDto, PositionDto } from "@mofhr/contracts"
import { Briefcase, Check, ChevronRight, Sparkles, Target, TriangleAlert } from "lucide-react"
import { LinkButton } from "@/shared/ui/button"
import { Card } from "@/shared/ui/card"
import { Pill, Tag } from "@/shared/ui/pill"
import { NOMINATION, TIER, personHref } from "./match-ui"
import { ScoreRing } from "./score-ring"

/**
 * The match of the person in view (SANHA 01b ④⑤⑥⑦): the post, the score as the page's focus, and the reasons in a
 * few lines: strengths first, then what to watch. The score's make-up sits in the card below.
 */
export function MatchCenter({ c, position }: { c: MatchCandidateDto; position: PositionDto }) {
  const tier = TIER[c.tier]
  const reasons = c.reasons.slice(0, 4)
  const cautions = c.cautions.slice(0, 2)
  return (
    <Card className="flex flex-col">
      <header className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[17px]">
          <Target className="text-primary size-[18px]" aria-hidden />
          การจับคู่ตำแหน่ง
        </h2>
        <Tag tone="info">ที่มา: จับคู่ตำแหน่งว่าง</Tag>
      </header>
      <div className="border-line mx-auto flex w-full max-w-md items-center gap-3 rounded-control border px-4 py-3">
        <span className="bg-info-bg text-primary grid size-10 shrink-0 place-items-center rounded-control">
          <Briefcase className="size-5" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{position.fullTitle}</span>
          <span className="text-muted block truncate text-xs">
            {position.unitName} · เลขที่ {position.no} · อัตราว่าง 1
          </span>
        </span>
      </div>

      <div className="relative my-6 flex flex-col items-center">
        <span className="bg-primary text-primary-fg relative z-10 -mb-3 rounded-full px-3 py-1 text-xs font-bold">ผลการจับคู่</span>
        <ScoreRing value={c.score} size={176} label="คะแนนความเหมาะสม" />
        <p className="mt-2 font-semibold">คะแนนความเหมาะสม</p>
        <span className="mt-1.5 flex flex-wrap justify-center gap-1.5">
          <Pill tone={tier.tone}>{tier.label}</Pill>
          <Tag tone={c.inOrg ? "info" : "warn"} data-tip="รูปแบบการบรรจุถ้าเลือกคนนี้">
            {c.moveLabel}
          </Tag>
          {c.nomination ? <Pill tone={NOMINATION[c.nomination.status].tone}>{NOMINATION[c.nomination.status].label}</Pill> : null}
        </span>
      </div>

      <section className="bg-surface-muted/60 rounded-control px-4 py-3">
        <h3 className="mb-2 flex items-center gap-2 text-[14px]">
          <Sparkles className="text-primary size-4" aria-hidden />
          สรุปเหตุผล
          <Tag tone="accent" data-tip="สร้างจากเกณฑ์เปิดเผย 4 ด้าน กับข้อมูลจริงของบุคคล ไม่ใช่โมเดล AI">
            สรุปจากเกณฑ์
          </Tag>
        </h3>
        <ul className="flex flex-col gap-1.5 text-[13px]">
          {reasons.map((r) => (
            <li key={r} className="flex gap-2">
              <Check className="text-ok mt-0.5 size-4 shrink-0" aria-hidden />
              {r}
            </li>
          ))}
          {cautions.map((r) => (
            <li key={r} className="flex gap-2">
              <TriangleAlert className="text-warn mt-0.5 size-4 shrink-0" aria-hidden />
              {r}
            </li>
          ))}
          {!reasons.length && !cautions.length ? <li className="text-muted">ยังไม่มีจุดที่ตรงกับตำแหน่ง</li> : null}
        </ul>
      </section>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        <span className="text-muted text-xs">{c.cautions.length > cautions.length ? `ข้อควรพิจารณาอีก ${c.cautions.length - cautions.length} ข้ออยู่ในหน้ารายบุคคล` : ""}</span>
        <LinkButton href={personHref(position.no, c.key)} size="sm">
          ดูรายละเอียดรายบุคคล
          <ChevronRight className="size-4" aria-hidden />
        </LinkButton>
      </footer>
    </Card>
  )
}
