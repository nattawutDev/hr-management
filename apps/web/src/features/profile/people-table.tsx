"use client"

import { POST_TYPES, type PersonDto, type PositionDto, holdLabel, postTypeOf } from "@mofhr/contracts"
import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { useMemo } from "react"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { PersonName } from "@/shared/ui/person-name"
import { Pill, statusTone } from "@/shared/ui/pill"
import { type PillRow, PillTable } from "@/shared/ui/pill-table"

const RECORD = ["ครบ 9 รายการ", "ยังไม่ครบ", "กำลังจัดทำ"] as const

/**
 * The register as a list after the UX/UI team's reference of 22 Dec 2026, a "People" page: the staff split by type
 * of post above it (a pill picked narrows the list), pill filters by unit, level, type and the nine items, a search,
 * and sortable columns. All of it runs in the browser over the list the page read once.
 */
export function PeopleTable({ people, positions }: { people: PersonDto[]; positions: PositionDto[] }) {
  const rows = useMemo<PillRow[]>(() => {
    const posOf = new Map(positions.filter((x) => x.occupant).map((x) => [x.occupant!.id, x]))
    return people.map((p) => {
      const pos = posOf.get(p.id) ?? null
      const record = p.recordStep ? "กำลังจัดทำ" : p.personalDone === 9 ? "ครบ 9 รายการ" : "ยังไม่ครบ"
      return {
        id: p.id,
        link: true,
        facets: { type: (pos && postTypeOf(pos.level)) ?? "", unit: pos?.unitName ?? "", level: pos?.level ?? "", record, status: p.status },
        sort: { name: p.name, title: pos?.fullTitle ?? "", unit: pos?.unitName ?? "", started: p.startedAt ?? "", retire: p.retireAt ?? "" },
        text: `${p.name} ${pos?.fullTitle ?? ""} ${pos?.unitName ?? ""} ${pos?.no ?? ""}`,
        cells: [
          <span key="name" className="flex items-center gap-2.5">
            <Avatar name={p.name} src={p.avatarUrl} className="size-9 text-[13px]" />
            <span className="min-w-0">
              <Link href={`/people/${p.id}`} className="row-target block font-semibold">
                <PersonName name={p.name} />
              </Link>
              {p.viaCaseNo ? <span className="text-muted block text-xs">บรรจุผ่าน{holdLabel(p.viaCaseNo)}</span> : pos ? <span className="text-muted block text-xs">เลขที่ตำแหน่ง {pos.no}</span> : null}
            </span>
          </span>,
          pos?.fullTitle ?? "—",
          pos?.unitName ?? "—",
          <span key="started" className="tabular-nums whitespace-nowrap">{thDate(p.startedAt)}</span>,
          <span key="retire" className="tabular-nums whitespace-nowrap">{thDate(p.retireAt)}</span>,
          p.recordStep ? (
            <Pill key="record" tone="warn">กำลังจัดทำ {p.personalDone}/9</Pill>
          ) : (
            <span key="record" className={p.personalDone === 9 ? "text-ok font-semibold tabular-nums" : "text-warn font-semibold tabular-nums"}>
              {p.personalDone} / 9
            </span>
          ),
          <Pill key="status" tone={statusTone(p.status)}>{p.status}</Pill>,
          <ChevronRight key="go" className="text-faint group-hover:text-primary size-4 transition-[color,translate] group-hover:translate-x-0.5" aria-hidden />,
        ],
      }
    })
  }, [people, positions])

  return (
    <PillTable
      label="รายชื่อบุคลากร"
      unit="คน"
      pageSize={15}
      minWidth={900}
      split={{ key: "type", label: "บุคลากรตามประเภทตำแหน่ง", unit: "คน", order: [...POST_TYPES], tones: { วิชาการ: "solid", ทั่วไป: "tint", อำนวยการ: "hatch", บริหาร: "line" } }}
      filters={[
        { key: "unit", label: "หน่วยงาน" },
        { key: "type", label: "ประเภท", order: [...POST_TYPES] },
        { key: "level", label: "ระดับ" },
        { key: "record", label: "ข้อมูล 9 รายการ", order: [...RECORD] },
        { key: "status", label: "สถานะ" },
      ]}
      search="ค้นหาชื่อ ตำแหน่ง หน่วยงาน หรือเลขที่ตำแหน่ง"
      // narrower padding than the kit's, so that all eight columns show at 1440px beside the menu
      columns={[
        { key: "name", label: "ชื่อ-นามสกุล", sort: true, className: "min-w-[200px] px-2.5!" },
        { key: "title", label: "ตำแหน่ง", sort: true, className: "min-w-[160px] px-2.5!" },
        { key: "unit", label: "หน่วยงาน", sort: true, className: "min-w-[140px] px-2.5!" },
        { key: "started", label: "วันบรรจุ", sort: true, className: "px-2.5!" },
        { key: "retire", label: "วันครบเกษียณ", sort: true, className: "px-2.5!" },
        { key: "record", label: "ข้อมูล 9 รายการ", className: "px-2.5!" },
        { key: "status", label: "สถานะ", className: "px-2.5!" },
        { key: "go", label: "", className: "w-6 px-1!" },
      ]}
      rows={rows}
      empty="ยังไม่มีบุคลากร"
    />
  )
}
