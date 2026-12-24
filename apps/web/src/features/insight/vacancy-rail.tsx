"use client"

import { MATCH_MIN, type MatchVacancyDto, holdLabel, postBlock } from "@mofhr/contracts"
import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { LinkPending } from "@/shared/ui/link-pending"
import { listHref } from "./match-ui"
import { ScoreRing } from "./score-ring"

/** Whether a vacant post can take someone now, and what to say of it. */
function stateOf(v: MatchVacancyDto): { key: "ready" | "recruiting" | "blocked"; text: string; dot: string; tip?: string } {
  if (v.caseNo) return { key: "recruiting", text: `มี${holdLabel(v.caseNo)}`, dot: "bg-warn-dot" }
  const block = postBlock(v)
  if (block) return { key: "blocked", text: "ยังยืนยันไม่ได้", dot: "bg-faint", tip: block }
  return { key: "ready", text: "พร้อมจับคู่", dot: "bg-ok-dot" }
}

const FILTERS = [
  { key: "", label: "ทั้งหมด" },
  { key: "ready", label: "พร้อมจับคู่" },
  { key: "recruiting", label: "มีงานสรรหาอยู่" },
  { key: "blocked", label: "ยังยืนยันไม่ได้" },
] as const

/**
 * Every vacant post as a card in a row (the lead, 22 Dec 2026, of the menu that did this: "ตรงเลือกตำแหน่งที่จะจับคู่
 * ยังดูโบราณไป"): the post, its unit and number, the best person's score as a ring, whether it is free and how many
 * people reach half (`MATCH_MIN`), as many as its list shows. The post being matched is lit and brought into view; a
 * card picked opens its list in place. A search and pills by state (free, being recruited, closed for now) narrow the
 * row.
 */
