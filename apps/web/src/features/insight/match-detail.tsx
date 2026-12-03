import type { MatchCandidateDto, MatchDto, PositionDto } from "@mofhr/contracts"
import { Check, ChevronRight, Scale, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { RequestAccess } from "@/features/profile/request-access"
import { Banner } from "@/shared/ui/banner"
import { Card, CardHeader } from "@/shared/ui/card"
import { LinkPending } from "@/shared/ui/link-pending"
import { Pill, Tag } from "@/shared/ui/pill"
import { TIER } from "./match-ui"
import { ScoreRing } from "./score-ring"

/** Why this person fits the post and what to check (middle column of the Figma J03-6). */
export function MatchDetail({ m, position, c, canProfile }: { m: MatchDto; position: PositionDto; c: MatchCandidateDto | null; canProfile: boolean }) {
  return (
    <Card>
      <CardHeader title="ผลการจับคู่" subtitle="ทำไมคนนี้เหมาะ และต้องพิจารณาอะไรก่อนตัดสินใจ" />
      <div className="bg-info-bg/60 rounded-control px-4 py-3">
        <span className="flex flex-wrap items-center gap-1.5">
          <Tag tone="accent">ตำแหน่งว่าง</Tag>
          {m.need ? <Tag tone="neutral">{m.need.kind}</Tag> : null}
        </span>
        <p className="mt-1.5 text-[18px] leading-snug font-bold">{position.fullTitle}</p>
        <p className="text-muted text-[13px]">
          {position.unitName} · เลขที่ {position.no}
        </p>
      </div>

      {c ? (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-5">
            <ScoreRing value={c.score} size={128} label="คะแนนความเหมาะสม" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">คะแนนความเหมาะสม</p>
              <p className="text-muted text-[13px]">
                {c.name} · อันดับ {m.candidates.findIndex((x) => x.key === c.key) + 1} จาก {m.candidates.length} คน
              </p>
              <span className="mt-2 flex flex-wrap gap-1.5">
                <Pill tone={TIER[c.tier].tone}>{TIER[c.tier].label}</Pill>
                <Tag tone={c.inOrg ? "info" : "warn"} data-tip="รูปแบบการบรรจุถ้าเลือกคนนี้">
                  {c.moveLabel}
                </Tag>
              </span>
            </div>
          </div>

          <ul className="mt-5 flex flex-col gap-3" aria-label="คะแนนแต่ละด้าน">
            {c.factors.map((f) => (
              <li key={f.key}>
                <span className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="font-semibold">{f.label}</span>
                  <span className="tabular-nums">
                    <b className="text-primary">{f.points}</b>
                    <span className="text-muted">/{f.max}</span>
                  </span>
                </span>
                <span className="bg-surface-muted mt-1 block h-2 overflow-hidden rounded-full">
                  <span className="bg-primary block h-full rounded-full transition-[width] duration-500" style={{ width: `${(f.points / f.max) * 100}%` }} />
                </span>
                <span className="text-muted mt-0.5 block text-xs">{f.note}</span>
              </li>
            ))}
          </ul>

          <div className="border-line mt-5 grid gap-4 border-t pt-4 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <section>
              <h3 className="mb-2 text-[14px]">เหตุผลที่เหมาะสม</h3>
              {c.reasons.length ? (
                <ul className="flex flex-col gap-2 text-[13px]">
                  {c.reasons.map((r) => (
                    <li key={r} className="flex gap-2">
                      <span className="bg-ok-bg text-ok mt-0.5 grid size-5 shrink-0 place-items-center rounded-full">
                        <Check className="size-3.5" aria-hidden />
                      </span>
                      {r}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted text-[13px]">ยังไม่มีจุดที่ตรงกับตำแหน่ง</p>
              )}
            </section>
            <section>
              <h3 className="mb-2 text-[14px]">ข้อควรพิจารณา</h3>
              <ul className="flex flex-col gap-2 text-[13px]">
                {c.cautions.map((r) => (
                  <li key={r} className="flex gap-2">
                    <span className="bg-warn-bg text-warn mt-0.5 grid size-5 shrink-0 place-items-center rounded-full">
                      <TriangleAlert className="size-3" aria-hidden />
                    </span>
                    {r}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <Banner className="mt-5">ระบบใช้เพื่อเสนอรายชื่อและเหตุผลเท่านั้น การตัดสินเป็นของผู้มีอำนาจและคณะกรรมการ</Banner>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
            <a href="#compare" className="text-primary hover:bg-selected inline-flex h-9 items-center gap-1.5 rounded-control px-3 text-[13px] font-semibold transition-colors">
              <Scale className="size-4" aria-hidden />
              เทียบกับอันดับอื่น
            </a>
            {c.inOrg && c.personId && canProfile ? (
              <Link href={`/people/${c.personId}`} className="border-line-strong bg-surface hover:bg-surface-muted group relative inline-flex h-9 items-center gap-1 overflow-hidden rounded-control border px-3 text-[13px] font-semibold transition-colors">
                ดูโปรไฟล์ {c.name.replace(/^(นางสาว|นาง|นาย)/, "")}
                <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                <LinkPending />
              </Link>
            ) : !c.inOrg ? (
              <RequestAccess dept={c.deptName} />
            ) : null}
          </div>
        </>
      ) : (
        <p className="text-muted mt-5 text-[13px]">ยังไม่มีใครเข้าเกณฑ์ของตำแหน่งนี้ ดูช่องทางที่แนะนำด้านบน</p>
      )}
    </Card>
  )
}
