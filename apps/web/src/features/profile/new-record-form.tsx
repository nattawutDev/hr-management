import { RECORD_CASES } from "@mofhr/contracts"
import { PencilLine, Sparkles, UserPlus } from "lucide-react"
import Link from "next/link"
import { ActionForm } from "@/shared/ui/action-form"
import { MockTag } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { createRecord } from "./actions"

const FIELD = "border-line-strong bg-surface focus:border-accent focus:ring-selected h-10 w-full rounded-control border px-3 text-sm outline-none transition-shadow focus:ring-4"
/** [mock] What "fill in a sample" puts in the form: an invented person, so that a walk-through needs no typing. */
const SAMPLE = { kind: "บรรจุกลับ", prefix: "นางสาว", firstName: "พิมพ์ลดา", lastName: "ตัวอย่างดี", nationalId: "3101200456789", email: "pimlada.t@mof.example", phone: "081-555-0188", notify: "อีเมล" }

/**
 * A new e-record from the "create user" button: who the owner is, as the order names them, and what they sign in
 * with. Saving makes the person, their record (M1A box 01) and their account (box 02) together, then the owner is
 * told to begin. For someone whose order did not come through this system's recruitment work.
 */
export function NewRecordForm({ today, sample }: { today: string; sample: boolean }) {
  const v = sample ? SAMPLE : null
  const text = (name: string, label: string, hint: string | null, required = true, extra?: { type?: string; mode?: "numeric"; mono?: boolean; value?: string; placeholder?: string }) => (
    <label className="flex flex-col gap-1 text-[13px]">
      <span className="text-ink-2 font-medium">
        {label}
        {required ? <span className="text-danger"> *</span> : <span className="text-muted font-normal"> (ถ้ามี)</span>}
      </span>
      <input name={name} type={extra?.type ?? "text"} inputMode={extra?.mode} defaultValue={extra?.value ?? ""} placeholder={extra?.placeholder} required={required} maxLength={200} autoComplete="off" className={`${FIELD} ${extra?.mono ? "font-mono tracking-wide" : ""}`} />
      {hint ? <span className="text-muted text-xs leading-[1.5]">{hint}</span> : null}
    </label>
  )
  return (
    <article className="bg-surface border-lavender-300 shadow-raised ring-selected rounded-card flex flex-col gap-4 border p-5 ring-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[19px] leading-[1.45]">กรอกข้อมูลผู้ใช้งาน เพื่อเริ่มทะเบียนประวัติใหม่</h2>
          <p className="text-muted text-[13px] leading-[1.6]">สำหรับเจ้าของประวัติที่ยังไม่มีชื่อในระบบ เช่น ผู้ที่บรรจุกลับ หรือรับโอนด้วยคำสั่งที่ไม่ได้ออกจากงานสรรหาในระบบนี้</p>
        </div>
        {sample ? null : (
          <Link href="/users/new?new=1&sample=1" scroll={false} className="text-primary hover:bg-selected inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors" data-tip="เติมข้อมูลสมมติให้ครบทุกช่อง เพื่อดูขั้นตอนโดยไม่ต้องพิมพ์เอง">
            <Sparkles className="size-4" aria-hidden />
            เติมข้อมูลตัวอย่าง
          </Link>
        )}
      </header>
      <ActionForm action={createRecord} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-3">
          <legend className="text-ink-2 mb-2 flex items-center gap-2 text-[13px] font-semibold">
            <PencilLine className="text-primary size-4" aria-hidden />
            เจ้าของประวัติ ตามคำสั่ง
          </legend>
          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-[13px]">
              <span className="text-ink-2 font-medium">
                กรณี<span className="text-danger"> *</span>
              </span>
              <select name="kind" defaultValue={v?.kind ?? RECORD_CASES[0]} className={FIELD}>
                {RECORD_CASES.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              <span className="text-muted text-xs leading-[1.5]">ทะเบียนประวัติจัดทำใน 3 กรณี: บรรจุ บรรจุกลับ และรับโอน</span>
            </label>
            {text("startedAt", "วันที่คำสั่งมีผล", "วันบรรจุ บรรจุกลับ หรือรับโอน ตามคำสั่ง", true, { type: "date", value: today })}
            <label className="flex flex-col gap-1 text-[13px]">
              <span className="text-ink-2 font-medium">
                คำนำหน้า<span className="text-danger"> *</span>
              </span>
              <select name="prefix" defaultValue={v?.prefix ?? "นาย"} className={FIELD}>
                {["นาย", "นาง", "นางสาว"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <span className="max-sm:hidden" aria-hidden />
            {text("firstName", "ชื่อ", null, true, { value: v?.firstName })}
            {text("lastName", "นามสกุล", null, true, { value: v?.lastName })}
          </div>
        </fieldset>
        <fieldset className="border-line flex flex-col gap-3 border-t pt-4">
          <legend className="text-ink-2 float-left mb-2 flex w-full flex-wrap items-center gap-2 text-[13px] font-semibold">
            <UserPlus className="text-primary size-4" aria-hidden />
            ข้อมูลผู้ใช้งาน
            {sample ? <MockTag tip="ข้อมูลสมมติของต้นแบบ แก้ไขได้ก่อนกดบันทึก">เติมค่าตัวอย่างให้แล้ว</MockTag> : null}
          </legend>
          <div className="clear-both grid gap-x-4 gap-y-3 sm:grid-cols-2">
            {text("f.nationalId", "เลขประจำตัวประชาชน 13 หลัก", "ใช้เป็นชื่อผู้ใช้งาน และใช้เทียบกับ Digital ID เมื่อเจ้าของประวัติเข้าระบบครั้งแรก", true, { mode: "numeric", mono: true, value: v?.nationalId, placeholder: "เช่น 3101200456789" })}
            {text("f.email", "อีเมล", "ระบบส่งข้อความแจ้งให้จัดทำทะเบียนประวัติ ส่วนที่ 1 ไปที่อีเมลนี้", true, { type: "email", value: v?.email, placeholder: "name@example.go.th" })}
            {text("f.phone", "โทรศัพท์มือถือ", "ใช้รับรหัสผ่านแบบ OTP เมื่อเจ้าของประวัติเลือกวิธีนี้", false, { mode: "numeric", value: v?.phone, placeholder: "08X-XXX-XXXX" })}
            <label className="flex flex-col gap-1 text-[13px]">
              <span className="text-ink-2 font-medium">
                ช่องทางแจ้งเจ้าของประวัติ<span className="text-danger"> *</span>
              </span>
              <select name="f.notify" defaultValue={v?.notify ?? "อีเมล"} className={FIELD}>
                {["อีเมล", "SMS", "แจ้งด้วยตนเองเมื่อมารายงานตัว"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton pendingLabel="กำลังสร้าง…">สร้างทะเบียนประวัติและผู้ใช้งาน</SubmitButton>
          <span className="text-muted text-[13px]">เสร็จแล้วงานไปที่ เจ้าของประวัติ: ยืนยันตัวตนด้วย Digital ID</span>
        </div>
      </ActionForm>
    </article>
  )
}
