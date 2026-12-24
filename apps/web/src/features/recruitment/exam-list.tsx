"use client"

import type { ExamSummaryDto } from "@mofhr/contracts"
import { BriefcaseBusiness, CalendarDays, ChevronRight, Ellipsis, Search } from "lucide-react"
import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { num, thDate, thRange } from "@/shared/lib/format"
import { buttonClass } from "@/shared/ui/button"
import { ConfirmButton } from "@/shared/ui/confirm-button"
import { LinkPending } from "@/shared/ui/link-pending"
import { cancelExam, examAct } from "./actions"
import { EXAM_DOT } from "./channels"
import { ExamSteps } from "./exam-steps"
import { Select } from "@/shared/ui/select"

type Tab = "all" | "open" | "exam" | "done"
const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "ทั้งหมด" },
  { key: "open", label: "เปิดรับสมัคร" },
  { key: "exam", label: "รอสอบ / สัมภาษณ์" },
  { key: "done", label: "ประกาศผลแล้ว" },
]
const tabOf = (e: ExamSummaryDto): Tab | null => (e.status === "done" ? "done" : e.status !== "open" ? null : e.step === 0 ? "open" : "exam")

/** The exams as cards, filtered by status tab, title and unit: the SANHA guide's screen 02. Filtering runs in the page. */
export function ExamList({ exams, canManage, own = false, initialTab, fresh }: { exams: ExamSummaryDto[]; canManage: boolean; own?: boolean; initialTab: Tab; fresh: string | null }) {
  const [tab, setTab] = useState<Tab>(initialTab)
  const [q, setQ] = useState("")
  const [unit, setUnit] = useState("")
  const units = useMemo(() => [...new Set(exams.map((e) => e.position.unitName))], [exams])
  const count = (t: Tab) => (t === "all" ? exams.length : exams.filter((e) => tabOf(e) === t).length)
  const shown = exams.filter((e) => (tab === "all" || tabOf(e) === tab) && (!unit || e.position.unitName === unit) && (!q.trim() || e.position.fullTitle.includes(q.trim())))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="กรองตามสถานะ" className="bg-surface border-line shadow-soft flex flex-wrap gap-1 rounded-control border p-1">
          {TABS.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={cn("flex h-8 items-center gap-2 rounded-[7px] px-3 text-[13px] font-semibold transition-colors", tab === t.key ? "bg-primary text-primary-fg" : "text-ink-2 hover:bg-surface-muted")}>
              {t.label}
              <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", tab === t.key ? "bg-glass-dark-hover" : "bg-surface-muted text-muted")}>{count(t.key)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="bg-surface border-line-strong focus-within:border-primary flex h-10 items-center gap-2 rounded-control border px-3">
            <Search className="text-muted size-4" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อตำแหน่ง" aria-label="ค้นหาชื่อตำแหน่ง" className="w-44 bg-transparent text-sm outline-none" />
          </label>
          <Select value={unit} onChange={setUnit} label="หน่วยงาน" options={units} placeholder="ทุกหน่วยงาน" clear="ทุกหน่วยงาน" search="ค้นหาหน่วยงาน" className="bg-surface border-line-strong focus-visible:border-primary h-10 rounded-control border px-3 text-sm outline-none" wrap="w-56 max-w-full" />
        </div>
      </div>

      {shown.length ? (
        shown.map((e) => <ExamCard key={e.no} e={e} canManage={canManage} own={own} fresh={e.no === fresh} />)
      ) : (
        <p className="bg-surface border-line text-muted rounded-card border px-5 py-8 text-center text-[13px]">{exams.length ? "ไม่มีตำแหน่งสอบที่ตรงกับตัวกรอง" : canManage ? "ยังไม่มีตำแหน่งสอบ กด “สร้างตำแหน่งสอบ” เพื่อเปิดสอบจากตำแหน่งว่าง" : "ยังไม่มีตำแหน่งสอบ"}</p>
      )}
    </div>
  )
}

