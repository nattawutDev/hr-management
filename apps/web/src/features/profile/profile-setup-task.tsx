import type { ProfileSetupDto } from "@mofhr/contracts"
import { BadgeCheck, ListChecks } from "lucide-react"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { LaneTag } from "@/shared/ui/lane"
import { Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { profileAct } from "./actions"

/**
 * The profile being made ready once an e-record is complete (the SA's M1A-PF): the owner says its data is right, or
 * goes to ask for a change; then the registrar opens it for use. Once open, a line says so.
 */
export function ProfileSetupTask({ id, profile }: { id: string; profile: ProfileSetupDto }) {
  const t = profile.task
  if (!t) {
    return (
      <div className="bg-ok-bg text-ok flex flex-wrap items-center gap-3 rounded-card px-5 py-3.5 font-semibold">
        <BadgeCheck className="size-5" aria-hidden />
        <span className="min-w-0 flex-1">
          โปรไฟล์เปิดใช้งานแล้ว{profile.activeAt ? ` เมื่อ ${thDate(profile.activeAt)}` : ""} พร้อมใช้ในงานทดลองปฏิบัติหน้าที่ราชการ การปรับปรุงทะเบียนประวัติ และโครงสร้างอัตรากำลัง
        </span>
      </div>
    )
  }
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
          {profile.linked ? <Pill tone="info">ผูกกับโปรไฟล์เดิมของบุคคลนี้</Pill> : null}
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
      {t.canAct ? (
        <ActionForm action={profileAct.bind(null, id, t.step)} className="border-line flex flex-col gap-3 border-t pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {t.choices.map((c) => (
              <SubmitButton key={c.index} name="choice" value={String(c.index)} variant={c.tone}>
                {c.label}
              </SubmitButton>
            ))}
          </div>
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
