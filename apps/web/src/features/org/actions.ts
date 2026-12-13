"use server"

import type { OrgChangeInput } from "@mofhr/contracts"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { ApiError, api } from "@/shared/lib/api"
import type { ActionResult } from "@/shared/ui/action-form"

/** A refusal the person can do something about comes back as a message; anything else is a real error. */
function refusal(e: unknown): ActionResult {
  if (e instanceof ApiError && [400, 403, 409, 422].includes(e.problem.status)) return { error: e.problem.title }
  throw e
}

/** สบค. records that a vacant post now has its budget: it is open to recruitment again. */
export async function fundPost(no: string): Promise<void> {
  await api(`/org/positions/${no}/fund`, { method: "POST" })
  revalidatePath("/", "layout")
}

/** The unit files a request to change a post (the SA's M2B boxes 01–02), then goes to it. */
export async function createChange(input: OrgChangeInput): Promise<ActionResult> {
  let made: { no: string }
  try {
    made = await api<{ no: string }>("/org/changes", { method: "POST", body: input })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  redirect(`/org/changes/${made.no}`)
}

/** Complete the waiting step of a request. The form carries the step's fields ("f.<key>") and the button pressed. */
export async function changeAct(no: string, step: string, form: FormData): Promise<ActionResult> {
  const fields: Record<string, string> = {}
  // a field sent more than once (the posts ticked at step 05) is joined with commas
  for (const [key, value] of form.entries()) {
    if (!key.startsWith("f.") || typeof value !== "string" || !value.trim()) continue
    const name = key.slice(2)
    fields[name] = (fields[name] ? `${fields[name]},${value.trim()}` : value.trim()).slice(0, 240)
  }
  try {
    await api(`/org/changes/${no}/act`, { method: "POST", body: { step, choice: Number(form.get("choice") ?? 0), fields } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  return null
}
