import type { ChannelDto, StepViewDto } from "@mofhr/contracts"
import { Info, Repeat2 } from "lucide-react"
import { cn } from "@/shared/lib/cn"
import { Banner } from "@/shared/ui/banner"
import { BoxChip, LaneTag } from "@/shared/ui/lane"
import { MockTag, Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { completeStep, switchRoleTo } from "./actions"

/** Box text comes from the API already escaped, with <b> as its only tag (scripts/build-flow.py). */
function FlowText({ html, className }: { html: string; className?: string }) {
  return <span className={cn("flow-text", className)} dangerouslySetInnerHTML={{ __html: html }} />
}

/** One waiting box of the SA's flow: what it is, whose it is, what is still unconfirmed, and what can be done. */
export function StepCard({ caseNo, step, channels }: { caseNo: string; step: StepViewDto; channels: ChannelDto[] }) {
  return (
    <article className={cn("bg-surface rounded-card flex flex-col gap-3 border p-5", step.canAct ? "border-lavender-300 shadow-raised ring-selected ring-4" : "border-line shadow-soft")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {step.canAct && !step.system ? (
          <span className="bg-primary text-primary-fg order-last ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold">
            <span className="bg-ok-dot size-1.5 animate-pulse rounded-full" aria-hidden />
            ถึงตาคุณ
          </span>
        ) : null}
        <BoxChip id={step.id} />
        {step.spk ? (
          <span className="border-line-strong text-ink-2 cursor-help rounded-full border px-2.5 py-0.5 text-xs font-semibold" data-tip={`ตรงกับขั้นตอนที่ ${step.spk} ในภาพกระบวนการของ สป.กค.`}>
            ขั้นตอนที่ {step.spk}
          </span>
        ) : null}
        <LaneTag lane={step.lane} name={step.laneName} />
        {step.pending ? <Pill tone="info" className="cursor-help" data-tip="ขั้นนี้ยังมีประเด็นที่ สป.กค. ต้องยืนยันกับ SA เดินต่อได้ แต่รายละเอียดอาจเปลี่ยน">รอ สป.กค. ยืนยัน</Pill> : null}
      </div>
      <h2 className="text-[17px]">
        <FlowText html={step.text} />
      </h2>
      {/* The SA's source reference is for the team, not the person doing the step: it lives in a tooltip. */}
      <p className="text-muted flex items-center gap-1.5 text-xs">
        <span className="hover:text-ink inline-flex cursor-help items-center gap-1 rounded-tag underline decoration-dotted underline-offset-2" data-tip={`ที่มาในเอกสารของ SA: ${step.source.replace(/<[^>]+>/g, "")}`} tabIndex={0}>
          <Info className="size-3.5" aria-hidden />
          ที่มาในเอกสาร SA
        </span>
      </p>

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
              {c.inScope ? null : <Pill tone="neutral" className="mt-1">ไม่อยู่ใน POC</Pill>}
            </div>
          ))}
        </div>
      ) : null}

      {step.side.map((s) => (
        <Banner key={s.id}>
          <span className="flex flex-wrap items-center gap-2">
            <BoxChip id={s.id} />
            <LaneTag lane={s.lane} name={s.laneName} />
            <MockTag />
          </span>
          <FlowText html={s.text} className="mt-1 block font-normal" />
        </Banner>
      ))}

      {step.condition ? (
        <details className="text-[13px]">
          <summary className="text-primary font-semibold" data-tip="กดเพื่อดูค่า เงื่อนไข และหลักเกณฑ์ที่ใช้ในขั้นนี้">ค่าและเงื่อนไขของขั้นนี้</summary>
          <p className="text-ink-2 mt-2">
            <FlowText html={step.condition} />
          </p>
          {step.rule ? (
            <p className="text-muted mt-1">
              หลักเกณฑ์ / ระบบ: <FlowText html={step.rule} />
            </p>
          ) : null}
        </details>
      ) : null}

      {step.issues.map((i) => (
        <Banner key={`${i.ph}${i.no}`} tone="warn">
          <span className="font-semibold">
            ยังรอ สป.กค. ยืนยัน · Phase {i.ph} ข้อ {i.no}: <FlowText html={i.title} />
          </span>
          <FlowText html={i.ask} className="mt-0.5 block font-normal" />
        </Banner>
      ))}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {step.system ? (
          <form action={completeStep.bind(null, caseNo, step.id, null)} className="flex items-center gap-2">
            <span data-tip="ขั้นนี้ระบบทำเอง กดเพื่อจำลองให้ระบบทำงาน">
              <SubmitButton>ให้ระบบทำงาน</SubmitButton>
            </span>
            <MockTag />
          </form>
        ) : !step.canAct ? (
          <div className="bg-surface-muted flex w-full flex-wrap items-center gap-3 rounded-control px-4 py-3 text-[13px]">
            <span className="min-w-0 flex-1">
              ขั้นนี้เป็นงานของ <b className="font-semibold">{step.laneName}</b>
              <span className="text-muted block text-xs">คุณเปิดดูได้ แต่ดำเนินการแทนไม่ได้ สลับบทบาทเพื่อเดินงานต่อ</span>
            </span>
            <form action={switchRoleTo.bind(null, step.lane)} data-tip={`สาธิต: สลับไปเป็น ${step.laneName} เพื่อทำขั้นนี้ต่อ`}>
              <SubmitButton variant="primary" size="sm" pendingLabel="กำลังสลับ…">
                <Repeat2 className="size-4" aria-hidden />
                สลับเป็นบทบาทนี้
              </SubmitButton>
            </form>
          </div>
        ) : step.choices ? (
          step.choices.map((c) => (
            <form key={c.index} action={completeStep.bind(null, caseNo, step.id, c.index)}>
              <SubmitButton variant={c.index === 0 ? "primary" : "outline"} disabled={!!c.blocked}>
                <FlowText html={c.label} />
                {c.blocked ? ` (${c.blocked})` : ""}
              </SubmitButton>
            </form>
          ))
        ) : (
          <form action={completeStep.bind(null, caseNo, step.id, null)} data-tip="ยืนยันว่าทำขั้นนี้เสร็จ งานจะไปต่อขั้นถัดไปตาม flow และบันทึกในประวัติ แก้ย้อนหลังไม่ได้">
            <SubmitButton>{step.fork > 1 ? `ดำเนินการแล้ว เริ่ม ${step.fork} งานพร้อมกัน` : "บันทึกว่าดำเนินการแล้ว"}</SubmitButton>
          </form>
        )}
      </div>
    </article>
  )
}
