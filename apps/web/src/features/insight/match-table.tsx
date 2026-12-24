"use client"

import { type Gender, MATCH_MIN, type MatchCandidateDto, type MatchDto, type PositionDto, holdLabel } from "@mofhr/contracts"
import { ChevronDown, ChevronLeft, ChevronRight, ListFilter, Scale, SearchX, X } from "lucide-react"
import Link from "next/link"
import { type ReactNode, useMemo, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { LinkButton, buttonClass } from "@/shared/ui/button"
import { Card } from "@/shared/ui/card"
import { Dock } from "@/shared/ui/dock"
import { PersonName } from "@/shared/ui/person-name"
import { Pill } from "@/shared/ui/pill"
import { ImportButton } from "./match-import"
import { NOMINATION, TIER, compareHref, deptShort, importBlock, isListed, personHref } from "./match-ui"
import { ScoreRing } from "./score-ring"
import { Select } from "@/shared/ui/select"

// The list of screen 01 (the SANHA guide): filters on the left, the ranked table on the right, a bar for the
// people ticked. The pool is small (tens of people), so filtering, sorting and paging run here, on the page.
// Only those who reach `MATCH_MIN` are listed (the client, 22 Dec 2569); the rest are counted under the table and
// can be looked up there, never ticked. A post nobody reaches says so and leads to another way of recruiting.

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

export function MatchTable({ m, position, canStart }: { m: MatchDto; position: PositionDto; canStart: boolean }) {
  const [f, setF] = useState<Filters>(NONE)
  const [sort, setSort] = useState<Sort>("score")
  const [page, setPage] = useState(0)
  const [picked, setPicked] = useState<string[]>([])
  const [filters, setFilters] = useState(false) // on a phone the filters fold, so the people come first
  const results = useRef<HTMLDivElement>(null)
  const all = useMemo(() => m.candidates.filter(isListed), [m.candidates])
  const below = useMemo(() => m.candidates.filter((c) => !isListed(c)), [m.candidates])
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

  if (!all.length)
    return (
      <Card className="p-0!">
        <Nobody m={m} position={position} canStart={canStart} />
        <Below people={below} position={position.no} />
      </Card>
    )

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* ── filters ── */}
      <Card className="lg:sticky lg:top-24">
        <header className="flex items-center justify-between lg:mb-4">
          <h2 className="flex items-center gap-2 text-[16px]">
            <ListFilter className="text-primary size-4" aria-hidden />
            ตัวกรอง
          </h2>
          {chips.length ? (
            <button type="button" onClick={() => set(NONE)} className="text-primary hover:bg-selected ml-auto rounded-full px-2 py-0.5 text-[13px] font-semibold">
              ล้างทั้งหมด
            </button>
          ) : null}
          <button type="button" aria-expanded={filters} onClick={() => setFilters(!filters)} className="text-primary hover:bg-selected -mr-1 inline-flex items-center gap-1 rounded-control px-2 py-1 text-[13px] font-semibold lg:hidden">
            {filters ? "ซ่อนตัวกรอง" : "เปิดตัวกรอง"}
            <ChevronDown className={cn("size-4 transition-transform", filters && "rotate-180")} aria-hidden />
          </button>
        </header>
        <div className={cn("flex flex-col gap-5 text-[13px] max-lg:mt-4", !filters && "max-lg:hidden")}>
          <Field label="สายงาน">
            <Select value={f.line} onChange={(v) => set({ line: v })} options={[{ value: "", label: "ทุกสายงาน", count: all.length }, ...lines.map(([l, n]) => ({ value: l, label: l, count: n }))]} label="สายงาน" search="ค้นหาสายงาน" className={FIELD} />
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
            <Select value={f.dept} onChange={(v) => set({ dept: v })} options={[{ value: "", label: "ทุกหน่วยงานในสังกัด" }, ...depts.map((d) => ({ value: d.key, label: d.key === "ops" ? "สป.กค." : d.name, count: d.n }))]} label="หน่วยงานปัจจุบัน" search="ค้นหาหน่วยงาน" className={FIELD} />
          </Field>
          <Field label="ประสบการณ์ทำงานขั้นต่ำ">
            <Select value={String(f.minYears)} onChange={(v) => set({ minYears: Number(v) })} options={[{ value: "0", label: "ไม่กำหนด" }, ...[2, 5, 10].map((n) => ({ value: String(n), label: `${n} ปีขึ้นไป` }))]} label="ประสบการณ์ทำงานขั้นต่ำ" className={FIELD} />
          </Field>
          <button type="button" onClick={() => results.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className={buttonClass("primary", "md", "w-full")}>
            แสดงผล {shown.length} คน
          </button>
        </div>
      </Card>

      {/* ── results ── */}
      <div ref={results} className="flex min-w-0 scroll-mt-24 flex-col gap-3">
        <Card className="p-0!">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
            <p className="text-[15px]" aria-live="polite">
              <b className="font-semibold">ตรงกับตำแหน่ง {shown.length} คน</b>
              {shown.length !== all.length ? <span className="text-muted text-[13px]"> จากทั้งหมด {all.length} คน</span> : null}
            </p>
            <label className="text-muted flex items-center gap-2 text-[13px] whitespace-nowrap">
              เรียงตาม
              <span className="w-48">
                <Select value={sort} onChange={(v) => setSort(v as Sort)} options={[{ value: "score", label: "ความเหมาะสมสูงสุด" }, { value: "years", label: "ประสบการณ์มาก–น้อย" }, { value: "age", label: "อายุน้อย–มาก" }]} label="เรียงตาม" className={cn(FIELD, "h-8!")} />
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
            <div className="pill-sheet mx-3 mt-3 overflow-x-auto">
              <table className="pill-table pill-tight md:min-w-[700px] md:table-fixed">
                <thead>
                  <tr>
                    <th className="w-10" />
                    <th className="w-7">#</th>
                    <th>ข้าราชการ</th>
                    <th className="hidden w-[104px] md:table-cell">อายุ / ราชการ</th>
                    <th className="hidden w-[136px] md:table-cell">ทักษะที่ตรง</th>
                    <th className="hidden w-[92px] text-center! md:table-cell">ความเหมาะสม</th>
                    <th className="hidden w-[108px] md:table-cell" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => {
                    const on = picked.includes(c.key)
                    const full = !on && picked.length >= MAX_PICK
                    const matched = c.skills.filter((s) => s.held).map((s) => s.name)
                    return (
                      <tr key={c.key} data-lit={on || undefined}>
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
                              {/* a name, a post or a unit takes a second line rather than losing its end */}
                              <Link href={personHref(position.no, c.key)} className="hover:text-primary block font-semibold underline-offset-2 hover:underline" data-tip="เปิดข้อมูลรายบุคคล">
                                <PersonName name={c.name} />
                              </Link>
                              <span className="text-muted block text-xs">{c.fullTitle}</span>
                              <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                                {/* a chip marks only who comes from another department; the office's own are named by their unit */}
                                {c.inOrg ? null : <span className="bg-sand text-warn rounded-full px-1.5 py-px text-xs font-semibold">{deptShort(c.deptKey, c.deptName)}</span>}
                                <span className="text-muted">{c.inOrg ? c.unitName : c.deptName}</span>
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
                        <td className="hidden py-3 tabular-nums md:table-cell">
                          <span className="block">{[c.age !== null ? `${c.age} ปี` : "", c.gender].filter(Boolean).join(" · ") || "—"}</span>
                          <span className="text-muted block text-xs">ราชการ {c.years} ปี</span>
                        </td>
                        <td className="hidden py-3 md:table-cell">
                          {matched.length ? (
                            <span className="flex flex-wrap gap-1">
                              {matched.slice(0, 2).map((k) => (
                                <span key={k} className="bg-ok-bg text-ok rounded-tag px-1.5 py-0.5 text-xs font-semibold">{k}</span>
                              ))}
                              {matched.length > 2 ? <span className="text-muted text-xs" data-tip={matched.slice(2).join(", ")}>+{matched.length - 2}</span> : null}
                            </span>
                          ) : (
                            <span className="text-muted text-xs">ยังไม่มีทักษะที่ตำแหน่งต้องการ</span>
                          )}
                        </td>
                        <td className="hidden py-3 md:table-cell">
                          <span className="flex flex-col items-center" data-tip={`${TIER[c.tier].label} · ${c.moveLabel}`}>
                            <ScoreRing value={c.score} size={46} label="ความเหมาะสม" />
                          </span>
                        </td>
                        <td className="hidden py-3 text-right md:table-cell">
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
              <p className="font-semibold">ไม่มีใครตรงกับตัวกรองที่เลือก</p>
              <button type="button" onClick={() => set(NONE)} className="text-primary text-[13px] font-semibold">
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          )}
          {pages > 1 ? (
            <div className="text-muted flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[13px]">
              <span>{`แสดง ${at * PAGE + 1}–${Math.min(shown.length, (at + 1) * PAGE)} จาก ${shown.length} คน`}</span>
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
            </div>
          ) : null}
          <Below people={below} position={position.no} />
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
              <li className="text-muted text-xs">ป้าย: 80 ขึ้นไป เหมาะสมมาก · 65–79 เหมาะสม · 50–64 พอใช้ ต้องพัฒนา · ต่ำกว่า {MATCH_MIN} ยังไม่แนะนำ จึงไม่อยู่ในรายชื่อที่เลือกได้</li>
            </ul>
          </Fold>
        </div>

        {/* ── the people ticked (SANHA 01 ⑧) ── */}
        {picked.length ? (
          <Dock title={`เลือกแล้ว ${picked.length} คน`} note={(one && importBlock(m, one)) || (one ? `เลือกเพิ่มเพื่อเปรียบเทียบได้สูงสุด ${MAX_PICK} คน` : `ตำแหน่งนี้มี 1 อัตรา เลือกให้เหลือ 1 คนจึงกดยืนยันตำแหน่งได้`)}>
            <button type="button" onClick={() => setPicked([])} className={buttonClass("inverse-quiet")}>
              ล้างที่เลือก
            </button>
            <Link href={compareHref(position.no, picked, picked[0])} className={buttonClass("inverse", "md")}>
              <Scale className="size-4" aria-hidden />
              เปรียบเทียบผู้สมัคร
            </Link>
            <ImportButton position={position} c={one} block={one ? importBlock(m, one) : "เลือก 1 คนเพื่อยืนยันตำแหน่ง"} variant="inverse" />
          </Dock>
        ) : null}
      </div>
    </div>
  )
}

