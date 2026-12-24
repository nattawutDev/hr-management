"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { ApiError, api } from "@/shared/lib/api"
import type { ActionResult } from "@/shared/ui/action-form"

function refusal(e: unknown): ActionResult {
  if (e instanceof ApiError && [400, 403, 409, 422].includes(e.problem.status)) return { error: e.problem.detail ?? e.problem.title }
  throw e
}

/** What a step records travels as "f.<label>", the result of a check of the system as "c.<box>". */
function partsOf(form: FormData) {
  const values: Record<string, string> = {}
  const checks: Record<string, string> = {}
  for (const [key, value] of form.entries()) {
    if (typeof value !== "string") continue
    if (key.startsWith("f.")) values[key.slice(2)] = value.trim().slice(0, 1000)
    if (key.startsWith("c.")) checks[key.slice(2)] = value
  }
  const choice = String(form.get("choice") ?? "") || undefined
  const note = String(form.get("note") ?? "").trim() || undefined
  return { values, checks, choice, note }
}

/** Start a piece of work in one of the seven systems, then open it. */
export async function createWork(system: string, kind: string, form: FormData): Promise<ActionResult> {
  const personId = String(form.get("personId") ?? "").trim() || undefined
  let made: { no: string }
  try {
    made = await api<{ no: string }>(`/work/${system}`, { method: "POST", body: { kind, personId, ...partsOf(form) } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  redirect(`/work/${system}/${made.no}?sent=start`)
}

/**
 * Do a waiting step. The button pressed carries the choice, when the step asks for one. The step's card goes with it, so
 * the page itself says what happened and whom the work went to (`?sent=`, `SentDock`).
 */
export async function workAct(system: string, no: string, box: string, form: FormData): Promise<ActionResult> {
  try {
    await api(`/work/${system}/${no}/act`, { method: "POST", body: { box, ...partsOf(form) } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  redirect(`/work/${system}/${no}?sent=${encodeURIComponent(box)}`)
}
