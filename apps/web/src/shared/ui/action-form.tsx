"use client"

import { type ReactNode, useActionState, useEffect, useRef } from "react"
import { cn } from "@/shared/lib/cn"

export type ActionResult = { error: string } | { ok: string } | null

/**
 * A form whose server action answers with a message instead of throwing: a refusal the person can fix (a rule, a
 * step someone else already took) is shown under the form, and the page stays where it is but for bringing a refusal
 * into view, which the foot of a long form would hide.
 */
export function ActionForm({ action, children, className }: { action: (form: FormData) => Promise<ActionResult>; children: ReactNode; className?: string }) {
  const [state, run] = useActionState<ActionResult, FormData>(async (_prev, form) => action(form), null)
  const refusal = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (state && "error" in state) refusal.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [state])
  return (
    <form action={run} className={className}>
      {children}
      {state && "error" in state ? (
        <p ref={refusal} role="alert" className="bg-danger-bg text-danger rounded-control px-3 py-2 text-[13px] font-medium">
          {state.error}
        </p>
      ) : state && "ok" in state ? (
        <p role="status" className={cn("bg-ok-bg text-ok rounded-control px-3 py-2 text-[13px] font-medium")}>
          {state.ok}
        </p>
      ) : null}
    </form>
  )
}
