"use client"

import type { MatchCandidateDto, MatchDto, NominationStatus } from "@mofhr/contracts"
import { ArrowRight, Building2, ChevronRight, Search, Target } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Card, CardHeader } from "@/shared/ui/card"
import { PersonName } from "@/shared/ui/person-name"
import { MockTag } from "@/shared/ui/pill"
import { NOMINATION, compareHref, listHref, personHref } from "./match-ui"
import { ScoreRing } from "./score-ring"

type Stage = "fit" | "consent" | "approved" | "closed"
const STAGES: { key: Stage; label: string; dot: string }[] = [
  { key: "fit", label: "เหมาะสม ยังไม่เสนอ", dot: "bg-faint" },
  { key: "consent", label: "รอต้นสังกัดยินยอม", dot: "bg-warn-dot" },
  { key: "approved", label: "ยินยอมแล้ว รอยืนยันตำแหน่ง", dot: "bg-primary" },
]
const stageOf = (s: NominationStatus | undefined): Stage => (s === "consent" ? "consent" : s === "approved" ? "approved" : s === "declined" ? "closed" : "fit")

/**
 * Transfer into one vacant post, on the SANHA guide's screen 04: where the people would come from, the seat, the
 * stages a request passes through, and the people themselves. The data is the matching's, narrowed to staff of other
 * departments; a request is the matching's "ยืนยันตำแหน่ง", so the consent and the import happen on 01c. `moves` are the
 * requests of การโอนย้าย that take someone into the same post, and `start` begins one: whoever is taken in first has it.
 */
