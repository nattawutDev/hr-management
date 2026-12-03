import type { MatchCandidateDto, MatchDto, PositionDto } from "@mofhr/contracts"
import { ArrowUp, Search } from "lucide-react"
import { Fragment } from "react"
import { cn } from "@/shared/lib/cn"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { Tag } from "@/shared/ui/pill"

/** Where the post sits on the person's ladder, and which of its skills they hold (right column of the Figma J03-6). */
export function GrowthPanel({ m, position, c, canTalent }: { m: MatchDto; position: PositionDto; c: MatchCandidateDto | null; canTalent: boolean }) {
  const steps = [...m.ladder].reverse()
  const seatAt = steps.findIndex((s) => s.level === position.level)
  const meAt = c ? steps.findIndex((s) => s.level === c.level) : -1
  const held = c ? c.skills.filter((s) => s.held).length : 0
  const total = c?.skills.length ?? 0
  const missingCore = c ? c.skills.filter((s) => s.core && !s.held).map((s) => s.name) : []
  return (
    <Card>
      <CardHeader title="เส้นทางความก้าวหน้า" subtitle={c ? `${c.fullTitle} → ${position.fullTitle}` : `ระดับของ${m.need?.kind ?? "ตำแหน่งนี้"}`} />
      <ol className="flex flex-col">
        {steps.map((s, i) => {
          const seat = i === seatAt
          const me = i === meAt
          const next = seatAt > 0 && i === seatAt - 1
          return (
            <Fragment key={s.level}>
              {i > 0 ? (
                <li aria-hidden className="text-faint grid h-5 place-items-center">
                  <ArrowUp className="size-3.5" />
                </li>
              ) : null}
              <li
                className={cn(
                  "flex items-center gap-2 rounded-control border px-3 py-2.5 text-[13px]",
                  seat ? "bg-primary border-primary text-primary-fg" : me ? "border-primary bg-selected" : next ? "border-accent border-dashed bg-surface" : "bg-surface-muted border-transparent",
                )}
              >
                <b className="font-semibold">{s.level}</b>
                <span className={cn("text-xs", seat ? "opacity-80" : "text-muted")}>เทียบระดับ {s.band}</span>
                <span className="ml-auto flex gap-1">
                  {me ? <span className={cn("rounded-tag px-2 py-0.5 text-[11px] font-bold", seat ? "bg-surface text-primary" : "bg-primary text-primary-fg")}>ปัจจุบัน</span> : null}
                  {seat ? <span className="bg-surface text-primary rounded-tag px-2 py-0.5 text-[11px] font-bold">ตำแหน่งนี้</span> : null}
                  {next ? <span className="bg-lavender-300 text-primary rounded-tag px-2 py-0.5 text-[11px] font-bold">เป้าหมายถัดไป</span> : null}
                </span>
              </li>
            </Fragment>
          )
        })}
      </ol>
      {c && meAt < 0 ? <p className="text-muted mt-2 text-xs">ปัจจุบันอยู่ระดับ{c.level} ซึ่งเป็นตำแหน่งต่างประเภท</p> : null}

      {c ? (
        <section className="border-line mt-5 border-t pt-4">
          <h3 className="text-[15px]">ทักษะที่ตำแหน่งต้องการ</h3>
          <p className="text-muted mt-0.5 text-[13px]">
            {c.name} มีแล้ว {held} จาก {total} ทักษะ
          </p>
          <span className="bg-surface-muted mt-2 block h-2 overflow-hidden rounded-full" role="img" aria-label={`มีแล้ว ${held} จาก ${total}`}>
            <span className="bg-ok-dot block h-full rounded-full" style={{ width: total ? `${(held / total) * 100}%` : "0%" }} />
          </span>
          <ul className="mt-3 flex flex-col gap-1.5">
            {c.skills.map((s) => {
              const state = s.held ? "ok" : s.core ? "danger" : "warn"
              return (
                <li key={s.name} className="flex items-center gap-2 text-[13px]">
                  <span className={cn("size-2 shrink-0 rounded-full", state === "ok" ? "bg-ok-dot" : state === "danger" ? "bg-danger-dot" : "bg-warn-dot")} aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <Tag tone="neutral" className="text-[11px]">
                    {s.core ? "หลัก" : "เสริม"}
                  </Tag>
                  <span className={cn("w-28 shrink-0 text-right text-xs font-semibold", state === "ok" ? "text-ok" : state === "danger" ? "text-danger" : "text-warn")}>
                    {s.held ? "พร้อม" : s.core ? "ต้องพัฒนาเร่งด่วน" : "ควรพัฒนา"}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="text-muted mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <span className="flex items-center gap-1.5"><span className="bg-ok-dot size-2 rounded-full" aria-hidden />พร้อม</span>
            <span className="flex items-center gap-1.5"><span className="bg-warn-dot size-2 rounded-full" aria-hidden />ควรพัฒนา (ทักษะเสริม)</span>
            <span className="flex items-center gap-1.5"><span className="bg-danger-dot size-2 rounded-full" aria-hidden />ต้องพัฒนาเร่งด่วน (ทักษะหลัก)</span>
          </p>
          {c.extraSkills.length ? (
            <div className="mt-4">
              <p className="text-muted mb-1.5 text-xs font-semibold">ทักษะอื่นที่มี</p>
              <ul className="flex flex-wrap gap-1.5">
                {c.extraSkills.map((k) => (
                  <li key={k}>
                    <Tag tone="neutral">{k}</Tag>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {missingCore[0] && canTalent ? (
            <LinkButton href={`/talent?skills=${encodeURIComponent(missingCore[0])}`} size="sm" className="mt-4" tip={`หาคนที่มีทักษะ “${missingCore[0]}” ใน สป.กค. และข้ามกรม\nเช่น เป็นพี่เลี้ยง หรือเป็นทางเลือกอื่น`}>
              <Search className="size-4" aria-hidden />
              หาคนที่มีทักษะ {missingCore[0]}
            </LinkButton>
          ) : null}
        </section>
      ) : null}
      {m.need?.source === "holders" ? <p className="text-muted mt-3 text-xs">ทักษะของตำแหน่งนี้อ่านจากคนที่ครองตำแหน่งเดียวกัน เพราะยังไม่มีรายการทักษะของตำแหน่ง</p> : null}
    </Card>
  )
}
