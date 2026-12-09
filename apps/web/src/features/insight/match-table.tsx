"use client"

import type { Gender, MatchCandidateDto, MatchDto, PositionDto } from "@mofhr/contracts"
import { ChevronDown, ChevronLeft, ChevronRight, ListFilter, Scale, SearchX, X } from "lucide-react"
import Link from "next/link"
import { type ReactNode, useMemo, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { buttonClass } from "@/shared/ui/button"
import { Card } from "@/shared/ui/card"
import { Pill } from "@/shared/ui/pill"
import { ImportButton } from "./match-import"
import { NOMINATION, TIER, compareHref, deptShort, importBlock, personHref } from "./match-ui"
import { ScoreRing } from "./score-ring"

// The list of screen 01 (the SANHA guide): filters on the left, the ranked table on the right, a bar for the
// people ticked. The pool is small (tens of people), so filtering, sorting and paging run here, on the page.

const PAGE = 8
const AGE: [number, number] = [20, 60]
const MAX_PICK = 4
type Sort = "score" | "years" | "age"
interface Filters {
  line: string
  levels: string[]
  age: [number, number]
  gender: "" | Gender
  skills: string[]
  dept: string
  minYears: number
}
const NONE: Filters = { line: "", levels: [], age: AGE, gender: "", skills: [], dept: "", minYears: 0 }

function holds(c: MatchCandidateDto, skill: string): boolean {
  return c.skills.some((s) => s.name === skill && s.held) || c.extraSkills.includes(skill)
}
function count<T extends string>(xs: T[]): [T, number][] {
  const m = new Map<T, number>()
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1)
  return [...m].sort((a, b) => b[1] - a[1])
}

