"use client"

import { LoaderCircle, Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { useRef, useState, useTransition } from "react"
import { SuggestInput } from "@/shared/ui/select"
import { type Query, href } from "./address"

/**
 * The line to type in. While one types it offers the skills people hold, since only ten of them have a button: one
 * chosen joins the conditions at once. Anything else typed is looked for in a skill, a name, a title or a unit.
 */
export function SkillSearch({ at, skills }: { at: Query; skills: string[] }) {
  const router = useRouter()
  const [busy, go] = useTransition()
  const [text, setText] = useState(at.q)
  const [searched, setSearched] = useState(at.q)
  const typed = useRef(at.q)
  // the search changed from elsewhere (back, "ล้างการค้นหา"): the line says what is searched now
  if (searched !== at.q) {
    setSearched(at.q)
    setText(at.q)
  }
  const search = (change: Partial<Query>) => go(() => router.push(href(at, { ...change, dept: null }), { scroll: false }))
  /** `SuggestInput` puts the skill chosen in the line; this event comes right after and takes it from there. */
  const add = () => {
    setText("")
    search({ q: "", skills: [...at.skills, typed.current] })
  }
  return (
    <form
      role="search"
      className="flex min-w-[280px] flex-1 items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        // closes the list of offers, and the keyboard of a phone, so that the people found are seen
        ;(document.activeElement as HTMLElement | null)?.blur()
        search({ q: text.trim() })
      }}
    >
      <label
        className="border-line-strong bg-surface focus-within:border-accent focus-within:ring-selected flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full border pr-1 pl-4 transition-shadow focus-within:ring-4"
        onClick={(e) => (e.target as Element).closest("[role=option]") && add()}
        onKeyDown={(e) => e.key === "Enter" && e.defaultPrevented && add()}
      >
        <Search className="text-muted size-5 shrink-0" aria-hidden />
        <SuggestInput
          value={text}
          onChange={(v) => {
            typed.current = v
            setText(v)
          }}
          options={skills}
          maxLength={80}
          placeholder="พิมพ์ทักษะ ชื่อ หรือตำแหน่ง เช่น วิเคราะห์ข้อมูล, กฎหมาย"
          label="ค้นหาตามทักษะ ชื่อ หรือตำแหน่ง"
          className="h-11 w-full bg-transparent text-[15px] outline-none"
        />
      </label>
      <button type="submit" aria-busy={busy || undefined} className="bg-primary text-primary-fg hover:bg-primary-hover shadow-soft inline-flex h-12 items-center gap-2 rounded-full px-6 font-semibold transition-[background-color,scale] active:scale-[0.97]">
        {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
        ค้นหา
      </button>
    </form>
  )
}
