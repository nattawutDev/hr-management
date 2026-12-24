import type { OrgChangeDetailDto } from "@mofhr/contracts"
import { ArrowRight, Calculator, ListChecks, PencilLine } from "lucide-react"
import { num } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { DateField } from "@/shared/ui/date-field"
import { LaneTag } from "@/shared/ui/lane"
import { Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { changeAct } from "./actions"
import { ChangeOffsets } from "./change-offsets"

const written = (title: string, level: string): string => (/^(ปฏิบัติ|ชำนาญ|เชี่ยวชาญ|ทรงคุณวุฒิ|อาวุโส|ทักษะพิเศษ)/.test(level) ? `${title}${level}` : title)

/**
 * Steps 04 and 05: what the change costs by the OCSC's table of average pay. The system works it out; the person
 * reads it and presses the button that fits.
 */
function CostPanel({ k }: { k: OrgChangeDetailDto }) {
  const c = k.cost
  if (!c) return null
  return (
    <section aria-label="ค่าตอบแทนเฉลี่ย" className="bg-surface-muted rounded-control flex flex-col gap-3 px-4 py-3.5 text-[13.5px]">
      <h3 className="text-ink-2 flex items-center gap-1.5 text-[13px] font-semibold">
        <Calculator className="text-primary size-4" aria-hidden />
        ระบบคำนวณจากตารางค่าตอบแทนเฉลี่ยของ ก.พ.
      </h3>
      <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <div>
          <p className="text-muted text-xs">ตำแหน่งเดิม · {written(k.from.title, k.from.level)}</p>
          <p className="text-[17px] font-bold tabular-nums">{num(c.fromPay)} บาท</p>
        </div>
        <ArrowRight className="text-primary size-4 max-sm:rotate-90" aria-hidden />
        <div>
          <p className="text-muted text-xs">ตำแหน่งที่ขอ · {written(k.to.title, k.to.level)}</p>
          <p className="text-[17px] font-bold tabular-nums">{num(c.toPay)} บาท</p>
        </div>
      </div>
      <p className={c.needsOffset ? "text-warn font-semibold" : "text-ok font-semibold"}>
        {c.increase > 0 ? `ค่าใช้จ่ายด้านบุคคลเพิ่มขึ้น ${num(c.increase)} บาทต่อเดือน` : "ค่าใช้จ่ายด้านบุคคลไม่เพิ่มขึ้น"}
        {c.needsOffset ? " ต้องนำตำแหน่งว่างที่มีเงินมายุบเลิกให้ครอบคลุมส่วนนี้" : c.exempt ? " แต่ไม่ต้องนำตำแหน่งมายุบเลิก" : ""}
      </p>
      {c.exempt ? <p className="text-ink-2 text-[13px]">เหตุที่ได้รับยกเว้น: {c.exempt}</p> : null}
      <p className="text-muted text-xs leading-[1.55]">
        ที่มา: {c.source} หน่วยเป็นบาทต่อเดือน ตำแหน่งที่กำหนดเป็นกรอบระดับใช้ค่าของระดับสูงสุดในกรอบ ยังไม่รวมเงินเพิ่มสำหรับตำแหน่งที่มีเหตุพิเศษ และเงินประจำตำแหน่งของบางสายงาน
      </p>
    </section>
  )
}

const INPUT = "border-line-strong bg-surface focus:border-accent focus:ring-selected h-10 w-full min-w-0 rounded-control border px-3 text-sm outline-none transition-shadow focus:ring-4"

/** The waiting step of a request as a task (the SA's M2B): what to do, what to record, and the buttons that decide. */
export function ChangeTask({ k, today }: { k: OrgChangeDetailDto; today: string }) {
  const t = k.task
  if (!t) return null
  return (
    <article className={t.canAct ? "bg-surface border-lavender-300 shadow-raised ring-selected rounded-card flex flex-col gap-4 border p-5 ring-4" : "bg-surface border-line shadow-soft rounded-card flex flex-col gap-4 border p-5"}>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {t.canAct ? (
            <span className="bg-primary text-primary-fg inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold">
              <span className="bg-ok-dot size-1.5 animate-pulse rounded-full" aria-hidden />
              งานของคุณ
            </span>
          ) : (
            <Pill tone="neutral">รอผู้รับผิดชอบ</Pill>
          )}
          <LaneTag lane={t.lane} name={t.laneName} />
        </div>
        <h2 className="text-[19px] leading-[1.45] text-balance">{t.title}</h2>
      </header>
      <section aria-label="สิ่งที่ต้องทำ">
        <h3 className="text-ink-2 mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
          <ListChecks className="text-primary size-4" aria-hidden />
          {t.canAct ? "สิ่งที่คุณต้องทำ" : "สิ่งที่ต้องทำในขั้นนี้"}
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
      {t.step === "04" || t.step === "05" ? <CostPanel k={k} /> : null}
      {t.canAct ? (
        <ActionForm action={changeAct.bind(null, k.no, t.step)} className="border-line flex flex-col gap-4 border-t pt-4">
          {t.fields.length ? (
            <section aria-label="สิ่งที่ต้องบันทึก">
              <h3 className="text-ink-2 mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
                <PencilLine className="text-primary size-4" aria-hidden />
                สิ่งที่ต้องบันทึก
              </h3>
              <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                {t.fields.map((f) => (
                  <label key={f.key} className={f.kind === "date" ? "flex min-w-0 flex-col gap-1 text-[13px]" : "flex min-w-0 flex-col gap-1 text-[13px] sm:col-span-2"}>
                    <span className="text-ink-2 font-medium">
                      {f.label}
                      {f.required ? <span className="text-danger"> *</span> : null}
                    </span>
                    {f.kind === "post" ? (
                      <ChangeOffsets offsets={t.offsets} need={t.need ?? 0} />
                    ) : f.kind === "date" ? (
                      <DateField name={`f.${f.key}`} defaultValue={today} max={f.key === "resolvedAt" ? today : undefined} label={f.label} className={INPUT} />
                    ) : (
                      <input name={`f.${f.key}`} maxLength={240} className={INPUT} />
                    )}
                    {f.hint ? <span className="text-muted text-xs">{f.hint}</span> : null}
                  </label>
                ))}
              </div>
            </section>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            {t.choices.map((c) => (
              <SubmitButton key={c.index} name="choice" value={String(c.index)} variant={c.tone} disabled={!!c.blocked}>
                {c.label}
              </SubmitButton>
            ))}
          </div>
          {t.choices.some((c) => c.blocked) ? (
            <p className="text-muted text-xs">
              {t.choices.filter((c) => c.blocked).map((c) => `ปุ่ม ${c.label} กดไม่ได้: ${c.blocked}`).join(" · ")}
            </p>
          ) : null}
        </ActionForm>
      ) : (
        <div className="bg-surface-muted rounded-control px-4 py-3 text-[13px]">
          งานนี้เป็นของ <b className="font-semibold">{t.laneName}</b>
          <span className="text-muted block text-xs">คุณเปิดดูได้ แต่ดำเนินการแทนไม่ได้</span>
        </div>
      )}
    </article>
  )
}
