"use client"

import { LoaderCircle } from "lucide-react"
import type { ReactNode } from "react"
import { useFormStatus } from "react-dom"
import { type Size, type Variant, buttonClass } from "./button"

/** Submit button of a server-action form: disabled, with a spinner and a new label, while the action runs. */
export function SubmitButton({ children, variant = "primary", size = "md", disabled, pendingLabel = "กำลังบันทึก…", className, name, value }: { children: ReactNode; variant?: Variant; size?: Size; disabled?: boolean; pendingLabel?: string; className?: string; name?: string; value?: string }) {
  const { pending, data } = useFormStatus()
  // with several submit buttons in one form, only the one that was pressed shows the spinner
  const mine = pending && (!name || data?.get(name) === value)
  return (
    <button type="submit" name={name} value={value} disabled={disabled || pending} aria-busy={mine || undefined} className={buttonClass(variant, size, className)}>
      {mine ? (
        <>
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  )
}
