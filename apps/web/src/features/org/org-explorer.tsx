"use client"

import type { RoleKey, UnitDto } from "@mofhr/contracts"
import { Check, ListTree, Network } from "lucide-react"
import { type ReactNode, useMemo, useState } from "react"
import { can } from "@/features/shell/role-views"
import { cn } from "@/shared/lib/cn"
import { PeopleLinks } from "./org-cards"
import { OrgCanvas } from "./org-canvas"
import { buildIndex } from "./org-model"
import { OrgTable } from "./org-table"
import { UnitPanel } from "./unit-panel"

type Mode = "chart" | "table"
const MODES: [Mode, string, typeof Network, string][] = [
  ["chart", "ผัง", Network, "ดูเป็นผังสายบังคับบัญชา ลากเพื่อเลื่อน กดเลขบนการ์ดเพื่อเปิดหน่วยงานย่อย"],
  ["table", "ตาราง", ListTree, "ดูเป็นรายการเรียงตามลำดับชั้น พร้อมตัวเลขอัตรากำลังทุกประเภท ค้นหาชื่อหน่วยงานได้"],
]

/**
 * The org chart page body: the structure as a chart or as a table, the selected unit's positions under it, and `aside`.
 * `start` opens it at one unit (`/org?unit=`); with `vacant` the way down to each of its vacant posts is open and only the
 * units that have one stay bright (the bars of the workforce overview lead here).
 */
export function OrgExplorer({ units, role, canMatch = false, past = false, aside, start, vacant = false }: { units: UnitDto[]; role: RoleKey; canMatch?: boolean; past?: boolean; aside?: ReactNode; start?: string; vacant?: boolean }) {
  const index = useMemo(() => buildIndex(units), [units])
  // Opens on the first unit that has a vacant post ready to recruit: the next thing someone can act on.
  const asked = units.find((u) => u.id === start)?.id ?? null
  const [selectedId, setSelectedId] = useState<string | null>(() => asked ?? units.find((u) => u.positions.some((p) => p.vacancy === "ready"))?.id ?? null)
  const [mode, setMode] = useState<Mode>("chart")
  const [vacantOnly, setVacantOnly] = useState(vacant && !!asked)
  if (!index) return <p className="text-muted text-[13px]">ยังไม่มีข้อมูลโครงสร้างองค์กร</p>
  const chosen = (selectedId && index.find(selectedId)) || index.root
  // the units under the one asked for that hold a vacant post of their own: the chart opens down to each of them
  const wayTo = vacant && asked ? units.filter((u) => u.positions.some((p) => !p.occupant) && index.path(u.id).some((x) => x.id === asked)).map((u) => u.id) : undefined
  // where the vacant posts under the chosen unit are, when they are not its own
  const below = units.filter((u) => u.id !== chosen.id && u.positions.some((p) => !p.occupant) && index.path(u.id).some((x) => x.id === chosen.id)).map((u) => ({ id: u.id, name: u.name, vacant: u.positions.filter((p) => !p.occupant).length }))
  const withVacancy = units.filter((u) => u.id !== index.root.id && u.positions.some((p) => !p.occupant)).length
  const openUnit = (id: string) => {
    setSelectedId(id)
    document.getElementById("org-unit-panel")?.scrollIntoView({ behavior: "smooth", block: "nearest" })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="รูปแบบการแสดงผล" className="bg-surface-muted flex rounded-full p-1">
          {MODES.map(([key, label, Icon, tip]) => (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              data-tip={tip}
              onClick={() => setMode(key)}
              className={cn("flex h-10 items-center gap-2 rounded-full px-5 text-[15px] font-semibold transition-[background-color,color,box-shadow]", mode === key ? "bg-surface text-primary shadow-soft" : "text-muted hover:text-ink")}
            >
              <Icon className="size-[18px]" aria-hidden />
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={vacantOnly}
          onClick={() => setVacantOnly((v) => !v)}
          data-tip={mode === "chart" ? "หน่วยงานที่ตำแหน่งครบจะจางลง เหลือเด่นเฉพาะหน่วยงานที่มีตำแหน่งว่าง" : "แสดงเฉพาะหน่วยงานที่มีตำแหน่งว่าง"}
          className={cn(
            "flex h-10 items-center gap-2 rounded-full border px-4 text-[14px] font-semibold transition-[background-color,border-color,color,scale] active:scale-[0.97]",
            vacantOnly ? "bg-primary border-primary text-primary-fg" : "bg-surface border-line-strong text-ink-2 hover:border-accent hover:text-primary",
          )}
        >
          <span aria-hidden className={cn("grid size-[18px] place-items-center rounded-full border", vacantOnly ? "border-primary-fg" : "border-line-strong")}>
            {vacantOnly ? <Check className="size-3" /> : null}
          </span>
          เฉพาะหน่วยงานที่มีตำแหน่งว่าง
          <span className={cn("rounded-full px-1.5 text-xs tabular-nums", vacantOnly ? "bg-glass-dark-edge" : "bg-warn-bg text-warn")}>{withVacancy}</span>
        </button>
      </div>

      {mode === "chart" ? (
        <PeopleLinks value={can(role, "profile")}>
          <OrgCanvas index={index} selectedId={selectedId} vacantOnly={vacantOnly} onSelect={setSelectedId} onOpenUnit={openUnit} start={asked ?? undefined} wayTo={wayTo} />
        </PeopleLinks>
      ) : (
        <OrgTable index={index} selectedId={selectedId} vacantOnly={vacantOnly} onOpenUnit={openUnit} />
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <UnitPanel unit={chosen} kids={index.children(chosen.id).length} role={role} canMatch={canMatch} past={past} below={chosen.id === index.root.id ? [] : below} onOpenUnit={openUnit} />
        <div className="min-w-0">{aside}</div>
      </div>
    </div>
  )
}