/** Nobody reaches the lowest score: how near the best one is, and the way on (what holds the post up is said above). */
function Nobody({ m, position, canStart }: { m: MatchDto; position: PositionDto; canStart: boolean }) {
  const best = m.candidates[0]?.score
  return (
    <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
      <SearchX className="text-faint size-9" aria-hidden />
      <p className="text-[16px] font-semibold">ยังไม่มีใครตรงกับตำแหน่งนี้ถึง {MATCH_MIN}%</p>
      <p className="text-ink-2 max-w-lg text-[14px]">
        {best !== undefined ? `คนที่ตรงที่สุดได้ ${best}% ` : ""}
        {m.blocked ? "" : "ใช้วิธีสรรหาอื่นแทน เช่น เลือกจากบัญชีผู้สอบแข่งขันได้ หรือเปิดสอบแข่งขัน"}
      </p>
      {position.caseNo ? (
        <LinkButton href={`/recruitment/${position.caseNo}`} className="mt-2">
          ไปที่{holdLabel(position.caseNo)}
          <ChevronRight className="size-4" aria-hidden />
        </LinkButton>
      ) : m.blocked ? null : canStart ? (
        <LinkButton href={`/recruitment/cases/new?position=${encodeURIComponent(position.no)}`} className="mt-2">
          เริ่มสรรหาตำแหน่งนี้
          <ChevronRight className="size-4" aria-hidden />
        </LinkButton>
      ) : (
        <p className="text-muted text-[13px]">กอง / สำนัก หรือ สบค. เป็นผู้เริ่มสรรหา</p>
      )}
    </div>
  )
}

