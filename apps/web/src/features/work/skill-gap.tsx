import type { SkillGapDto } from "@mofhr/contracts"
import { Check, ChevronDown, Clock, GraduationCap, Waypoints } from "lucide-react"
import Link from "next/link"
import { cn } from "@/shared/lib/cn"
import { Card } from "@/shared/ui/card"
import { SkillLevel } from "./skill-level"

/**
 * A person's skill gap, shown where an IDP is made (the SA's M4A A08 and A09). Laid out anew on 24 Dec 2026 after the
 * meetings asked for one that is read at a glance: the heading says how many are short of how many, what is short comes
 * first with what is held against what is needed and the courses for it right under, and what is complete folds away.
 * The person's own level (S1), which counts for nothing, waits in the details. `graph` leads to the same person's map
 * of connections, for a role that may open it; that page leads back to where the gap was read (`?from=`).
 *
 * Beside the form that makes a plan (`plan-form.tsx`), which draws the same levels and courses to be ticked, the card
 * keeps only what the form does not say: whose they are, the map and the details.
 */
type Skill = SkillGapDto["skills"][number]
const PLANNED = "[main:has([data-plan-form])_&]:hidden"
const GROUP: Record<Skill["group"], string> = { Soft: "สมรรถนะหลัก", Hard: "สมรรถนะเฉพาะ", Leadership: "ทางการบริหาร" }

export function SkillGap({ g, graph, className }: { g: SkillGapDto; graph?: string; className?: string }) {
  const short = g.skills.filter((s) => s.gap > 0).toSorted((a, b) => b.gap - a.gap)
  const full = g.skills.filter((s) => s.gap <= 0)
  return (
    <Card className={cn("flex flex-col gap-4", !g.source && PLANNED, className)}>
      <div>
        <p className="text-muted text-[13px] font-medium">ช่องว่างทักษะ</p>
        <h2 className={cn("text-[19px] leading-[1.45] text-balance", PLANNED)}>{!g.source ? "ยังบอกไม่ได้ว่าขาดเรื่องใด" : short.length ? `ขาด ${short.length} เรื่อง จาก ${g.skills.length} เรื่อง` : `ครบทั้ง ${g.skills.length} เรื่อง`}</h2>
        <p className="text-muted text-[13px] leading-[1.6]">{g.source ? `${g.person.name} · จากผลประเมินสมรรถนะ${g.source.round}` : `${g.person.name} · ${g.person.title}`}</p>
      </div>
      {!g.source ? (
        <p className="text-ink-2 bg-surface-muted rounded-control px-4 py-4 text-[13.5px] leading-[1.65]">ยังไม่มีผลประเมินที่ผู้ประเมินให้ระดับสมรรถนะครบทุกเรื่อง เมื่อประเมินครบแล้ว ระบบเทียบกับระดับที่ตำแหน่งต้องมีให้เอง</p>
      ) : (
        <>
          {short.length ? (
            <ul className={cn("flex flex-col gap-4", PLANNED)}>
              {short.map((s) => (
                <li key={s.id} className="border-line rounded-control border p-4">
                  <SkillLevel name={s.name} level={s.level} target={s.target} />
                  <Courses of={g.courses.filter((c) => c.skill === s.name)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className={cn("bg-ok-bg text-ok rounded-control flex items-center gap-2 px-4 py-3 text-[13.5px] font-medium", PLANNED)}>
              <Check className="size-4 shrink-0" aria-hidden />
              ถึงระดับที่ตำแหน่งต้องมีทุกเรื่อง วางแผนพัฒนาต่อยอดได้
            </p>
          )}
          {full.length ? (
            <details className={cn("group border-line border-t pt-3", PLANNED)} open={!short.length || undefined}>
              <summary className="hover:text-primary flex min-h-9 cursor-pointer list-none items-center gap-2 text-[13.5px] font-semibold [&::-webkit-details-marker]:hidden">
                <Check className="text-ok size-4" aria-hidden />
                {short.length ? `อีก ${full.length} เรื่องครบแล้ว` : `ดูทั้ง ${full.length} เรื่อง`}
                <ChevronDown className="text-muted size-4 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <ul className="mt-2 flex flex-col gap-3 pb-1">
                {full.map((s) => (
                  <li key={s.id}>
                    <SkillLevel name={s.name} level={s.level} target={s.target} />
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          <GapMore g={g} graph={graph} />
        </>
      )}
    </Card>
  )
}

/** What stands under the levels: the person's map of connections, and the details with their own levels (S1), which count for nothing. */
export function GapMore({ g, graph }: { g: SkillGapDto; graph?: string }) {
  return (
    <div className="border-line flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-t pt-3">
      {graph ? (
        <Link href={graph} className="text-primary inline-flex min-h-9 items-center gap-1.5 text-[13.5px] font-semibold hover:underline">
          <Waypoints className="size-4" aria-hidden />
          ดูกราฟความเชื่อมโยงของคนนี้
        </Link>
      ) : null}
      <details className="group min-w-0 text-[13px] open:w-full">
        <summary className="text-ink-2 hover:text-primary flex min-h-9 cursor-pointer list-none items-center gap-1 [&::-webkit-details-marker]:hidden">
          รายละเอียดการประเมิน
          <ChevronDown className="text-muted size-4 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="overflow-x-auto pt-1">
          <table className="w-full min-w-[420px] text-left">
            <thead className="text-muted text-xs">
              <tr>
                <th className="py-1.5 pr-3 font-medium">เรื่อง</th>
                <th className="px-2 py-1.5 text-right font-medium whitespace-nowrap">ประเมินตนเอง</th>
                <th className="px-2 py-1.5 text-right font-medium whitespace-nowrap">ผู้ประเมินให้</th>
                <th className="py-1.5 pl-2 text-right font-medium whitespace-nowrap">ต้องมี</th>
              </tr>
            </thead>
            <tbody className="divide-line divide-y tabular-nums">
              {g.skills.map((s) => (
                <tr key={s.id}>
                  <td className="py-1.5 pr-3">
                    {s.name} <span className="text-muted text-xs">{GROUP[s.group]}</span>
                  </td>
                  <td className="px-2 py-1.5 text-right">{s.self ?? "–"}</td>
                  <td className="px-2 py-1.5 text-right font-semibold">{s.level}</td>
                  <td className="py-1.5 pl-2 text-right">{s.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-muted pt-1.5 text-xs">ระบบเทียบจากระดับที่ผู้ประเมินให้ ระดับที่ประเมินตนเองดูประกอบเท่านั้น</p>
        </div>
      </details>
    </div>
  )
}

function Courses({ of }: { of: SkillGapDto["courses"] }) {
  if (!of.length) return null
  return (
    <section className="border-line mt-3 border-t pt-3" aria-label="หลักสูตรที่แนะนำ">
      <h3 className="text-ink-2 mb-1 flex items-center gap-1.5 text-[13px] font-semibold">
        <GraduationCap className="text-primary size-4" aria-hidden />
        หลักสูตรที่แนะนำ
      </h3>
      <ul className="divide-line flex flex-col divide-y">
        {of.map((c) => (
          <li key={c.title} className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 py-2">
            <span className="min-w-0 flex-1 basis-60 text-[14px] leading-[1.5] font-medium">{c.title}</span>
            <span className="text-muted flex flex-wrap items-center gap-x-1.5 text-xs">
              {c.provider} · {c.mode} ·
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Clock className="size-3" aria-hidden />
                {c.hours} ชม.
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
