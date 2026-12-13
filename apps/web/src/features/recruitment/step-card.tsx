import type { ChannelDto, RoleKey, StepFieldDto, StepViewDto } from "@mofhr/contracts"
import { ArrowRight, CircleCheck, ListChecks, Paperclip, PencilLine } from "lucide-react"
import { DueBanner } from "./due-note"
import { FileField } from "./file-field"
import { can } from "@/features/shell/role-views"
import { cn } from "@/shared/lib/cn"
import { ActionForm } from "@/shared/ui/action-form"
import { Banner } from "@/shared/ui/banner"
import { LinkButton } from "@/shared/ui/button"
import { DocSamples } from "@/shared/ui/doc-sample"
import { LaneTag } from "@/shared/ui/lane"
import { MockTag, Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { submitStep } from "./actions"

/** Box text comes from the API already escaped, with <b> as its only tag (scripts/build-flow.py). */
function FlowText({ html, className }: { html: string; className?: string }) {
  return <span className={cn("flow-text", className)} dangerouslySetInnerHTML={{ __html: html }} />
}

const INPUT = "border-line-strong bg-surface focus:border-accent focus:ring-selected h-10 w-full rounded-control border px-3 text-sm outline-none transition-shadow focus:ring-4 disabled:bg-surface-muted disabled:text-muted"

/**
 * One waiting step as a task: what to do, the paper that comes with it, what to record, and where the case goes next.
 * The reviewers asked for this on 9 Dec 2569: a screen that showed only the flow's box ("A03 · มีงบประมาณจ้าง?") did
 * not tell the user what to do. The box's own text and number now sit in "รายละเอียดขั้นตอน", for the team.
 */
export function StepCard({ caseNo, step, channels, role }: { caseNo: string; step: StepViewDto; channels: ChannelDto[]; role: RoleKey }) {
  const t = step.task
  const mine = step.canAct && !step.system
  const editable = step.canAct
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
          {step.pending ? <Pill tone="info" className="cursor-help" data-tip="ขั้นนี้ยังมีรายละเอียดที่รอ สป.กค. ยืนยัน เดินต่อได้ แต่รายละเอียดอาจเปลี่ยน">รอ สป.กค. ยืนยันรายละเอียด</Pill> : null}
        </div>
        <h2 className="text-[19px] leading-[1.45] text-balance">{t.title}</h2>
      </header>

      {/* the step's time limit, with how long is left or how far it has passed */}
      {step.due ? <DueBanner due={step.due} /> : null}

      {t.todo.length ? (
        <section aria-label="สิ่งที่ต้องทำ">
          <h3 className="text-ink-2 mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
            <ListChecks className="text-primary size-4" aria-hidden />
            {mine ? "สิ่งที่คุณต้องทำ" : "สิ่งที่ต้องทำในขั้นนี้"}
          </h3>
          <ol className="flex flex-col gap-1.5">
            {t.todo.map((line, i) => (
              <li key={line} className="flex gap-2.5 text-[14px] leading-[1.6]">
                <span className="bg-info-bg text-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums">{i + 1}</span>
                <span className="min-w-0">{line}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {t.link && (!t.link.href.startsWith("/insight/matching") || can(role, "matching")) && (!t.link.href.startsWith("/records") || can(role, "record")) ? (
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

      {step.id === "A06" ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {channels.map((c) => (
            <div key={c.name} className={cn("border-line rounded-control border px-3 py-2 text-[13px]", !c.inScope && "opacity-60")}>
              <p className="font-semibold">
                <FlowText html={c.name} />
              </p>
              <p className="text-muted">
                <FlowText html={c.rule} />
              </p>
              {c.inScope ? null : <Pill tone="neutral" className="mt-1">เปิดจากเมนูสรรหาและบรรจุ</Pill>}
            </div>
          ))}
        </div>
      ) : null}

      {step.issues.map((i) => (
        <Banner key={`${i.ph}${i.no}`} tone="warn">
          <span className="font-semibold">
            ยังรอ สป.กค. ยืนยัน: <FlowText html={i.title} />
          </span>
          <FlowText html={i.ask} className="mt-0.5 block font-normal" />
        </Banner>
      ))}

      <ActionForm action={submitStep.bind(null, caseNo, step.id)} className="flex flex-col gap-4">
        {t.fields.length ? (
          <section aria-label="สิ่งที่ต้องบันทึก">
            <h3 className="text-ink-2 mb-2 flex flex-wrap items-center gap-2 text-[13px] font-semibold">
              <PencilLine className="text-primary size-4" aria-hidden />
              สิ่งที่ต้องบันทึก
              <MockTag tip="ค่าที่กรอกไว้ให้เป็นค่าตัวอย่างเพื่อสาธิต แก้ไขได้ก่อนบันทึก ค่าที่บันทึกจะแสดงในประวัติการดำเนินการ">ค่าตัวอย่าง แก้ไขได้</MockTag>
            </h3>
            <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
              {t.fields.map((f) => (
                <Field key={f.key} f={f} disabled={!editable} wide={f.kind === "text" && f.sample.length > 44} />
              ))}
            </div>
          </section>
        ) : null}

        <div className="border-line flex flex-col gap-3 border-t pt-4">
          {step.system ? (
            <div className="flex flex-wrap items-center gap-2">
              <span data-tip="ขั้นนี้ระบบทำเอง กดเพื่อจำลองให้ระบบทำงาน">
                <SubmitButton>{t.done}</SubmitButton>
              </span>
              <MockTag />
            </div>
          ) : !step.canAct ? (
            <div className="bg-surface-muted w-full rounded-control px-4 py-3 text-[13px]">
              งานนี้เป็นของ <b className="font-semibold">{step.laneName}</b>
              <span className="text-muted block text-xs">คุณเปิดดูได้ แต่ดำเนินการแทนไม่ได้ ระบบแจ้ง{step.laneName}ให้ดำเนินการแล้ว</span>
            </div>
          ) : step.choices ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {step.choices.map((c) => (
                <div key={c.index} className={cn("border-line flex flex-col gap-2 rounded-control border p-3", c.blocked && "opacity-70")}>
                  <SubmitButton name="choice" value={String(c.index)} variant={c.index === 0 ? "primary" : "outline"} disabled={!!c.blocked} className="h-auto! min-h-10 w-full py-2 text-left whitespace-normal!">
                    <FlowText html={c.label} />
                  </SubmitButton>
                  <span className="text-muted text-xs leading-[1.5]">{c.blocked ? `เลือกไม่ได้: ${c.blocked}` : c.next}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span data-tip="เมื่อบันทึก งานจะไปต่อขั้นถัดไป และเก็บลงประวัติการดำเนินการ แก้ย้อนหลังไม่ได้">
                <SubmitButton>
                  <CircleCheck className="size-4" aria-hidden />
                  {t.done}
                </SubmitButton>
              </span>
            </div>
          )}
          {t.next && !step.choices ? (
            <p className="text-muted flex items-start gap-1.5 text-xs leading-[1.6]">
              <ArrowRight className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>{t.next}</span>
            </p>
          ) : null}
        </div>
      </ActionForm>

      <details className="text-[13px]">
        <summary className="text-primary font-semibold" data-tip="ขั้นตอนตามผังกระบวนการ เงื่อนไข และหลักเกณฑ์ที่ใช้ในขั้นนี้">รายละเอียดขั้นตอนและหลักเกณฑ์</summary>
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
          <p>
            <span className="text-muted">ที่มา:</span> <FlowText html={step.source} />
          </p>
          {step.side.map((s) => (
            <p key={s.id} className="flex flex-wrap items-center gap-x-2">
              <span className="text-muted">ระบบที่เกี่ยวข้อง:</span> <FlowText html={s.text} /> <MockTag />
            </p>
          ))}
        </div>
      </details>
    </article>
  )
}

/** One thing the task asks to be recorded. A file is chosen from the machine, but only its name is kept. */
export function Field({ f, disabled, wide }: { f: StepFieldDto; disabled: boolean; wide: boolean }) {
  const name = `f.${f.key}`
  return (
    <label className={cn("flex min-w-0 flex-col gap-1 text-[13px]", (wide || f.kind === "file") && "sm:col-span-2")}>
      <span className="text-ink-2 font-medium">{f.label}</span>
      {f.kind === "select" ? (
        <select name={name} defaultValue={f.sample} disabled={disabled} className={INPUT}>
          {f.options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : f.kind === "file" ? (
        disabled ? (
          <span className="border-line-strong bg-surface-muted/60 flex h-10 items-center gap-2 rounded-control border border-dashed px-3 text-sm">
            <Paperclip className="text-muted size-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{f.sample}</span>
          </span>
        ) : (
          <FileField name={name} sample={f.sample} />
        )
      ) : (
        <input type={f.kind === "date" ? "date" : "text"} name={name} defaultValue={f.sample} disabled={disabled} maxLength={240} className={INPUT} />
      )}
      {f.hint && f.kind !== "file" ? <span className="text-muted text-xs">{f.hint}</span> : null}
    </label>
  )
}
