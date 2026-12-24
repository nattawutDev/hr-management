import type { CareerAheadDto } from "@mofhr/contracts"
import { ArrowRight, Check, CircleCheck, CircleDashed, Plus } from "lucide-react"
import Link from "next/link"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { LinkButton } from "@/shared/ui/button"
import { Pill } from "@/shared/ui/pill"

/*
 * "ก้าวต่อไป" on a profile: the post one level up, what it asks with a tick on what is met, and the skills to build for
 * it (the meeting of 16 Dec 2026: the profile told the past and the present, "ยังไม่เห็นเส้นทางในอนาคต"). A plain white
 * card like the hub above it, kept to what a person needs to know: what is met is one line with a tick, only what is
 * wanting says more. The facts are the career page's (`GET /boards/career/person/:id`); it is not printed, since the
 * printed profile is the record.
 */

/** What is ahead of a person, for a role that may open the career page. Left out rather than failing the profile. */
export async function readAhead(personId: string): Promise<CareerAheadDto | null> {
  return can(await currentRole(), "career") ? api<CareerAheadDto>(`/boards/career/person/${personId}`).catch(() => null) : null
}

/** `plan` is where a development plan for this person begins, for a role that may make one; `lead` when the page has no solid button of its own. */
export function NextStep({ a, plan, lead }: { a: CareerAheadDto; plan: string | null; lead: boolean }) {
  const short = a.skills?.rows.filter((r) => r.has < r.need) ?? []
  const met = (a.skills?.rows.length ?? 0) - short.length
  return (
    <section aria-labelledby="next-step" className="bg-surface border-line shadow-soft rounded-card min-w-0 border p-5 sm:p-6 print:hidden">
      <div className="grid gap-6 lg:grid-cols-[minmax(240px,312px)_minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-0">
        <div className="flex flex-col items-start gap-1 lg:pr-6">
          <h2 id="next-step" className="text-[15px]">
            ก้าวต่อไป
          </h2>
          {a.next ? (
            <>
              <p className="text-primary text-[18px] leading-[1.45] font-semibold text-balance">{a.next.post}</p>
              {a.tag ? <Pill tone={a.tag.tone}>{a.tag.text}</Pill> : null}
              <p className="text-muted text-[13px]">{a.next.posts.join(" · ")}</p>
            </>
          ) : (
            <p className="text-ink-2 mt-1 text-[14px] leading-[1.6]">{a.note}</p>
          )}
          {a.ladder.length ? <Ladder of={a.ladder} /> : null}
          {/* the career page lists nobody whose level has none after it */}
          {a.next ? (
            <Link href="/work/career" className="text-primary mt-auto inline-flex min-h-9 items-center gap-1.5 text-[13.5px] font-semibold underline-offset-2 hover:underline">
              เส้นทางความก้าวหน้าทางอาชีพ
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          ) : null}
        </div>

        {a.sides.length ? (
          <div className="border-line flex flex-col items-start border-t pt-5 lg:border-t-0 lg:border-l lg:px-6 lg:pt-0">
            <h3 className="text-[15px]">คุณสมบัติที่ต้องมี</h3>
            <ul className="mt-3 flex flex-col gap-2.5">
              {a.sides.map((x) => (
                <li key={x.text} data-tip={x.has || undefined} className="flex items-start gap-2 text-[14px] leading-[1.5]">
                  {x.ok ? <CircleCheck className="text-ok mt-0.5 size-[18px] shrink-0" aria-hidden /> : <CircleDashed className="text-warn mt-0.5 size-[18px] shrink-0" aria-hidden />}
                  <span className="min-w-0">
                    <span className="sr-only">{x.ok ? "ครบ: " : "ยังไม่ครบ: "}</span>
                    {x.text}
                    {x.lacks ? <span className="text-warn block text-[13px]">{x.lacks}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
            {a.note || a.action ? (
              <div className="mt-auto flex flex-col items-start gap-2.5 pt-4">
                {a.note ? <p className="text-ink-2 text-[13px]">{a.note}</p> : null}
                {a.action ? (
                  <LinkButton href={a.action.href} variant={lead && a.action.main ? "primary" : "outline"}>
                    {a.action.label}
                  </LinkButton>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className={cn("border-line flex flex-col items-start border-t pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6", !a.sides.length && "lg:col-span-2")}>
          <h3 className="text-[15px]">ทักษะที่ต้องเพิ่ม</h3>
          {!a.skills ? (
            <p className="text-ink-2 mt-1 text-[14px] leading-[1.6]">ยังไม่มีผลประเมินสมรรถนะครบทุกเรื่อง เมื่อผู้บังคับบัญชาประเมินครบแล้ว จะบอกได้ว่าต้องเพิ่มเรื่องใด</p>
          ) : (
            <>
              <p className="text-muted text-[13px]">
                เทียบกับที่ระดับ{a.skills.level}ต้องมี · ผลประเมิน{a.skills.round}
              </p>
              {short.length ? (
                <ul className="divide-line mt-1.5 w-full divide-y">
                  {short.map((r) => (
                    <li key={r.name} data-tip={`ตอนนี้ระดับ ${r.has} ต้องมีระดับ ${r.need}`} className="flex items-baseline justify-between gap-4 py-1 text-[14px] leading-[1.5]">
                      <span className="min-w-0">{r.name}</span>
                      <span className="text-ink-2 text-[13px] whitespace-nowrap">อีก {r.need - r.has} ระดับ</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {met ? (
                <p className="text-ok mt-2 flex items-center gap-1.5 text-[13px] font-medium">
                  <Check className="size-4 shrink-0" aria-hidden />
                  {short.length ? `ถึงแล้ว ${met} เรื่อง` : `ถึงแล้วทั้ง ${met} เรื่อง`}
                </p>
              ) : null}
            </>
          )}
          {plan ? (
            <div className="mt-auto pt-4">
              <LinkButton href={plan} tip="จัดทำแผนพัฒนารายบุคคล (IDP) และเลือกหลักสูตรที่แนะนำ">
                <Plus className="size-4" aria-hidden />
                เพิ่มแผนพัฒนา
              </LinkButton>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}

/** The levels of the line, the highest on top as on a ladder: those behind, the one held, the next, those beyond. */
function Ladder({ of }: { of: CareerAheadDto["ladder"] }) {
  const rows = of.toReversed()
  return (
    <ol aria-label="ระดับของสายงาน จากสูงลงมา" className="mt-2.5 mb-2">
      {rows.map((l, i) => (
        <li key={l.level} className="flex gap-3">
          <span className="flex w-3 shrink-0 flex-col items-center pt-1" aria-hidden>
            <span className={cn("size-3 shrink-0 rounded-full border-2", l.at === "now" ? "bg-primary border-primary" : l.at === "next" ? "border-primary" : l.at === "done" ? "bg-lavender-300 border-lavender-300" : "border-line-strong")} />
            {i < rows.length - 1 ? <span className="bg-line-strong w-px flex-1" /> : null}
          </span>
          <span className={cn("pb-1 text-[13.5px] leading-[1.5]", l.at === "next" ? "text-primary font-semibold" : l.at === "now" ? "text-ink font-semibold" : "text-muted")}>
            {l.level}
            {l.at === "now" ? <span className="text-muted ml-2 text-[13px] font-normal">ตอนนี้</span> : null}
          </span>
        </li>
      ))}
    </ol>
  )
}
