import type { WorkFieldDto } from "@mofhr/contracts"
import { Cpu } from "lucide-react"
import { ScoreField } from "@/features/perf/score-field"
import { StarInput } from "@/features/perf/stars"
import { FileField } from "@/features/recruitment/file-field"
import { DateField } from "@/shared/ui/date-field"
import { Select } from "@/shared/ui/select"
import { INPUT } from "./input"

/** One input of a step, by the kind its spec suggests; a value the system fills in is shown, not typed. `onChange` tells a form whose questions follow from the answers. */
export function FieldInput({ f, onChange }: { f: WorkFieldDto; onChange?: (value: string) => void }) {
  const name = `f.${f.key}`
  // the scores of a trial (ทดลองปฏิบัติหน้าที่ราชการ): the mentor's 1–5 in stars, the two marks against the pass mark
  if (f.key === "ระดับ 1–5" || f.key === "คะแนนผลสัมฤทธิ์" || f.key === "คะแนนพฤติกรรม") {
    return (
      <div className="flex flex-col gap-1.5 text-[13.5px]">
        <span className="text-ink-2 font-medium">{f.label}</span>
        {f.kind === "number" ? <ScoreField name={name} label={f.label} value={f.value} /> : <StarInput name={name} label={f.label} value={Number(f.value) || null} />}
      </div>
    )
  }
  return (
    <label className="flex flex-col gap-1.5 text-[13.5px]">
      <span className="text-ink-2 font-medium">{f.label}</span>
      {f.kind === "auto" ? (
        <span className="bg-surface-muted text-muted rounded-control inline-flex min-h-10.5 items-center gap-1.5 px-3 py-2 text-[13px]">
          <Cpu className="size-3.5 shrink-0" aria-hidden />
          {f.value || "ระบบเติมให้อัตโนมัติ"}
        </span>
      ) : f.kind === "long" ? (
        <textarea name={name} defaultValue={f.value} required={f.required} rows={3} className={INPUT} />
      ) : f.kind === "select" ? (
        <Select name={name} defaultValue={f.value} onChange={onChange} options={f.groups ? f.options.map((o, i) => ({ value: o, label: o, group: f.groups![i] || undefined })) : f.options} label={f.label} placeholder={f.empty} required={!!f.empty} segments className={INPUT} />
      ) : f.kind === "file" ? (
        <FileField name={name} sample={f.optional ? "" : `${f.label}.${/Excel/.test(f.label) ? "xlsx" : /^ภาพถ่าย/.test(f.label) ? "jpg" : "pdf"}`} excel={/Excel/.test(f.label)} />
      ) : f.kind === "date" ? (
        <DateField name={name} defaultValue={f.value} onChange={onChange} required={f.required} label={f.label} className={INPUT} />
      ) : (
        <input name={name} defaultValue={f.value} type={f.kind === "number" ? "number" : "text"} required={f.required} className={INPUT} />
      )}
      {f.hint ? <span className="text-muted text-xs leading-[1.5]">{f.hint}</span> : null}
    </label>
  )
}
