"use client"

// Ported from the MFA POC apps/web/src/features/connect/components/org-canvas.tsx (read-only source), adapted to HR's org data.
// The cards on the canvas: a unit card (level accent, head, counts), the root card, and the branch toggle on its edge.

import type { UnitDto } from "@mofhr/contracts"
import { ChevronRight, Lock, Minus } from "lucide-react"
import Link from "next/link"
import { createContext, memo, useContext } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Pill } from "@/shared/ui/pill"
import type { Orientation } from "./org-layout"
import { VACANCY_STATES, VACANCY_TONE } from "./vacancy"

/** One colour per level, so the depth reads before any name does. */
const LEVEL_ACCENT = ["bg-primary", "bg-accent", "bg-lavender-300"] as const
export const accentOf = (depth: number) => LEVEL_ACCENT[depth] ?? "bg-faint"
export const LEVEL_ACCENTS = LEVEL_ACCENT

export type CardProps = {
  unit: UnitDto
  kids: number
  depth: number
  open: boolean
  lit: boolean
  current: boolean
  /** Zoomed far out: the card keeps only what can still be read, the name and where its vacant posts stand. */
  compact: boolean
  /** The reader asked for units with vacant posts only, and this one has none. */
  dim: boolean
  orientation: Orientation
  onToggle: (unitId: string) => void
  /** The card's "positions" button: select the unit and show its positions. */
  onOpenUnit: (unitId: string) => void
}

/** The toggle on the card's edge where the line leaves it (the foot top-down, the right side left to right): the
 *  number below when closed, a minus when open. */
function BranchToggle({ unit, kids, open, compact, orientation, onToggle }: Pick<CardProps, "unit" | "kids" | "open" | "compact" | "orientation" | "onToggle">) {
  const label = open ? `ปิดหน่วยงานใต้ ${unit.name}` : `เปิดหน่วยงานใต้ ${unit.name} (${kids})`
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={label}
      data-tip={label}
      onClick={() => onToggle(unit.id)}
      className={cn(
        "absolute flex items-center justify-center gap-0.5 rounded-full border font-semibold tabular-nums shadow-sm transition-colors after:absolute after:-inset-2.5 after:content-['']",
        // far out the toggle grows with the text, so it stays something a finger or a pointer can hit
        compact ? "h-10 min-w-10 px-2.5 text-lg" : "h-6 min-w-6 px-1.5 text-xs",
        orientation === "h" ? cn("top-1/2 -translate-y-1/2", compact ? "-right-5" : "-right-3") : cn("left-1/2 -translate-x-1/2", compact ? "-bottom-5" : "-bottom-3"),
        open ? "bg-surface text-ink-2 border-line-strong hover:text-ink" : "bg-primary text-primary-fg border-primary hover:bg-primary-hover",
      )}
    >
      {open ? <Minus className={compact ? "size-5" : "size-3.5"} aria-hidden /> : `+${kids}`}
    </button>
  )
}

/** How tall a unit's card is: a name and its counts on every card, the head's row on the units the chart draws a head
 *  for. The canvas lays the chart out with this. The other three kinds of staff, the portraits and the number of
 *  sub-units left the card on 11 Dec 2026 (they made it hard to read); the panel under the chart shows them. */
export function cardSize(unit: UnitDto, root: boolean): { w: number; h: number } {
  return { w: root ? 300 : 252, h: 94 + (unit.headTitle ? 42 : 0) }
}

const STATES = VACANCY_STATES

/** "ครอง 47/51 · ว่าง 4", then how many of the vacant posts stand in each of the three states. */
function Counts({ unit }: { unit: UnitDto }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold">
      <span className="tabular-nums" data-tip={`ข้าราชการ: กรอบ ${unit.total} ตำแหน่ง ครองอยู่ ${unit.filled}`}>
        ครอง {unit.filled}/{unit.total}
      </span>
      {unit.vacant ? (
        <span className="flex items-center gap-1" aria-label={`ว่าง ${unit.vacant} ตำแหน่ง`}>
          <span className="text-muted font-medium">ว่าง {unit.vacant}</span>
          {STATES.filter((k) => unit[k] > 0).map((k) => (
            <span key={k} className={cn("inline-flex h-5 items-center gap-1 rounded-full px-1.5 tabular-nums", VACANCY_TONE[k].chip)} data-tip={`${VACANCY_TONE[k].label} ${unit[k]} ตำแหน่ง\n${VACANCY_TONE[k].hint}`}>
              {k === "blocked" ? <Lock className="size-2.5" aria-hidden /> : <span className={cn("size-1.5 rounded-full", VACANCY_TONE[k].dot)} aria-hidden />}
              {unit[k]}
            </span>
          ))}
        </span>
      ) : (
        <Pill tone="ok">ครบ</Pill>
      )}
    </span>
  )
}

