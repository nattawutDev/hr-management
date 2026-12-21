"use client"

import type { PersonDetailDto, PositionDto } from "@mofhr/contracts"
import { OTHER_DEPTS, holdLabel } from "@mofhr/contracts"
import { BriefcaseBusiness, Building2, ChevronsUp, FileText, GraduationCap, Languages, type LucideIcon, Sparkles } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"

type Kind = "post" | "level" | "unit" | "skill" | "lang" | "qual" | "doc"
interface GraphNode {
  kind: Kind
  label: string
}

// Each kind has its own icon and tile, so the kind is never carried by colour alone. Since 22 Dec 2026 (the lead:
// "เขียนผิด และอยากได้ให้หรูกว่านี้") a unit and a qualification are two kinds, not one under "หน่วยงาน / คุณวุฒิ".
// Tiles are soft tints only: no solid navy, so nothing on the map shouts.
const KIND: Record<Kind, { icon: LucideIcon; tile: string; legend: string }> = {
  post: { icon: BriefcaseBusiness, tile: "bg-selected text-primary", legend: "ตำแหน่งและระดับ" },
  level: { icon: ChevronsUp, tile: "bg-selected text-primary", legend: "ตำแหน่งและระดับ" },
  unit: { icon: Building2, tile: "bg-surface-muted text-primary", legend: "สังกัด" },
  skill: { icon: Sparkles, tile: "bg-ok-bg text-ok", legend: "ทักษะ" },
  // a language is a skill of its own kind (asked for by the reviewers on 10 Dec 2569)
  lang: { icon: Languages, tile: "bg-info-bg text-primary", legend: "ภาษา" },
  qual: { icon: GraduationCap, tile: "bg-sand text-warn", legend: "คุณวุฒิ" },
  doc: { icon: FileText, tile: "bg-surface-muted text-ink-2", legend: "ที่มาของการบรรจุ" },
}

const TABS: { key: string; label: string; kinds: Kind[] | null }[] = [
  { key: "all", label: "ภาพรวม", kinds: null },
  { key: "skill", label: "ทักษะ", kinds: ["skill", "lang"] },
  { key: "lang", label: "ภาษา", kinds: ["lang"] },
  { key: "unit", label: "สังกัด", kinds: ["unit"] },
  { key: "qual", label: "คุณวุฒิ", kinds: ["qual"] },
]

// Nodes sit on an orbit around the person, in percent of the canvas; those above and below the person alternate with
// an inner orbit, so the graph reads as a web rather than a ring. SPHERE is the person's half-width in percent.
const RX = 32
const RY = 38
const INNER = 0.78
const SPHERE = 11
/** The map's height follows what it shows, so a view of one or two leaves no large empty panel. */
const heightFor = (n: number) => (n <= 2 ? 240 : n <= 4 ? 290 : 340)

function buildNodes(person: PersonDetailDto, position: PositionDto | null): GraphNode[] {
  const nodes: GraphNode[] = []
  if (position) nodes.push({ kind: "post", label: position.title }, { kind: "level", label: `ระดับ${position.level}` })
  for (const s of person.skills) nodes.push({ kind: s.startsWith("ภาษา") ? "lang" : "skill", label: s })
  if (position) nodes.push({ kind: "unit", label: position.unitName })
  if (person.education) nodes.push({ kind: "qual", label: person.education })
  const other = person.otherDept ? OTHER_DEPTS[person.otherDept] : undefined
  if (other) nodes.push({ kind: "unit", label: other.name })
  if (person.viaCaseNo) nodes.push({ kind: "doc", label: holdLabel(person.viaCaseNo) })
  return nodes
}

/**
 * [mock] The graph of the team's W7 screen, "Personnel Knowledge Graph" there: the person in the middle, what they
 * connect to on two orbits around. Drawn on a navy panel with a glossy sphere for one evening; the lead found the page
 * too much (22 Dec 2026: "มันดูไม่ minimal"), so it is a light panel with thin lines and white labels.
 */
