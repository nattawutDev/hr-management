import type { RecordDto } from "@mofhr/contracts"
import { CalendarClock, ListChecks, UserPlus } from "lucide-react"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { LaneTag } from "@/shared/ui/lane"
import { MockTag, Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { recordAct } from "./actions"

/**
 * The waiting step of an e-record as a task (the SA's M1A): what to do, by when, and the button that does it.
 * The registrar's check (box 06) can send the data back, with a note saying what to fix.
 */
export function RecordTask({ r }: { r: RecordDto }) {
  const t = r.task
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
          {t.dueAt ? (
            <span className="text-ink-2 inline-flex items-center gap-1.5 text-[13px]" data-tip="นับ 5 วันทำการจากวันที่ขั้นนี้เริ่ม ไม่นับเสาร์ อาทิตย์ (ต้นแบบยังไม่นับวันหยุดราชการ)">
              <CalendarClock className="size-4" aria-hidden />
              ภายใน {thDate(t.dueAt)}
            </span>
          ) : null}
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
              <span className="bg-info-bg text-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums">{i + 1}</span>
              <span className="min-w-0">{line}</span>
            </li>
          ))}
        </ol>
      </section>

      {t.step === "02" ? (
        <div className="bg-info-bg text-primary flex flex-wrap items-center gap-3 rounded-control px-4 py-3 text-[13px] font-medium">
          <UserPlus className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">ระบบจะออกชื่อผู้ใช้ให้ {r.person.name} หนึ่งบัญชี สถานะ รอยืนยันตัวตน จนกว่าเจ้าของประวัติจะเข้าระบบด้วย Digital ID</span>
        </div>
      ) : null}
      {t.step === "03" ? (
        <p className="text-muted flex flex-wrap items-center gap-2 text-xs">
          <MockTag tip="ต้นแบบไม่ได้เชื่อมกับระบบ Digital ID และทะเบียนราษฎรจริง การกดปุ่มคือการจำลองว่ายืนยันตัวตนสำเร็จ และมีข้อมูลกลับมา">จำลองการยืนยันตัวตน</MockTag>
          ในระบบจริงขั้นนี้ทำที่ระบบ SEIS ของสำนักงาน ก.พ.
        </p>
      ) : null}

      {t.canAct ? (
        <ActionForm action={recordAct.bind(null, r.person.id, t.step)} className="border-line flex flex-col gap-3 border-t pt-4">
          {t.step === "06" ? (
            <label className="flex flex-col gap-1 text-[13px]">
              <span className="text-ink-2 font-medium">สิ่งที่ต้องแก้ไข (กรอกเมื่อส่งกลับ)</span>
              <textarea name="note" rows={2} maxLength={300} placeholder="เช่น ที่อยู่ปัจจุบันไม่ตรงกับหลักฐาน" className="border-line-strong bg-surface focus:border-accent focus:ring-selected w-full rounded-control border px-3 py-2 text-sm outline-none transition-shadow focus:ring-4" />
            </label>
          ) : null}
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
