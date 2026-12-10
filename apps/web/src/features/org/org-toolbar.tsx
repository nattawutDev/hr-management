"use client"

// Ported from the MFA POC apps/web/src/features/connect/components/org-canvas.tsx (read-only source), adapted to HR's org data.
// The line above the chart: where the selected unit stands (each step takes the camera there), and the chart's tools.

import type { UnitDto } from "@mofhr/contracts"
import { ChevronRight, ChevronsDownUp, ChevronsUpDown, Crosshair, Home, Info, Maximize2, Minus, Network, Plus } from "lucide-react"
import { useState } from "react"
import { cn } from "@/shared/lib/cn"
import { LEVEL_ACCENTS } from "./org-cards"
import { VACANCY_TONE } from "./vacancy"
import type { Orientation } from "./org-layout"

const TOOL = "hover:bg-surface-muted text-ink-2 focus-visible:ring-primary inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-control px-2 text-[13px] font-semibold focus-visible:ring-2 focus-visible:outline-none"
const Sep = () => <span aria-hidden className="bg-line mx-1 h-5 w-px" />

export function OrgBreadcrumb({ path, onGoTo }: { path: UnitDto[]; onGoTo: (id: string) => void }) {
  return (
    <nav aria-label="ตำแหน่งในผัง" className="min-w-0 flex-1 basis-64">
      <ol className="flex min-w-0 items-center gap-x-1 text-xs leading-normal">
        {path.map((step, at) => {
          const last = at === path.length - 1
          return (
            <li key={step.id} className={cn("flex items-center gap-1", last ? "min-w-0 shrink" : "max-w-48 min-w-12 shrink-[3]")}>
              {at > 0 ? <ChevronRight className="text-faint size-3.5 shrink-0" aria-hidden /> : null}
              <button
                type="button"
                aria-current={last ? "location" : undefined}
                onClick={() => onGoTo(step.id)}
                className={cn("flex min-w-0 items-center gap-1 rounded px-1 py-0.5 text-left", last ? "text-ink font-semibold" : "text-muted hover:text-ink")}
              >
                {at === 0 ? <Home className="size-3.5 shrink-0" aria-hidden /> : null}
                <span className="truncate">{step.name}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function OrgToolbar(props: {
  orientation: Orientation
  onOrient: (next: Orientation) => void
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onFit: () => void
  onCentre: () => void
  onExpandAll: () => void
  onCollapseAll: () => void
}) {
  const [help, setHelp] = useState(false)
  return (
    <div className="relative ms-auto max-w-full">
      <div role="toolbar" aria-label="เครื่องมือผัง" className="bg-surface border-line flex max-w-full flex-wrap items-center justify-end gap-0.5 rounded-control border p-1">
        <div role="group" aria-label="ทิศทางผัง" className="bg-surface-muted flex items-center rounded-control p-0.5">
          {(["v", "h"] as const).map((value) => {
            const label = value === "h" ? "ซ้ายไปขวา" : "บนลงล่าง"
            const on = props.orientation === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={on}
                aria-label={label}
                data-tip={label}
                onClick={() => props.onOrient(value)}
                className={cn(TOOL, "h-7", on ? "bg-surface text-ink shadow-sm" : "text-muted")}
              >
                <Network className={cn("size-4", value === "h" && "-rotate-90")} aria-hidden />
                <span className="max-sm:sr-only">{label}</span>
              </button>
            )
          })}
        </div>
        <Sep />
        <button type="button" className={TOOL} aria-label="ย่อ" data-tip="ย่อผัง" onClick={props.onZoomOut}>
          <Minus className="size-4" aria-hidden />
        </button>
        <span className="w-11 text-center text-xs tabular-nums" aria-live="polite">
          {Math.round(props.zoom * 100)}%
        </span>
        <button type="button" className={TOOL} aria-label="ขยาย" data-tip="ขยายผัง" onClick={props.onZoomIn}>
          <Plus className="size-4" aria-hidden />
        </button>
        <Sep />
        <button type="button" className={TOOL} aria-label="พอดีจอ" data-tip="ย่อให้เห็นทั้งผังในจอเดียว" onClick={props.onFit}>
          <Maximize2 className="size-4" aria-hidden />
        </button>
        <button type="button" className={TOOL} aria-label="ไปที่หน่วยงานที่เลือก" data-tip="เลื่อนผังไปที่หน่วยงานที่เลือก" onClick={props.onCentre}>
          <Crosshair className="size-4" aria-hidden />
        </button>
        <button type="button" className={TOOL} aria-label="วิธีใช้และคำอธิบายสัญลักษณ์" data-tip="วิธีใช้ผัง และความหมายของสีและสัญลักษณ์" aria-expanded={help} onClick={() => setHelp((v) => !v)}>
          <Info className="size-4" aria-hidden />
        </button>
        <Sep />
        <button type="button" className={TOOL} aria-label="เปิดทั้งหมด" data-tip="กางทุกหน่วยงานย่อย" onClick={props.onExpandAll}>
          <ChevronsUpDown className="size-4" aria-hidden />
          <span className="hidden 2xl:inline">เปิดทั้งหมด</span>
        </button>
        <button type="button" className={TOOL} aria-label="ปิดทั้งหมด" data-tip="พับเหลือระดับบนสุด" onClick={props.onCollapseAll}>
          <ChevronsDownUp className="size-4" aria-hidden />
          <span className="hidden 2xl:inline">ปิดทั้งหมด</span>
        </button>
      </div>
      {help ? (
        <div role="region" aria-label="วิธีใช้ผัง" className="bg-surface border-line rounded-card absolute top-full right-0 z-20 mt-2 flex w-80 flex-col gap-3 border p-4 text-[13px] shadow-md">
          <div className="flex flex-col gap-1">
            <p>ลากเพื่อเลื่อน · เลื่อนล้อเมาส์เพื่อเลื่อนผัง · กด Ctrl / ⌘ ค้างพร้อมเลื่อนล้อ หรือใช้สองนิ้วเพื่อย่อ/ขยาย · คลิกหน่วยงานเพื่อเลือก</p>
            <p className="text-muted text-xs">แป้นพิมพ์ (โฟกัสที่ผัง): ลูกศร เลื่อน · + / − ย่อขยาย · 0 พอดีจอ · Esc ล้างการเลือก</p>
          </div>
          <ul className="flex flex-col gap-2 text-xs">
            <li className="flex items-center gap-2.5">
              <span aria-hidden className="border-primary ring-primary size-4 shrink-0 rounded border ring-1" />
              หน่วยงานที่เลือก
            </li>
            <li className="flex items-center gap-2.5">
              <span aria-hidden className="bg-primary h-1 w-4 shrink-0 rounded-full" />
              สายบังคับบัญชา จากหน่วยงานสูงสุดถึงหน่วยงานที่เลือก
            </li>
            <li className="flex items-center gap-2.5">
              <span className="bg-primary text-primary-fg flex h-5 shrink-0 items-center rounded-full px-1.5 text-[11px] font-semibold">+2</span>
              กดเพื่อเปิดหน่วยงานย่อย (เลขคือจำนวน)
            </li>
            <li className="flex items-center gap-2.5">
              <span aria-hidden className="flex shrink-0 gap-0.5">
                {LEVEL_ACCENTS.map((accent) => (
                  <span key={accent} className={cn("h-1 w-2 rounded-full", accent)} />
                ))}
              </span>
              แถบสีบนการ์ด แทนระดับของหน่วยงาน
            </li>
            <li className="border-line mt-1 flex flex-col gap-1.5 border-t pt-2">
              <span className="font-semibold">สถานะของตำแหน่งว่าง (ตัวเลขบนการ์ด)</span>
              {(["ready", "recruiting", "blocked"] as const).map((k) => (
                <span key={k} className="flex items-start gap-2">
                  <span aria-hidden className={cn("mt-1 size-2 shrink-0 rounded-full", VACANCY_TONE[k].dot)} />
                  <span>
                    <b className="font-semibold">{VACANCY_TONE[k].label}</b> · {VACANCY_TONE[k].hint}
                  </span>
                </span>
              ))}
            </li>
          </ul>
        </div>
      ) : null}
    </div>
  )
}
