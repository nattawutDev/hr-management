"use client"

import { Plus, Search, Star } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"

/** One person on the board. Whatever is null is left off the card. */
export interface BoardPerson {
  id: string
  href: string
  name: string
  sub: string
  unit: string
  photo: string | null
  column: string
  /** What waits now, and whether it waits for the role looking. */
  step: string
  mine: boolean
  /** Total out of 100, once scored, with the level it makes. */
  total: number | null
  level: string | null
  pct: number | null
}

const TINT = ["var(--series-4)", "var(--series-2)", "var(--series-1)", "var(--series-5)", "var(--series-3)"]

/**
 * People in columns by where they are, after the lead's reference of 22 Dec 2026 (a hiring board: a coloured stage with
 * its count, a card a person with the overall score or the thing to do). Work that waits for the role comes first in its
 * column. Searching and filtering happen in the browser; a card opens the person beside the board (`href`).
 */
export function PeopleBoard({ columns, people, unit = "", onlyMine = false, label }: { columns: { key: string; name: string }[]; people: BoardPerson[]; unit?: string; onlyMine?: boolean; label: string }) {
  const [q, setQ] = useState("")
  const [inUnit, setInUnit] = useState(unit)
  const [level, setLevel] = useState("")
  const waiting = people.filter((p) => p.mine).length
  const [mine, setMine] = useState(onlyMine && waiting > 0)
  const units = [...new Set(people.map((p) => p.unit).filter(Boolean))].sort((a, b) => a.localeCompare(b, "th"))
  const levels = [...new Set(people.flatMap((p) => (p.level ? [p.level] : [])))]
  const shown = people
    .filter((p) => (!inUnit || p.unit === inUnit) && (!level || p.level === level) && (!mine || p.mine) && (!q.trim() || `${p.name} ${p.sub}`.includes(q.trim())))
    .toSorted((a, b) => Number(b.mine) - Number(a.mine) || (b.total ?? -1) - (a.total ?? -1) || a.name.localeCompare(b.name, "th"))
  const select = "pill-control bg-surface min-w-0 px-3.5 text-[13.5px]"
  return (
    <section aria-label={label} className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <label className="pill-control bg-surface flex min-w-[220px] flex-1 items-center gap-2 px-3.5 sm:max-w-sm">
          <Search className="text-muted size-4 shrink-0" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อหรือตำแหน่ง" aria-label="ค้นหาชื่อหรือตำแหน่ง" className="w-full min-w-0 bg-transparent text-[13.5px] outline-none" />
        </label>
        {units.length > 1 ? (
          <select value={inUnit} onChange={(e) => setInUnit(e.target.value)} aria-label="หน่วยงาน" className={select}>
            <option value="">ทุกหน่วยงาน</option>
            {units.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        ) : null}
        {levels.length > 1 && !columns.some((c) => levels.includes(c.key)) ? (
          <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="ระดับผลการประเมิน" className={select}>
            <option value="">ทุกระดับผล</option>
            {levels.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        ) : null}
        {waiting ? (
          <button type="button" aria-pressed={mine} onClick={() => setMine((v) => !v)} className={cn("pill-control px-4 text-[13.5px] font-semibold transition-colors", mine ? "bg-primary text-primary-fg" : "bg-surface text-primary")}>
            รอคุณ {waiting}
          </button>
        ) : null}
        <span className="text-muted ml-auto text-[13px] tabular-nums">{shown.length} คน</span>
      </div>
      <div className={cn("grid gap-3 sm:grid-cols-2", columns.length > 4 ? "lg:grid-cols-3 xl:grid-cols-5" : "xl:grid-cols-4")}>
        {columns.map((c, i) => {
          const of = shown.filter((p) => p.column === c.key)
          return (
            <section key={c.key} aria-label={`${c.name} ${of.length} คน`} className="bg-surface-muted/70 rounded-card flex min-w-0 flex-col gap-2.5 p-3">
              <h3 className="flex items-center gap-2.5 text-[14px]">
                <span className="text-ink inline-flex items-center gap-2 rounded-full px-3 py-1 font-semibold" style={{ background: `color-mix(in oklab, ${TINT[i % TINT.length]} 20%, var(--surface))` }}>
                  <span className="size-2 rounded-full" style={{ background: TINT[i % TINT.length] }} aria-hidden />
                  {c.name}
                </span>
                <span className="text-ink-2 font-medium tabular-nums">{of.length}</span>
              </h3>
              {of.length ? (
                <ul className="-mx-1 flex max-h-[38rem] flex-col gap-2.5 overflow-y-auto px-1 pb-1">
                  {of.map((p) => (
                    <li key={p.id}>
                      <PersonCard p={p} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted py-6 text-center text-[13px]">ไม่มีใครอยู่ในช่วงนี้</p>
              )}
            </section>
          )
        })}
      </div>
    </section>
  )
}

function PersonCard({ p }: { p: BoardPerson }) {
  return (
    <Link href={p.href} scroll={false} className={cn("bg-surface shadow-soft rounded-control group flex flex-col border transition-colors", p.mine ? "border-lavender-300 ring-selected ring-2" : "border-line hover:border-lavender-300")}>
      <span className="flex items-center gap-3 px-3.5 pt-3.5 pb-3">
        <Avatar name={p.name} src={p.photo} className="size-10 shrink-0" />
        <span className="min-w-0">
          <span className="group-hover:text-primary block truncate text-[14px] font-semibold">{p.name}</span>
          <span className="text-muted block truncate text-xs">{p.sub}</span>
        </span>
      </span>
      <span className="border-line mx-3.5 flex min-h-11 items-center justify-between gap-2 border-t py-2 text-[13px]">
        {p.mine ? (
          <span className="text-primary flex min-w-0 items-center gap-1.5 font-semibold">
            <Plus className="size-4 shrink-0" aria-hidden />
            <span className="line-clamp-2 leading-[1.4]">{p.step}</span>
          </span>
        ) : p.total !== null ? (
          <span className="border-line inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold tabular-nums">
            <Star className="text-warn-dot size-3.5 fill-current" strokeWidth={0} aria-hidden />
            {p.total.toLocaleString("th-TH", { maximumFractionDigits: 1 })}
          </span>
        ) : (
          <span className="text-ink-2 line-clamp-2 min-w-0 leading-[1.4]">{p.step}</span>
        )}
        {p.level && p.level !== p.column ? <span className="text-ink-2 shrink-0 font-medium">{p.level}</span> : p.pct !== null && !p.mine && p.total === null ? <span className="text-muted shrink-0 text-xs tabular-nums" data-tip="ร้อยละของค่าเป้าหมายที่ทำได้ เฉลี่ยทุกตัวชี้วัด">{p.pct}%</span> : null}
      </span>
    </Link>
  )
}
