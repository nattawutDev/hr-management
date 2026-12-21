"use client"

import { ArrowDown, ArrowUp, ChevronDown, ChevronsUpDown, Search, X } from "lucide-react"
import { type ReactNode, useMemo, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Pager, usePaged } from "@/shared/ui/pager"
import { SplitBar, type SplitTone } from "@/shared/ui/split-bar"

export type PillColumn = { key: string; label: string; sort?: boolean; className?: string }
/**
 * One row: its cells (drawn on the server and handed over), the values it is filtered by (`facets`) and sorted by
 * (`sort`, by column key), the words a search looks in, and whether it waits for the person looking (`lit`).
 */
export type PillRow = { id: string; cells: ReactNode[]; facets?: Record<string, string>; sort?: Record<string, string | number>; text?: string; lit?: boolean; link?: boolean }
/** A filter over one facet; its choices are the values the rows have, in the order given, else of first appearance. */
export type PillFilter = { key: string; label: string; order?: string[] }
/** The split bar above the list, over one facet: a pill picked narrows the list to it, as its filter does. */
export type PillSplit = { key: string; label: string; unit?: string; order?: string[]; tones?: Record<string, SplitTone> }

const valuesOf = (rows: PillRow[], key: string, order?: string[]) => {
  const seen = [...new Set(rows.map((r) => r.facets?.[key]).filter((v): v is string => !!v))]
  return order ? [...order.filter((v) => seen.includes(v)), ...seen.filter((v) => !order.includes(v))] : seen
}

/**
 * A list page's table after the UX/UI team's reference of 22 Dec 2026: a split bar, a row of pill filters and a
 * search, and rows that light up as pills. It filters, searches and sorts in the browser, so nothing waits on the
 * API ~200 ms away. Every control does what it says; the reference's checkboxes and export are left out.
 */
export function PillTable({ label, columns, rows, filters = [], split, search, empty = "ไม่มีรายการ", minWidth = 760, aside, pageSize, unit = "รายการ", initial }: { label: string; columns: PillColumn[]; rows: PillRow[]; filters?: PillFilter[]; split?: PillSplit; search?: string; empty?: string; minWidth?: number; aside?: ReactNode; pageSize?: number; unit?: string; initial?: Record<string, string> }) {
  // `initial`: the filters a link asked for (a page reads them from its address and hands them over); one that no row
  // matches is dropped, so a link to "waiting for you" with nothing waiting shows the whole list, not an empty one
  const [picked, setPicked] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(initial ?? {}).filter(([k, v]) => rows.some((r) => r.facets?.[k] === v))))
  const [q, setQ] = useState("")
  const [by, setBy] = useState<{ key: string; up: boolean } | null>(null)
  const choices = useMemo(() => Object.fromEntries(filters.map((f) => [f.key, valuesOf(rows, f.key, f.order)])), [rows, filters])

  const shown = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const out = rows.filter((r) => Object.entries(picked).every(([k, v]) => !v || r.facets?.[k] === v) && words.every((w) => (r.text ?? "").toLowerCase().includes(w)))
    if (!by) return out
    const val = (r: PillRow) => r.sort?.[by.key] ?? ""
    return [...out].sort((a, b) => {
      const x = val(a)
      const y = val(b)
      const d = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "th")
      return by.up ? d : -d
    })
  }, [rows, picked, q, by])

  const paged = usePaged(shown, pageSize ?? Math.max(1, shown.length))
  const pick = (key: string, value: string) => (setPicked((p) => ({ ...p, [key]: p[key] === value ? "" : value })), paged.setPage(1))
  const busy = q.trim() !== "" || Object.values(picked).some(Boolean)
  const splitParts = split ? valuesOf(rows, split.key, split.order).map((v) => ({ key: v, label: v, value: rows.filter((r) => r.facets?.[split.key] === v).length, tone: split.tones?.[v] })) : []

  return (
    <section aria-label={label} className="flex flex-col gap-4">
      {split && splitParts.length > 1 ? <SplitBar parts={splitParts} label={split.label} unit={split.unit} active={picked[split.key] || null} onPick={(k) => pick(split.key, k)} /> : null}
      <div className="pill-panel">
        <div className="flex flex-wrap items-center gap-2 px-2 pt-1.5 pb-2.5">
          {filters.map((f) =>
            choices[f.key]!.length > 1 ? (
              <label key={f.key} className="relative min-w-[140px] flex-1 sm:max-w-[240px] sm:flex-none">
                <span className="sr-only">{f.label}</span>
                <select value={picked[f.key] ?? ""} onChange={(e) => (setPicked((p) => ({ ...p, [f.key]: e.target.value })), paged.setPage(1))} className={cn("pill-control w-full cursor-pointer appearance-none truncate pr-8 pl-3.5", picked[f.key] && "border-primary bg-selected text-primary font-semibold")}>
                  <option value="">{f.label}</option>
                  {choices[f.key]!.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                <ChevronDown className="text-muted pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2" aria-hidden />
              </label>
            ) : null,
          )}
          {search ? (
            <label className="relative min-w-[220px] flex-[2]">
              <span className="sr-only">{search}</span>
              <Search className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden />
              <input type="search" value={q} onChange={(e) => (setQ(e.target.value), paged.setPage(1))} placeholder={search} className="pill-control w-full pr-4 pl-10" />
            </label>
          ) : (
            <span className="flex-1" />
          )}
          <span className="text-muted ml-auto flex items-center gap-2 pl-1 text-[12.5px] tabular-nums" aria-live="polite">
            {busy ? `${shown.length} จาก ${rows.length} ${unit}` : `${rows.length} ${unit}`}
            {busy ? (
              <button type="button" onClick={() => (setPicked({}), setQ(""))} className="pill-control text-primary inline-flex cursor-pointer items-center gap-1 px-3 font-semibold">
                <X className="size-3.5" aria-hidden />
                ล้างตัวกรอง
              </button>
            ) : null}
            {aside}
          </span>
        </div>
        <div className="pill-sheet overflow-x-auto">
          <table className="pill-table pill-stack" style={{ minWidth }}>
            <thead>
              <tr>
                {columns.map((c) => {
                  const on = by?.key === c.key
                  return (
                    <th key={c.key} className={c.className} aria-sort={on ? (by!.up ? "ascending" : "descending") : undefined}>
                      {c.sort ? (
                        <button type="button" onClick={() => setBy(on ? (by!.up ? { key: c.key, up: false } : null) : { key: c.key, up: true })} className={cn("hover:text-ink inline-flex cursor-pointer items-center gap-1 font-[inherit]", on && "text-primary font-semibold")}>
                          {on ? by!.up ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden /> : <ChevronsUpDown className="size-3.5 opacity-60" aria-hidden />}
                          {c.label}
                        </button>
                      ) : (
                        c.label
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {shown.length ? (
                paged.shown.map((r) => (
                  <tr key={r.id} data-lit={r.lit || undefined} className={cn(r.link && "row-link group")}>
                    {r.cells.map((cell, i) => (
                      <td key={columns[i]?.key ?? i} className={columns[i]?.className} data-label={columns[i]?.label ?? ""}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="text-muted py-10! text-center">
                    {busy ? "ไม่พบรายการตามตัวกรองนี้" : empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {pageSize ? (
          <div className="px-3 pb-1.5">
            <Pager {...paged} total={shown.length} unit={unit} />
          </div>
        ) : null}
      </div>
    </section>
  )
}
