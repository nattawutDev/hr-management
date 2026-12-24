"use client"

import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { PEOPLE_SEARCH, peopleOptions } from "@/shared/ui/options"
import { Select } from "@/shared/ui/select"
import { PERSON_FIELD } from "./person-field"

/**
 * The person a new piece of work is about, as a list that also moves the address (`?person=`), so a page that shows
 * something of the chosen person (the skill gap of a new IDP) shows it for the one picked.
 */
export function PersonPick({ people, value }: { people: { id: string; name: string; title: string; unit: string; photo: string | null }[]; value?: string }) {
  const router = useRouter()
  const path = usePathname()
  const [picked, setPicked] = useState(value)
  return (
    <Select
      name="personId"
      required
      value={picked}
      onChange={(id) => {
        setPicked(id)
        router.replace(`${path}?person=${encodeURIComponent(id)}`, { scroll: false })
      }}
      options={peopleOptions(people)}
      label="บุคลากรที่เกี่ยวข้อง"
      search={PEOPLE_SEARCH}
      className={PERSON_FIELD}
    />
  )
}
