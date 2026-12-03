"use client"

import type { RoleKey, UnitDto } from "@mofhr/contracts"
import { type ReactNode, useMemo, useState } from "react"
import { OrgCanvas } from "./org-canvas"
import { buildIndex } from "./org-model"
import { UnitPanel } from "./unit-panel"

/** The org chart page body: MFA's canvas over HR's units, the selected unit's positions under it, and `aside`. */
export function OrgExplorer({ units, role, canMatch = false, aside }: { units: UnitDto[]; role: RoleKey; canMatch?: boolean; aside?: ReactNode }) {
  const index = useMemo(() => buildIndex(units), [units])
  // Opens on the first unit that has a vacancy with no recruitment case: the demo's point.
  const [selectedId, setSelectedId] = useState<string | null>(() => units.find((u) => u.positions.some((p) => !p.occupant && !p.caseNo))?.id ?? null)
  if (!index) return <p className="text-muted text-[13px]">ยังไม่มีข้อมูลโครงสร้างองค์กร</p>
  const chosen = (selectedId && index.find(selectedId)) || index.root

  return (
    <div className="flex flex-col gap-4">
      <OrgCanvas
        index={index}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onOpenUnit={(id) => {
          setSelectedId(id)
          document.getElementById("org-unit-panel")?.scrollIntoView({ behavior: "smooth", block: "nearest" })
        }}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <UnitPanel unit={chosen} role={role} canMatch={canMatch} />
        <div className="min-w-0">{aside}</div>
      </div>
    </div>
  )
}