/** Everyone under the lowest score: how many they are and, on request, who. Looked at only, so no box to tick. */
function Below({ people, position }: { people: MatchCandidateDto[]; position: string }) {
  const [open, setOpen] = useState(false)
  if (!people.length) return null
  return (
    <div className="border-line mt-3 border-t px-5 py-3 text-[13px]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="text-ink-2">
          ซ่อนไว้ {people.length} คนที่ตรงไม่ถึง {MATCH_MIN}%
        </span>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="text-primary hover:bg-selected -mr-2 rounded-control px-2 py-1 font-semibold">
          {open ? "ซ่อนรายชื่อ" : "ดูรายชื่อ"}
        </button>
      </div>
      {open ? (
        <ul className="mt-2 grid max-h-96 gap-x-8 overflow-y-auto sm:grid-cols-2">
          {people.map((c) => (
            <li key={c.key} className="border-line flex items-center gap-3 border-b py-2">
              <Avatar name={c.name} src={c.avatarUrl} className="size-8 text-xs" />
              <span className="min-w-0 flex-1">
                <Link href={personHref(position, c.key)} className="hover:text-primary block font-medium underline-offset-2 hover:underline">
                  <PersonName name={c.name} />
                </Link>
                <span className="text-muted block truncate text-xs">
                  {c.fullTitle} · {c.inOrg ? c.unitName : c.deptName}
                </span>
              </span>
              <span className="text-muted pr-1 tabular-nums">{c.score}%</span>
            </li>
          ))}
        </ul>
      ) : null}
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

const FIELD = "border-line-strong bg-surface text-ink focus-visible:border-accent h-10 rounded-control border px-3 text-[13px] outline-none"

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
      <p className="text-muted mt-1 flex justify-between text-xs">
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
