"use client"

// Ported from the MFA POC apps/web/src/features/connect/components/org-canvas.tsx (read-only source), adapted to HR's org data.
// The cards on the canvas: a unit card (level accent, head, counts), the root card, and the branch toggle on its edge.

import type { UnitDto } from "@mofhr/contracts"
import { Building2, ChevronRight, Lock, Minus } from "lucide-react"
import Link from "next/link"
import { memo } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Pill } from "@/shared/ui/pill"
import type { Orientation } from "./org-layout"
import { VACANCY_STATES, VACANCY_TONE } from "./vacancy"

/** One colour per level, so the depth reads before any name does. */
const LEVEL_ACCENT = ["bg-primary", "bg-accent", "bg-lavender-300"] as const
export const accentOf = (depth: number) => LEVEL_ACCENT[depth] ?? "bg-faint"
export const LEVEL_ACCENTS = LEVEL_ACCENT
/** Portraits shown on a card before "+n". */
const MAX_FACES = 3

export type CardProps = {
  unit: UnitDto
  kids: number
  depth: number
  open: boolean
  lit: boolean
  current: boolean
  orientation: Orientation
  onToggle: (unitId: string) => void
  /** The card's "positions" button: select the unit and show its positions. */
  onOpenUnit: (unitId: string) => void
}

/** The toggle on the card's edge where the line leaves it (the foot top-down, the right side left to right): the
 *  number below when closed, a minus when open. */
function BranchToggle({ unit, kids, open, orientation, onToggle }: Pick<CardProps, "unit" | "kids" | "open" | "orientation" | "onToggle">) {
  const label = open ? `ปิดหน่วยงานใต้ ${unit.name}` : `เปิดหน่วยงานใต้ ${unit.name} (${kids})`
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={label}
      data-tip={label}
      onClick={() => onToggle(unit.id)}
      className={cn(
        "absolute flex h-6 min-w-6 items-center justify-center gap-0.5 rounded-full border px-1.5 text-xs font-semibold tabular-nums shadow-sm transition-colors after:absolute after:-inset-2.5 after:content-['']",
        orientation === "h" ? "top-1/2 -right-3 -translate-y-1/2" : "-bottom-3 left-1/2 -translate-x-1/2",
        open ? "bg-surface text-ink-2 border-line-strong hover:text-ink" : "bg-primary text-primary-fg border-primary hover:bg-primary-hover",
      )}
    >
      {open ? <Minus className="size-3.5" aria-hidden /> : `+${kids}`}
    </button>
  )
}

/** How tall a unit's card is: every card has a name and its counts; the head's row and the line of the other three
 *  kinds of staff are there only on the units the chart gives them for. The canvas lays the chart out with this. */
export function cardSize(unit: UnitDto, root: boolean): { w: number; h: number } {
  return { w: root ? 300 : 252, h: 108 + (unit.headTitle ? 42 : 0) + (unit.staff ? 24 : 0) }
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

/** พนักงานราชการ · ลูกจ้างประจำ · ลูกจ้างชั่วคราว of the unit as a whole, on the units the chart counts them for. */
function OtherStaff({ unit }: { unit: UnitDto }) {
  if (!unit.staff) return null
  const s = unit.staff
  return (
    <span className="border-line text-muted flex items-center gap-2.5 border-t pt-1.5 text-[11px] tabular-nums" data-tip={`กรอบอัตรากำลังอีก 3 ประเภทของ${unit.name}\nพนักงานราชการ ${s.emp} · ลูกจ้างประจำ ${s.perm} · ลูกจ้างชั่วคราว ${s.temp}\nข้าราชการ ${unit.total} ตำแหน่ง แสดงเป็นรายตำแหน่งในผัง`}>
      <span>
        พรก. <b className="text-ink-2 font-semibold">{s.emp}</b>
      </span>
      <span>
        ลจป. <b className="text-ink-2 font-semibold">{s.perm}</b>
      </span>
      <span>
        ลจช. <b className="text-ink-2 font-semibold">{s.temp}</b>
      </span>
    </span>
  )
}

/** The unit's head, when the unit's own positions show them. */
const headOf = (unit: UnitDto) => unit.positions.find((p) => p.occupant && p.occupant.name === unit.headName)?.occupant ?? null

/** The head as a row: portrait, name, and the head's box as the chart writes it. Linked to their profile when the
 *  unit's own positions show them. A unit the chart draws no head for (a ฝ่าย, a กลุ่มงาน) has no such row. */
function Head({ unit }: { unit: UnitDto }) {
  if (!unit.headTitle) return null
  const person = headOf(unit)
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

/** The staff of a unit with no units below it, as a row of small portraits, each one a link to that person's profile. */
function Staff({ unit }: { unit: UnitDto }) {
  const head = headOf(unit)
  const staff = unit.positions.flatMap((p) => (p.occupant && p.occupant.id !== head?.id ? [p.occupant] : []))
  if (!staff.length) return null
  const shown = staff.slice(0, MAX_FACES)
  return (
    <span className="flex items-center" aria-label={`บุคลากรใน ${unit.name}`}>
      {shown.map((s) => (
        <Link
          key={s.id}
          href={`/people/${s.id}`}
          title={`ดูโปรไฟล์ ${s.name}`}
          className="ring-surface hover:ring-primary relative -ml-1.5 rounded-full ring-2 transition-transform first:ml-0 hover:z-10 hover:scale-125"
        >
          <Avatar name={s.name} src={s.avatarUrl} className="size-6 text-[10px]" />
        </Link>
      ))}
      {staff.length > shown.length ? <span className="text-muted ml-1 text-[11px] font-semibold">+{staff.length - shown.length}</span> : null}
    </span>
  )
}

export const UnitCard = memo(function UnitCard(props: CardProps) {
  const { unit, kids, depth, lit, current, onOpenUnit } = props
  const root = depth === 0
  return (
    <div
      data-node-id={unit.id}
      data-canvas-card=""
      className={cn(
        "text-ink relative flex h-full flex-col rounded-control border text-left shadow-sm transition-[box-shadow,border-color] duration-200",
        root ? "bg-info-bg" : "bg-surface",
        current ? "border-primary ring-primary ring-1" : lit ? "border-primary shadow-md" : "border-line-strong hover:shadow-md",
      )}
    >
      <span aria-hidden className={cn("absolute inset-x-4 top-0 h-1 rounded-b-full", accentOf(depth))} />
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 p-3 pt-3.5">
        <button
          type="button"
          aria-pressed={current}
          onClick={() => onOpenUnit(unit.id)}
          className="focus-visible:ring-primary -mx-1 rounded px-1 text-left text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none"
        >
          <span className="line-clamp-2 wrap-anywhere" title={unit.name}>{unit.name}</span>
        </button>
        <Head unit={unit} />
        <div className="mt-auto flex min-w-0 items-center justify-between gap-2">
          <Counts unit={unit} />
          <span className="text-muted flex shrink-0 items-center gap-2 text-xs">
            {/* portraits only where they are the unit's own staff; a unit with units below shows how many it has */}
            {kids > 0 ? (
              <span className="flex items-center gap-1" data-tip="จำนวนหน่วยงานย่อย">
                <Building2 className="size-3.5" aria-hidden />
                {kids}
              </span>
            ) : (
              <Staff unit={unit} />
            )}
          </span>
        </div>
        <OtherStaff unit={unit} />
      </div>
      {kids > 0 ? <BranchToggle unit={unit} kids={kids} open={props.open} orientation={props.orientation} onToggle={props.onToggle} /> : null}
    </div>
  )
})
