"use client"

import { usePathname, useRouter } from "next/navigation"

/**
 * The person a new piece of work is about, as a select that also moves the address (`?person=`), so a page that shows
 * something of the chosen person (the skill gap of a new IDP) shows it for the one picked.
 */
export function PersonPick({ people, value }: { people: { id: string; name: string; title: string; unit: string }[]; value?: string }) {
  const router = useRouter()
  const path = usePathname()
  return (
    <select
      name="personId"
      required
      defaultValue={value}
      onChange={(e) => router.replace(`${path}?person=${encodeURIComponent(e.target.value)}`, { scroll: false })}
      className="border-line bg-surface rounded-control w-full border px-3 py-2 text-[14px]"
    >
      {people.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name} · {p.title} {p.unit}
        </option>
      ))}
    </select>
  )
}
