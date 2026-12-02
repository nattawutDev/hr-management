"use server"

import { type CaseDetailDto, ROLE_COOKIE, RoleKey } from "@mofhr/contracts"
import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { api } from "@/shared/lib/api"

/** Open a recruitment case from a vacant post, then go to it. */
export async function startCase(positionNo: string): Promise<void> {
  const created = await api<{ no: string }>("/recruitment/cases", { method: "POST", body: { positionNo } })
  revalidatePath("/", "layout")
  redirect(`/recruitment/${created.no}`)
}

export async function completeStep(caseNo: string, box: string, choice: number | null): Promise<void> {
  await api(`/recruitment/cases/${caseNo}/steps/${box}/complete`, { method: "POST", body: { choice } })
  revalidatePath("/", "layout")
}

/** [mock] Switch to the lane that owns a waiting step, so the presenter can carry on. */
export async function switchRoleTo(role: string): Promise<void> {
  const parsed = RoleKey.safeParse(role)
  if (!parsed.success) return
  ;(await cookies()).set(ROLE_COOKIE, parsed.data, { httpOnly: true, sameSite: "lax", path: "/" })
  revalidatePath("/", "layout")
}

/** [mock] Presenter's shortcut: move the case along, then switch to the lane now waiting. */
export async function autoRun(caseNo: string, until: "one" | "appoint" | "end"): Promise<void> {
  await api(`/recruitment/cases/${caseNo}/auto`, { method: "POST", body: { until } })
  const detail = await api<CaseDetailDto>(`/recruitment/cases/${caseNo}`)
  const next = detail.active.find((s) => !s.system)
  if (next) await switchRoleTo(next.lane)
  revalidatePath("/", "layout")
}
