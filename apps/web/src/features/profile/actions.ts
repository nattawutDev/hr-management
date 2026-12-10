"use server"

import type { PersonalInput, RoleKey } from "@mofhr/contracts"
import { revalidatePath } from "next/cache"
import { ApiError, api } from "@/shared/lib/api"
import type { ActionResult } from "@/shared/ui/action-form"

/** A refusal the person can do something about comes back as a message; anything else is a real error. */
function refusal(e: unknown): ActionResult {
  if (e instanceof ApiError && [400, 403, 409, 422].includes(e.problem.status)) return { error: e.problem.title }
  throw e
}

/** Complete the waiting step of someone's e-record (the SA's M1A). `note` is the registrar's when sending data back. */
export async function recordAct(id: string, step: string, form: FormData): Promise<ActionResult> {
  const choice = Number(form.get("choice") ?? 0)
  const note = String(form.get("note") ?? "")
  try {
    await api(`/profile/records/${id}/act`, { method: "POST", body: { step, choice, note } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  return null
}

/** The owner saves the nine items of personal data (M1A box 05). */
export async function savePersonal(id: string, input: PersonalInput): Promise<ActionResult> {
  try {
    await api(`/profile/records/${id}/personal`, { method: "PUT", body: input })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  return { ok: "บันทึกข้อมูลแล้ว" }
}

/** Who may make user accounts. [mock] In the real system this belongs to the system administrator. */
export async function setAccountPolicy(form: FormData): Promise<ActionResult> {
  const creators = form.getAll("creators").map(String) as RoleKey[]
  try {
    await api("/profile/accounts/policy", { method: "PUT", body: { creators } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  return { ok: "บันทึกสิทธิ์แล้ว" }
}
