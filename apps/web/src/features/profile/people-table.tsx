"use client"

import { type PersonDto, type PositionDto, holdLabel } from "@mofhr/contracts"
import { ChevronRight, Search, SearchX, X } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Pager, usePaged } from "@/shared/ui/pager"
import { Pill, statusTone } from "@/shared/ui/pill"

export function PeopleTable({ people, positions }: { people: PersonDto[]; positions: PositionDto[] }) {
  const [q, setQ] = useState("")
  const rows = people
    .map((p) => ({ p, pos: positions.find((x) => x.occupant?.id === p.id) ?? null }))
    .filter(({ p, pos }) => `${p.name} ${pos?.fullTitle ?? ""} ${pos?.unitName ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()))
  const paged = usePaged(rows, 15)
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="border-line-strong bg-surface focus-within:border-accent focus-within:ring-selected flex h-11 w-full max-w-md items-center gap-2 rounded-full border px-4 transition-shadow focus-within:ring-4">
          <Search className="text-muted size-4" aria-hidden />
          <input id="people-search" type="search" value={q} onChange={(e) => { setQ(e.target.value); paged.setPage(1) }} placeholder="ค้นหาชื่อ ตำแหน่ง หรือหน่วยงาน" aria-label="ค้นหาบุคลากร" className="min-w-0 flex-1 bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden" />
          {q ? (
            <button type="button" onClick={() => setQ("")} aria-label="ล้างคำค้น" className="text-muted hover:bg-surface-muted hover:text-ink -mr-2 grid size-7 place-items-center rounded-full">
              <X className="size-4" aria-hidden />
            </button>
          ) : null}
        </label>
        <span className="text-muted text-[13px]" aria-live="polite">
          {q ? `พบ ${rows.length} จาก ${people.length} คน` : `${people.length} คน · คลิกแถวเพื่อดูโปรไฟล์`}
        </span>
      </div>
      <div className="border-line overflow-x-auto rounded-control border">
        <table className="w-full min-w-[920px] text-[13px]">
          <thead className="bg-surface-muted text-muted text-left text-xs">
            <tr>
              <th className="px-3 py-2 font-semibold">ชื่อ-นามสกุล</th>
              <th className="px-3 py-2 font-semibold">ตำแหน่ง</th>
              <th className="px-3 py-2 font-semibold">หน่วยงาน</th>
              <th className="px-3 py-2 font-semibold">วันบรรจุ</th>
              <th className="px-3 py-2 font-semibold">วันครบเกษียณ</th>
              <th className="px-3 py-2 font-semibold" data-tip="ข้อมูลส่วนบุคคลที่เจ้าของประวัติบันทึกเอง ตามคู่มือ ว 8/2567 ข้อ 2.2.1–2.2.9">ข้อมูล 9 รายการ</th>
              <th className="px-3 py-2 font-semibold">สถานะ</th>
              <th className="w-8 px-3 py-2" />
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {paged.shown.map(({ p, pos }) => (
              <tr key={p.id} className="row-link group">
                <td className="px-3 py-2">
                  <span className="flex items-center gap-2.5">
                    <Avatar name={p.name} src={p.avatarUrl} className="size-9 text-[13px]" />
                    <span>
                      <Link href={`/people/${p.id}`} className="row-target text-primary font-semibold">{p.name}</Link>
                      {p.viaCaseNo ? <span className="text-muted block text-xs">บรรจุผ่าน{holdLabel(p.viaCaseNo)}</span> : null}
                    </span>
                  </span>
                </td>
                <td className="px-3 py-2">{pos?.fullTitle ?? "—"}</td>
                <td className="px-3 py-2">{pos?.unitName ?? "—"}</td>
                <td className="px-3 py-2 tabular-nums">{thDate(p.startedAt)}</td>
                <td className="px-3 py-2 tabular-nums">{thDate(p.retireAt)}</td>
                <td className="px-3 py-2">
                  {p.recordStep ? <Pill tone="warn">กำลังจัดทำ {p.personalDone}/9</Pill> : <span className={p.personalDone === 9 ? "text-ok font-semibold tabular-nums" : "text-warn font-semibold tabular-nums"}>{p.personalDone} / 9</span>}
                </td>
                <td className="px-3 py-2"><Pill tone={statusTone(p.status)}>{p.status}</Pill></td>
                <td className="px-3 py-2"><ChevronRight className="text-faint group-hover:text-primary size-4 transition-[color,translate] group-hover:translate-x-0.5" aria-hidden /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length ? null : (
          <div className="flex flex-col items-center gap-2 px-3 py-10 text-center">
            <SearchX className="text-faint size-8" aria-hidden />
            <p className="font-semibold">ไม่พบบุคลากรที่ตรงกับ “{q}”</p>
            <button type="button" onClick={() => setQ("")} className="text-primary hover:bg-selected rounded-full px-3 py-1 text-[13px] font-semibold">
              ล้างคำค้น
            </button>
          </div>
        )}
      </div>
      <Pager {...paged} total={rows.length} unit="คน" />
    </>
  )
}
