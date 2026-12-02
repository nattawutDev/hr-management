"use server"

import { ROLE_COOKIE, RoleKey } from "@mofhr/contracts"
import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { api } from "@/shared/lib/api"

/** Switch the demo role. [mock] The real system signs a person in; it has no switcher. */
export async function setRole(formData: FormData): Promise<void> {
  const parsed = RoleKey.safeParse(formData.get("role"))
  if (!parsed.success) return
  ;(await cookies()).set(ROLE_COOKIE, parsed.data, { httpOnly: true, sameSite: "lax", path: "/" })
  revalidatePath("/", "layout")
}

/** [mock] Start the demo data over. */
export async function resetDemo(): Promise<void> {
  await api("/demo/reset", { method: "POST" })
  revalidatePath("/", "layout")
}
