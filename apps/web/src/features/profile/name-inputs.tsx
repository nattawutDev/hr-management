"use client"

import { EMPTY_NAME, type PersonNameDto, namesOf, namesText } from "@mofhr/contracts"
import { Plus, Trash2 } from "lucide-react"
import { useId, useState } from "react"
import { Button } from "@/shared/ui/button"

const INPUT = "border-line-strong bg-surface focus:border-accent focus:ring-selected h-10 w-full min-w-0 rounded-control border px-3 text-sm outline-none transition-shadow focus:ring-4"
/** Prefixes offered while typing; a rank or a title is typed in instead. */
export const ADULT_PREFIXES = ["นาย", "นาง", "นางสาว"]
export const CHILD_PREFIXES = ["เด็กชาย", "เด็กหญิง", "นาย", "นางสาว", "นาง"]

/**
 * A person's name asked in four inputs, the way the owner's own name is kept: prefix, first name, middle name (if
 * any), last name. Asked for by the SA team for every family member (their feedback of 11 Dec 2569).
 */
export function NameInputs({ who, value, onChange, prefixes = ADULT_PREFIXES, optional }: { who: string; value: PersonNameDto; onChange: (next: PersonNameDto) => void; prefixes?: string[]; optional?: boolean }) {
  const list = useId()
  const set = (key: keyof PersonNameDto, v: string): void => onChange({ ...value, [key]: v })
  const mark = optional ? null : <span className="text-danger"> *</span>
  return (
    <div className="grid gap-3 sm:grid-cols-4" role="group" aria-label={`ชื่อ–นามสกุล${who}`}>
      <label className="flex min-w-0 flex-col gap-1 text-[13px]">
        <span className="text-ink-2 text-xs font-medium">คำนำหน้าชื่อ{mark}</span>
        <input value={value.prefix} onChange={(e) => set("prefix", e.target.value)} list={list} maxLength={40} autoComplete="off" placeholder="เลือกหรือพิมพ์" aria-label={`คำนำหน้าชื่อของ${who}`} className={INPUT} />
        <datalist id={list}>
          {prefixes.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-[13px]">
        <span className="text-ink-2 text-xs font-medium">ชื่อ{mark}</span>
        <input value={value.firstName} onChange={(e) => set("firstName", e.target.value)} maxLength={60} autoComplete="off" aria-label={`ชื่อของ${who}`} className={INPUT} />
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-[13px]">
        <span className="text-ink-2 text-xs font-medium">ชื่อกลาง (ถ้ามี)</span>
        <input value={value.middleName} onChange={(e) => set("middleName", e.target.value)} maxLength={60} autoComplete="off" aria-label={`ชื่อกลางของ${who}`} className={INPUT} />
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-[13px]">
        <span className="text-ink-2 text-xs font-medium">นามสกุล{mark}</span>
        <input value={value.lastName} onChange={(e) => set("lastName", e.target.value)} maxLength={80} autoComplete="off" aria-label={`นามสกุลของ${who}`} className={INPUT} />
      </label>
    </div>
  )
}

/** The children of a record's owner, a row of four inputs each, with a row added or taken out. */
export function ChildRows({ value, onChange }: { value: PersonNameDto[]; onChange: (next: PersonNameDto[]) => void }) {
  return (
    <div className="flex flex-col gap-3">
      {value.map((c, i) => (
        <div key={i} className="border-line rounded-control border px-3 pt-2 pb-3">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-ink-2 text-xs font-semibold">บุตรคนที่ {i + 1}</span>
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`ลบบุตรคนที่ ${i + 1}`} className="text-muted hover:bg-danger-bg hover:text-danger inline-flex h-8 items-center gap-1 rounded-control px-2 text-xs">
              <Trash2 className="size-3.5" aria-hidden />
              ลบ
            </button>
          </div>
          <NameInputs who={`บุตรคนที่ ${i + 1}`} value={c} onChange={(next) => onChange(value.map((x, j) => (j === i ? next : x)))} prefixes={CHILD_PREFIXES} />
        </div>
      ))}
      <Button variant="quiet" size="sm" className="self-start" onClick={() => onChange([...value, { ...EMPTY_NAME }])}>
        <Plus className="size-3.5" aria-hidden />
        เพิ่มบุตร
      </Button>
    </div>
  )
}

/**
 * The same rows inside a plain form (a request to change personal data): the list travels in one hidden field, named
 * as the form's other fields are, written the way the API reads it back (`namesText`).
 */
export function NamesField({ name, defaultValue }: { name: string; defaultValue: string }) {
  const [rows, setRows] = useState<PersonNameDto[]>(() => namesOf(defaultValue))
  return (
    <>
      <input type="hidden" name={name} value={namesText(rows)} />
      <ChildRows value={rows} onChange={setRows} />
    </>
  )
}
