import type { LadderStepDto, MatchCandidateDto, PositionDto } from "@mofhr/contracts"
import { ArrowUp, ChevronDown, TrendingUp } from "lucide-react"
import { Fragment } from "react"
import { cn } from "@/shared/lib/cn"
import { Card } from "@/shared/ui/card"
import { Tag } from "@/shared/ui/pill"

/** The ladder of the post's kind, top down: the post, where the person stands now, and the step after the post. */
export function Ladder({ ladder, position, c }: { ladder: LadderStepDto[]; position: PositionDto; c: MatchCandidateDto }) {
  const steps = [...ladder].reverse()
  const seatAt = steps.findIndex((s) => s.level === position.level)
  const meAt = steps.findIndex((s) => s.level === c.level)
  return (
    <>
      <ol className="flex flex-col">
        {steps.map((s, i) => {
          const seat = i === seatAt
          const me = i === meAt
          const next = seatAt > 0 && i === seatAt - 1
          return (
            <Fragment key={s.level}>
              {i > 0 ? (
                <li aria-hidden className="text-faint grid h-4 place-items-center">
                  <ArrowUp className="size-3" />
                </li>
              ) : null}
              <li className={cn("flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-control border px-3 py-2 text-[13px] whitespace-nowrap", seat ? "bg-primary border-primary text-primary-fg" : me ? "border-primary bg-selected" : next ? "border-accent border-dashed bg-surface" : "bg-surface-muted border-transparent")}>
                <b className="font-semibold">{s.level}</b>
                <span className={cn("text-xs", seat ? "opacity-80" : "text-muted")}>ระดับ {s.band}</span>
                <span className="ml-auto flex gap-1">
                  {me ? <span className={cn("rounded-tag px-1.5 py-0.5 text-[12px] font-bold", seat ? "bg-surface text-primary" : "bg-primary text-primary-fg")}>ปัจจุบัน</span> : null}
                  {seat ? <span className="bg-surface text-primary rounded-tag px-1.5 py-0.5 text-[12px] font-bold">ตำแหน่งนี้</span> : null}
                  {next ? <span className="bg-lavender-300 text-primary rounded-tag px-1.5 py-0.5 text-[12px] font-bold">เป้าหมายถัดไป</span> : null}
                </span>
              </li>
            </Fragment>
          )
        })}
      </ol>
      {meAt < 0 ? <p className="text-muted mt-2 text-xs">ปัจจุบันอยู่ระดับ{c.level} ซึ่งเป็นตำแหน่งต่างประเภท</p> : null}
    </>
  )
}

/** The post's skills against the person's: พร้อม / ควรพัฒนา (supporting) / ต้องพัฒนาเร่งด่วน (core). */
export function SkillGap({ c }: { c: MatchCandidateDto }) {
  const held = c.skills.filter((s) => s.held).length
  return (
    <div>
      <p className="text-muted text-[13px]">
        มีแล้ว {held} จาก {c.skills.length} ทักษะที่ตำแหน่งต้องการ
      </p>
      <span className="bg-surface-muted mt-2 block h-2 overflow-hidden rounded-full" role="img" aria-label={`มีแล้ว ${held} จาก ${c.skills.length}`}>
        <span className="bg-ok-dot block h-full rounded-full" style={{ width: c.skills.length ? `${(held / c.skills.length) * 100}%` : "0%" }} />
      </span>
      <ul className="mt-3 flex flex-col gap-1.5">
        {c.skills.map((s) => {
          const state = s.held ? "ok" : s.core ? "danger" : "warn"
          return (
            <li key={s.name} className="flex items-center gap-2 text-[13px]">
              <span className={cn("size-2 shrink-0 rounded-full", state === "ok" ? "bg-ok-dot" : state === "danger" ? "bg-danger-dot" : "bg-warn-dot")} aria-hidden />
              <span className="min-w-0 flex-1 leading-[1.4]">{s.name}</span>
              <Tag tone="neutral" className="text-[12px]">
                {s.core ? "หลัก" : "เสริม"}
              </Tag>
              <span className={cn("w-28 shrink-0 text-right text-xs font-semibold", state === "ok" ? "text-ok" : state === "danger" ? "text-danger" : "text-warn")}>{s.held ? "พร้อม" : s.core ? "ต้องพัฒนาเร่งด่วน" : "ควรพัฒนา"}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Right column of 01b (SANHA ③): the career path and the skill gap, with a jump to what to develop. */
export function GrowthPanel({ ladder, position, c }: { ladder: LadderStepDto[]; position: PositionDto; c: MatchCandidateDto }) {
  return (
    <Card>
      <h2 className="flex items-center gap-2 text-[17px]">
        <TrendingUp className="text-primary size-[18px]" aria-hidden />
        เส้นทางความก้าวหน้า
      </h2>
      <p className="text-muted mt-0.5 mb-4 text-[13px] leading-[1.6]">
        {c.fullTitle} → {position.fullTitle}
      </p>
      <Ladder ladder={ladder} position={position} c={c} />
      <section className="border-line mt-5 border-t pt-4">
        <h3 className="text-[15px]">ช่องว่างทักษะ</h3>
        <SkillGap c={c} />
        {c.develop.length ? (
          <a href="#develop" className="text-primary hover:bg-selected mt-3 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[13px] font-semibold">
            ดูแนวทางพัฒนา
            <ChevronDown className="size-4" aria-hidden />
          </a>
        ) : null}
      </section>
    </Card>
  )
}
