"use client"

import type { UpkeepFormDto, UpkeepKind } from "@mofhr/contracts"
import { Info, PencilLine, UserRound } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { FileField } from "@/features/recruitment/file-field"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { DateField } from "@/shared/ui/date-field"
import { MockTag, Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { createUpkeep } from "./upkeep-actions"
import { UPKEEP_INPUT, UpkeepFields } from "./upkeep-fields"
import { PEOPLE_SEARCH, peopleOptions } from "@/shared/ui/options"
import { Select } from "@/shared/ui/select"

const AREA = "border-line-strong bg-surface focus:border-accent focus:ring-selected w-full min-w-0 rounded-control border px-3 py-2 text-sm outline-none transition-shadow focus:ring-4"
const LABEL = "flex min-w-0 flex-col gap-1 text-[13px]"

/**
 * The form that starts work on a record that already exists (the SA's M1B boxes 01, 03 and 09). One form per kind:
 * the registrar logs an order to record, the owner asks for a change to their own data, the registrar opens the
 * yearly retirement round.
 */
export function UpkeepNewForm({ kind, form, posts }: { kind: UpkeepKind; form: UpkeepFormDto; posts: Record<string, { title: string; unit: string }> }) {
  const router = useRouter()
  const [itemKey, setItemKey] = useState(form.editItems[0]?.key ?? "")
  const item = form.editItems.find((i) => i.key === itemKey)
  const people = peopleOptions(form.people.map((p) => ({ id: p.id, name: p.name, photo: p.avatarUrl, ...posts[p.id] })))
  const year = form.fiscalYears.find((y) => !y.taken && y.count > 0)

  if (kind === "movement") {
    return (
      <ActionForm action={createUpkeep.bind(null, "movement")} className="flex flex-col gap-4">
        <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
          <label className={`${LABEL} sm:col-span-2`}>
            <span className="text-ink-2 font-medium">
              คำสั่งหรือประกาศนี้เกี่ยวกับใคร<span className="text-danger"> *</span>
            </span>
            <Select name="personId" defaultValue={form.person?.id ?? ""} required options={people} placeholder="เลือกบุคลากร" label="คำสั่งหรือประกาศนี้เกี่ยวกับใคร" search={PEOPLE_SEARCH} className={`${UPKEEP_INPUT} h-11!`} />
          </label>
          <label className={`${LABEL} sm:col-span-2`}>
            <span className="text-ink-2 font-medium">
              ประเภทความเคลื่อนไหว<span className="text-danger"> *</span>
            </span>
            <Select name="f.item" defaultValue="" required options={form.movementItems.map((m) => ({ value: String(m.no), label: `(${m.no}) ${m.label}` }))} placeholder="เลือกจาก 20 รายการ" label="ประเภทความเคลื่อนไหว" search="ค้นหาประเภท เช่น เลื่อน" className={UPKEEP_INPUT} />
            <span className="text-muted text-xs">รายการตามคู่มือปฏิบัติของสำนักงาน ก.พ. (ว 8/2567 ข้อ 3.5.1)</span>
          </label>
          <label className={LABEL}>
            <span className="text-ink-2 font-medium">
              เลขที่คำสั่งหรือประกาศ<span className="text-danger"> *</span>
            </span>
            <input name="f.orderNo" required maxLength={60} placeholder="เช่น 812/2569" autoComplete="off" className={UPKEEP_INPUT} />
          </label>
          <label className={LABEL}>
            <span className="text-ink-2 font-medium">
              ลงวันที่<span className="text-danger"> *</span>
            </span>
            <DateField name="f.orderDate" required defaultValue={form.today} max={form.today} label="ลงวันที่" className={UPKEEP_INPUT} />
          </label>
          <label className={LABEL}>
            <span className="text-ink-2 font-medium">
              วันที่ได้รับแจ้งหรือรับทราบ<span className="text-danger"> *</span>
            </span>
            <DateField name="f.receivedAt" required defaultValue={form.today} max={form.today} label="วันที่ได้รับแจ้งหรือรับทราบ" className={UPKEEP_INPUT} />
            <span className="text-muted text-xs">กำหนด 5 วันทำการนับจากวันนี้</span>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>รับแจ้งคำสั่ง และไปบันทึกความเคลื่อนไหว</SubmitButton>
        </div>
      </ActionForm>
    )
  }

  if (kind === "retire") {
    return (
      <ActionForm action={createUpkeep.bind(null, "retire")} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="text-ink-2 mb-2 text-[13px] font-medium">
            บัญชีของปีงบประมาณ<span className="text-danger"> *</span>
          </legend>
          {form.fiscalYears.map((y) => {
            const off = !!y.taken || y.count === 0
            return (
              <label key={y.be} className={`border-line flex items-start gap-3 rounded-control border p-3 text-[13.5px] ${off ? "opacity-60" : "has-[:checked]:border-lavender-300 has-[:checked]:bg-info-bg cursor-pointer"}`}>
                <input type="radio" name="f.fiscalBe" value={y.be} defaultChecked={y.be === year?.be} disabled={off} required className="mt-1" />
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">ปีงบประมาณ พ.ศ. {y.be}</span>
                  <span className="text-ink-2 block">
                    ผู้ที่จะอายุครบ 60 ปี {y.count} ราย · พ้นจากราชการ {thDate(`${y.be - 543}-09-30`)} · ต้องส่งบัญชีภายใน {thDate(y.sendBy)}
                  </span>
                </span>
                {y.taken ? <Pill tone="neutral">มีรอบแล้ว {y.taken}</Pill> : y.count === 0 ? <Pill tone="neutral">ไม่มีรายชื่อ</Pill> : null}
              </label>
            )
          })}
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton disabled={!year}>เริ่มรอบ และจัดทำบัญชีรายชื่อ</SubmitButton>
          <span className="text-muted text-[13px]">{year ? "ระบบจัดรายชื่อให้จากวัน เดือน ปีเกิดในทะเบียนประวัติ" : "ยังเริ่มไม่ได้: ทุกปีงบประมาณข้างบนมีรอบแล้ว หรือไม่มีผู้ที่อายุครบ 60 ปี"}</span>
        </div>
      </ActionForm>
    )
  }

  // a request to change personal data: whose record, which item, the new value, why, and the paper that proves it
  return (
    <div className="flex flex-col gap-4">
      <label className={LABEL}>
        <span className="text-ink-2 flex flex-wrap items-center gap-2 font-medium">
          <UserRound className="text-primary size-4" aria-hidden />
          เจ้าของประวัติ
          <MockTag tip="ต้นแบบยังไม่มีการเข้าสู่ระบบ จึงให้เลือกว่าคุณเป็นเจ้าของประวัติคนใด ในระบบจริงเจ้าของประวัติเห็นและแก้ไขได้เฉพาะข้อมูลของตนเอง">เลือกแทนการเข้าสู่ระบบ</MockTag>
        </span>
        <Select value={form.person?.id ?? ""} onChange={(id) => router.push(id ? `/upkeep/new/edit?person=${id}` : "/upkeep/new/edit")} options={people} placeholder="เลือกเจ้าของประวัติ" label="เจ้าของประวัติ" search={PEOPLE_SEARCH} className={`${UPKEEP_INPUT} h-11!`} />
      </label>
      {form.person && item ? (
        <ActionForm action={createUpkeep.bind(null, "edit")} className="border-line flex flex-col gap-4 border-t pt-4">
          <input type="hidden" name="personId" value={form.person.id} />
          <label className={LABEL}>
            <span className="text-ink-2 font-medium">
              รายการที่ขอแก้ไขหรือเพิ่มเติม<span className="text-danger"> *</span>
            </span>
            <Select name="f.item" value={itemKey} onChange={setItemKey} options={form.editItems.map((i) => ({ value: i.key, label: i.label }))} label="รายการที่ขอแก้ไขหรือเพิ่มเติม" className={UPKEEP_INPUT} />
          </label>
          <div className="bg-surface-muted rounded-control px-4 py-3 text-[13px]">
            <span className="text-muted block text-xs">ข้อมูลปัจจุบันในทะเบียนประวัติ</span>
            <span className="font-medium">{item.before || "—"}</span>
          </div>
          {item.note ? (
            <p className="bg-warn-bg text-warn flex items-start gap-2 rounded-control px-4 py-3 text-[13px] font-medium">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              {item.note}
            </p>
          ) : null}
          <fieldset key={item.key} className="flex flex-col gap-3">
            <legend className="text-ink-2 mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
              <PencilLine className="text-primary size-4" aria-hidden />
              ข้อมูลที่ขอแก้ไขเป็น
            </legend>
            <UpkeepFields fields={item.fields} today={form.today} />
          </fieldset>
          <label className={LABEL}>
            <span className="text-ink-2 font-medium">
              เหตุผลที่ขอแก้ไข<span className="text-danger"> *</span>
            </span>
            <textarea name="f.reason" rows={2} required minLength={5} maxLength={300} placeholder="เช่น ย้ายที่อยู่ตามทะเบียนบ้านเมื่อเดือนพฤศจิกายน 2569" className={AREA} />
          </label>
          <label className={LABEL}>
            <span className="text-ink-2 font-medium">
              เอกสารหลักฐาน<span className="text-danger"> *</span>
            </span>
            <FileField name="f.evidence" sample="เอกสารหลักฐาน.pdf" />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton>ยื่นคำขอแก้ไขข้อมูล</SubmitButton>
            <span className="text-muted text-xs">ผู้จัดทำทะเบียนประวัติตรวจและยืนยันภายใน 5 วันทำการ</span>
          </div>
        </ActionForm>
      ) : (
        <p className="text-muted text-[13.5px]">เลือกเจ้าของประวัติก่อน ระบบจะแสดงข้อมูลปัจจุบันให้แก้ไข</p>
      )}
    </div>
  )
}
