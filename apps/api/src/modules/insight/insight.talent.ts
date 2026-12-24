import type { TalentHitDto, TalentSearchDto } from "@mofhr/contracts"

/** Someone the search can find: a hit before the search has said what matched. */
export type Findable = Omit<TalentHitDto, "matched">

/** Skills that keep their button however few hold them: the ones the team named on 22 Dec 2026. */
const KEPT = ["บริหารงานทั่วไป", "วางแผนยุทธศาสตร์", "บริหารโครงการ", "ภาษาจีนกลาง", "วิเคราะห์นโยบาย", "วิเคราะห์ข้อมูล"]
/** The page had eighteen buttons, too many to read; every other skill is found by typing. */
const BUTTONS = 10

/** Every skill these people hold, the most common first, and which of them stand as buttons. */
export function skillCounts(pool: Findable[]): TalentSearchDto["skillCounts"] {
  const held = new Map<string, number>()
  for (const p of pool) for (const k of p.skills) held.set(k, (held.get(k) ?? 0) + 1)
  const all = [...held].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "th"))
  const kept = KEPT.filter((k) => held.has(k))
  const rest = all.filter((k) => !kept.includes(k.name)).slice(0, BUTTONS - kept.length)
  const buttons = new Set([...kept, ...rest.map((k) => k.name)])
  return all.map((k) => ({ ...k, button: buttons.has(k.name) }))
}

/** Who holds every skill picked and answers to the words typed, in a skill, a name, a title or a unit; the best match first. */
export function findPeople(pool: Findable[], { q, skills }: { q: string; skills: string[] }): TalentHitDto[] {
  const words = q.trim().toLowerCase()
  const hits: TalentHitDto[] = []
  for (const p of pool) {
    if (!skills.every((k) => p.skills.includes(k))) continue
    const bySkill = words ? p.skills.filter((k) => k.toLowerCase().includes(words)) : []
    if (words && !bySkill.length && !`${p.name} ${p.title} ${p.unitName}`.toLowerCase().includes(words)) continue
    hits.push({ ...p, matched: [...new Set([...skills, ...bySkill])] })
  }
  return hits.sort((a, b) => b.matched.length - a.matched.length || Number(b.inOrg) - Number(a.inOrg) || b.years - a.years)
}
