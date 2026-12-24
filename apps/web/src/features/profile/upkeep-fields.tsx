import type { UpkeepFieldDto } from "@mofhr/contracts"
import { FileField } from "@/features/recruitment/file-field"
import { NamesField } from "./name-inputs"
import { DateField } from "@/shared/ui/date-field"
import { Select } from "@/shared/ui/select"

export const UPKEEP_INPUT = "border-line-strong bg-surface focus:border-accent focus:ring-selected h-10 w-full min-w-0 rounded-control border px-3 text-sm outline-none transition-shadow focus:ring-4"
const AREA = "border-line-strong bg-surface focus:border-accent focus:ring-selected w-full min-w-0 rounded-control border px-3 py-2 text-sm outline-none transition-shadow focus:ring-4"

/** The values a form or a step of M1B asks for, each as the input its kind calls for. They travel as "f.<key>". */
export function UpkeepFields({ fields, today }: { fields: UpkeepFieldDto[]; today?: string }) {
  if (!fields.length) return null
  return (
    <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
      {fields.map((f) =>
        f.kind === "names" ? (
          // a list of names is a group of inputs of its own, so it is not wrapped in one label
          <div key={f.key} className="flex min-w-0 flex-col gap-2 text-[13px] sm:col-span-2">
            <span className="text-ink-2 font-medium">
              {f.label}
              {f.required ? <span className="text-danger"> *</span> : <span className="text-muted font-normal"> (ถ้ามี)</span>}
            </span>
            <NamesField name={`f.${f.key}`} defaultValue={f.value} />
            {f.hint ? <span className="text-muted text-xs leading-[1.5]">{f.hint}</span> : null}
          </div>
        ) : (
        <label key={f.key} className={f.kind === "area" || f.kind === "file" ? "flex min-w-0 flex-col gap-1 text-[13px] sm:col-span-2" : "flex min-w-0 flex-col gap-1 text-[13px]"}>
          <span className="text-ink-2 font-medium">
            {f.label}
            {f.required ? <span className="text-danger"> *</span> : <span className="text-muted font-normal"> (ถ้ามี)</span>}
          </span>
          {f.kind === "select" ? (
            <Select name={`f.${f.key}`} defaultValue={f.value || f.options[0]} required={f.required} options={f.options} label={f.label} className={UPKEEP_INPUT} />
          ) : f.kind === "area" ? (
            <textarea name={`f.${f.key}`} rows={3} defaultValue={f.value} required={f.required} maxLength={600} className={AREA} />
          ) : f.kind === "file" ? (
            <FileField name={`f.${f.key}`} sample={f.value || "เอกสารหลักฐาน.pdf"} />
          ) : f.kind === "date" ? (
            <DateField name={`f.${f.key}`} defaultValue={f.value} max={f.key !== "effectiveAt" ? today : undefined} required={f.required} label={f.label} className={UPKEEP_INPUT} />
          ) : (
            <input name={`f.${f.key}`} defaultValue={f.value} required={f.required} maxLength={200} autoComplete="off" className={UPKEEP_INPUT} />
          )}
          {f.hint ? <span className="text-muted text-xs leading-[1.5]">{f.hint}</span> : null}
        </label>
        ),
      )}
    </div>
  )
}
