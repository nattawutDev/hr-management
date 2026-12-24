import type { TalentScope } from "@mofhr/contracts"

export interface Query {
  q: string
  skills: string[]
  scope: TalentScope
  dept: string | null
}

/** Cards drawn at first, and added by each "แสดงเพิ่ม": all 234 at once made this the slowest page of the web. */
export const CARDS = 24

/** The address of a search: every filter lives in the URL, so a search can be shared, bookmarked and gone back to. A search that changed starts again at its first cards. */
export function href(at: Query, change: Partial<Query>, cards = CARDS): string {
  const n = { ...at, ...change }
  const p = new URLSearchParams()
  if (n.q) p.set("q", n.q)
  if (n.skills.length) p.set("skills", n.skills.join(","))
  if (n.scope === "org") p.set("scope", "org")
  if (n.dept) p.set("dept", n.dept)
  if (cards > CARDS) p.set("show", String(cards))
  const s = p.toString()
  return s ? `/talent?${s}` : "/talent"
}
