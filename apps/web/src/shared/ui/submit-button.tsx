"use client"

import type { ReactNode } from "react"
import { useFormStatus } from "react-dom"
import { buttonClass } from "./button"

/** Submit button of a server-action form: disabled and relabelled while the action runs. */
export function SubmitButton({ children, variant = "primary", size = "md", disabled, pendingLabel = "กำลังบันทึก…" }: { children: ReactNode; variant?: "primary" | "outline" | "danger" | "quiet"; size?: "md" | "sm"; disabled?: boolean; pendingLabel?: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={disabled || pending} className={buttonClass(variant, size)}>
      {pending ? pendingLabel : children}
    </button>
  )
}
