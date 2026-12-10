"use client"

// The same structure as the chart, as a list to read down: every unit on a row under the unit it belongs to, with
// its establishment by kind of staff. For the reader who wants figures, or finds a canvas hard to move about in.

import type { UnitDto } from "@mofhr/contracts"
import { ChevronRight, Lock, Search, SearchX, X } from "lucide-react"
import { useMemo, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Pill } from "@/shared/ui/pill"
import type { OrgIndex } from "./org-model"
import { VACANCY_STATES, VACANCY_TONE } from "./vacancy"

type Sort = "chart" | "vacant"
type Row = { unit: UnitDto; depth: number; kids: number; open: boolean }

const NUM = "px-3 py-2.5 text-right tabular-nums"

export function OrgTable({ index, selectedId, vacantOnly, onOpenUnit }: { index: OrgIndex; selectedId: string | null; vacantOnly: boolean; onOpenUnit: (id: string) => void }) {
  // The office and the units right under it start open; the path to the selected unit too.
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set([index.root.id, ...index.path(selectedId ?? index.root.id).map((u) => u.id)]))
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<Sort>("chart")
  const q = query.trim().toLowerCase()

  const rows = useMemo(() => {
    // A search shows every unit whose name matches, with the units above it, all open.
    const keep = q ? new Set(index.units.filter((u) => u.name.toLowerCase().includes(q)).flatMap((u) => index.path(u.id).map((x) => x.id))) : null
    const out: Row[] = []
    const walk = (unit: UnitDto, depth: number) => {
      if (keep && !keep.has(unit.id)) return
      if (vacantOnly && unit.vacant === 0) return
      let kids = index.children(unit.id).filter((k) => (!keep || keep.has(k.id)) && (!vacantOnly || k.vacant > 0))
      if (sort === "vacant") kids = [...kids].sort((a, b) => b.vacant - a.vacant)
      const open = keep ? true : openIds.has(unit.id)
      out.push({ unit, depth, kids: kids.length, open })
      if (open) for (const kid of kids) walk(kid, depth + 1)
    }
    walk(index.root, 0)
    return out
  }, [index, openIds, q, sort, vacantOnly])

  const toggle = (id: string) =>
    setOpenIds((cur) => {
      const next = new Set(cur)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="border-line-strong bg-surface focus-within:border-accent focus-within:ring-selected flex h-11 min-w-[240px] flex-1 items-center gap-2.5 rounded-full border px-4 transition-shadow focus-within:ring-4 sm:max-w-md">
          <Search className="text-muted size-[18px] shrink-0" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="พิมพ์ชื่อหน่วยงาน เช่น บริหารกลาง" aria-label="ค้นหาหน่วยงาน" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label="ล้างคำค้น" className="text-muted hover:text-ink -mr-1.5 grid size-7 place-items-center rounded-full">
              <X className="size-4" aria-hidden />
            </button>
          ) : null}
        </label>
        <div role="group" aria-label="เรียงลำดับ" className="bg-surface-muted flex rounded-full p-1 text-[13.5px] font-semibold">
          {(
            [
              ["chart", "เรียงตามแผนภูมิ", "ลำดับเดียวกับแผนภูมิโครงสร้างของ สป.กค."],
              ["vacant", "ว่างมากก่อน", "หน่วยงานที่มีตำแหน่งว่างมากที่สุดขึ้นก่อน ในแต่ละระดับ"],
            ] as const
          ).map(([key, label, tip]) => (
            <button key={key} type="button" aria-pressed={sort === key} data-tip={tip} onClick={() => setSort(key)} className={cn("h-9 rounded-full px-4 transition-colors", sort === key ? "bg-surface text-primary shadow-soft" : "text-muted hover:text-ink")}>
              {label}
            </button>
          ))}
        </div>
        <div className="text-[13px] font-semibold">
          <button type="button" onClick={() => setOpenIds(new Set(index.units.map((u) => u.id)))} className="text-primary hover:bg-selected rounded-full px-3 py-1.5 transition-colors">
            เปิดทั้งหมด
          </button>
          <button type="button" onClick={() => setOpenIds(new Set([index.root.id]))} className="text-primary hover:bg-selected rounded-full px-3 py-1.5 transition-colors">
            ปิดทั้งหมด
          </button>
        </div>
      </div>

      {rows.length ? (
        <div className="border-line max-h-[min(640px,72vh)] overflow-auto rounded-card border">
          <table className="w-full min-w-[820px] border-separate border-spacing-0 text-[14px]">
            <thead className="text-muted text-xs">
              <tr className="[&>th]:bg-surface-muted [&>th]:border-line [&>th]:sticky [&>th]:top-0 [&>th]:z-10 [&>th]:border-b [&>th]:font-semibold">
                <th className="px-3 py-2.5 text-left">หน่วยงาน</th>
                <th className="px-3 py-2.5 text-right" data-tip="จำนวนตำแหน่งข้าราชการตามกรอบ รวมหน่วยงานใต้สังกัด">
                  กรอบ ขรก.
                </th>
                <th className="px-3 py-2.5 text-right" data-tip="ตำแหน่งข้าราชการที่มีผู้ครองอยู่">
                  ครอง
                </th>
                <th className="px-3 py-2.5 text-left" data-tip="ตำแหน่งข้าราชการที่ว่าง แยกสีตามสถานะ">
                  ว่าง ตามสถานะ
                </th>
                <th className="border-line border-l px-3 py-2.5 text-right" data-tip="พนักงานราชการ จำนวนตามแผนภูมิ">
                  พรก.
                </th>
                <th className="px-3 py-2.5 text-right" data-tip="ลูกจ้างประจำ จำนวนตามแผนภูมิ">
                  ลจป.
                </th>
                <th className="px-3 py-2.5 text-right" data-tip="ลูกจ้างชั่วคราว จำนวนตามแผนภูมิ">
                  ลจช.
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ unit: u, depth, kids, open }) => {
                const current = u.id === selectedId
                return (
                  <tr key={u.id} className={cn("[&>td]:border-line group transition-colors [&>td]:border-b", current ? "bg-selected" : "hover:bg-surface-muted/60")}>
                    <td className="py-1 pr-3" style={{ paddingLeft: 8 + depth * 22 }}>
                      <span className="flex min-h-10 items-center gap-1">
                        {kids ? (
                          <button type="button" aria-expanded={open} aria-label={open ? `ปิดหน่วยงานใต้ ${u.name}` : `เปิดหน่วยงานใต้ ${u.name}`} data-tip={open ? "ปิดหน่วยงานย่อย" : `เปิดหน่วยงานย่อย ${kids} หน่วยงาน`} onClick={() => toggle(u.id)} className="text-ink-2 hover:bg-selected hover:text-primary grid size-8 shrink-0 place-items-center rounded-full transition-colors">
                            <ChevronRight className={cn("size-[18px] transition-transform duration-200", open && "rotate-90")} aria-hidden />
                          </button>
                        ) : (
                          <span aria-hidden className="size-8 shrink-0" />
                        )}
                        <button type="button" aria-pressed={current} onClick={() => onOpenUnit(u.id)} data-tip="คลิกเพื่อดูตำแหน่งของหน่วยงานนี้" className={cn("hover:text-primary min-w-0 rounded px-1 py-1 text-left transition-colors", depth <= 1 ? "font-semibold" : "font-medium", current && "text-primary")}>
                          {u.name}
                          {u.headName ? <span className="text-muted block text-xs font-normal">{u.headName}</span> : null}
                        </button>
                      </span>
                    </td>
                    <td className={NUM}>{u.total}</td>
                    <td className={NUM}>{u.filled}</td>
                    <td className="px-3 py-2.5">
                      {u.vacant ? (
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="w-5 font-semibold tabular-nums">{u.vacant}</span>
                          {VACANCY_STATES.filter((k) => u[k] > 0).map((k) => (
                            <span key={k} className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-semibold tabular-nums", VACANCY_TONE[k].chip)} data-tip={`${VACANCY_TONE[k].label} ${u[k]} ตำแหน่ง\n${VACANCY_TONE[k].hint}`}>
                              {k === "blocked" ? <Lock className="size-3" aria-hidden /> : <span className={cn("size-1.5 rounded-full", VACANCY_TONE[k].dot)} aria-hidden />}
                              {u[k]}
                            </span>
                          ))}
                        </span>
                      ) : (
                        <Pill tone="ok">ครบ</Pill>
                      )}
                    </td>
                    <td className={cn(NUM, "border-l")}>{u.staff?.emp ?? <span className="text-faint">—</span>}</td>
                    <td className={NUM}>{u.staff?.perm ?? <span className="text-faint">—</span>}</td>
                    <td className={NUM}>{u.staff?.temp ?? <span className="text-faint">—</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="border-line flex flex-col items-center gap-2 rounded-card border py-10 text-center">
          <SearchX className="text-faint size-9" aria-hidden />
          <p className="font-semibold">ไม่พบหน่วยงานที่ตรงกับ “{query.trim()}”{vacantOnly ? " ที่มีตำแหน่งว่าง" : ""}</p>
          <p className="text-muted text-[13px]">ลองพิมพ์คำที่สั้นลง{vacantOnly ? " หรือปิดตัวกรองตำแหน่งว่าง" : ""}</p>
        </div>
      )}
      <p className="text-muted text-xs">ตัวเลขข้าราชการรวมหน่วยงานใต้สังกัด · พรก. ลจป. ลจช. แสดงเฉพาะหน่วยงานที่แผนภูมิระบุจำนวนไว้</p>
    </div>
  )
}
