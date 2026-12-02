import type { ChannelDto, StepViewDto } from "@mofhr/contracts"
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
    <article className={cn("bg-surface rounded-card flex flex-col gap-3 border p-5", step.canAct ? "border-lavender-300 shadow-[0_8px_24px_-16px_rgba(21,23,135,0.45)]" : "border-line")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <BoxChip id={step.id} />
        {step.spk ? <span className="border-line-strong text-ink-2 rounded-full border px-2.5 py-0.5 text-xs font-semibold">ขั้นตอนที่ {step.spk} ตามภาพ สป.กค.</span> : null}
        <LaneTag lane={step.lane} name={step.laneName} />
        {step.pending ? <Pill tone="info">รอ สป.กค. ยืนยัน</Pill> : null}
      </div>
      <h2 className="text-[17px]">
        <FlowText html={step.text} />
      </h2>
      <p className="text-muted text-[13px]">
        ที่มา: <FlowText html={step.source} />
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
          <summary className="text-primary font-semibold">ค่าและเงื่อนไขของขั้นตอนที่ {step.spk}</summary>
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
            <SubmitButton>ให้ระบบทำงาน</SubmitButton>
            <MockTag />
          </form>
        ) : !step.canAct ? (
          <div className="bg-surface-muted flex w-full flex-wrap items-center gap-3 rounded-control px-4 py-3 text-[13px]">
            <span>
              ขั้นนี้เป็นงานของ <b className="font-semibold">{step.laneName}</b>
            </span>
            <form action={switchRoleTo.bind(null, step.lane)}>
              <SubmitButton variant="outline" size="sm" pendingLabel="กำลังสลับ…">
                สลับเป็น role นี้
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
          <form action={completeStep.bind(null, caseNo, step.id, null)}>
            <SubmitButton>{step.fork > 1 ? `ดำเนินการแล้ว เริ่ม ${step.fork} งานพร้อมกัน` : "บันทึกว่าดำเนินการแล้ว"}</SubmitButton>
          </form>
        )}
      </div>
    </article>
  )
}
