"use client"

import type { ExamApplicantDto, ExamDetailDto, QualState } from "@mofhr/contracts"
import { ArrowDownUp, ChevronLeft, ChevronRight, Download, Search, X } from "lucide-react"
import { useMemo, useRef, useState } from "react"
import { ScoreRing } from "@/features/insight/score-ring"
import { cn } from "@/shared/lib/cn"
import { initial, num, thDate } from "@/shared/lib/format"
import { buttonClass } from "@/shared/ui/button"
import { MockTag, Pill, type Tone } from "@/shared/ui/pill"

type Tab = "all" | QualState
type Sort = "fit" | "date" | "no" | "score"
const PER_PAGE = 8
const QUAL: Record<QualState, { label: string; dot: string; tone: Tone }> = {
  wait: { label: "รอตรวจคุณสมบัติ", dot: "bg-warn-dot", tone: "warn" },
  pass: { label: "ผ่านคุณสมบัติ", dot: "bg-ok-dot", tone: "ok" },
  fail: { label: "ไม่ผ่าน", dot: "bg-danger-dot", tone: "danger" },
}
const RESULT: Record<NonNullable<ExamApplicantDto["result"]>, { label: string; tone: Tone }> = {
  appointed: { label: "ได้รับการบรรจุ", tone: "ok" },
  listed: { label: "ขึ้นบัญชีไว้ 2 ปี", tone: "info" },
  failed: { label: "ไม่ผ่านเกณฑ์", tone: "neutral" },
}

/**
 * The applicants of one exam, on the SANHA guide's screen 02c: four figures that also filter, a note on who gets
 * appointed, then the table (tabs, search, sort, eight a page, export). The whole list is in the page; nothing is
 * fetched as it is filtered. [mock] Generated applicants, see the tag.
 */
