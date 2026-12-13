"use client"

import { type AddressDto, EMPTY_NAME, type EducationRowDto, type LicenceDto, type PersonNameDto, type PersonalDto, type PersonalInput } from "@mofhr/contracts"
import { Camera, Lock, Plus, Save, Send, Trash2, Wand2 } from "lucide-react"
import { type ReactNode, useState, useTransition } from "react"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Button } from "@/shared/ui/button"
import { MockTag } from "@/shared/ui/pill"
import { saveAndSendPersonal, savePersonal } from "./actions"
import { ChildRows, NameInputs } from "./name-inputs"

const INPUT = "border-line-strong bg-surface focus:border-accent focus:ring-selected h-10 w-full min-w-0 rounded-control border px-3 text-sm outline-none transition-shadow focus:ring-4"
const LEVELS = ["ประถมศึกษา", "มัธยมศึกษาตอนต้น", "มัธยมศึกษาตอนปลาย", "ประกาศนียบัตรวิชาชีพ", "ประกาศนียบัตรวิชาชีพชั้นสูง", "ปริญญาตรี", "ปริญญาโท", "ปริญญาเอก"]
// The seven kinds of the disability law's ministerial announcement.
const DISABILITIES = ["ทางการเห็น", "ทางการได้ยินหรือสื่อความหมาย", "ทางการเคลื่อนไหวหรือทางร่างกาย", "ทางจิตใจหรือพฤติกรรม", "ทางสติปัญญา", "ทางการเรียนรู้", "ออทิสติก"]
const BLANK_EDU: EducationRowDto = { level: "ปริญญาตรี", from: "", to: "", degree: "", major: "", school: "" }
const BLANK_LIC: LicenceDto = { name: "", no: "", issuedAt: "", expiresAt: "" }

function Item({ no, title, hint, bare, children }: { no: number; title: string; hint?: string; bare?: boolean; children: ReactNode }) {
  return (
    <fieldset className={bare ? "min-w-0" : "border-line min-w-0 border-t pt-4 first:border-t-0 first:pt-0"}>
      <legend className="float-left mb-2 w-full text-[14px] font-semibold">
        {no}. {title}
        {hint ? <span className="text-muted block text-xs font-normal">{hint}</span> : null}
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  )
}

/** A value the civil registry gave (M1A box 04): shown, not typed. */
function Fixed({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 text-[13px]">
      <span className="text-muted flex items-center gap-1 text-xs">
        <Lock className="size-3" aria-hidden />
        {label}
      </span>
      <span className="bg-surface-muted mt-1 flex min-h-10 items-center rounded-control px-3 py-2 text-sm break-words" data-tip="ดึงจากทะเบียนราษฎร กรมการปกครอง แก้ไขในแบบนี้ไม่ได้">
        {value || "—"}
      </span>
    </div>
  )
}

function Text({ label, value, onChange, placeholder, className, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; className?: string; type?: "text" | "month" | "date" }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1 text-[13px]", className)}>
      <span className="text-ink-2 text-xs font-medium">{label}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={INPUT} />
    </label>
  )
}

const trimmed = (n: PersonNameDto): PersonNameDto => ({ prefix: n.prefix.trim(), firstName: n.firstName.trim(), middleName: n.middleName.trim(), lastName: n.lastName.trim() })

/**
 * The owner's form for the nine items of personal data (the SA's M1A box 05; ว 8/2567 คู่มือ 2.2.1–2.2.9). What the
 * civil registry gave is locked. [mock] The photo is not uploaded: a portrait of the demo stands in for it.
 */
