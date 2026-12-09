"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { api } from "@/shared/lib/api"
import { personHref } from "./match-ui"

// Position matching, the steps after choosing (the SANHA guide's "นำเข้าตำแหน่งว่าง"). The API checks the role
// and every rule; these only call it and move the screen on.

/** Put one person forward for the post: the consent request goes out, then their screen shows where it stands. */
export async function nominate(positionNo: string, key: string): Promise<void> {
  await api("/insight/matching/nominations", { method: "POST", body: { positionNo, key } })
  revalidatePath("/", "layout")
  redirect(`${personHref(positionNo, key)}#status`)
}

/** [mock] The home agency's answer, entered for it: the Integration Hub that would carry it is not built. */
export async function replyNomination(id: string, agree: boolean): Promise<void> {
  await api(`/insight/matching/nominations/${id}/reply`, { method: "POST", body: { agree } })
  revalidatePath("/", "layout")
}

/** After consent: the person takes the post, and their profile (with the move on the ledger) opens. */
export async function importNomination(id: string): Promise<void> {
  const done = await api<{ personId: string }>(`/insight/matching/nominations/${id}/import`, { method: "POST" })
  revalidatePath("/", "layout")
  redirect(`/people/${done.personId}?from=matching`)
}

export async function withdrawNomination(id: string): Promise<void> {
  await api(`/insight/matching/nominations/${id}/withdraw`, { method: "POST" })
  revalidatePath("/", "layout")
}