export function MatchTable({ m, position }: { m: MatchDto; position: PositionDto }) {
  const [f, setF] = useState<Filters>(NONE)
  const [sort, setSort] = useState<Sort>("score")
  const [page, setPage] = useState(0)
  const [picked, setPicked] = useState<string[]>([])
  const results = useRef<HTMLDivElement>(null)
  const all = m.candidates
  const rankOf = useMemo(() => new Map(all.map((c, i) => [c.key, i + 1])), [all])

  const lines = useMemo(() => count(all.map((c) => c.line)), [all])
  const levels = useMemo(() => count(all.map((c) => c.level)), [all])
  const depts = useMemo(() => count(all.map((c) => c.deptKey)).map(([key, n]) => ({ key, n, name: all.find((c) => c.deptKey === key)!.deptName })), [all])
  const skillChips = useMemo(() => [...(m.need?.core ?? []), ...(m.need?.plus ?? [])], [m.need])

  const shown = useMemo(() => {
    const pass = (c: MatchCandidateDto) =>
      (!f.line || c.line === f.line) &&
      (!f.levels.length || f.levels.includes(c.level)) &&
      (c.age === null || (c.age >= f.age[0] && c.age <= f.age[1])) &&
      (!f.gender || c.gender === f.gender) &&
      f.skills.every((k) => holds(c, k)) &&
      (!f.dept || c.deptKey === f.dept) &&
      c.years >= f.minYears
    const by: Record<Sort, (a: MatchCandidateDto, b: MatchCandidateDto) => number> = {
      score: (a, b) => b.score - a.score,
      years: (a, b) => b.years - a.years || b.score - a.score,
      age: (a, b) => (a.age ?? 99) - (b.age ?? 99) || b.score - a.score,
    }
    return all.filter(pass).sort(by[sort])
  }, [all, f, sort])

  const pages = Math.max(1, Math.ceil(shown.length / PAGE))
  const at = Math.min(page, pages - 1)
  const rows = shown.slice(at * PAGE, at * PAGE + PAGE)
  const set = (change: Partial<Filters>) => {
    setF((x) => ({ ...x, ...change }))
    setPage(0)
  }
  const toggle = <T,>(xs: T[], x: T): T[] => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x])

  // One chip per filter in use; × takes that one filter off.
  const chips: { label: string; off: () => void }[] = [
    ...(f.line ? [{ label: `สายงาน: ${f.line}`, off: () => set({ line: "" }) }] : []),
    ...f.levels.map((l) => ({ label: `ระดับ: ${l}`, off: () => set({ levels: f.levels.filter((x) => x !== l) }) })),
    ...(f.age[0] !== AGE[0] || f.age[1] !== AGE[1] ? [{ label: `อายุ ${f.age[0]}–${f.age[1]} ปี`, off: () => set({ age: AGE }) }] : []),
    ...(f.gender ? [{ label: `เพศ: ${f.gender}`, off: () => set({ gender: "" }) }] : []),
    ...f.skills.map((k) => ({ label: `ทักษะ: ${k}`, off: () => set({ skills: f.skills.filter((x) => x !== k) }) })),
    ...(f.dept ? [{ label: `หน่วยงาน: ${deptShort(f.dept, depts.find((d) => d.key === f.dept)?.name ?? f.dept)}`, off: () => set({ dept: "" }) }] : []),
    ...(f.minYears ? [{ label: `ประสบการณ์ ${f.minYears} ปีขึ้นไป`, off: () => set({ minYears: 0 }) }] : []),
  ]
  const one = picked.length === 1 ? (all.find((c) => c.key === picked[0]) ?? null) : null

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* ── filters ── */}
      <Card className="lg:sticky lg:top-24">
        <header className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[16px]">
            <ListFilter className="text-primary size-4" aria-hidden />
            ตัวกรอง
          </h2>
          <button type="button" onClick={() => set(NONE)} disabled={!chips.length} className="text-primary hover:bg-selected rounded-full px-2 py-0.5 text-[13px] font-semibold disabled:opacity-40">
            ล้างทั้งหมด
          </button>
        </header>
        <div className="flex flex-col gap-5 text-[13px]">
          <Field label="สายงาน">
            <Select value={f.line} onChange={(v) => set({ line: v })} options={[["", `ทุกสายงาน (${all.length})`], ...lines.map(([l, n]) => [l, `${l} (${n})`] as [string, string])]} />
          </Field>
          <Field label="ระดับตำแหน่ง">
            <ul className="flex flex-col gap-1.5">
              {levels.map(([l, n]) => (
                <li key={l}>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={f.levels.includes(l)} onChange={() => set({ levels: toggle(f.levels, l) })} className="accent-[var(--primary)] size-4" />
                    <span className="flex-1">{l || "ไม่ระบุ"}</span>
                    <span className="text-muted tabular-nums">{n}</span>
                  </label>
                </li>
              ))}
            </ul>
          </Field>
          <Field label="อายุ" aside={`${f.age[0]}–${f.age[1]} ปี`}>
            <AgeRange value={f.age} onChange={(age) => set({ age })} />
          </Field>
          <Field label="เพศ">
            <div role="group" aria-label="เพศ" className="bg-surface-muted grid grid-cols-3 rounded-control p-1">
              {(["", "ชาย", "หญิง"] as const).map((g) => (
                <button key={g || "all"} type="button" aria-pressed={f.gender === g} onClick={() => set({ gender: g })} className={cn("rounded-[8px] py-1.5 font-semibold transition-colors", f.gender === g ? "bg-surface text-primary shadow-soft" : "text-muted hover:text-ink")}>
                  {g || "ทั้งหมด"}
                </button>
              ))}
            </div>
          </Field>
          <Field label="ทักษะ / ความสามารถ" aside={f.skills.length ? "ต้องมีครบ" : undefined}>
            <ul className="flex flex-wrap gap-1.5">
              {skillChips.map((k) => {
                const on = f.skills.includes(k)
                return (
                  <li key={k}>
                    <button type="button" aria-pressed={on} onClick={() => set({ skills: toggle(f.skills, k) })} className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors", on ? "bg-primary border-primary text-primary-fg" : "border-line hover:border-accent hover:text-primary")}>
                      {k}
                    </button>
                  </li>
                )
              })}
            </ul>
          </Field>
          <Field label="หน่วยงานปัจจุบัน">
            <Select value={f.dept} onChange={(v) => set({ dept: v })} options={[["", "ทุกหน่วยงานในสังกัด"], ...depts.map((d) => [d.key, `${d.key === "ops" ? "สป.กค." : d.name} (${d.n})`] as [string, string])]} />
          </Field>
          <Field label="ประสบการณ์ทำงานขั้นต่ำ">
            <Select value={String(f.minYears)} onChange={(v) => set({ minYears: Number(v) })} options={[["0", "ไม่กำหนด"], ["2", "2 ปีขึ้นไป"], ["5", "5 ปีขึ้นไป"], ["10", "10 ปีขึ้นไป"]]} />
          </Field>
          <button type="button" onClick={() => results.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className={buttonClass("primary", "md", "w-full")}>
            แสดงผล {shown.length} คน
          </button>
        </div>
      </Card>

      {/* ── results ── */}
      <div ref={results} className="flex min-w-0 scroll-mt-24 flex-col gap-3">
        <Card className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
            <p className="text-[15px]" aria-live="polite">
              <b className="font-semibold">พบผู้เข้าเกณฑ์ {shown.length} คน</b>
              {shown.length !== all.length ? <span className="text-muted text-[13px]"> จากทั้งหมด {all.length} คน</span> : null}
            </p>
            <label className="text-muted flex items-center gap-2 text-[13px] whitespace-nowrap">
              เรียงตาม
              <span className="w-48">
                <Select value={sort} onChange={(v) => setSort(v as Sort)} options={[["score", "ความเหมาะสมสูงสุด"], ["years", "ประสบการณ์มาก–น้อย"], ["age", "อายุน้อย–มาก"]]} compact />
              </span>
            </label>
          </div>
          {chips.length ? (
            <ul className="flex flex-wrap gap-1.5 px-5 pt-3" aria-label="ตัวกรองที่ใช้อยู่">
              {chips.map((c) => (
                <li key={c.label}>
                  <button type="button" onClick={c.off} className="bg-info-bg text-primary hover:bg-lavender-300 inline-flex items-center gap-1 rounded-full py-1 pr-1.5 pl-3 text-xs font-semibold transition-colors" aria-label={`เอา “${c.label}” ออก`}>
                    {c.label}
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {rows.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-[13px] md:min-w-[860px]">
                <thead className="text-muted border-line border-y text-left text-xs">
                  <tr>
                    <th className="w-10 py-2 pl-5" />
                    <th className="w-8 py-2 font-semibold">#</th>
                    <th className="py-2 font-semibold">ข้าราชการ</th>
                    <th className="hidden py-2 font-semibold md:table-cell">อายุ / เพศ</th>
                    <th className="hidden py-2 font-semibold md:table-cell">ประสบการณ์</th>
                    <th className="hidden py-2 font-semibold md:table-cell">ทักษะที่ตรง</th>
                    <th className="hidden py-2 text-center font-semibold md:table-cell">ความเหมาะสม</th>
                    <th className="hidden py-2 pr-5 md:table-cell" />
                  </tr>
                </thead>
                <tbody className="divide-line divide-y">
                  {rows.map((c) => {
                    const on = picked.includes(c.key)
                    const full = !on && picked.length >= MAX_PICK
                    const matched = c.skills.filter((s) => s.held).map((s) => s.name)
                    return (
                      <tr key={c.key} className={cn("transition-colors", on ? "bg-selected" : "hover:bg-surface-muted/60")}>
                        <td className="py-3 pl-5">
                          <input
                            type="checkbox"
                            checked={on}
                            disabled={full}
                            onChange={() => setPicked((p) => toggle(p, c.key))}
                            aria-label={`เลือก ${c.name}`}
                            data-tip={full ? `เลือกเปรียบเทียบได้สูงสุด ${MAX_PICK} คน` : undefined}
                            className="accent-[var(--primary)] size-4"
                          />
                        </td>
                        <td className="text-muted py-3 tabular-nums">{rankOf.get(c.key)}</td>
                        <td className="py-3">
                          <span className="flex items-center gap-3">
                            <Avatar name={c.name} src={c.avatarUrl} className="size-10 text-sm" />
                            <span className="min-w-0">
                              <Link href={personHref(position.no, c.key)} className="hover:text-primary block truncate font-semibold underline-offset-2 hover:underline" data-tip="เปิดข้อมูลรายบุคคล">
                                {c.name}
                              </Link>
                              <span className="text-muted block truncate text-xs">{c.fullTitle}</span>
                              <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                                <span className={cn("rounded-full px-1.5 py-px text-[10.5px] font-bold", c.inOrg ? "bg-info-bg text-primary" : "bg-sand text-warn")}>{deptShort(c.deptKey, c.deptName)}</span>
                                <span className="text-muted truncate">{c.inOrg ? c.unitName : c.deptName}</span>
                                {c.nomination ? <Pill tone={NOMINATION[c.nomination.status].tone}>{NOMINATION[c.nomination.status].label}</Pill> : null}
                              </span>
                              {/* Narrow screens: the score and the next step under the name, instead of their columns. */}
                              <span className="mt-1.5 flex items-center gap-2 whitespace-nowrap md:hidden">
                                <b className={cn("tabular-nums", TIER[c.tier].text)}>{c.score}%</b>
                                <span className="text-muted truncate text-xs">ราชการ {c.years} ปี</span>
                                <Link href={compareHref(position.no, null, c.key)} className="text-primary ml-auto inline-flex shrink-0 items-center gap-0.5 pr-3 text-xs font-semibold">
                                  ดูผลจับคู่
                                  <ChevronRight className="size-3.5" aria-hidden />
                                </Link>
                              </span>
                            </span>
                          </span>
                        </td>
                        <td className="hidden py-3 tabular-nums md:table-cell">{c.age !== null ? `${c.age} ปี` : "—"}{c.gender ? <span className="text-muted"> · {c.gender}</span> : null}</td>
                        <td className="hidden py-3 tabular-nums md:table-cell">{c.years} ปี</td>
                        <td className="hidden py-3 md:table-cell">
                          {matched.length ? (
                            <span className="flex flex-wrap gap-1">
                              {matched.slice(0, 2).map((k) => (
                                <span key={k} className="bg-ok-bg text-ok rounded-tag px-1.5 py-0.5 text-[11px] font-semibold">{k}</span>
                              ))}
                              {matched.length > 2 ? <span className="text-muted text-[11px]" data-tip={matched.slice(2).join(", ")}>+{matched.length - 2}</span> : null}
                            </span>
                          ) : (
                            <span className="text-faint text-xs">ยังไม่มีทักษะที่ตำแหน่งต้องการ</span>
                          )}
                        </td>
                        <td className="hidden py-3 md:table-cell">
                          <span className="flex flex-col items-center" data-tip={`${TIER[c.tier].label} · ${c.moveLabel}`}>
                            <ScoreRing value={c.score} size={46} label="ความเหมาะสม" />
                          </span>
                        </td>
                        <td className="hidden py-3 pr-5 text-right md:table-cell">
                          <Link href={compareHref(position.no, null, c.key)} className="text-primary hover:bg-selected group inline-flex items-center gap-0.5 rounded-full px-2 py-1 font-semibold whitespace-nowrap" data-tip="เปรียบเทียบคนนี้กับอันดับต้น ๆ">
                            ดูผลจับคู่
                            <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
              <SearchX className="text-faint size-9" aria-hidden />
              <p className="font-semibold">ไม่มีผู้เข้าเกณฑ์ที่ตรงกับตัวกรอง</p>
              <button type="button" onClick={() => set(NONE)} className="text-primary text-[13px] font-semibold">
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          )}
          <div className="text-muted flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[13px]">
            <span>{shown.length ? `แสดง ${at * PAGE + 1}–${Math.min(shown.length, (at + 1) * PAGE)} จาก ${shown.length} คน` : ""}</span>
            {pages > 1 ? (
              <span className="flex items-center gap-1">
                <PageButton label="หน้าก่อน" disabled={at === 0} onClick={() => setPage(at - 1)}>
                  <ChevronLeft className="size-4" aria-hidden />
                </PageButton>
                {Array.from({ length: pages }, (_, i) => (
                  <PageButton key={i} label={`หน้า ${i + 1}`} on={i === at} onClick={() => setPage(i)}>
                    {i + 1}
                  </PageButton>
                ))}
                <PageButton label="หน้าถัดไป" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>
                  <ChevronRight className="size-4" aria-hidden />
                </PageButton>
              </span>
            ) : null}
          </div>
        </Card>

        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {m.excluded.length ? (
            <Fold title={`ไม่นำมาคิด ${m.excluded.reduce((s, e) => s + e.count, 0)} คน`}>
              <ul className="flex flex-col gap-1 text-[13px]">
                {m.excluded.map((e) => (
                  <li key={e.reason} className="flex justify-between gap-6">
                    <span className="text-ink-2">{e.reason}</span>
                    <span className="text-muted tabular-nums">{e.count} คน</span>
                  </li>
                ))}
              </ul>
            </Fold>
          ) : null}
          <Fold title="วิธีคิดคะแนน">
            <ul className="flex flex-col gap-2 text-[13px]">
              {m.weights.map((w) => (
                <li key={w.key}>
                  <span className="font-semibold">
                    {w.label} <span className="text-primary">{w.max}%</span>
                  </span>
                  <span className="text-muted block text-xs">{w.how}</span>
                </li>
              ))}
              <li className="text-muted text-xs">ป้าย: 80 ขึ้นไป เหมาะสมมาก · 65–79 เหมาะสม · 50–64 พอใช้ ต้องพัฒนา · ต่ำกว่า 50 ยังไม่แนะนำ</li>
            </ul>
          </Fold>
        </div>

        {/* ── the people ticked (SANHA 01 ⑧) ── */}
        {picked.length ? (
          <div className="bg-primary text-primary-fg shadow-float sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-card px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">เลือกแล้ว {picked.length} คน</p>
              <p className="text-xs opacity-80">ตำแหน่งนี้มี 1 อัตรา นำเข้าได้ทีละ 1 คน · เลือกเปรียบเทียบได้สูงสุด {MAX_PICK} คน</p>
            </div>
            <button type="button" onClick={() => setPicked([])} className="hover:bg-glass-dark-hover rounded-full px-3 py-1.5 text-[13px] font-semibold">
              ล้างที่เลือก
            </button>
            <Link href={compareHref(position.no, picked, picked[0])} className={buttonClass("inverse", "md")}>
              <Scale className="size-4" aria-hidden />
              เปรียบเทียบผู้สมัคร
            </Link>
            <ImportButton position={position} c={one} block={one ? importBlock(m, one) : "เลือก 1 คนเพื่อนำเข้าตำแหน่งว่าง"} variant="inverse" />
          </div>
        ) : null}
      </div>
    </div>
  )
}

function Field({ label, aside, children }: { label: string; aside?: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 flex items-center justify-between text-xs font-semibold">
        <span className="text-ink-2">{label}</span>
        {aside ? <span className="text-primary">{aside}</span> : null}
      </p>
      {children}
    </div>
  )
}

function Select({ value, onChange, options, compact }: { value: string; onChange: (v: string) => void; options: [string, string][]; compact?: boolean }) {
  return (
    <span className="relative inline-flex w-full">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cn("border-line-strong bg-surface text-ink w-full appearance-none rounded-control border pr-8 pl-3 focus:border-accent focus:outline-none", compact ? "h-8 text-[13px]" : "h-10 text-[13px]")}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <ChevronDown className="text-muted pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2" aria-hidden />
    </span>
  )
}

/** Two thumbs on one track: the youngest and the oldest age to show. */
function AgeRange({ value, onChange }: { value: [number, number]; onChange: (v: [number, number]) => void }) {
  const [lo, hi] = value
  const pct = (n: number) => ((n - AGE[0]) / (AGE[1] - AGE[0])) * 100
  const thumb =
    "pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[var(--primary)] [&::-webkit-slider-thumb]:bg-[var(--surface)] [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[var(--primary)] [&::-moz-range-thumb]:bg-[var(--surface)]"
  return (
    <div>
      <div className="relative h-5">
        <span className="bg-surface-muted absolute top-1/2 h-1 w-full -translate-y-1/2 rounded-full" aria-hidden />
        <span className="bg-primary absolute top-1/2 h-1 -translate-y-1/2 rounded-full" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} aria-hidden />
        <input type="range" min={AGE[0]} max={AGE[1]} value={lo} aria-label="อายุต่ำสุด" onChange={(e) => onChange([Math.min(Number(e.target.value), hi - 1), hi])} className={thumb} />
        <input type="range" min={AGE[0]} max={AGE[1]} value={hi} aria-label="อายุสูงสุด" onChange={(e) => onChange([lo, Math.max(Number(e.target.value), lo + 1)])} className={thumb} />
      </div>
      <p className="text-faint mt-1 flex justify-between text-[11px]">
        <span>{AGE[0]}</span>
        <span>{AGE[1]}</span>
      </p>
    </div>
  )
}

function PageButton({ label, on, disabled, onClick, children }: { label: string; on?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-current={on ? "page" : undefined} disabled={disabled} onClick={onClick} className={cn("grid size-8 place-items-center rounded-control text-[13px] font-semibold tabular-nums transition-colors disabled:opacity-40", on ? "bg-primary text-primary-fg" : "hover:bg-surface-muted")}>
      {children}
    </button>
  )
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="text-primary hover:bg-selected -mx-2 flex list-none items-center gap-1 rounded-control px-2 py-1.5 text-[13px] font-semibold transition-colors [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="bg-surface border-line mt-1 rounded-control border p-3">{children}</div>
    </details>
  )
}