export function VacancyRail({ vacancies, at }: { vacancies: MatchVacancyDto[]; at: string }) {
  const [kind, setKind] = useState<(typeof FILTERS)[number]["key"]>("")
  const [q, setQ] = useState("")
  const rail = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.key, vacancies.filter((v) => !f.key || stateOf(v).key === f.key).length])), [vacancies])
  const shown = useMemo(() => {
    const words = q.trim().toLowerCase()
    return vacancies.filter((v) => (!kind || stateOf(v).key === kind) && (!words || `${v.fullTitle} ${v.unitName} ${v.no}`.toLowerCase().includes(words)))
  }, [vacancies, kind, q])

  const measure = useCallback(() => {
    const r = rail.current
    if (r) setEdges({ left: r.scrollLeft > 4, right: r.scrollLeft + r.clientWidth < r.scrollWidth - 4 })
  }, [])
  // the post being matched sits in the middle of the row
  useEffect(() => {
    const r = rail.current
    const card = r?.querySelector<HTMLElement>('[aria-current="true"]')
    if (r && card) r.scrollLeft = card.offsetLeft - (r.clientWidth - card.offsetWidth) / 2
    measure()
  }, [at, measure])
  useEffect(() => {
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [measure, shown])
  const step = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: "smooth" })
  const fade = `linear-gradient(to right, ${edges.left ? "transparent, black 40px" : "black, black"}, ${edges.right ? "black calc(100% - 40px), transparent" : "black, black"})`

  return (
    <section aria-label="เลือกตำแหน่งว่างที่จะจับคู่" className="pill-panel">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-3 pt-2.5 pb-3">
        <div className="mr-auto min-w-0">
          <h2 className="text-[15px] font-semibold">เลือกตำแหน่งว่างที่จะจับคู่</h2>
          <p className="text-muted text-xs">ตำแหน่งว่าง {vacancies.length} ตำแหน่ง · วงกลมคือคะแนนของผู้ที่เหมาะที่สุด</p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="กรองตำแหน่งว่าง">
          {FILTERS.filter((f) => !f.key || counts[f.key]).map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={kind === f.key}
              onClick={() => setKind(f.key)}
              className={cn("cursor-pointer rounded-full border px-3 py-1 text-[13px] font-medium transition-colors", kind === f.key ? "bg-highlight-bg text-highlight border-transparent" : "border-line text-ink-2 bg-surface hover:bg-surface-muted")}
            >
              {f.label} <span className="font-normal tabular-nums">{counts[f.key]}</span>
            </button>
          ))}
        </div>
        <label className="pill-control flex w-full items-center gap-2 px-3.5 sm:w-64">
          <Search className="text-muted size-4 shrink-0" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาตำแหน่ง หน่วยงาน หรือเลขที่" aria-label="ค้นหาตำแหน่งว่าง" className="min-w-0 flex-1 bg-transparent outline-none" />
        </label>
      </div>

      {shown.length ? (
        <div className="relative">
          <ul ref={rail} onScroll={measure} className="relative flex snap-x snap-mandatory scroll-px-1.5 gap-2.5 overflow-x-auto px-1.5 pb-1.5 [scrollbar-width:none]" style={{ maskImage: fade, WebkitMaskImage: fade }}>
            {shown.map((v) => {
              const here = v.no === at
              const s = stateOf(v)
              return (
                <li key={v.no} className="w-[17.5rem] shrink-0 snap-start max-sm:w-[80vw]">
                  <Link
                    href={listHref(v.no)}
                    scroll={false}
                    aria-current={here ? "true" : undefined}
                    className={cn(
                      "relative flex h-full flex-col gap-3 overflow-hidden rounded-[18px] border p-3.5 transition-[border-color,box-shadow,background-color]",
                      here ? "border-primary bg-highlight-bg ring-primary ring-1" : "border-line bg-surface hover:border-line-strong hover:shadow-sm",
                    )}
                  >
                    <span className="flex items-start gap-3">
                      {v.best !== null ? (
                        <ScoreRing value={v.best} size={50} label="คะแนนของผู้ที่เหมาะที่สุด" />
                      ) : (
                        <span className="border-line text-muted grid size-[50px] shrink-0 place-items-center rounded-full border-[3px] border-dashed text-xs" aria-label="ยังไม่มีผู้เข้าเกณฑ์">
                          –
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className={cn("line-clamp-2 text-[14px] leading-snug font-semibold", here && "text-primary")}>{v.fullTitle}</span>
                        <span className="text-muted mt-0.5 block truncate text-xs">
                          {v.unitName} · เลขที่ {v.no}
                        </span>
                      </span>
                    </span>
                    <span className={cn("mt-auto flex items-center justify-between gap-2 border-t pt-2.5 text-xs", here ? "border-primary/15" : "border-line")}>
                      <span className="text-ink-2 flex min-w-0 items-center gap-1.5" data-tip={s.tip}>
                        <span className={cn("size-1.5 shrink-0 rounded-full", s.dot)} aria-hidden />
                        <span className="truncate">{s.text}</span>
                      </span>
                      <span className="text-muted shrink-0 tabular-nums">{v.fits ? `ตรง ${v.fits} คน` : v.best === null ? "ไม่มีผู้เข้าเกณฑ์" : `ยังไม่มีใครถึง ${MATCH_MIN}%`}</span>
                    </span>
                    <LinkPending />
                  </Link>
                </li>
              )
            })}
          </ul>
          {/* arrows on the row's edges, while there is more to that side */}
          {([-1, 1] as const)
            .filter((dir) => (dir < 0 ? edges.left : edges.right))
            .map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => step(dir)}
                aria-label={dir < 0 ? "ดูตำแหน่งก่อนหน้า" : "ดูตำแหน่งถัดไป"}
                className={cn("border-line bg-surface text-ink-2 hover:text-primary shadow-float absolute top-1/2 z-10 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border transition-colors max-sm:hidden", dir < 0 ? "left-2" : "right-2")}
              >
                {dir < 0 ? <ChevronLeft className="size-5" aria-hidden /> : <ChevronRight className="size-5" aria-hidden />}
              </button>
            ))}
        </div>
      ) : (
        <p className="text-muted px-3 pt-1 pb-4 text-[13px]">ไม่พบตำแหน่งว่างที่ตรงกับคำค้น</p>
      )}
    </section>
  )
}