/** Whether the role may open a person's profile from the chart; given by `OrgExplorer`. */
export const PeopleLinks = createContext(false)

/** The unit's head, when the unit's own positions show them. */
const headOf = (unit: UnitDto) => unit.positions.find((p) => p.occupant && p.occupant.name === unit.headName)?.occupant ?? null

/** The head as a row: portrait, name, and the head's box as the chart writes it. Linked to their profile when the
 *  unit's own positions show them. A unit the chart draws no head for (a ฝ่าย, a กลุ่มงาน) has no such row. */
function Head({ unit }: { unit: UnitDto }) {
  if (!unit.headTitle) return null
  const person = useContext(PeopleLinks) ? headOf(unit) : null
  const body = (
    <>
      <Avatar name={unit.headName ?? unit.headTitle} src={unit.headAvatarUrl} className="size-8 text-xs" />
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className={cn("truncate text-xs", unit.headName ? "text-ink-2 group-hover:text-primary font-medium" : "text-muted")}>{unit.headName ?? "ตำแหน่งว่าง"}</span>
        <span className="text-muted truncate text-[11px]">{unit.headTitle}</span>
      </span>
    </>
  )
  const row = "-mx-1 flex min-w-0 items-center gap-2 rounded-control p-1 text-left"
  return person ? (
    <Link href={`/people/${person.id}`} title={`ดูโปรไฟล์ ${person.name}`} className={cn(row, "group hover:bg-selected transition-colors")}>
      {body}
      <ChevronRight className="text-primary size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
    </Link>
  ) : (
    <div className={row} title={unit.headName ? `${unit.headName} · ${unit.headTitle}` : unit.headTitle}>
      {body}
    </div>
  )
}

/** Far out: "ว่าง 3" beside one dot per state that has posts, or "ครบ", in type large enough to read small. */
function CompactCounts({ unit }: { unit: UnitDto }) {
  if (!unit.vacant) return <span className="text-ok text-[17px] font-semibold">ครบ</span>
  return (
    <span className="flex items-center gap-2 text-[17px] font-semibold" aria-label={`ว่าง ${unit.vacant} ตำแหน่ง`}>
      ว่าง {unit.vacant}
      {STATES.filter((k) => unit[k] > 0).map((k) => (
        <span key={k} aria-hidden className={cn("size-3.5 rounded-full", VACANCY_TONE[k].dot)} />
      ))}
    </span>
  )
}

export const UnitCard = memo(function UnitCard(props: CardProps) {
  const { unit, kids, depth, lit, current, compact, dim, onOpenUnit } = props
  const root = depth === 0
  return (
    <div
      data-node-id={unit.id}
      data-canvas-card=""
      className={cn(
        "text-ink relative flex h-full flex-col rounded-control border text-left shadow-sm transition-[box-shadow,border-color,opacity] duration-200",
        root ? "bg-info-bg" : "bg-surface",
        current ? "border-primary ring-primary ring-2" : lit ? "border-primary shadow-md" : "border-line-strong hover:shadow-md",
        dim && !current && "opacity-35",
      )}
    >
      <span aria-hidden className={cn("absolute inset-x-4 top-0 rounded-b-full", compact ? "h-1.5" : "h-1", accentOf(depth))} />
      {compact ? (
        <button
          type="button"
          aria-pressed={current}
          onClick={() => onOpenUnit(unit.id)}
          data-tip={unit.headName ? `${unit.name}\n${unit.headName} · ${unit.headTitle}\nครอง ${unit.filled}/${unit.total}` : `${unit.name}\nครอง ${unit.filled}/${unit.total}`}
          className="focus-visible:ring-primary flex min-h-0 flex-1 flex-col justify-between gap-1 overflow-hidden rounded-control px-3 pt-3 pb-2 text-left focus-visible:ring-2 focus-visible:outline-none"
        >
          <span className={cn("text-[21px] leading-[1.2] font-semibold wrap-anywhere", unit.headTitle ? "line-clamp-3" : "line-clamp-2")}>{unit.name}</span>
          <CompactCounts unit={unit} />
        </button>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 p-3 pt-3.5">
          <button
            type="button"
            aria-pressed={current}
            onClick={() => onOpenUnit(unit.id)}
            data-tip="คลิกเพื่อดูตำแหน่งและรายละเอียดของหน่วยงานนี้"
            className="focus-visible:ring-primary hover:text-primary -mx-1 rounded px-1 text-left text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <span className="line-clamp-2 wrap-anywhere">{unit.name}</span>
          </button>
          <Head unit={unit} />
          <div className="mt-auto flex min-w-0 items-center">
            <Counts unit={unit} />
          </div>
        </div>
      )}
      {kids > 0 ? <BranchToggle unit={unit} kids={kids} open={props.open} compact={compact} orientation={props.orientation} onToggle={props.onToggle} /> : null}
    </div>
  )
})