export function TransferView({ m, moves, start }: { m: MatchDto; moves: { no: string; title: string; to: string }[]; start: { href: string; label: string } | null }) {
  const position = m.position!
  // A match under 50 is "not recommended yet": the matching lists those people, this screen leaves them out.
  const others = useMemo(() => m.candidates.filter((c) => !c.inOrg && c.tier !== "weak"), [m.candidates])
  const inOrg = m.candidates.filter((c) => c.inOrg && c.tier !== "weak").length
  const [dept, setDept] = useState<string | null>(null)
  const [stage, setStage] = useState<Stage | null>(null)
  const [q, setQ] = useState("")

  const sources = useMemo(() => {
    const by = new Map<string, { key: string; name: string; lines: Set<string>; count: number }>()
    for (const c of others) {
      const s = by.get(c.deptKey) ?? { key: c.deptKey, name: c.deptName, lines: new Set<string>(), count: 0 }
      s.lines.add(c.line)
      s.count += 1
      by.set(c.deptKey, s)
    }
    return [...by.values()].sort((a, b) => b.count - a.count)
  }, [others])
  const count = (s: Stage) => others.filter((c) => stageOf(c.nomination?.status) === s).length
  const rows = others.filter((c) => (!dept || c.deptKey === dept) && (!stage || stageOf(c.nomination?.status) === stage) && (!q.trim() || `${c.name} ${c.deptName} ${c.fullTitle}`.includes(q.trim())))
  // the comparison opens on this person among the best of the other departments
  const compare = (c: MatchCandidateDto) => compareHref(position.no, [c.key, ...others.filter((o) => o.key !== c.key).slice(0, 3).map((o) => o.key)], c.key)

  const live = m.active
  const liveOut = live && others.some((c) => c.key === live.key)
  const seat = position.caseNo
    ? { tone: "bg-faint", label: "ยังรับโอนไม่ได้", note: m.blocked ?? "" }
    : live
      ? { tone: live.status === "consent" ? "bg-warn-dot" : "bg-primary", label: NOMINATION[live.status].label, note: `${live.name} · ${live.deptName}${liveOut ? "" : " (คัดสรรภายใน สป.กค.)"}` }
      : moves.length
        ? { tone: "bg-warn-dot", label: "ว่าง มีเรื่องรับโอนอยู่", note: "ดูเรื่องเดิมก่อนเสนอคนใหม่" }
        : { tone: "bg-ok-dot", label: "ว่าง พร้อมรับโอน", note: "ยังไม่มีคำขอ เลือกคนจากตารางด้านล่าง" }

  return (
    <>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader title="เส้นทางการโอน" subtitle={`ผู้เหมาะสม ${others.length} คน (คะแนนจับคู่ 50% ขึ้นไป) จาก ${sources.length} หน่วยงานต้นทาง ไปยังตำแหน่งที่ว่างใน สป.กค.`} aside={<MockTag tip="บุคลากรของกรมอื่นเป็นข้อมูลสมมติ ในระบบจริงมาจากการเชื่อมข้อมูลข้ามกรมผ่าน Integration Hub">บุคลากรกรมอื่นจำลอง</MockTag>} />
          <div className="grid items-center gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div>
              <p className="text-muted mb-2 text-xs font-semibold">หน่วยงานต้นทาง</p>
              <ul className="flex flex-col gap-2">
                {sources.map((s) => (
                  <li key={s.key}>
                    <button type="button" onClick={() => setDept(dept === s.key ? null : s.key)} aria-pressed={dept === s.key} data-tip="คลิกเพื่อกรองตารางเฉพาะหน่วยงานนี้" className={cn("flex w-full items-center gap-3 rounded-control border px-3 py-2.5 text-left transition-colors", dept === s.key ? "bg-selected border-primary" : "border-line hover:border-lavender-300")}>
                      <span className="bg-surface-muted text-ink-2 grid size-9 shrink-0 place-items-center rounded-control">
                        <Building2 className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{s.name}</span>
                        <span className="text-muted block truncate text-xs">{[...s.lines].join(" / ")}</span>
                      </span>
                      <span className="text-right">
                        <span className="text-primary block text-lg leading-tight font-bold tabular-nums">{s.count}</span>
                        <span className="text-muted block text-[12px]">คน</span>
                      </span>
                    </button>
                  </li>
                ))}
                {sources.length ? null : <li className="text-muted text-[13px]">ยังไม่มีข้าราชการกรมอื่นที่คะแนนจับคู่ถึง 50% สำหรับตำแหน่งนี้</li>}
              </ul>
            </div>
            <div className="flex flex-col items-center gap-1 max-lg:flex-row max-lg:justify-center">
              <span className="bg-primary text-primary-fg grid size-10 place-items-center rounded-full max-lg:rotate-90">
                <ArrowRight className="size-5" aria-hidden />
              </span>
              <span className="text-primary text-xs font-semibold">{others.length} คน</span>
            </div>
            <div>
              <p className="text-muted mb-2 text-xs font-semibold">หน่วยงานปลายทาง (ตำแหน่งว่าง)</p>
              <div className="bg-primary text-primary-fg rounded-control p-4">
                <div className="flex items-start gap-3">
                  <span className="bg-glass-dark-hover grid size-9 shrink-0 place-items-center rounded-control">
                    <Target className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold">{position.unitName}</p>
                    <p className="text-[13px] opacity-85">
                      {position.fullTitle} · เลขที่ {position.no}
                    </p>
                  </div>
                </div>
                <dl className="border-glass-dark-edge mt-3 grid grid-cols-3 gap-2 border-t pt-3">
                  {[
                    ["1 อัตรา", "ว่าง"],
                    [`${others.length} คน`, "เหมาะสมจากกรมอื่น"],
                    [`${inOrg} คน`, "เหมาะสมใน สป.กค."],
                  ].map(([v, k]) => (
                    <div key={k}>
                      <dd className="text-[15px] font-bold tabular-nums">{v}</dd>
                      <dt className="text-xs opacity-80">{k}</dt>
                    </div>
                  ))}
                </dl>
              </div>
              <Link href={listHref(position.no)} className="text-primary mt-2 inline-flex items-center gap-1 text-xs font-semibold underline-offset-2 hover:underline" data-tip="รายชื่อทุกคนที่ระบบจับคู่ให้ รวมคนใน สป.กค. และผู้ที่คะแนนต่ำกว่า 50%">
                ดูทุกคนในหน้าจับคู่ตำแหน่งว่าง <ChevronRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="อัตราที่เปิดรับโอน" />
          <p className="flex items-baseline gap-2">
            <span className="text-primary text-4xl leading-none font-bold tabular-nums">1</span>
            <span className="text-ink-2 text-[13px]">อัตรา · เลขที่ตำแหน่ง {position.no}</span>
          </p>
          <span className={cn("mt-3 block h-2 rounded-full", seat.tone)} aria-hidden />
          <dl className="divide-line mt-2 divide-y text-[13px]">
            <div className="flex items-start justify-between gap-3 py-2.5">
              <dt className="text-ink-2">สถานะของอัตรา</dt>
              <dd className="text-right font-semibold">{seat.label}</dd>
            </div>
            <div className="py-2.5">
              <dd className="text-ink-2">{seat.note}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-ink-2">{live && liveOut ? "ผู้เหมาะสมคนอื่น (สำรอง)" : "ผู้เหมาะสมจากกรมอื่น"}</dt>
              <dd className="font-semibold tabular-nums">{Math.max(0, others.length - (live && liveOut ? 1 : 0))} ราย</dd>
            </div>
          </dl>
          {live ? (
            <Link href={`${personHref(position.no, live.key)}#status`} className="text-primary mt-1 inline-flex items-center gap-1 text-[13px] font-semibold underline-offset-2 hover:underline">
              ติดตามสถานะคำขอ <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : null}
          {moves.length || (start && !position.caseNo) ? (
            <div className="border-line mt-2 border-t pt-3 text-[13px]">
              <p className="text-ink-2">{moves.length ? "เรื่องโอนย้ายเข้าตำแหน่งนี้" : "มีหนังสือขอโอนเข้ามาแล้ว"}</p>
              {moves.map((x) => (
                <Link key={x.no} href={`/work/relocate/${x.no}`} className="group mt-1.5 flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="text-primary block font-semibold underline-offset-2 group-hover:underline">{x.title}</span>
                    <span className="text-muted text-xs">
                      {x.no} · {x.to}
                    </span>
                  </span>
                  <ChevronRight className="text-faint size-4 shrink-0" aria-hidden />
                </Link>
              ))}
              {!moves.length && start ? (
                <Link href={start.href} className="text-primary mt-1 inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
                  {start.label} <ChevronRight className="size-4" aria-hidden />
                </Link>
              ) : null}
            </div>
          ) : null}
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,0.8fr)_minmax(0,0.8fr)]" role="group" aria-label="สถานะคำขอโอน">
        {STAGES.map((s, i) => (
          <button key={s.key} type="button" onClick={() => setStage(stage === s.key ? null : s.key)} aria-pressed={stage === s.key} data-tip="คลิกเพื่อกรองตาราง" className={cn("bg-surface shadow-soft relative flex items-center justify-between gap-3 rounded-control border px-4 py-3 text-left transition-colors", stage === s.key ? "border-primary bg-selected" : "border-line hover:border-lavender-300")}>
            <span className="flex items-center gap-2 text-[14px]">
              <span className={cn("size-2 rounded-full", s.dot)} aria-hidden />
              {s.label}
            </span>
            <b className="text-xl tabular-nums">{count(s.key)}</b>
            {i < STAGES.length - 1 ? <ChevronRight className="text-faint absolute top-1/2 -right-[13px] z-10 hidden size-4 -translate-y-1/2 lg:block" aria-hidden /> : null}
          </button>
        ))}
        <span className="bg-surface border-line shadow-soft flex items-center justify-between gap-3 rounded-control border px-4 py-3" data-tip="ข้าราชการกรมอื่นที่รับโอนเข้า สป.กค. แล้วผ่านระบบนี้ ทุกตำแหน่ง">
          <span className="flex items-center gap-2 text-[14px]">
            <span className="bg-ok-dot size-2 rounded-full" aria-hidden />
            โอนสำเร็จ
          </span>
          <b className="text-xl tabular-nums">{m.transferred.length}</b>
        </span>
        <button type="button" onClick={() => setStage(stage === "closed" ? null : "closed")} aria-pressed={stage === "closed"} className={cn("flex items-center justify-between gap-3 rounded-control border px-4 py-3 text-left transition-colors", stage === "closed" ? "border-primary bg-selected" : "bg-surface-muted border-line")}>
          <span className="text-ink-2 text-[14px]">ต้นสังกัดไม่ยินยอม</span>
          <b className="text-ink-2 text-xl tabular-nums">{count("closed")}</b>
        </button>
      </div>

      <section className="pill-panel">
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-2 pb-3">
          <div>
            <h2 className="text-[17px]">ผู้เหมาะสมรับโอน {rows.length} ราย</h2>
            <p className="text-muted text-[13px]">
              เรียงตามความเหมาะสมกับตำแหน่งปลายทาง
              {dept || stage ? (
                <button type="button" onClick={() => (setDept(null), setStage(null))} className="text-primary ml-2 font-semibold hover:underline">
                  ล้างตัวกรอง
                </button>
              ) : null}
            </p>
          </div>
          <label className="pill-control focus-within:border-primary flex items-center gap-2 px-3.5">
            <Search className="text-muted size-4" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อหรือหน่วยงาน" aria-label="ค้นหาชื่อหรือหน่วยงาน" className="w-52 bg-transparent text-sm outline-none" />
          </label>
        </div>
        <div className="pill-sheet overflow-x-auto">
          <table className="pill-table min-w-[900px]">
            <thead>
              <tr>
                <th>ข้าราชการ</th>
                <th>ต้นสังกัดเดิม</th>
                <th>ตำแหน่งปัจจุบัน</th>
                <th className="text-right!">อายุราชการ</th>
                <th className="text-center!">ความเหมาะสม</th>
                <th>สถานะ</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const st = stageOf(c.nomination?.status)
                const meta = st === "closed" ? { label: "ต้นสังกัดไม่ยินยอม", dot: "bg-danger-dot" } : STAGES.find((s) => s.key === st)!
                return (
                  <tr key={c.key}>
                    <td className="px-5 py-2.5">
                      <Link href={personHref(position.no, c.key)} className="group flex items-center gap-2.5" data-tip="เปิดข้อมูลรายบุคคล: ตรวจคุณสมบัติ แล้วขอรับโอนจากหน้านั้น">
                        <Avatar name={c.name} src={c.avatarUrl} className="size-9 text-sm" />
                        <span className="font-semibold group-hover:underline"><PersonName name={c.name} /></span>
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">{c.deptName}</td>
                    <td className="px-3 py-2.5">{c.fullTitle}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{c.years} ปี</td>
                    <td className="px-3 py-1.5 text-center">
                      <ScoreRing value={c.score} size={42} label="ความเหมาะสม" />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={cn("size-2 rounded-full", meta.dot)} aria-hidden />
                        {meta.label}
                        {live && liveOut && st === "fit" ? <span className="text-muted">· สำรอง</span> : null}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Link href={compare(c)} className="text-primary inline-flex items-center gap-0.5 font-semibold whitespace-nowrap hover:underline">
                        ดูผลจับคู่ <ChevronRight className="size-4" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                )
              })}
              {rows.length ? null : (
                <tr>
                  <td colSpan={7} className="text-muted px-5 py-8 text-center">
                    {others.length ? "ไม่มีรายการที่ตรงกับตัวกรอง" : "ยังไม่มีข้าราชการกรมอื่นที่คะแนนจับคู่ถึง 50% สำหรับตำแหน่งนี้"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
