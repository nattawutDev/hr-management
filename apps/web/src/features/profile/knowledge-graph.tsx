"use client"

import type { PersonDetailDto, PositionDto } from "@mofhr/contracts"
import { OTHER_DEPTS, holdLabel } from "@mofhr/contracts"
import Link from "next/link"
import { useState } from "react"
import { cn } from "@/shared/lib/cn"

type Kind = "post" | "skill" | "lang" | "unit" | "doc"
interface GraphNode {
  kind: Kind
  label: string
}

// Fills as on the team's W7 screen: lavender = position, green = skill, sand = unit / training, outline = document.
const KIND: Record<Kind, { pill: string; dot: string; legend: string }> = {
  post: { pill: "bg-lavender-300 text-primary", dot: "bg-primary", legend: "บุคคล / ตำแหน่ง" },
  skill: { pill: "bg-ok-bg text-ok", dot: "bg-ok-dot", legend: "ทักษะ" },
  // a language is a skill of its own kind (asked for by the reviewers on 10 Dec 2569)
  lang: { pill: "bg-info-bg text-primary", dot: "bg-accent", legend: "ทักษะด้านภาษา" },
  unit: { pill: "bg-sand text-warn", dot: "bg-warn-dot", legend: "หน่วยงาน / คุณวุฒิ" },
  doc: { pill: "bg-surface text-ink-2 border border-line-strong", dot: "bg-faint", legend: "เอกสาร" },
}

const TABS: { key: string; label: string; kinds: Kind[] | null }[] = [
  { key: "all", label: "ภาพรวม", kinds: null },
  { key: "skill", label: "ทักษะ", kinds: ["skill", "lang"] },
  { key: "lang", label: "ภาษา", kinds: ["lang"] },
  { key: "unit", label: "หน่วยงาน", kinds: ["unit"] },
]

// Nodes sit on an ellipse around the person, in percent of the canvas. Each node's distance is varied a little,
// as on W7, so the graph reads as a web rather than a ring.
const RX = 32
const RY = 37
const REACH = [1, 0.84, 0.97, 0.88, 1, 0.82, 0.94, 0.86]

function buildNodes(person: PersonDetailDto, position: PositionDto | null): GraphNode[] {
  const nodes: GraphNode[] = []
  if (position) nodes.push({ kind: "post", label: position.title }, { kind: "post", label: `ระดับ${position.level}` })
  for (const s of person.skills) nodes.push({ kind: s.startsWith("ภาษา") ? "lang" : "skill", label: s })
  if (position) nodes.push({ kind: "unit", label: position.unitName })
  nodes.push({ kind: "unit", label: person.education })
  const other = person.otherDept ? OTHER_DEPTS[person.otherDept] : undefined
  if (other) nodes.push({ kind: "unit", label: other.name })
  if (person.viaCaseNo) nodes.push({ kind: "doc", label: holdLabel(person.viaCaseNo) })
  return nodes
}

/** [mock] Personnel Knowledge Graph of the team's W7 screen: the person in the middle, what they connect to around. */
export function KnowledgeGraph({ person, position, canSearch }: { person: PersonDetailDto; position: PositionDto | null; canSearch?: boolean }) {
  const [tab, setTab] = useState(TABS[0]!.key)
  const all = buildNodes(person, position)
  const kinds = TABS.find((t) => t.key === tab)?.kinds ?? null
  const nodes = kinds ? all.filter((n) => kinds.includes(n.kind)) : all
  // One or two nodes would stand straight above and below the person; tilt them off the vertical.
  const start = -Math.PI / 2 + (nodes.length <= 2 ? Math.PI / 5 : 0)
  const placed = nodes.map((n, i) => {
    const a = start + (i * 2 * Math.PI) / nodes.length
    const r = REACH[i % REACH.length]!
    const x = 50 + Math.cos(a) * RX * r
    const y = 50 + Math.sin(a) * RY * r
    // A pill may grow toward the centre line but never past the canvas edge.
    return { ...n, x, y, maxW: Math.min(46, 2 * Math.min(x, 100 - x) - 2) }
  })
  const given = person.name.replace(/^(นางสาว|นาง|นาย)/, "").trim().split(/\s+/)[0] ?? person.name
  const present = (Object.keys(KIND) as Kind[]).filter((k) => all.some((n) => n.kind === k))

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div role="tablist" aria-label="มุมมองของกราฟ" className="border-line flex border-b">
        {TABS.map((t) => {
          const on = t.key === tab
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(t.key)}
              className={cn("-mb-px border-b-2 px-4 py-2 transition-colors", on ? "border-primary text-primary font-semibold" : "text-muted hover:text-ink border-transparent")}
            >
              {t.label}
            </button>
          )
        })}
      </div>

      <div role="tabpanel" className="bg-bg rounded-control relative min-h-[380px] flex-1 overflow-hidden" aria-label="กราฟความสัมพันธ์ของบุคลากรกับตำแหน่ง ทักษะ และหน่วยงาน">
        <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {placed.map((n, i) => (
            <line key={`${tab}-${i}`} x1={50} y1={50} x2={n.x} y2={n.y} className="stroke-faint" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {placed.map((n, i) => {
          const cls = cn("absolute h-8 -translate-x-1/2 -translate-y-1/2 truncate rounded-full px-3.5 text-[13px] leading-8 font-semibold whitespace-nowrap shadow-[0_1px_0_var(--line)]", KIND[n.kind].pill)
          const style = { left: `${n.x}%`, top: `${n.y}%`, maxWidth: `${n.maxW}%` }
          // A skill opens the skill search: who else, here or in another department, has it.
          return (n.kind === "skill" || n.kind === "lang") && canSearch ? (
            <Link
              key={`${tab}-${n.kind}-${i}`}
              href={`/talent?skills=${encodeURIComponent(n.label)}`}
              data-tip={`${n.label}\nคลิกเพื่อหาคนที่มีทักษะนี้ ใน สป.กค. และข้ามกรม`}
              className={cn(cls, "hover:ring-ok-dot transition-shadow hover:ring-2")}
              style={style}
            >
              {n.label}
            </Link>
          ) : (
            <span key={`${tab}-${n.kind}-${i}`} data-tip={n.label} className={cls} style={style}>
              {n.label}
            </span>
          )
        })}
        <span className="bg-primary text-primary-fg absolute top-1/2 left-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-content-center rounded-full text-center shadow-[0_0_0_6px_var(--lavender-200)]">
          <span className="block max-w-20 truncate text-[15px] leading-[1.4] font-bold">{given}</span>
          <span className="text-lavender-300 block text-xs">(ศูนย์กลาง)</span>
        </span>
        {nodes.length === 0 ? <p className="text-muted absolute inset-x-0 bottom-4 text-center text-[13px]">ไม่มีข้อมูลในมุมมองนี้</p> : null}
      </div>

      <p className="text-muted flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {present.map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", KIND[k].dot)} aria-hidden />
            {KIND[k].legend}
          </span>
        ))}
      </p>
    </div>
  )
}