export function ExamApplicants({ exam }: { exam: Pick<ExamDetailDto, "no" | "list" | "counts" | "seats" | "step" | "status" | "position" | "parts"> }) {
  const { list, counts, step } = exam
  const [tab, setTab] = useState<Tab>("all")
  const [q, setQ] = useState("")
  const [sort, setSort] = useState<Sort>(step >= 3 ? "score" : "fit")
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<ExamApplicantDto | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const scored = step >= 3

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    const found = list.filter((a) => (tab === "all" || a.qual === tab) && (!t || a.name.toLowerCase().includes(t) || a.no.toLowerCase().includes(t)))
    const by: Record<Sort, (a: ExamApplicantDto, b: ExamApplicantDto) => number> = {
      fit: (a, b) => b.fit - a.fit || a.no.localeCompare(b.no),
      date: (a, b) => b.appliedAt.localeCompare(a.appliedAt) || a.no.localeCompare(b.no),
      no: (a, b) => a.no.localeCompare(b.no),
      // ranked people first by rank, then by what they scored, then everyone who did not sit
      score: (a, b) => (a.rank ?? 1e6) - (b.rank ?? 1e6) || (b.written ?? -1) - (a.written ?? -1) || b.fit - a.fit,
    }
    return [...found].sort(by[sort])
  }, [list, tab, q, sort])
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE))
  const at = Math.min(page, pages)
  const shown = rows.slice((at - 1) * PER_PAGE, at * PER_PAGE)
  const pick = (t: Tab) => {
    setTab(t)
    setPage(1)
  }
  const show = (a: ExamApplicantDto) => {
    setOpen(a)
    dialog.current?.showModal()
  }
  const full = { b: exam.parts.find((p) => p.key === "b"), c: exam.parts.find((p) => p.key === "c") }

  /** What is on screen now (tab, search, order), as a CSV that Excel opens with Thai intact. */
  const exportCsv = () => {
    const head = ["เลขที่สมัคร", "ชื่อ-นามสกุล", "วุฒิการศึกษา", "สถาบัน", "เกรดเฉลี่ย", "ภาค ก", "คุณสมบัติ", "ความเหมาะสม", "วันที่สมัคร", "ข้อเขียน", "สัมภาษณ์", "รวม", "ลำดับ"]
    const body = rows.map((a) => [a.no, a.name, a.degree, a.school, a.gpa.toFixed(2), a.partA ? "ผ่าน" : "ไม่มีผลสอบ", QUAL[a.qual].label + (a.qualNote ? ` (${a.qualNote})` : ""), a.fit, thDate(a.appliedAt), a.written ?? "", a.interview ?? "", a.total ?? "", a.rank ?? ""])
    const csv = [head, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n")
    const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }))
    const link = Object.assign(document.createElement("a"), { href: url, download: `ผู้สมัคร-${exam.no}.csv` })
    link.click()
    URL.revokeObjectURL(url)
  }

  const STATS: { key: Tab; label: string; value: number; dot?: string }[] = [
    { key: "all", label: "ผู้สมัครทั้งหมด", value: counts.all },
    { key: "wait", label: "รอตรวจคุณสมบัติ", value: counts.wait, dot: QUAL.wait.dot },
    { key: "pass", label: "ผ่านคุณสมบัติ", value: counts.pass, dot: QUAL.pass.dot },
    { key: "fail", label: "ไม่ผ่านคุณสมบัติ", value: counts.fail, dot: QUAL.fail.dot },
  ]

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STATS.map((s) => (
          <button key={s.key} type="button" onClick={() => pick(s.key)} aria-pressed={tab === s.key} data-tip="คลิกเพื่อกรองตาราง" className={cn("glass shadow-soft rounded-card border px-5 py-4 text-left transition-[box-shadow,border-color]", tab === s.key ? "border-primary shadow-raised" : "border-glass-edge hover:shadow-raised")}>
            <span className="text-muted flex items-center gap-2 text-[13px]">
              {s.dot ? <span className={cn("size-2 rounded-full", s.dot)} aria-hidden /> : null}
              {s.label}
            </span>
            <span className="mt-1 block text-[28px] leading-[1.3] font-bold tabular-nums">{num(s.value)}</span>
          </button>
        ))}
      </div>

      <section className="bg-surface border-line shadow-soft rounded-card border">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
          <div role="tablist" aria-label="กรองตามคุณสมบัติ" className="flex flex-wrap gap-x-5">
            {(["all", "wait", "pass", "fail"] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => pick(t)} className={cn("-mb-px flex items-center gap-1.5 border-b-2 pb-2.5 text-[14px] transition-colors", tab === t ? "border-primary text-primary font-bold" : "text-ink-2 hover:text-ink border-transparent")}>
                {t === "all" ? "ทั้งหมด" : t === "wait" ? "รอตรวจ" : t === "pass" ? "ผ่านคุณสมบัติ" : "ไม่ผ่าน"}
                <span className="text-muted text-xs font-normal tabular-nums">{num(counts[t])}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 pb-2">
            <MockTag tip="ระบบรับสมัครออนไลน์ยังไม่มี รายชื่อ วุฒิ และคะแนนสร้างขึ้นเพื่อสาธิต ไม่ใช่บุคคลจริง">ผู้สมัครจำลอง</MockTag>
            <label className="border-line-strong focus-within:border-primary flex h-9 items-center gap-2 rounded-control border px-3">
              <Search className="text-muted size-4" aria-hidden />
              <input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder="ค้นหาชื่อหรือเลขที่สมัคร" aria-label="ค้นหาชื่อหรือเลขที่สมัคร" className="w-48 bg-transparent text-[13px] outline-none" />
            </label>
            <label className="border-line-strong flex h-9 items-center gap-1.5 rounded-control border pr-1 pl-3 text-[13px]" data-tip="ความเหมาะสมคิดจากกติกาเปิด 4 ข้อ (วุฒิ ผลภาค ก ผลการเรียน วุฒิสูงกว่า) ไม่ใช่ AI">
              <ArrowDownUp className="text-muted size-3.5" aria-hidden />
              เรียงตาม:
              <select value={sort} onChange={(e) => (setSort(e.target.value as Sort), setPage(1))} className="h-8 bg-transparent font-semibold outline-none">
                {scored ? <option value="score">คะแนนสอบ</option> : null}
                <option value="fit">ความเหมาะสม</option>
                <option value="date">วันที่สมัคร</option>
                <option value="no">เลขที่สมัคร</option>
              </select>
            </label>
            <button type="button" onClick={exportCsv} disabled={!rows.length} className={buttonClass("outline", "sm", "h-9!")} data-tip="ดาวน์โหลดรายชื่อตามแท็บและตัวกรองที่ใช้อยู่ เปิดด้วย Excel ได้">
              <Download className="size-4" aria-hidden />
              ส่งออก Excel
            </button>
          </div>
        </div>
        <div className="border-line overflow-x-auto border-t">
          <table className="w-full min-w-[980px] text-[13px]">
            <thead className="bg-surface-muted text-muted text-left text-xs">
              <tr>
                <th className="px-5 py-2 font-semibold">เลขที่สมัคร</th>
                <th className="px-3 py-2 font-semibold">ผู้สมัคร</th>
                <th className="px-3 py-2 font-semibold">วุฒิการศึกษา</th>
                <th className="px-3 py-2 text-center font-semibold">ภาค ก (ก.พ.)</th>
                <th className="px-3 py-2 font-semibold">คุณสมบัติ</th>
                <th className="px-3 py-2 text-center font-semibold">ความเหมาะสม</th>
                <th className="px-3 py-2 font-semibold">{scored ? "ผลสอบ" : "วันที่สมัคร"}</th>
                <th className="w-28 px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {shown.map((a) => (
                <tr key={a.no} className="hover:bg-selected/60 cursor-pointer transition-colors" onClick={() => show(a)}>
                  <td className="text-ink-2 px-5 py-2.5 font-mono text-xs">{a.no}</td>
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2.5">
                      <span className="bg-info-bg text-primary grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold" aria-hidden>
                        {initial(a.name)}
                      </span>
                      <span className="font-semibold">{a.name}</span>
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    {a.degree} <span className="text-muted">· {a.school}</span>
                  </td>
                  <td className={cn("px-3 py-2.5 text-center", !a.partA && "text-danger font-medium")}>{a.partA ? "ผ่าน" : "ไม่มีผลสอบ"}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={cn("size-2 rounded-full", QUAL[a.qual].dot)} aria-hidden />
                      {QUAL[a.qual].label}
                      {a.qualNote ? <span className="text-muted">· {a.qualNote}</span> : null}
                    </span>
                  </td>
                  <td className="px-3 py-1.5 text-center">
                    <span data-tip={a.fitWhy.join("\n")} className="inline-flex cursor-help">
                      <ScoreRing value={a.fit} size={42} label="ความเหมาะสม" />
                    </span>
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">{scored ? <Score a={a} fullB={full.b?.full ?? 0} /> : thDate(a.appliedAt)}</td>
                  <td className="px-3 py-2.5 text-right">
                    <button type="button" onClick={(e) => (e.stopPropagation(), show(a))} className="text-primary inline-flex items-center gap-0.5 font-semibold whitespace-nowrap hover:underline">
                      ดูใบสมัคร <ChevronRight className="size-4" aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
              {shown.length ? null : (
                <tr>
                  <td colSpan={8} className="text-muted px-5 py-8 text-center">
                    {list.length ? "ไม่มีผู้สมัครที่ตรงกับตัวกรอง" : "ยังไม่มีผู้สมัคร"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="text-ink-2 flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[13px]">
          <span>{rows.length ? `แสดง ${(at - 1) * PER_PAGE + 1}–${Math.min(at * PER_PAGE, rows.length)} จาก ${num(rows.length)} คน` : "0 คน"}</span>
          <span className="flex items-center gap-1">
            <button type="button" disabled={at <= 1} onClick={() => setPage(at - 1)} className={buttonClass("outline", "sm", "w-8 px-0!")} aria-label="หน้าก่อนหน้า">
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <span className="px-2 tabular-nums">
              หน้า {at} / {pages}
            </span>
            <button type="button" disabled={at >= pages} onClick={() => setPage(at + 1)} className={buttonClass("outline", "sm", "w-8 px-0!")} aria-label="หน้าถัดไป">
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </span>
        </div>
      </section>

      {/* The guide opens a person's page from a row; an applicant has only an application, so it opens here. */}
      <dialog ref={dialog} aria-labelledby="applicant-title" onClick={(e) => e.target === dialog.current && dialog.current?.close()} onClose={() => setOpen(null)} className="bg-surface border-line shadow-float text-ink m-auto w-[min(560px,calc(100vw-32px))] rounded-card border p-0 backdrop:bg-[var(--scrim)] backdrop:backdrop-blur-sm">
        {open ? (
          <div className="flex flex-col gap-4 p-6">
            <header className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="bg-info-bg text-primary grid size-12 shrink-0 place-items-center rounded-full text-base font-bold" aria-hidden>
                  {initial(open.name)}
                </span>
                <div>
                  <h2 id="applicant-title" className="text-[18px]">
                    {open.name}
                  </h2>
                  <p className="text-muted text-xs">
                    ใบสมัคร {open.no} · สมัครเมื่อ {thDate(open.appliedAt)}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => dialog.current?.close()} className="text-muted hover:bg-surface-muted grid size-8 shrink-0 place-items-center rounded-full" aria-label="ปิด">
                <X className="size-4" aria-hidden />
              </button>
            </header>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-[13px]">
              <Fact label="สมัครตำแหน่ง" value={exam.position.fullTitle} />
              <Fact label="วุฒิการศึกษา" value={open.degree} />
              <Fact label="สถาบัน" value={open.school} />
              <Fact label="เกรดเฉลี่ย" value={open.gpa.toFixed(2)} />
              <Fact label="ผลภาค ก ของ ก.พ." value={open.partA ? "ผ่าน" : "ไม่มีผลสอบ"} />
              <div>
                <dt className="text-muted text-xs">คุณสมบัติ</dt>
                <dd className="mt-0.5">
                  <Pill tone={QUAL[open.qual].tone}>
                    {QUAL[open.qual].label}
                    {open.qualNote ? ` · ${open.qualNote}` : ""}
                  </Pill>
                </dd>
              </div>
            </dl>
            <div className="bg-surface-muted flex items-center gap-4 rounded-control px-4 py-3">
              <ScoreRing value={open.fit} size={64} label="ความเหมาะสม" />
              <ul className="text-ink-2 flex-1 text-[13px] leading-relaxed">
                {open.fitWhy.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
            {open.written !== null ? (
              <dl className="grid grid-cols-3 gap-3 text-center text-[13px]">
                <Box label="ข้อเขียน (ภาค ข)" value={`${open.written} / ${full.b?.full ?? "—"}`} />
                <Box label="สัมภาษณ์ (ภาค ค)" value={open.interview !== null ? `${open.interview} / ${full.c?.full ?? "—"}` : "—"} />
                <Box label="ลำดับที่สอบได้" value={open.rank !== null ? `${open.rank}` : "—"} />
              </dl>
            ) : null}
            {open.result ? (
              <p>
                <Pill tone={RESULT[open.result].tone}>{RESULT[open.result].label}</Pill>
              </p>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </>
  )
}

function Score({ a, fullB }: { a: ExamApplicantDto; fullB: number }) {
  if (a.written === null) return <span className="text-muted">ไม่มีสิทธิ์สอบ</span>
  if (a.result) return <Pill tone={RESULT[a.result].tone}>{a.rank ? `ลำดับ ${a.rank} · ` : ""}{RESULT[a.result].label}</Pill>
  if (a.rank !== null) return <span className="font-semibold">รวม {a.total} · ลำดับ {a.rank}</span>
  if (a.interview !== null) return <span className="text-muted">สัมภาษณ์ {a.interview} · ไม่ผ่านเกณฑ์</span>
  const passed = a.written >= Math.ceil(fullB * 0.6)
  return (
    <span>
      ข้อเขียน <span className="font-semibold">{a.written}</span>
      <span className="text-muted"> / {fullB}</span> <span className={passed ? "text-ok font-medium" : "text-muted"}>· {passed ? "ผ่าน" : "ไม่ผ่าน"}</span>
    </span>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  )
}
function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-line rounded-control border px-2 py-2.5">
      <dd className="text-primary text-base font-bold tabular-nums">{value}</dd>
      <dt className="text-muted text-xs">{label}</dt>
    </div>
  )
}
