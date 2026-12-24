"use client"

import type { BoardStageRowDto } from "@mofhr/contracts"
import Link from "next/link"
import { useState } from "react"
import { Avatar } from "@/shared/ui/avatar"
import { LaneTag } from "@/shared/ui/lane"
import { PersonName } from "@/shared/ui/person-name"
import { Pill } from "@/shared/ui/pill"

/** How many rows a stage opens on, so the three of them stay about one height. */
const FIRST = 4

/** Who is in a stage: the person, what it is about, the step it waits at, then whose turn it is; a row opens the work. */
export function StageRows({ rows, unit }: { rows: BoardStageRowDto[]; unit: string }) {
  const [all, setAll] = useState(false)
  const shown = all ? rows : rows.slice(0, FIRST)
  return (
    <>
      <ul className="divide-line mt-3 flex flex-col divide-y">
        {shown.map((r) => (
          <li key={r.href} className="row-link -mx-2 flex items-start gap-3 rounded-control px-2 py-3">
            {r.person ? <Avatar name={r.person.name} src={r.person.photo} className="size-9" /> : null}
            <span className="min-w-0 flex-1">
              <Link href={r.href} className="row-target block text-[14px] leading-[1.5] font-semibold">
                <PersonName name={r.title} />
              </Link>
              {r.about ? <span className="text-muted block text-[13px] leading-[1.5]">{r.about}</span> : null}
              <span className="text-ink-2 mt-0.5 block text-[13px] leading-[1.5]">{r.step}</span>
              <span className="mt-1 block">{r.mine ? <Pill tone="info">รอคุณ</Pill> : <LaneTag lane={r.lane} name={r.laneName} />}</span>
            </span>
          </li>
        ))}
      </ul>
      {rows.length > FIRST ? (
        <button type="button" onClick={() => setAll(!all)} className="text-primary mt-1 min-h-8 cursor-pointer text-[13px] font-semibold underline-offset-2 hover:underline">
          {all ? "ย่อรายชื่อ" : `ดูทั้งหมด ${rows.length.toLocaleString("th-TH")} ${unit}`}
        </button>
      ) : null}
    </>
  )
}
