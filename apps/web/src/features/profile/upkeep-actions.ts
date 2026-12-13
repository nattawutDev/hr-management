"use server"

import type { UpkeepKind } from "@mofhr/contracts"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { ApiError, api } from "@/shared/lib/api"
import type { ActionResult } from "@/shared/ui/action-form"

/** A refusal the person can do something about comes back as a message; anything else is a real error. */
function refusal(e: unknown): ActionResult {
  if (e instanceof ApiError && [400, 403, 409, 422].includes(e.problem.status)) return { error: e.problem.title }
  throw e
}

/** What a form or a box asks to be recorded travels as "f.<key>". */
function fieldsOf(form: FormData): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const [key, value] of form.entries()) if (key.startsWith("f.") && typeof value === "string") fields[key.slice(2)] = value.trim().slice(0, 600)
  return fields
}

/**
 * Start work on a record that already exists (the SA's M1B): a movement (box 01), a request to change personal data
 * (box 03) or the yearly retirement round (box 09). Then go to the item, where its next step waits.
 */
export async function createUpkeep(kind: UpkeepKind, form: FormData): Promise<ActionResult> {
  const personId = String(form.get("personId") ?? "").trim()
  let made: { no: string }
  try {
    made = await api<{ no: string }>("/profile/upkeep", { method: "POST", body: { kind, ...(personId ? { personId } : {}), fields: fieldsOf(form) } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  redirect(`/upkeep/${made.no}`)
}

/** Complete the waiting step of an item. The button pressed says which way out of the step is taken ("choice"). */
export async function upkeepAct(no: string, step: string, form: FormData): Promise<ActionResult> {
  try {
    await api(`/profile/upkeep/${no}/act`, { method: "POST", body: { step, choice: Number(form.get("choice") ?? 0), fields: fieldsOf(form) } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  return null
}