export function KnowledgeGraph({ person, position, canSearch }: { person: PersonDetailDto; position: PositionDto | null; canSearch?: boolean }) {
  const [tab, setTab] = useState(TABS[0]!.key)
  const all = buildNodes(person, position)
  const kinds = TABS.find((t) => t.key === tab)?.kinds ?? null
  const nodes = kinds ? all.filter((n) => kinds.includes(n.kind)) : all
  // One or two nodes would stand straight above and below the person; tilt them off the vertical.
  const start = -Math.PI / 2 + (nodes.length <= 2 ? Math.PI / 5 : 0)
  const placed = nodes.map((n, i) => {
    const a = start + (i * 2 * Math.PI) / nodes.length
    const r = nodes.length > 4 && i % 2 && Math.abs(Math.sin(a)) > 0.7 ? INNER : 1
    const x = 50 + Math.cos(a) * RX * r
    const y = 50 + Math.sin(a) * RY * r
    // beside the person a pill may not reach over the sphere; elsewhere it may grow toward the centre line
    const beside = Math.abs(y - 50) < 16
    // a gentle curve: the control point leans off the straight line, the same way for every node
    const cx = 50 + (x - 50) * 0.5 - (y - 50) * 0.18
    const cy = 50 + (y - 50) * 0.5 + (x - 50) * 0.18
    // A pill never passes the canvas edge.
    return { ...n, x, y, cx, cy, maxW: Math.min(44, 2 * Math.min(x, 100 - x) - 2, beside ? 2 * (Math.abs(x - 50) - SPHERE) : 44) }
  })
  const given = person.name.replace(/^(นางสาว|นาง|นาย)/, "").trim().split(/\s+/)[0] ?? person.name
  const legend = [...new Map((Object.keys(KIND) as Kind[]).filter((k) => all.some((n) => n.kind === k)).map((k) => [KIND[k].legend, k])).entries()]

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5">
      <div role="tablist" aria-label="มุมมองของผัง" className="bg-surface-muted flex max-w-full gap-0.5 self-start overflow-x-auto rounded-full p-1">
        {TABS.map((t) => {
          const on = t.key === tab
          const count = t.kinds ? all.filter((n) => t.kinds!.includes(n.kind)).length : all.length
          // a view with nothing in it is not offered
          if (!count && !on) return null
          return (
            <button key={t.key} type="button" role="tab" aria-selected={on} onClick={() => setTab(t.key)} className={cn("flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-[13px] whitespace-nowrap transition-[background-color,color,box-shadow]", on ? "bg-surface text-primary shadow-soft font-semibold" : "text-muted hover:text-ink")}>
              {t.label}
              <span className={cn("text-[11px] tabular-nums", on ? "text-primary" : "text-faint")}>{count}</span>
            </button>
          )
        })}
      </div>

      <div role="tabpanel" aria-label={`ผังความเชื่อมโยงของ ${person.name} กับตำแหน่ง ทักษะ สังกัด และคุณวุฒิ`} className="bg-surface-muted rounded-card relative isolate overflow-hidden" style={{ height: heightFor(nodes.length) }}>
        <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <ellipse cx="50" cy="50" rx={RX} ry={RY} fill="none" stroke="var(--line-strong)" strokeWidth={1} strokeDasharray="2 5" vectorEffect="non-scaling-stroke" />
          {placed.map((n, i) => (
            <path key={`${tab}-${i}`} d={`M50 50 Q${n.cx} ${n.cy} ${n.x} ${n.y}`} fill="none" stroke="var(--line-strong)" strokeWidth={1} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>

        <span className="absolute top-1/2 left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1">
          <Avatar name={person.name} src={person.avatarUrl} className="ring-surface shadow-raised size-12 text-lg ring-4" />
          <span className="bg-surface text-ink max-w-28 truncate rounded-full px-2 text-[12.5px] leading-5 font-semibold">{given}</span>
        </span>

        {placed.map((n, i) => {
          const k = KIND[n.kind]
          const cls = "node-in absolute z-20 flex w-max -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border border-line bg-surface py-0.5 pr-2.5 pl-0.5 text-[12px] leading-[1.3] font-medium text-ink shadow-soft"
          const style = { left: `${n.x}%`, top: `${n.y}%`, maxWidth: `${n.maxW}%`, animationDelay: `${80 + i * 50}ms` }
          const body = (
            <>
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full", k.tile)}>
                <k.icon className="size-3.5" aria-hidden />
              </span>
              <span className="line-clamp-2 min-w-0 text-left">{n.label}</span>
            </>
          )
          // A skill opens the skill search: who else, here or in another department, has it.
          return (n.kind === "skill" || n.kind === "lang") && canSearch ? (
            <Link key={`${tab}-${n.kind}-${i}`} href={`/talent?skills=${encodeURIComponent(n.label)}`} data-tip={`${n.label}\nคลิกเพื่อหาคนที่มีทักษะนี้ ใน สป.กค. และข้ามกรม`} className={cn(cls, "hover:border-ok-dot transition-colors")} style={style}>
              {body}
            </Link>
          ) : (
            <span key={`${tab}-${n.kind}-${i}`} data-tip={`${k.legend}: ${n.label}`} className={cls} style={style}>
              {body}
            </span>
          )
        })}
        {nodes.length === 0 ? <p className="text-muted absolute inset-x-6 bottom-4 z-20 text-center text-[13px]">ไม่มีข้อมูลในมุมมองนี้</p> : null}
      </div>

      <p className="text-muted flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
        {legend.map(([label, kind]) => {
          const k = KIND[kind]
          return (
            <span key={label} className="flex items-center gap-1.5">
              <span className={cn("grid size-5 place-items-center rounded-full", k.tile)}>
                <k.icon className="size-3" aria-hidden />
              </span>
              {label}
            </span>
          )
        })}
      </p>
    </div>
  )
}
