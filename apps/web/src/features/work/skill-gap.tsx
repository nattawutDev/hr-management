import type { SkillGapDto } from "@mofhr/contracts"
import { BookOpen, Clock, GraduationCap } from "lucide-react"
import { cn } from "@/shared/lib/cn"
import { Card, CardHeader } from "@/shared/ui/card"
import { Pill, Tag } from "@/shared/ui/pill"

/**
 * A person's skill gap and the courses for it, shown where an IDP is made (the SA's M4A A08 and A09, asked again in the
 * round of 22-12-2569): each competency as five steps, the evaluator's level (S3) navy, the steps short of the level
 * the post expects hatched red, the person's own level (S1) a dashed ring that is never counted; then the courses of the
 * gaps, the widest first.
 */
const GROUP: Record<SkillGapDto["skills"][number]["group"], string> = { Soft: "สมรรถนะหลัก · Soft Skills", Hard: "สมรรถนะเฉพาะ · Hard Skills", Leadership: "สมรรถนะทางการบริหาร · Leadership" }

export function SkillGap({ g, className }: { g: SkillGapDto; className?: string }) {
  const gaps = g.skills.filter((s) => s.gap > 0)
  const groups = (["Hard", "Soft", "Leadership"] as const).map((k) => ({ k, skills: g.skills.filter((s) => s.group === k) })).filter((x) => x.skills.length)
  return (
    <Card className={className}>
      <CardHeader
        title="ช่องว่างสมรรถนะและหลักสูตรที่แนะนำ"
        subtitle={g.source ? `${g.person.name} · จากผลประเมินสมรรถนะ${g.source.round} เทียบกับระดับที่ตำแหน่งคาดหวัง` : `${g.person.name} · ${g.person.title}`}
        aside={g.source ? gaps.length ? <Pill tone="warn">ขาด {gaps.length} สมรรถนะ</Pill> : <Pill tone="ok">ถึงเป้าหมายทุกสมรรถนะ</Pill> : null}
      />
      {!g.source ? (
        <p className="text-muted bg-surface-muted rounded-control px-4 py-5 text-center text-[13.5px]">ยังไม่มีผลประเมินสมรรถนะที่ผู้ประเมินให้ระดับครบ ระบบจึงยังคำนวณช่องว่างไม่ได้</p>
      ) : (
        <>
          <ul className="text-muted mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="คำอธิบายสัญลักษณ์">
            <li className="flex items-center gap-1.5">
              <span className="bg-primary size-3 rounded-tag" aria-hidden />
              ระดับที่ผู้ประเมินให้
            </li>
            <li className="flex items-center gap-1.5">
              <span className="hatch bg-danger-bg border-danger-dot size-3 rounded-tag border" aria-hidden />
              ช่องว่างถึงระดับที่คาดหวัง
            </li>
            <li className="flex items-center gap-1.5">
              <span className="border-ink-2 size-3 rounded-full border border-dashed" aria-hidden />
              ประเมินตนเอง (ไม่นำมาคำนวณ)
            </li>
          </ul>
          <div className="flex flex-col gap-4">
            {groups.map(({ k, skills }) => (
              <section key={k} aria-label={GROUP[k]}>
                <h3 className="text-ink-2 mb-1.5 text-[13px] font-semibold">{GROUP[k]}</h3>
                <ul className="divide-line flex flex-col divide-y">
                  {skills.map((s) => (
                    <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 py-2.5 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]">
                      <span className="min-w-0 text-[13.5px] font-medium">{s.name}</span>
                      <span className="col-span-2 flex items-center gap-1 sm:col-span-1 sm:row-start-1 sm:col-start-2" role="img" aria-label={`${s.name}: ผู้ประเมินให้ระดับ ${s.level} ระดับที่คาดหวัง ${s.target}${s.self ? ` ประเมินตนเองระดับ ${s.self}` : ""}`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span
                            key={n}
                            className={cn(
                              "relative grid h-6 flex-1 place-items-center rounded-tag text-[11px] font-semibold tabular-nums",
                              n <= s.level ? "bg-primary text-primary-fg" : n <= s.target ? "hatch bg-danger-bg border-danger-dot text-danger border" : "bg-surface-muted text-faint",
                              n === s.target && "ring-ink-2 ring-1 ring-offset-1 ring-offset-[var(--surface)]",
                            )}
                            data-tip={g.scale[n - 1]}
                          >
                            {n}
                            {s.self === n ? <span className="border-ink-2 pointer-events-none absolute -inset-0.5 rounded-control border border-dashed" aria-hidden /> : null}
                          </span>
                        ))}
                      </span>
                      <span className="row-start-1 justify-self-end sm:col-start-3">{s.gap ? <Pill tone="warn">ขาด {s.gap} ระดับ</Pill> : <Pill tone="ok">ถึงเป้าหมาย</Pill>}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {g.courses.length ? (
            <section className="border-line mt-5 border-t pt-4" aria-label="หลักสูตรที่แนะนำ">
              <h3 className="mb-0.5 flex items-center gap-2 text-[15px] font-semibold">
                <GraduationCap className="text-primary size-4" aria-hidden />
                หลักสูตรที่แนะนำ
              </h3>
              <p className="text-muted mb-3 text-xs">ระบบจับคู่หลักสูตรกับสมรรถนะที่ยังขาด เลือก 1–2 สมรรถนะไปใส่ในแผนพัฒนารายบุคคล</p>
              <ul className="grid gap-2.5 md:grid-cols-2">
                {g.courses.map((c) => (
                  <li key={`${c.skill}-${c.title}`} className="bg-surface-muted/60 border-line flex min-w-0 flex-col gap-1 rounded-control border px-4 py-3">
                    <Tag tone="accent" className="self-start">
                      {c.skill}
                    </Tag>
                    <p className="flex items-start gap-2 text-[14px] leading-[1.45] font-semibold">
                      <BookOpen className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
                      {c.title}
                    </p>
                    <p className="text-muted flex flex-wrap items-center gap-x-2 text-xs">
                      <span>{c.provider}</span>
                      <span aria-hidden>·</span>
                      <span>{c.mode}</span>
                      <span aria-hidden>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" aria-hidden />
                        {c.hours} ชม.
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </Card>
  )
}
