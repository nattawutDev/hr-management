"use server"

import type { PersonalInput, RoleKey } from "@mofhr/contracts"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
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
  // what the box asks to be recorded travels as "f.<key>": the owner's sign-in data at 02, the order at 09
  const fields = Object.fromEntries([...form.entries()].filter(([key]) => key.startsWith("f.")).map(([key, value]) => [key.slice(2), String(value)]))
  try {
    await api(`/profile/records/${id}/act`, { method: "POST", body: { step, choice, note, fields } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  return null
}

/**
 * Begin a new e-record from the "create user" screen: the owner as the order names them, and what they sign in with.
 * Then show that the account was made.
 */
export async function createRecord(form: FormData): Promise<ActionResult> {
  const fields = Object.fromEntries([...form.entries()].filter(([key]) => key.startsWith("f.")).map(([key, value]) => [key.slice(2), String(value)]))
  const text = (key: string): string => String(form.get(key) ?? "").trim()
  let id: string
  try {
    id = (await api<{ id: string }>("/profile/records", { method: "POST", body: { kind: text("kind"), prefix: text("prefix"), firstName: text("firstName"), lastName: text("lastName"), startedAt: text("startedAt"), fields } })).id
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  redirect(`/users/new?person=${id}`)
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

/**
 * The owner saves the nine items and sends them to the registrar in one press, from the foot of the form (box 05).
 * When an item is still empty the data is kept and the refusal names what is missing.
 */
export async function saveAndSendPersonal(id: string, input: PersonalInput): Promise<ActionResult> {
  try {
    await api(`/profile/records/${id}/personal`, { method: "PUT", body: input })
    await api(`/profile/records/${id}/act`, { method: "POST", body: { step: "05", choice: 0, note: "", fields: {} } })
  } catch (e) {
    revalidatePath("/", "layout")
    return refusal(e)
  }
  revalidatePath("/", "layout")
  return null
}

/**
 * The profile's own steps once the record is complete (the SA's M1A-PF): the owner says its data is right, and the
 * registrar opens it. An owner who says it is not right is taken to the form that asks for a change (M1B box 03).
 */
export async function profileAct(id: string, step: string, form: FormData): Promise<ActionResult> {
  let next: "edit" | null
  try {
    next = (await api<{ next: "edit" | null }>(`/profile/records/${id}/profile-act`, { method: "POST", body: { step, choice: Number(form.get("choice") ?? 0) } })).next
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  if (next === "edit") redirect(`/upkeep/new/edit?person=${id}`)
  return null
}

/** An electronic signature on a record (boxes 08 and 10): asked for from a dialog that says what is being certified. */
export async function recordSign(id: string, step: string): Promise<void> {
  await api(`/profile/records/${id}/act`, { method: "POST", body: { step, choice: 0, note: "", fields: {} } })
  revalidatePath("/", "layout")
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
