"use client"

import type { PersonDto, PositionDto } from "@mofhr/contracts"
import { Search } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Pill, statusTone } from "@/shared/ui/pill"

export function PeopleTable({ people, positions }: { people: PersonDto[]; positions: PositionDto[] }) {
  const [q, setQ] = useState("")
  const rows = people
    .map((p) => ({ p, pos: positions.find((x) => x.occupant?.id === p.id) ?? null }))
    .filter(({ p, pos }) => `${p.name} ${pos?.fullTitle ?? ""} ${pos?.unitName ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <label className="border-line-strong bg-surface mb-4 flex h-10 max-w-sm items-center gap-2 rounded-control border px-3">
        <Search className="text-muted size-4" aria-hidden />
        <input id="people-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อ ตำแหน่ง หรือหน่วยงาน" aria-label="ค้นหาบุคลากร" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </label>
      <div className="border-line overflow-x-auto rounded-control border">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead className="bg-surface-muted text-muted text-left text-xs">
            <tr>
              <th className="px-3 py-2 font-semibold">ชื่อ-นามสกุล</th>
              <th className="px-3 py-2 font-semibold">ตำแหน่ง</th>
              <th className="px-3 py-2 font-semibold">หน่วยงาน</th>
              <th className="px-3 py-2 font-semibold">วันบรรจุ</th>
              <th className="px-3 py-2 font-semibold">สถานะ</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {rows.map(({ p, pos }) => (
              <tr key={p.id}>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-2.5">
                    <Avatar name={p.name} src={p.avatarUrl} className="size-9 text-[13px]" />
                    <span>
                      <Link href={`/people/${p.id}`} className="text-primary font-semibold underline-offset-2 hover:underline">{p.name}</Link>
                      {p.viaCaseNo ? <span className="text-muted block text-xs">บรรจุผ่านงานสรรหา {p.viaCaseNo}</span> : null}
                    </span>
                  </span>
                </td>
                <td className="px-3 py-2">{pos?.fullTitle ?? "—"}</td>
                <td className="px-3 py-2">{pos?.unitName ?? "—"}</td>
                <td className="px-3 py-2 tabular-nums">{thDate(p.startedAt)}</td>
                <td className="px-3 py-2"><Pill tone={statusTone(p.status)}>{p.status}</Pill></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length ? null : <p className="text-muted px-3 py-6 text-center text-[13px]">ไม่พบบุคลากรที่ตรงกับคำค้น</p>}
      </div>
    </>
  )
}
