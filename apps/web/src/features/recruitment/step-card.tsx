import type { ChannelDto, EligibleListDto, RoleKey, StepViewDto } from "@mofhr/contracts"
import { ArrowRight, ListChecks } from "lucide-react"
import { mayOpen } from "@/features/shell/role-views"
import { cn } from "@/shared/lib/cn"
import { LinkButton } from "@/shared/ui/button"
import { DocSamples } from "@/shared/ui/doc-sample"
import { LaneTag } from "@/shared/ui/lane"
import { PersonName } from "@/shared/ui/person-name"
import { Pill } from "@/shared/ui/pill"
import { DueBanner } from "./due-note"
import { StepForm } from "./step-form"

/** Box text comes from the API already escaped, with <b> as its only tag (scripts/build-flow.py). */
function FlowText({ html, className }: { html: string; className?: string }) {
  return <span className={cn("flow-text", className)} dangerouslySetInnerHTML={{ __html: html }} />
}

/** A title that keeps the person it names whole; the browser would break the name anywhere. */
const named = (title: string) => title.split(/((?:นางสาว|นาง|นาย)\S+ \S+)/).map((part, i) => (i % 2 ? <PersonName key={i} name={part} /> : part))

/**
 * One waiting step as a task: what to do, the facts and the paper that come with it, what to record or choose
 * (`StepForm`), and where the case goes next. The reviewers asked for this on 9 Dec 2569: a screen that showed only the
 * flow's box ("A03 · มีงบประมาณจ้าง?") did not tell the user what to do. The box's own text and number sit in
 * "รายละเอียดขั้นตอน", for the team. `inside`: whether this role may look into the case (its history, what was found).
 */
export function StepCard({ caseNo, step, lists, channels, role, inside }: { caseNo: string; step: StepViewDto; lists: EligibleListDto[]; channels: ChannelDto[]; role: RoleKey; inside: boolean }) {
  const t = step.task
  const mine = step.canAct && !step.system
  return (
    <article className={cn("bg-surface rounded-card flex flex-col gap-4 border p-5", step.canAct ? "border-lavender-300 shadow-raised ring-selected ring-4" : "border-line shadow-soft")}>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {mine ? (
            <span className="bg-primary text-primary-fg inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold">
              <span className="bg-ok-dot size-1.5 animate-pulse rounded-full" aria-hidden />
              งานของคุณ
            </span>
          ) : step.system ? (
            <Pill tone="neutral">งานของระบบ</Pill>
          ) : (
            <Pill tone="neutral">รอผู้รับผิดชอบ</Pill>
          )}
          <LaneTag lane={step.lane} name={step.laneName} />
        </div>
        <h2 className="text-[19px] leading-[1.45] text-balance">{named(t.title)}</h2>
        {/* one thing to do needs no numbered list */}
        {t.todo.length === 1 ? <p className="text-ink-2 text-[14px] leading-[1.65]">{t.todo[0]}</p> : null}
      </header>

      {/* the step's time limit, with how long is left or how far it has passed */}
      {step.due ? <DueBanner due={step.due} /> : null}

      {t.todo.length > 1 ? (
        <section aria-label="สิ่งที่ต้องทำ">
          <h3 className="text-ink-2 mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
            <ListChecks className="text-primary size-4" aria-hidden />
            {mine ? "สิ่งที่คุณต้องทำ" : "สิ่งที่ต้องทำในขั้นนี้"}
          </h3>
          <ol className="flex flex-col gap-1.5">
            {t.todo.map((line, i) => (
              <li key={line} className="flex gap-2.5 text-[14px] leading-[1.6]">
                <span className="bg-info-bg text-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[12px] font-bold tabular-nums">{i + 1}</span>
                <span className="min-w-0">{line}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* what the decision needs to know of the case, beyond the head of the page */}
      {step.facts.length && (step.canAct || inside) ? (
        <dl className="bg-surface-muted rounded-control grid gap-x-6 gap-y-3 px-4 py-3 text-[13.5px] sm:grid-cols-2">
          {step.facts.map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-muted text-xs">{f.label}</dt>
              <dd className="font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {t.link && mayOpen(role, t.link.href) ? (
        <div className="bg-info-bg flex flex-wrap items-center gap-3 rounded-control px-4 py-3 text-[13px]">
          <span className="text-primary font-semibold">{t.link.aid ? "ข้อมูลประกอบ" : "งานนี้ทำที่อีกหน้าจอหนึ่ง"}</span>
          <LinkButton href={t.link.href} variant="outline" size="sm">
            {t.link.label}
            <ArrowRight className="size-3.5" aria-hidden />
          </LinkButton>
          {t.link.aid ? <span className="text-ink-2">เปิดดูแล้วกลับมากดปุ่มของงานนี้ที่หน้านี้</span> : null}
        </div>
      ) : null}

      {t.docs.length ? <DocSamples docs={t.docs} /> : null}

      <StepForm caseNo={caseNo} step={step} lists={lists} inside={inside} />

      {/* what is still open with สป.กค. is for the team: named here in one quiet line, not over the person's work */}
      {step.issues.length || step.pending ? (
        <details className="text-[13px]">
          <summary className="text-warn font-semibold">{step.issues.length ? `รอ สป.กค. ยืนยัน ${step.issues.length} เรื่อง เดินต่อได้` : "ขั้นนี้ยังมีรายละเอียดที่รอ สป.กค. ยืนยัน เดินต่อได้"}</summary>
          {step.issues.length ? (
            <ul className="mt-2 flex flex-col gap-2">
              {step.issues.map((i) => (
                <li key={`${i.ph}${i.no}`}>
                  <FlowText html={i.title} className="font-semibold" />
                  <FlowText html={i.ask} className="text-ink-2 block" />
                </li>
              ))}
            </ul>
          ) : null}
        </details>
      ) : null}

      <details className="text-[13px]">
        <summary className="text-primary font-semibold" data-tip="ขั้นตอนตามผังกระบวนการ เงื่อนไข และหลักเกณฑ์ที่ใช้ในขั้นนี้">
          รายละเอียดขั้นตอนและหลักเกณฑ์
        </summary>
        <div className="text-ink-2 mt-2 flex flex-col gap-1.5">
          <p>
            <span className="text-muted">ขั้นตอนตามผังกระบวนการ:</span> <FlowText html={step.text} /> <span className="text-muted font-mono text-xs">({step.id})</span>
            {step.spk ? <span className="text-muted"> · ตรงกับขั้นตอนที่ {step.spk} ในภาพกระบวนการของ สป.กค.</span> : null}
          </p>
          {step.condition ? (
            <p>
              <span className="text-muted">ค่าและเงื่อนไข:</span> <FlowText html={step.condition} />
            </p>
          ) : null}
          {step.rule ? (
            <p>
              <span className="text-muted">หลักเกณฑ์ / ระบบ:</span> <FlowText html={step.rule} />
            </p>
          ) : null}
          {/* the choice of a channel names each by what it is; the circulars behind them are here */}
          {step.id === "A06"
            ? channels.map((c) => (
                <p key={c.name}>
                  <span className="text-muted">
                    <FlowText html={c.name} />:
                  </span>{" "}
                  <FlowText html={c.rule} />
                </p>
              ))
            : null}
          <p>
            <span className="text-muted">ที่มา:</span> <FlowText html={step.source} />
          </p>
          {step.side.map((s) => (
            <p key={s.id}>
              <span className="text-muted">ระบบที่เกี่ยวข้อง:</span> <FlowText html={s.text} />
            </p>
          ))}
        </div>
      </details>
    </article>
  )
}
