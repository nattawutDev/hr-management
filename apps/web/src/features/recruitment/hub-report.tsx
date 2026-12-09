"use client"

import type { VacancyRowDto } from "@mofhr/contracts"
import { Download } from "lucide-react"
import { buttonClass } from "@/shared/ui/button"
import { CHANNEL } from "./channels"

/** "ดาวน์โหลดรายงาน" of the guide's screen 00: the table of vacant posts as it stands, as a CSV that Excel opens. */
export function HubReport({ rows, asOf }: { rows: VacancyRowDto[]; asOf: string }) {
  const download = () => {
    const head = ["ตำแหน่ง", "หน่วยงาน", "เลขที่ตำแหน่ง", "ระดับ", "ช่องทางการสรรหา", "เลขที่งาน", "ความคืบหน้า", "สถานะ", "รายละเอียด"]
    const body = rows.map((r) => [
      r.position.fullTitle, r.position.unitName, r.position.no, r.position.level, r.channel ? CHANNEL[r.channel].name : "ยังไม่กำหนด", r.ref && r.ref.kind !== "match" ? r.ref.no : "",
      r.progress ? `ขั้น ${r.progress.at} / ${r.progress.of} ${r.progress.label}` : "ยังไม่เริ่ม", r.channel ? "กำลังสรรหา" : "พร้อมสรรหา", r.detail,
    ])
    const csv = [head, ...body].map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n")
    const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }))
    Object.assign(document.createElement("a"), { href: url, download: `ภาพรวมสรรหา-${asOf}.csv` }).click()
    URL.revokeObjectURL(url)
  }
  return (
    <button type="button" onClick={download} className={buttonClass("outline")} data-tip="ดาวน์โหลดตารางตำแหน่งว่างตามที่เห็น เปิดด้วย Excel ได้">
      <Download className="size-4" aria-hidden />
      ดาวน์โหลดรายงาน
    </button>
  )
}
