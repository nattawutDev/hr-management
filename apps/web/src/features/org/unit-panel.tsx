"use client"

// MFA shows a unit's people in a list under the chart (connect-explorer / org-results); this is HR's version: the
// selected unit's own positions, each one a filled seat (the occupant) or a vacant slot.

import type { PositionDto, RoleKey, UnitDto } from "@mofhr/contracts"
import { ChevronRight, GitCompareArrows } from "lucide-react"
import Link from "next/link"
import { startCase } from "@/features/recruitment/actions"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Pill, statusTone } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"

const MAY_START: RoleKey[] = ["div", "hr"]
const LINK = "text-primary font-medium underline-offset-2 hover:underline"

export function UnitPanel({ unit, role, canMatch = false }: { unit: UnitDto; role: RoleKey; canMatch?: boolean }) {
  return (
    <section aria-label={`ตำแหน่งใน ${unit.name}`} id="org-unit-panel" className="scroll-mt-4">
      <h3 className="text-[15px]">
        ตำแหน่งใน {unit.name} <span className="text-muted font-normal">· {unit.positions.length} ตำแหน่ง</span>
      </h3>
      {unit.positions.length ? (
        <ul className="divide-line mt-2 divide-y">
          {unit.positions.map((p) => (
            <PositionRow key={p.no} p={p} canStart={MAY_START.includes(role)} canMatch={canMatch} />
          ))}
        </ul>
      ) : (
        <p className="text-muted mt-2 text-[13px]">หน่วยงานระดับนี้ไม่มีตำแหน่งของตัวเองในข้อมูลตัวอย่าง ตำแหน่งอยู่ที่หน่วยงานใต้ลงไป</p>
      )}
    </section>
  )
}

/** One position: the occupant when filled; a "ว่าง" slot when vacant, with the case it is being recruited by or the
 *  button that starts one. */
function PositionRow({ p, canStart, canMatch }: { p: PositionDto; canStart: boolean; canMatch: boolean }) {
  return (
    <li className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 px-2 py-2.5", !p.occupant && "bg-warn-bg/40 rounded-control")}>
      <span className="text-muted w-9 font-mono text-xs">{p.no}</span>
      <span className="min-w-[200px] flex-1">
        <span className="font-medium">{p.fullTitle}</span>
      </span>
      {p.occupant ? (
        <Link href={`/people/${p.occupant.id}`} className="group hover:bg-selected -my-1 flex items-center gap-2.5 rounded-control px-2 py-1 transition-colors">
          <Avatar name={p.occupant.name} src={p.occupant.avatarUrl} className="size-8 text-xs" />
          <span className="font-medium group-hover:text-primary">{p.occupant.name}</span>
          {p.occupant.status !== "รับราชการ" ? <Pill tone={statusTone(p.occupant.status)}>{p.occupant.status}</Pill> : null}
          <span className="text-primary flex items-center text-[13px] font-semibold">
            ดูโปรไฟล์
            <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </Link>
      ) : p.caseNo ? (
        <span className="flex items-center gap-2">
          <Pill tone="warn">ว่าง</Pill>
          <Link href={`/recruitment/${p.caseNo}`} className={LINK}>
            กำลังสรรหา {p.caseNo}
          </Link>
          {canMatch ? <MatchLink no={p.no} /> : null}
        </span>
      ) : (
        <span className="flex items-center gap-2">
          <Pill tone="warn">ว่าง</Pill>
          {canStart ? (
            <form action={startCase.bind(null, p.no)} data-tip={`เปิดงานสรรหาใหม่สำหรับตำแหน่ง ${p.no}\nเดินตาม flow ของ SA ตั้งแต่ขั้นแรก`}>
              <SubmitButton size="sm" pendingLabel="กำลังเปิดงาน…">
                เริ่มสรรหา
              </SubmitButton>
            </form>
          ) : (
            <span className="text-muted cursor-help text-xs" data-tip="สลับเป็นบทบาท กอง / สำนัก หรือ สบค. เพื่อเริ่มสรรหา">เริ่มสรรหาได้โดย กอง / สำนัก หรือ สบค.</span>
          )}
          {canMatch ? <MatchLink no={p.no} /> : null}
        </span>
      )}
    </li>
  )
}

/** A vacant post opens the position matching on itself: who in the office or the ministry could fill it. */
function MatchLink({ no }: { no: string }) {
  return (
    <Link href={`/insight/matching?position=${no}`} className="text-primary hover:bg-selected inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-semibold transition-colors" data-tip="ดูผู้ที่เหมาะกับตำแหน่งนี้ ใน สป.กค. และข้ามกรม พร้อมเหตุผล">
      <GitCompareArrows className="size-3.5" aria-hidden />
      หาผู้เหมาะสม
    </Link>
  )
}
