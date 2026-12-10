import type { RecordDto } from "@mofhr/contracts"
import { ArrowDown, CalendarClock, ListChecks, Mail, PencilLine, PenLine, UserPlus } from "lucide-react"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { buttonClass } from "@/shared/ui/button"
import { ConfirmButton } from "@/shared/ui/confirm-button"
import { LaneTag } from "@/shared/ui/lane"
import { MockTag, Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { recordAct, recordSign } from "./actions"

/** What a signature certifies, said in the dialog that asks for it (boxes 08 and 10). */
const SIGN: Record<string, (owner: string) => string> = {
  "08": () => "คุณกำลังรับรองว่าข้อมูลส่วนบุคคล 9 รายการของคุณถูกต้องตามความจริง เมื่อลงลายมือชื่อแล้วจะแก้ไขข้อมูลเองไม่ได้ หากพบข้อผิดพลาดภายหลังต้องยื่นคำขอแก้ไขผ่านผู้จัดทำทะเบียนประวัติ",
  "10": (owner) => `คุณกำลังรับรองทะเบียนประวัติ ส่วนที่ 1 ของ ${owner} ในฐานะผู้ควบคุมทะเบียนประวัติ เมื่อลงลายมือชื่อแล้วทะเบียนประวัติจะสมบูรณ์ และระบบออก QR Code สำหรับตรวจสอบเอกสาร`,
}

const FIELD = "border-line-strong bg-surface focus:border-accent focus:ring-selected h-10 w-full rounded-control border px-3 text-sm outline-none transition-shadow focus:ring-4"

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
          <span className="min-w-0 flex-1">ระบบจะสร้างผู้ใช้งานให้ {r.person.name} หนึ่งบัญชี ชื่อผู้ใช้งานคือเลขประจำตัวประชาชน สถานะ รอยืนยันตัวตน จนกว่าเจ้าของประวัติจะเข้าระบบครั้งแรกด้วย Digital ID</span>
        </div>
      ) : null}
      {t.step === "03" ? (
        <p className="text-muted flex flex-wrap items-center gap-2 text-xs">
          <MockTag tip="ต้นแบบไม่ได้เชื่อมกับระบบ Digital ID และทะเบียนราษฎรจริง การกดปุ่มคือการจำลองว่ายืนยันตัวตนสำเร็จ และมีข้อมูลกลับมา">จำลองการยืนยันตัวตน</MockTag>
          ในระบบจริงขั้นนี้ทำที่ระบบ SEIS ของสำนักงาน ก.พ.
        </p>
      ) : null}

      {t.canAct && t.step === "05" && r.canEdit ? (
        // the nine items are filled in below, and sent from the foot of the form: one place to finish the work
        <div className="border-line flex flex-wrap items-center gap-3 border-t pt-4 text-[13.5px]">
          <a href="#personal-send" className={buttonClass("outline")}>
            <ArrowDown className="size-4" aria-hidden />
            ไปที่ท้ายแบบเพื่อส่ง
          </a>
          <span className="text-muted min-w-0 flex-1">กรอกแบบด้านล่างให้ครบ แล้วกด บันทึกและส่งให้ สบค. ตรวจสอบ ที่ท้ายแบบ</span>
        </div>
      ) : t.canAct && SIGN[t.step] ? (
        // a signature certifies, and cannot be taken back: a dialog says what is being certified before it is given
        <div className="border-line flex flex-wrap items-center gap-3 border-t pt-4">
          <ConfirmButton
            action={recordSign.bind(null, r.person.id, t.step)}
            label={
              <>
                <PenLine className="size-4" aria-hidden />
                {t.choices[0]?.label}
              </>
            }
            title="ยืนยันการลงลายมือชื่ออิเล็กทรอนิกส์"
            confirm="ยืนยันลงลายมือชื่อ"
            pending="กำลังลงลายมือชื่อ…"
          >
            <p>{SIGN[t.step]!(r.person.name)}</p>
            <p className="text-muted text-xs">ต้นแบบบันทึกชื่อผู้ลงนามและเวลาไว้กับทะเบียนประวัติ ในระบบจริงการลงลายมือชื่ออิเล็กทรอนิกส์ทำผ่านระบบ SEIS ของสำนักงาน ก.พ.</p>
          </ConfirmButton>
        </div>
      ) : t.canAct ? (
        <ActionForm action={recordAct.bind(null, r.person.id, t.step)} className="border-line flex flex-col gap-3 border-t pt-4">
          {t.fields.length ? (
            <fieldset className="flex flex-col gap-3">
              <legend className="text-ink-2 mb-2 flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                <PencilLine className="text-primary size-4" aria-hidden />
                {t.step === "02" ? "ข้อมูลผู้ใช้งานของเจ้าของประวัติ" : "ข้อมูลที่ต้องบันทึก"}
                <MockTag tip="ค่าที่เติมไว้ให้เป็นข้อมูลสมมติของต้นแบบ แก้ไขได้ก่อนกดบันทึก">เติมค่าตัวอย่างให้แล้ว</MockTag>
              </legend>
              <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                {t.fields.map((f) => (
                  <label key={f.key} className="flex flex-col gap-1 text-[13px]">
                    <span className="text-ink-2 font-medium">
                      {f.label}
                      {f.required ? <span className="text-danger"> *</span> : <span className="text-muted font-normal"> (ถ้ามี)</span>}
                    </span>
                    {f.kind === "select" ? (
                      <select name={`f.${f.key}`} defaultValue={f.sample} required={f.required} className={FIELD}>
                        {f.options.map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        name={`f.${f.key}`}
                        type={f.kind === "date" ? "date" : f.key === "email" ? "email" : "text"}
                        inputMode={f.key === "nationalId" || f.key === "phone" ? "numeric" : undefined}
                        defaultValue={f.sample}
                        required={f.required}
                        maxLength={200}
                        autoComplete="off"
                        className={`${FIELD} ${f.key === "nationalId" ? "font-mono tracking-wide" : ""}`}
                      />
                    )}
                    {f.hint ? <span className="text-muted text-xs leading-[1.5]">{f.hint}</span> : null}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          {t.step === "02" ? (
            <div className="border-line rounded-control border text-[13px]">
              <p className="bg-surface-muted text-ink-2 flex flex-wrap items-center gap-2 rounded-t-control px-3 py-2 font-semibold">
                <Mail className="text-primary size-4" aria-hidden />
                ข้อความที่ระบบจะแจ้งเจ้าของประวัติ
                <MockTag tip="ต้นแบบไม่ได้ส่งอีเมลหรือ SMS จริง ข้อความนี้แสดงให้เห็นว่าเจ้าของประวัติจะได้รับอะไร">ไม่ได้ส่งจริง</MockTag>
              </p>
              <p className="px-3 py-2.5 leading-[1.65]">
                เรียน {r.person.name} ส่วนบริหารงานบุคคล สำนักงานปลัดกระทรวงการคลัง ได้สร้างผู้ใช้งานระบบทะเบียนประวัติอิเล็กทรอนิกส์ให้ท่านแล้ว โปรดเข้าระบบด้วยเลขประจำตัวประชาชน ยืนยันตัวตนด้วย Digital ID แล้วบันทึกข้อมูลส่วนบุคคล 9 รายการ
                ให้แล้วเสร็จภายใน 5 วันทำการ นับตั้งแต่วันที่ได้รับแจ้ง
              </p>
            </div>
          ) : null}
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
