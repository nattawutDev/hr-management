"use client"

import type { AccountDto } from "@mofhr/contracts"
import { Search, X } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { thDate } from "@/shared/lib/format"
import { Pager, usePaged } from "@/shared/ui/pager"
import { Pill } from "@/shared/ui/pill"

/** User accounts, newest first: who it belongs to, its state, and who made it. */
export function AccountsTable({ accounts, canOpenPeople }: { accounts: AccountDto[]; canOpenPeople: boolean }) {
  const [q, setQ] = useState("")
  const rows = accounts.filter((a) => `${a.personName} ${a.username} ${a.email ?? ""} ${a.createdByName}`.toLowerCase().includes(q.trim().toLowerCase()))
  const paged = usePaged(rows, 12)
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="border-line-strong bg-surface focus-within:border-accent focus-within:ring-selected flex h-10 w-full max-w-sm items-center gap-2 rounded-full border px-4 transition-shadow focus-within:ring-4">
          <Search className="text-muted size-4" aria-hidden />
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); paged.setPage(1) }} placeholder="ค้นหาชื่อ รหัสบัญชี หรืออีเมล" aria-label="ค้นหาผู้ใช้งาน" className="min-w-0 flex-1 bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden" />
          {q ? (
            <button type="button" onClick={() => setQ("")} aria-label="ล้างคำค้น" className="text-muted hover:bg-surface-muted -mr-2 grid size-7 place-items-center rounded-full">
              <X className="size-4" aria-hidden />
            </button>
          ) : null}
        </label>
        <span className="text-muted text-[13px]" aria-live="polite">
          {q ? `พบ ${rows.length} จาก ${accounts.length} บัญชี` : `${accounts.length} บัญชี`}
        </span>
      </div>
      <div className="border-line overflow-x-auto rounded-control border">
        <table className="w-full min-w-[860px] text-[13px]">
          <thead className="bg-surface-muted text-muted text-left text-xs">
            <tr>
              <th className="px-3 py-2 font-semibold" data-tip="ผู้ใช้งานเข้าระบบด้วยเลขประจำตัวประชาชน (คู่มือ ว 8/2567 ข้อ 1.1) หน้านี้แสดงเลขแบบปิดบางหลัก">
                ชื่อผู้ใช้งาน
              </th>
              <th className="px-3 py-2 font-semibold">รหัสบัญชี</th>
              <th className="px-3 py-2 font-semibold">เจ้าของประวัติ</th>
              <th className="px-3 py-2 font-semibold">ติดต่อ</th>
              <th className="px-3 py-2 font-semibold">สถานะ</th>
              <th className="px-3 py-2 font-semibold">ผู้สร้าง</th>
              <th className="px-3 py-2 font-semibold">สร้างเมื่อ</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {paged.shown.map((a) => (
              <tr key={a.id}>
                <td className="px-3 py-2.5 font-mono font-semibold whitespace-nowrap">{a.loginId ?? <span className="text-muted font-sans font-normal">ตามทะเบียนประวัติเดิม</span>}</td>
                <td className="px-3 py-2.5 font-mono">{a.username}</td>
                <td className="px-3 py-2.5">
                  {canOpenPeople ? (
                    <Link href={`/people/${a.personId}`} className="text-primary font-medium underline-offset-2 hover:underline">
                      {a.personName}
                    </Link>
                  ) : (
                    a.personName
                  )}
                </td>
                <td className="text-ink-2 px-3 py-2.5 text-xs">
                  {a.email ?? "—"}
                  {a.phone ? <span className="block">{a.phone}</span> : null}
                </td>
                <td className="px-3 py-2.5">
                  <Pill tone={a.status === "active" ? "ok" : a.status === "invited" ? "warn" : "neutral"}>{a.statusLabel}</Pill>
                </td>
                <td className="px-3 py-2.5">{a.createdByName}</td>
                <td className="px-3 py-2.5 tabular-nums">{thDate(a.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length ? null : <p className="text-muted px-3 py-8 text-center text-[13px]">ไม่พบผู้ใช้งานที่ตรงกับ “{q}”</p>}
      </div>
      <Pager {...paged} total={rows.length} unit="บัญชี" />
    </>
  )
}
