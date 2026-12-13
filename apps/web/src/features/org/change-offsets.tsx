"use client"

import type { OrgChangeTaskDto } from "@mofhr/contracts"
import { CircleAlert, CircleCheckBig } from "lucide-react"
import { useState } from "react"
import { num } from "@/shared/lib/format"

/**
 * Box 05 of a request to change a post: the vacant posts to give up. One or more may be ticked; the sum of their
 * average pay is shown against the rise it has to cover (ว 2/2558 ข้อ 7), so the person sees whether it is enough
 * before sending. The API checks the same sum.
 */
export function ChangeOffsets({ offsets, need }: { offsets: OrgChangeTaskDto["offsets"]; need: number }) {
  const [picked, setPicked] = useState<string[]>([])
  const sum = offsets.filter((o) => picked.includes(o.no)).reduce((a, o) => a + o.pay, 0)
  const covered = picked.length > 0 && sum >= need
  if (!offsets.length) return <p className="bg-warn-bg text-warn rounded-control px-3 py-2 text-[13px] font-medium">ไม่มีตำแหน่งว่างที่มีเงินซึ่งนำมายุบเลิกได้</p>
  return (
    <div className="flex flex-col gap-2">
      <ul className="border-line divide-line max-h-[280px] divide-y overflow-y-auto rounded-control border">
        {offsets.map((o) => (
          <li key={o.no}>
            <label className="hover:bg-surface-muted flex cursor-pointer items-center gap-3 px-3 py-2 text-[13.5px]">
              <input
                type="checkbox"
                name="f.offset"
                value={o.no}
                checked={picked.includes(o.no)}
                onChange={(e) => setPicked((now) => (e.target.checked ? [...now, o.no] : now.filter((x) => x !== o.no)))}
                className="accent-primary size-4 shrink-0"
              />
              <span className="min-w-0 flex-1">{o.label}</span>
              <span className="text-ink-2 shrink-0 tabular-nums">{num(o.pay)} บาท</span>
            </label>
          </li>
        ))}
      </ul>
      <p
        role="status"
        className={covered ? "bg-ok-bg text-ok flex items-start gap-2 rounded-control px-3 py-2 text-[13px] font-medium" : "bg-warn-bg text-warn flex items-start gap-2 rounded-control px-3 py-2 text-[13px] font-medium"}
      >
        {covered ? <CircleCheckBig className="mt-0.5 size-4 shrink-0" aria-hidden /> : <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />}
        <span>
          เลือกแล้ว {picked.length} ตำแหน่ง ค่าตอบแทนเฉลี่ยรวม <b className="tabular-nums">{num(sum)}</b> บาท · ต้องครอบคลุม <b className="tabular-nums">{num(need)}</b> บาทต่อเดือน ·{" "}
          {covered ? `ครอบคลุมแล้ว${sum > need ? ` เหลือ ${num(sum - need)} บาท` : ""}` : picked.length ? `ยังขาดอีก ${num(need - sum)} บาท เลือกตำแหน่งเพิ่ม` : "ยังไม่ได้เลือกตำแหน่ง"}
        </span>
      </p>
    </div>
  )
}