export function PersonalForm({ id, personal, name, portrait }: { id: string; personal: PersonalDto; name: string; portrait: string | null }) {
  const [p, setP] = useState<PersonalDto>(personal)
  const [none, setNone] = useState(personal.disability === "" ? null : personal.disability === "ไม่มี")
  const [note, setNote] = useState<{ ok?: string; error?: string } | null>(null)
  const [saving, start] = useTransition()
  const set = <K extends keyof PersonalDto>(key: K, value: PersonalDto[K]): void => {
    setP((was) => ({ ...was, [key]: value }))
    setNote(null)
  }
  const addr = (key: keyof AddressDto, value: string): void => set("currentAddress", { ...p.currentAddress, [key]: value })
  const edu = (i: number, key: keyof EducationRowDto, value: string): void => set("education", p.education.map((e, j) => (j === i ? { ...e, [key]: value } : e)))
  const lic = (i: number, key: keyof LicenceDto, value: string): void => set("licences", p.licences.map((e, j) => (j === i ? { ...e, [key]: value } : e)))

  /** [mock] Fill the form with sample answers, so a demo need not type them all. */
  const sample = (): void => {
    const born = Number(p.bornAt.slice(0, 4))
    setNone(true)
    setP((was) => ({
      ...was,
      currentAddress: { line: "88/12 ถนนพระรามที่ 6", subdistrict: "แขวงพญาไท", district: "เขตพญาไท", province: "กรุงเทพมหานคร", postcode: "10400" },
      photo: { url: portrait ?? "/avatars/pool/prof-m-1.jpg", dpi: 300 },
      father: { prefix: "นาย", firstName: "สมศักดิ์", middleName: "", lastName: was.lastName },
      mother: { prefix: "นาง", firstName: "สมใจ", middleName: "", lastName: was.lastName },
      spouse: { ...EMPTY_NAME },
      children: [],
      disability: "ไม่มี",
      education: [
        { level: "ประถมศึกษา", from: `${born + 7}-05`, to: `${born + 13}-03`, degree: "ประถมศึกษาปีที่ 6", major: "", school: "โรงเรียนอนุบาลประจำจังหวัด (สมมติ)" },
        { level: "มัธยมศึกษาตอนต้น", from: `${born + 13}-05`, to: `${born + 16}-03`, degree: "มัธยมศึกษาปีที่ 3", major: "", school: "โรงเรียนประจำจังหวัด (สมมติ)" },
        { level: "มัธยมศึกษาตอนปลาย", from: `${born + 16}-05`, to: `${born + 19}-03`, degree: "มัธยมศึกษาปีที่ 6", major: "", school: "โรงเรียนประจำจังหวัด (สมมติ)" },
        { level: "ปริญญาตรี", from: `${born + 19}-06`, to: `${born + 23}-03`, degree: "รัฐศาสตรบัณฑิต", major: "การบริหารรัฐกิจ", school: "มหาวิทยาลัย ก (สมมติ)" },
      ],
      licences: [],
    }))
    setNote(null)
  }

  const toInput = (): PersonalInput => {
    const input: PersonalInput = {
      prefix: p.prefix, firstName: p.firstName, middleName: p.middleName, lastName: p.lastName, homeAddress: p.homeAddress, currentAddress: p.currentAddress, photo: p.photo,
      // a row of a child left wholly empty is not sent
      father: trimmed(p.father), mother: trimmed(p.mother), spouse: trimmed(p.spouse), children: p.children.map(trimmed).filter((c) => c.prefix || c.firstName || c.middleName || c.lastName), disability: none === null ? "" : none ? "ไม่มี" : p.disability === "ไม่มี" ? "" : p.disability,
      education: p.education, licences: p.licences.filter((l) => l.name.trim()),
    }
    return input
  }
  const save = (): void => {
    start(async () => {
      const done = await savePersonal(id, toInput())
      setNote(done && "error" in done ? { error: done.error } : { ok: "บันทึกข้อมูลแล้ว ยังไม่ได้ส่ง เมื่อครบทุกรายการกด บันทึกและส่งให้ สบค. ตรวจสอบ" })
    })
  }
  // one press at the end of the form: what was typed is saved, then the record goes to the registrar
  const send = (): void => {
    start(async () => {
      const done = await saveAndSendPersonal(id, toInput())
      if (done && "error" in done) setNote({ error: done.error })
    })
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-info-bg flex flex-wrap items-center justify-between gap-3 rounded-control px-4 py-3 text-[13px]">
        <span className="text-primary font-medium">กรอกให้ครบทั้ง 9 รายการ แล้วกดส่งที่ท้ายแบบ รายการที่มีรูปกุญแจมาจากทะเบียนราษฎร แก้ไขไม่ได้</span>
        <span className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={sample}>
            <Wand2 className="size-3.5" aria-hidden />
            กรอกข้อมูลตัวอย่าง
          </Button>
          <MockTag tip="ปุ่มสำหรับการสาธิต เติมคำตอบตัวอย่างลงในแบบ เพื่อไม่ต้องพิมพ์ทั้งหมด">สำหรับสาธิต</MockTag>
        </span>
      </div>

      <Item no={1} title="ชื่อ–นามสกุล" hint="คำนำหน้า (รวมบรรดาศักดิ์หรือชั้นยศถ้ามี) ชื่อ ชื่อกลาง (ถ้ามี) นามสกุล">
        <div className="grid gap-3 sm:grid-cols-4">
          <Fixed label="คำนำหน้า" value={p.prefix} />
          <Fixed label="ชื่อ" value={p.firstName} />
          <Text label="ชื่อกลาง (ถ้ามี)" value={p.middleName} onChange={(v) => set("middleName", v)} />
          <Fixed label="นามสกุล" value={p.lastName} />
        </div>
      </Item>
      {/* two short items side by side: the rule above them is the row's, so both start on the same line */}
      <div className="border-line grid gap-5 border-t pt-4 sm:grid-cols-2">
        <Item bare no={2} title="เลขประจำตัวประชาชน 13 หลัก" hint="ดึงจากทะเบียนราษฎร กรมการปกครอง">
          <Fixed label="เลขประจำตัวประชาชน" value={/^\d{13}$/.test(p.nationalId) ? `${p.nationalId[0]}-${p.nationalId.slice(1, 5)}-${p.nationalId.slice(5, 10)}-${p.nationalId.slice(10, 12)}-${p.nationalId[12]}` : p.nationalId} />
        </Item>
        <Item bare no={3} title="วัน เดือน ปีเกิด" hint="ดึงจากทะเบียนราษฎร ใช้คำนวณวันครบเกษียณ">
          <Fixed label="วันเกิด" value={p.bornAt ? thDate(p.bornAt) : ""} />
        </Item>
      </div>
      <Item no={4} title="ที่อยู่" hint="ตามทะเบียนบ้าน และที่อยู่ปัจจุบัน ละเอียดถึงรหัสไปรษณีย์">
        <Fixed label="ที่อยู่ตามทะเบียนบ้าน" value={[p.homeAddress.line, p.homeAddress.subdistrict, p.homeAddress.district, p.homeAddress.province, p.homeAddress.postcode].filter(Boolean).join(" ")} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-ink-2 text-xs font-semibold">ที่อยู่ปัจจุบัน</span>
          <button type="button" className="text-primary text-xs font-semibold underline-offset-2 hover:underline" onClick={() => set("currentAddress", { ...p.homeAddress })}>
            ใช้ที่อยู่ตามทะเบียนบ้าน
          </button>
        </div>
        <div className="mt-1 grid gap-3 sm:grid-cols-6">
          <Text className="sm:col-span-6" label="เลขที่ ซอย ถนน" value={p.currentAddress.line} onChange={(v) => addr("line", v)} />
          <Text className="sm:col-span-2" label="ตำบล / แขวง" value={p.currentAddress.subdistrict} onChange={(v) => addr("subdistrict", v)} />
          <Text className="sm:col-span-2" label="อำเภอ / เขต" value={p.currentAddress.district} onChange={(v) => addr("district", v)} />
          <Text className="sm:col-span-1" label="จังหวัด" value={p.currentAddress.province} onChange={(v) => addr("province", v)} />
          <Text className="sm:col-span-1" label="รหัสไปรษณีย์" value={p.currentAddress.postcode} onChange={(v) => addr("postcode", v.replace(/\D/g, "").slice(0, 5))} placeholder="5 หลัก" />
        </div>
      </Item>
      <Item no={5} title="รูปถ่าย" hint="รูปสี ความละเอียดอย่างน้อย 300 DPI">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={name} src={p.photo?.url ?? null} className="size-16 text-xl" />
          <div className="flex flex-col items-start gap-1.5 text-[13px]">
            <span>{p.photo ? `แนบแล้ว · รูปสี ${p.photo.dpi} DPI` : "ยังไม่ได้แนบรูปถ่าย"}</span>
            <span className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => set("photo", { url: portrait ?? "/avatars/pool/prof-m-1.jpg", dpi: 300 })}>
                <Camera className="size-3.5" aria-hidden />
                {p.photo ? "เปลี่ยนรูป" : "แนบรูปถ่าย"}
              </Button>
              {p.photo ? (
                <button type="button" className="text-muted hover:text-danger text-xs underline-offset-2 hover:underline" onClick={() => set("photo", null)}>
                  เอารูปออก
                </button>
              ) : null}
              <MockTag tip="ในต้นแบบไม่มีการอัปโหลดไฟล์จริง ระบบใช้รูปตัวอย่างแทน และถือว่าเป็นรูปสี 300 DPI">จำลองการแนบ</MockTag>
            </span>
          </div>
        </div>
      </Item>
      <Item no={6} title="ครอบครัว" hint="บิดา มารดา (ไม่นับบุญธรรม) คู่สมรสที่ชอบด้วยกฎหมาย และบุตร (ไม่นับบุตรบุญธรรม)">
        {/* each name in four inputs, as the owner's own name is asked in item 1 */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">ชื่อ–นามสกุลบิดา</span>
            <NameInputs who="บิดา" value={p.father} onChange={(v) => set("father", v)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">ชื่อ–นามสกุลมารดา</span>
            <NameInputs who="มารดา" value={p.mother} onChange={(v) => set("mother", v)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">
              ชื่อ–นามสกุลคู่สมรส <span className="text-muted font-normal">(ถ้ามี เว้นว่างทุกช่องเมื่อไม่มี)</span>
            </span>
            <NameInputs who="คู่สมรส" value={p.spouse} onChange={(v) => set("spouse", v)} optional />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">
              ชื่อ–นามสกุลบุตร <span className="text-muted font-normal">(ถ้ามี)</span>
            </span>
            <ChildRows value={p.children} onChange={(v) => set("children", v)} />
          </div>
        </div>
      </Item>
      <Item no={7} title="ความพิการ" hint="ระบุประเภทความพิการ หรือระบุว่าไม่มี">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <label className="inline-flex items-center gap-2">
            <input type="radio" name="disability" checked={none === true} onChange={() => { setNone(true); set("disability", "ไม่มี") }} />
            ไม่มี
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="radio" name="disability" checked={none === false} onChange={() => { setNone(false); set("disability", DISABILITIES[2]!) }} />
            มี ประเภท
          </label>
          <select value={none === false ? p.disability : ""} disabled={none !== false} onChange={(e) => set("disability", e.target.value)} aria-label="ประเภทความพิการ" className={cn(INPUT, "max-w-xs disabled:bg-surface-muted disabled:text-muted")}>
            {none === false ? null : <option value="">—</option>}
            {DISABILITIES.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>
      </Item>
      <Item no={8} title="ประวัติการศึกษา" hint="ทุกระดับตั้งแต่ประถมจนถึงระดับสูงสุด ระบุเดือนปีที่เข้าและจบ ชื่อวุฒิ และสาขาวิชาเอก (เฉพาะวุฒิที่ ก.พ. รับรอง)">
        <div className="flex flex-col gap-3">
          {p.education.map((e, i) => (
            <div key={i} className="bg-surface-muted/60 grid gap-3 rounded-control p-3 sm:grid-cols-6">
              <label className="flex min-w-0 flex-col gap-1 text-[13px] sm:col-span-2">
                <span className="text-ink-2 text-xs font-medium">ระดับ</span>
                <select value={e.level} onChange={(ev) => edu(i, "level", ev.target.value)} className={INPUT}>
                  {LEVELS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
              <Text className="sm:col-span-2" type="month" label="เข้าศึกษา (เดือน ปี)" value={e.from} onChange={(v) => edu(i, "from", v)} />
              <Text className="sm:col-span-2" type="month" label="สำเร็จ (เดือน ปี)" value={e.to} onChange={(v) => edu(i, "to", v)} />
              <Text className="sm:col-span-2" label="ชื่อวุฒิ" value={e.degree} onChange={(v) => edu(i, "degree", v)} />
              <Text className="sm:col-span-2" label="สาขาวิชาเอก" value={e.major} onChange={(v) => edu(i, "major", v)} />
              <span className="flex min-w-0 items-end gap-2 sm:col-span-2">
                <Text className="flex-1" label="สถานศึกษา" value={e.school} onChange={(v) => edu(i, "school", v)} />
                <button type="button" onClick={() => set("education", p.education.filter((_, j) => j !== i))} aria-label={`ลบวุฒิลำดับที่ ${i + 1}`} className="text-muted hover:bg-danger-bg hover:text-danger grid size-10 shrink-0 place-items-center rounded-control">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </span>
            </div>
          ))}
          <Button variant="quiet" size="sm" className="self-start" onClick={() => set("education", [...p.education, { ...BLANK_EDU }])}>
            <Plus className="size-3.5" aria-hidden />
            เพิ่มระดับการศึกษา
          </Button>
        </div>
      </Item>
      <Item no={9} title="ใบอนุญาตประกอบวิชาชีพ (ถ้ามี)" hint="เฉพาะใบที่มาตรฐานกำหนดตำแหน่งกำหนดเป็นคุณสมบัติ">
        <div className="flex flex-col gap-3">
          {p.licences.map((l, i) => (
            <div key={i} className="bg-surface-muted/60 grid gap-3 rounded-control p-3 sm:grid-cols-6">
              <Text className="sm:col-span-2" label="ชื่อใบอนุญาต" value={l.name} onChange={(v) => lic(i, "name", v)} />
              <Text className="sm:col-span-1" label="เลขที่" value={l.no} onChange={(v) => lic(i, "no", v)} />
              <Text className="sm:col-span-1" type="date" label="วันที่ออก" value={l.issuedAt} onChange={(v) => lic(i, "issuedAt", v)} />
              <span className="flex min-w-0 items-end gap-2 sm:col-span-2">
                <Text className="flex-1" type="date" label="วันหมดอายุ" value={l.expiresAt} onChange={(v) => lic(i, "expiresAt", v)} />
                <button type="button" onClick={() => set("licences", p.licences.filter((_, j) => j !== i))} aria-label={`ลบใบอนุญาตลำดับที่ ${i + 1}`} className="text-muted hover:bg-danger-bg hover:text-danger grid size-10 shrink-0 place-items-center rounded-control">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </span>
            </div>
          ))}
          <Button variant="quiet" size="sm" className="self-start" onClick={() => set("licences", [...p.licences, { ...BLANK_LIC }])}>
            <Plus className="size-3.5" aria-hidden />
            เพิ่มใบอนุญาต
          </Button>
        </div>
      </Item>

      <div id="personal-send" className="border-line flex scroll-mt-24 flex-wrap items-center gap-3 border-t pt-4">
        <Button onClick={send} disabled={saving} data-tip="บันทึกสิ่งที่กรอก แล้วส่งให้ สบค. ตรวจสอบในครั้งเดียว ถ้ายังมีรายการที่ว่าง ระบบจะบอกว่าขาดรายการใด">
          <Send className="size-4" aria-hidden />
          {saving ? "กำลังบันทึก…" : "บันทึกและส่งให้ สบค. ตรวจสอบ"}
        </Button>
        <Button variant="outline" onClick={save} disabled={saving} data-tip="เก็บสิ่งที่กรอกไว้ก่อน ยังไม่ส่ง กลับมากรอกต่อได้">
          <Save className="size-4" aria-hidden />
          บันทึกไว้ก่อน
        </Button>
        {note?.error ? (
          <span role="alert" className="text-danger text-[13px] font-medium">
            {note.error}
          </span>
        ) : note?.ok ? (
          <span role="status" className="text-ok text-[13px] font-medium">
            {note.ok}
          </span>
        ) : (
          <span className="text-muted text-[13px]">บันทึกไว้ก่อนได้หลายครั้ง เมื่อครบทุกรายการจึงส่ง</span>
        )}
      </div>
    </div>
  )
}
