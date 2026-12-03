"use server"

import { type CaseSummaryDto, type PersonDto, type PositionDto, ROLE_COOKIE, RoleKey } from "@mofhr/contracts"
import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { api, currentRole } from "@/shared/lib/api"
import { can } from "./role-views"

/** Switch the demo role. [mock] The real system signs a person in; it has no switcher. */
export async function setRole(formData: FormData): Promise<void> {
  await chooseRole(formData.get("role"))
}

/** Same as setRole, called straight from the role menu. [mock] */
export async function chooseRole(role: unknown): Promise<void> {
  const parsed = RoleKey.safeParse(role)
  if (!parsed.success) return
  ;(await cookies()).set(ROLE_COOKIE, parsed.data, { httpOnly: true, sameSite: "lax", path: "/" })
  revalidatePath("/", "layout")
}

/** [mock] Start the demo data over. */
export async function resetDemo(): Promise<void> {
  await api("/demo/reset", { method: "POST" })
  revalidatePath("/", "layout")
}

export interface PaletteData {
  people: { id: string; name: string; title: string; skills: string[] }[]
  cases: { no: string; title: string; stage: string; open: boolean }[]
  skills: string[]
}

/** What the ⌘K search looks through, read once when it is first opened, limited to what the role may see. */
export async function paletteData(): Promise<PaletteData> {
  const role = await currentRole()
  const seePeople = can(role, "people")
  const [people, positions, cases] = await Promise.all([
    seePeople ? api<PersonDto[]>("/profile/people") : [],
    seePeople ? api<PositionDto[]>("/org/positions") : [],
    can(role, "recruitment") ? api<CaseSummaryDto[]>("/recruitment/cases") : [],
  ])
  return {
    people: people.filter((p) => p.status !== "ออกจากราชการ").map((p) => ({ id: p.id, name: p.name, title: positions.find((x) => x.occupant?.id === p.id)?.fullTitle ?? "", skills: p.skills })),
    cases: cases.map((c) => ({ no: c.no, title: c.position.fullTitle, stage: c.stageName, open: c.status === "open" })),
    skills: can(role, "talent") ? [...new Set(people.flatMap((p) => p.skills))] : [],
  }
}
