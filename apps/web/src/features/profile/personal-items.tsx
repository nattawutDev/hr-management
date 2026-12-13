import { PERSONAL_ITEMS, type PersonalDto, type PersonalItemKey, nameText } from "@mofhr/contracts"
import { Check, CircleAlert } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"

const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
/** "1996-05" → "พ.ค. 2539" */
function thMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number)
  return y && m ? `${MONTHS[m - 1]} ${y + 543}` : ym
}
const address = (a: PersonalDto["homeAddress"]): string => [a.line, a.subdistrict, a.district, a.province, a.postcode].filter(Boolean).join(" ")
/** 13 digits as the card prints them: 1-2345-67890-12-3. A masked number is shown as it came. */
function idText(id: string): string {
  return /^\d{13}$/.test(id) ? `${id[0]}-${id.slice(1, 5)}-${id.slice(5, 10)}-${id.slice(10, 12)}-${id[12]}` : id
}
const NONE = <span className="text-muted">ยังไม่ได้บันทึก</span>

/**
 * The nine items of personal data the owner of a record enters (ว 8/2567 คู่มือ 2.2.1–2.2.9), read-only, each with a
 * mark for whether it holds a value. `personal` is null for someone who has not begun their record.
 */
export function PersonalItems({ personal: p, items, name, seesId }: { personal: PersonalDto | null; items: Record<PersonalItemKey, boolean>; name: string; seesId: boolean }) {
  const value: Record<PersonalItemKey, ReactNode> = {
    name: p ? [p.prefix + p.firstName, p.middleName, p.lastName].filter(Boolean).join(" ") : NONE,
    nationalId: p ? (
      <span className="tabular-nums tracking-wide" data-tip={seesId ? undefined : "แสดงเลขเต็มเฉพาะเจ้าของประวัติและผู้จัดทำทะเบียนประวัติ"}>
        {idText(p.nationalId)}
      </span>
    ) : NONE,
    born: p?.bornAt ? thDate(p.bornAt) : NONE,
    address: p ? (
      <span className="flex flex-col gap-0.5">
        <span>
          <span className="text-muted">ตามทะเบียนบ้าน: </span>
          {address(p.homeAddress) || "—"}
        </span>
        <span>
          <span className="text-muted">ปัจจุบัน: </span>
          {address(p.currentAddress) || <span className="text-muted">ยังไม่ได้บันทึก</span>}
        </span>
      </span>
    ) : NONE,
    photo: p?.photo ? (
      <span className="flex items-center gap-2.5">
        <Avatar name={name} src={p.photo.url} className="size-10 text-sm" />
        <span>รูปสี {p.photo.dpi} DPI</span>
      </span>
    ) : (
      <span className="text-muted">ยังไม่มีรูปถ่ายในทะเบียน</span>
    ),
    family: p && (nameText(p.father) || nameText(p.mother)) ? (
      <span className="flex flex-col gap-0.5">
        <span>
          <span className="text-muted">บิดา: </span>
          {nameText(p.father) || "—"} <span className="text-muted">· มารดา: </span>
          {nameText(p.mother) || "—"}
        </span>
        <span>
          <span className="text-muted">คู่สมรส: </span>
          {nameText(p.spouse) || "ไม่มี"} <span className="text-muted">· บุตร: </span>
          {p.children.length ? p.children.map(nameText).join(", ") : "ไม่มี"}
        </span>
      </span>
    ) : NONE,
    disability: p?.disability ? p.disability : NONE,
    education: p?.education.length ? (
      <ul className="flex flex-col gap-1">
        {p.education.map((e) => (
          <li key={`${e.level}-${e.from}`} className="grid gap-x-3 sm:grid-cols-[150px_1fr]">
            <span className="font-medium">{e.level}</span>
            <span className="min-w-0">
              {e.degree}
              {e.major ? ` · ${e.major}` : ""}
              <span className="text-muted block text-xs">
                {e.school} · {thMonth(e.from)} – {thMonth(e.to)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    ) : NONE,
    licence: p ? (
      p.licences.length ? (
        <ul className="flex flex-col gap-0.5">
          {p.licences.map((l) => (
            <li key={`${l.name}-${l.no}`}>
              {l.name} {l.no ? `เลขที่ ${l.no}` : ""}
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-muted">ไม่มี (ตำแหน่งนี้ไม่ได้กำหนดเป็นคุณสมบัติ)</span>
      )
    ) : NONE,
  }
  return (
    <ol className="divide-line flex flex-col divide-y">
      {PERSONAL_ITEMS.map((it) => {
        const ok = items[it.key]
        return (
          <li key={it.key} className="grid gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[230px_1fr]">
            <span className="flex items-start gap-2.5">
              <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", ok ? "bg-ok-bg text-ok" : "bg-sand text-warn")} role="img" aria-label={ok ? "บันทึกแล้ว" : "ยังไม่ครบ"}>
                {ok ? <Check className="size-3.5" aria-hidden /> : <CircleAlert className="size-3.5" aria-hidden />}
              </span>
              <span className="min-w-0">
                <span className="block text-[13.5px] font-semibold">
                  {it.no}. {it.label}
                </span>
                <span className="text-muted block text-xs leading-[1.5]" data-tip={`คู่มือ ว 8/2567 ข้อ ${it.ref}`}>
                  {it.hint}
                </span>
              </span>
            </span>
            <span className="min-w-0 text-[13.5px] leading-[1.6] break-words">{value[it.key]}</span>
          </li>
        )
      })}
    </ol>
  )
}
