"use server"

import type { ExamAction, ExamInput, ExamStatus } from "@mofhr/contracts"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { ApiError, api } from "@/shared/lib/api"
import type { ActionResult } from "@/shared/ui/action-form"

/** Open a recruitment case from a vacant post, then go to it. */
export async function startCase(positionNo: string): Promise<void> {
  const created = await api<{ no: string }>("/recruitment/cases", { method: "POST", body: { positionNo } })
  revalidatePath("/", "layout")
  redirect(`/recruitment/${created.no}?sent=start`)
}

/** What a form records travels as "f.<key>"; what was left empty does not. */
function fieldsOf(form: FormData): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const [key, value] of form.entries()) if (key.startsWith("f.") && typeof value === "string" && value.trim()) fields[key.slice(2)] = value.trim().slice(0, 240)
  return fields
}
/** A refusal the person can put right (a date that breaks the step's limit, a step someone else took) is shown under the form, and what was typed stays (`KeepTyped`). */
function refusal(e: unknown): ActionResult {
  if (e instanceof ApiError && [403, 409, 422].includes(e.problem.status)) {
    if (e.problem.status === 409) revalidatePath("/", "layout")
    return { error: e.problem.title }
  }
  throw e
}

/**
 * The unit reports a vacant post and attaches its papers (box A01), which opens the case; then go to it. What was
 * typed, and the names of the files, stay with the first line of the case's history.
 */
export async function reportVacancy(positionNo: string, form: FormData): Promise<ActionResult> {
  // a case of channel (ก) started from its own page: the system passes stages 1 and 2 (the SA team, 22 Dec 2569)
  const channel = form.get("channel") === "list" ? "list" : undefined
  let created: { no: string }
  try {
    created = await api<{ no: string }>("/recruitment/cases", { method: "POST", body: { positionNo, ...(channel ? { channel } : { fields: fieldsOf(form) }) } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  redirect(`/recruitment/${created.no}?sent=${channel ? "start" : "A01"}`)
}

export async function completeStep(caseNo: string, box: string, choice: number | null): Promise<void> {
  await api(`/recruitment/cases/${caseNo}/steps/${box}/complete`, { method: "POST", body: { choice } })
  revalidatePath("/", "layout")
}

/**
 * A step's form: the fields the task asks for (inputs named "f.<key>") and, at a decision, the way out chosen (the
 * radio "choice"). What was typed is kept with the step in the case's history. The step's card goes with the press, so
 * the page itself says what was recorded and who has the case now (`?sent=`, `SentDock`). A step someone else took a
 * moment before is gone from the page too: `?late=` says so, or their answer would pass for this person's.
 */
export async function submitStep(caseNo: string, box: string, form: FormData): Promise<ActionResult> {
  const picked = form.get("choice")
  try {
    await api(`/recruitment/cases/${caseNo}/steps/${box}/complete`, { method: "POST", body: { choice: typeof picked === "string" && picked !== "" ? Number(picked) : null, fields: fieldsOf(form) } })
  } catch (e) {
    if (!(e instanceof ApiError) || e.problem.code !== "step_not_waiting") return refusal(e)
    revalidatePath("/", "layout")
    redirect(`/recruitment/${caseNo}?late=${encodeURIComponent(box)}`)
  }
  revalidatePath("/", "layout")
  redirect(`/recruitment/${caseNo}?sent=${encodeURIComponent(box)}`)
}

// ── (ข) competitive exam ────────────────────────────────────────────────────────────────────────

/**
 * Save the exam form. A refusal the person can fix (a rule of the form, a post taken meanwhile) comes back as a
 * message for the form to show; a draft stays on the form; a published exam opens the list on its tab.
 */
export async function saveExam(input: ExamInput): Promise<{ error: string } | { draftNo: string }> {
  let saved: { no: string; status: ExamStatus }
  try {
    saved = await api<{ no: string; status: ExamStatus }>("/recruitment/exams", { method: "POST", body: input })
  } catch (e) {
    if (e instanceof ApiError && [403, 409, 422].includes(e.problem.status)) return { error: e.problem.title }
    throw e
  }
  revalidatePath("/", "layout")
  if (saved.status === "draft") return { draftNo: saved.no }
  redirect(`/recruitment/exams?tab=open&new=${saved.no}`)
}

export async function examAct(no: string, action: ExamAction): Promise<void> {
  await api(`/recruitment/exams/${no}/act`, { method: "POST", body: { action } })
  revalidatePath("/", "layout")
}

/** Cancel an exam under way, or throw a draft away; then back to the list. */
export async function cancelExam(no: string): Promise<void> {
  await api(`/recruitment/exams/${no}/cancel`, { method: "POST" })
  revalidatePath("/", "layout")
  redirect("/recruitment/exams")
}

// ── (ค) special selection ───────────────────────────────────────────────────────────────────────

/** The committee's choice among the people interviewed: appointed, and their new profile opens. */
export async function selectExpert(no: string, key: string): Promise<void> {
  const done = await api<{ personId: string }>(`/recruitment/special/experts/${no}/select`, { method: "POST", body: { key } })
  revalidatePath("/", "layout")
  redirect(`/people/${done.personId}?from=special`)
}

export async function placeScholar(id: string): Promise<void> {
  const done = await api<{ personId: string }>(`/recruitment/special/scholars/${id}/place`, { method: "POST" })
  revalidatePath("/", "layout")
  redirect(`/people/${done.personId}?from=special`)
}

/** [mock] Tell the unit named in the contract it has no post for this scholar; only recorded. */
export async function askSeat(id: string): Promise<void> {
  await api(`/recruitment/special/scholars/${id}/ask`, { method: "POST" })
  revalidatePath("/", "layout")
}