function ExamCard({ e, canManage, own, fresh }: { e: ExamSummaryDto; canManage: boolean; own: boolean; fresh: boolean }) {
  const done = e.status === "done"
  const s = e.schedule
  return (
    <article className={cn("bg-surface shadow-soft rounded-card border", fresh ? "border-lavender-300 ring-selected ring-4" : "border-line", e.status === "cancelled" && "opacity-70")}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5">
        <div className="min-w-0 flex-1">
          <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[18px] font-bold">
            {e.position.fullTitle}
            <span className="text-ink-2 inline-flex items-center gap-1.5 text-[13px] font-semibold">
              <span className={cn("size-2 rounded-full", EXAM_DOT[e.tone])} aria-hidden />
              {e.statusLabel}
            </span>
            {fresh ? <span className="bg-ok-bg text-ok rounded-full px-2 py-0.5 text-xs font-semibold">เผยแพร่แล้ว</span> : null}
          </h3>
          <p className="text-muted mt-1 text-[13px]">
            {e.position.unitName} · ระดับ{e.position.level} · {e.degree}
          </p>
          <p className="text-ink-2 mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="text-muted size-4" aria-hidden />
              {done ? `ประกาศผล ${thDate(s.resultAt)}` : `รับสมัคร ${thRange(s.applyFrom, s.applyTo)}${e.step > 0 ? " (ปิดแล้ว)" : ""}`}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BriefcaseBusiness className="text-muted size-4" aria-hidden />
              บรรจุเข้าตำแหน่งว่างเลขที่ {e.position.no} · {e.seats} อัตรา
            </span>
            <span className="text-muted font-mono text-xs">{e.no}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <dl className="divide-line flex divide-x">
            {[
              { label: "อัตราที่เปิดสอบ", value: e.seats },
              { label: "ผู้สมัคร", value: e.applicants },
              e.third,
            ].map((f) => (
              <div key={f.label} className="px-4 text-center first:pl-0 last:pr-0">
                <dd className="text-primary text-2xl leading-tight font-bold tabular-nums">{num(f.value)}</dd>
                <dt className="text-muted text-xs">{f.label}</dt>
              </div>
            ))}
          </dl>
          <div className="flex items-center gap-2">
            {canManage && e.status === "open" ? <ExamMenu e={e} /> : null}
            <Link href={`/recruitment/exams/${e.no}`} className={buttonClass("outline", "md", "border-primary! text-primary! relative")} data-tip={own ? "ดูสถานะการสมัครและผลสอบของคุณ" : done ? "ดูผลสอบและผู้ได้รับการบรรจุ" : canManage ? "ดูรายชื่อผู้สมัครและดำเนินการขั้นถัดไป" : "ดูรายชื่อผู้สมัครและคะแนน"}>
              {own ? "ดูสถานะของคุณ" : done ? "ดูผลสอบ" : "ดูผู้สมัคร"}
              <ChevronRight className="size-4" aria-hidden />
              <LinkPending />
            </Link>
          </div>
        </div>
      </div>
      {e.status === "cancelled" ? null : <ExamSteps step={e.step} status={e.status} className="bg-surface-muted/70 border-line rounded-b-card border-t px-4 py-4" />}
    </article>
  )
}

/** The card's "…" menu (the guide's dropdown): what can end an exam early. Each choice confirms before it acts. */
function ExamMenu({ e }: { e: ExamSummaryDto }) {
  const box = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const close = (ev: PointerEvent) => {
      // a click inside the menu or inside one of its dialogs (which live in the top layer) keeps it open
      if (box.current?.open && !box.current.contains(ev.target as Node)) box.current.open = false
    }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [])
  const item = "hover:bg-selected h-9! w-full justify-start! rounded-[7px]! px-3! text-[13px]! font-medium!"
  return (
    <details ref={box} className="relative">
      <summary className={cn(buttonClass("outline", "md"), "w-10 cursor-pointer list-none px-0! [&::-webkit-details-marker]:hidden")} aria-label={`เมนูเพิ่มเติมของ ${e.position.fullTitle}`} data-tip="เมนูเพิ่มเติม">
        <Ellipsis className="size-4" aria-hidden />
      </summary>
      <div className="bg-surface border-line shadow-float absolute top-full right-0 z-20 mt-2 flex w-60 flex-col gap-0.5 rounded-control border p-1.5">
        {e.step === 0 ? (
          <ConfirmButton action={examAct.bind(null, e.no, "close")} label="ปิดรับสมัครก่อนกำหนด" title="ปิดรับสมัครก่อนกำหนด" confirm="ปิดรับสมัคร" variant="quiet" className={item} blocked={e.applicants ? null : "ยังไม่มีผู้สมัคร"}>
            <p>
              หยุดรับใบสมัครของ <b>{e.position.fullTitle}</b> ที่ {num(e.applicants)} คน แล้วไปขั้นตรวจคุณสมบัติ กำหนดเดิมคือ {thDate(e.schedule.applyTo)}
            </p>
            <p className="text-muted text-xs">หลังปิดแล้วเปิดรับเพิ่มไม่ได้</p>
          </ConfirmButton>
        ) : null}
        <ConfirmButton action={cancelExam.bind(null, e.no)} label="ยกเลิกการสอบ" title="ยกเลิกการสอบ" confirm="ยกเลิกการสอบ" danger variant="quiet" className={cn(item, "text-danger!")}>
          <p>
            ยกเลิกการสอบแข่งขัน <b>{e.position.fullTitle}</b> ({e.no}) ผู้สมัคร {num(e.applicants)} คนจะไม่ได้เข้าสอบ
          </p>
          <p className="text-muted text-xs">ตำแหน่งเลขที่ {e.position.no} จะกลับมาว่างและเลือกช่องทางสรรหาใหม่ได้ ยกเลิกแล้วกู้คืนไม่ได้</p>
        </ConfirmButton>
      </div>
    </details>
  )
}
