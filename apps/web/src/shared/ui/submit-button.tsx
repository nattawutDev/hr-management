"use client"

import { LoaderCircle } from "lucide-react"
import type { ReactNode } from "react"
import { useFormStatus } from "react-dom"
import { type Size, type Variant, buttonClass } from "./button"

/** Submit button of a server-action form: disabled, with a spinner and a new label, while the action runs. */
export function SubmitButton({ children, variant = "primary", size = "md", disabled, pendingLabel = "กำลังบันทึก…", className }: { children: ReactNode; variant?: Variant; size?: Size; disabled?: boolean; pendingLabel?: string; className?: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={disabled || pending} aria-busy={pending || undefined} className={buttonClass(variant, size, className)}>
      {pending ? (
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
