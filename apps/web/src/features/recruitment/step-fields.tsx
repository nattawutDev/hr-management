"use client"

import type { StepFieldDto } from "@mofhr/contracts"
import { Paperclip } from "lucide-react"
import { type ReactNode, useEffect, useRef } from "react"
import { cn } from "@/shared/lib/cn"
import { DateField } from "@/shared/ui/date-field"
import { Select } from "@/shared/ui/select"
import { FileField } from "./file-field"

export const INPUT = "border-line-strong bg-surface focus:border-accent focus:ring-selected h-10 w-full rounded-control border px-3 text-sm outline-none transition-shadow focus:ring-4 disabled:bg-surface-muted disabled:text-muted"

export type Values = Record<string, string>
/** What a form opens with: the sample of each of its fields. */
export const opening = (fields: StepFieldDto[]): Values => Object.fromEntries(fields.map((f) => [f.key, f.sample]))

/**
 * Keeps what was typed when the API refuses a form: React puts a form back to how it came once its action has
 * answered, and a refused mark or date would be gone with its reason still on the screen. The browser's own event, not
 * React's, which is off while React does this.
 */
export function KeepTyped({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    const stay = (e: Event) => e.preventDefault()
    el?.addEventListener("reset", stay)
    return () => el?.removeEventListener("reset", stay)
  }, [])
  return (
    <div ref={box} className="contents">
      {children}
    </div>
  )
}

/** One thing a task asks to be recorded. A file is chosen from the machine, but only its name is kept. */
export function Field({ f, value, onChange, disabled = false, wide = false }: { f: StepFieldDto; value: string; onChange: (value: string) => void; disabled?: boolean; wide?: boolean }) {
  const name = `f.${f.key}`
  return (
    <label className={cn("flex min-w-0 flex-col gap-1 text-[13px]", (wide || f.kind === "file") && "sm:col-span-2")}>
      <span className="text-ink-2 font-medium">{f.label}</span>
      {f.kind === "select" ? (
        // one with nothing filled in asks for an answer rather than offering its first
        <Select name={name} value={value} onChange={onChange} disabled={disabled} options={f.options} label={f.label} placeholder={f.sample ? undefined : `เลือก${f.label}`} segments className={INPUT} />
      ) : f.kind === "file" ? (
        disabled ? (
          <span className="border-line-strong bg-surface-muted/60 flex h-10 items-center gap-2 rounded-control border border-dashed px-3 text-sm">
            <Paperclip className="text-muted size-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{f.sample}</span>
          </span>
        ) : (
          <FileField name={name} sample={f.sample} />
        )
      ) : f.kind === "date" ? (
        <DateField name={name} value={value} onChange={onChange} disabled={disabled} label={f.label} className={INPUT} />
      ) : (
        <input name={name} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} maxLength={240} className={INPUT} />
      )}
      {f.hint && f.kind !== "file" ? <span className="text-muted text-xs">{f.hint}</span> : null}
    </label>
  )
}
