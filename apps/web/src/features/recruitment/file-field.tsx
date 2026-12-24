"use client"

import { FileCheck2, Paperclip, Upload } from "lucide-react"
import { useRef, useState } from "react"
import { MockTag } from "@/shared/ui/pill"

/**
 * Attaching a paper to a step: choose a file from the machine and see what was chosen. [mock] Only the file's name
 * travels with the form; the prototype stores no file. Until a file is chosen the demo's own sample name stands in,
 * so a walk-through does not need a real file. With an empty `sample` the paper is one the person may leave out;
 * `excel` takes a sheet instead of a paper.
 */
export function FileField({ name, sample, disabled = false, excel = false }: { name: string; sample: string; disabled?: boolean; excel?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [picked, setPicked] = useState<{ name: string; size: number } | null>(null)
  const shown = picked?.name ?? sample
  const takes = excel ? "ไฟล์ Excel หรือ CSV" : "PDF หรือภาพสแกน"
  return (
    <span className="border-line-strong bg-surface-muted/60 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1.5 rounded-control border border-dashed px-3 py-1.5 text-sm">
      {picked ? <FileCheck2 className="text-ok size-4 shrink-0" aria-hidden /> : <Paperclip className="text-muted size-4 shrink-0" aria-hidden />}
      <span className="min-w-0 flex-1">
        <span className={shown ? "block font-medium wrap-anywhere" : "text-muted block"}>{shown || "ยังไม่ได้แนบ"}</span>
        <span className="text-muted block text-xs">{!shown ? takes : picked ? `เลือกแล้ว · ${Math.max(1, Math.round(picked.size / 1024)).toLocaleString("en-US")} KB` : `ชื่อไฟล์ตัวอย่าง เลือกไฟล์จากเครื่องแทนได้ (${takes})`}</span>
      </span>
      {/* the picker itself carries no name: nothing is uploaded */}
      <input
        ref={input}
        type="file"
        accept={excel ? ".xlsx,.xls,.csv" : ".pdf,image/*"}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        disabled={disabled}
        onChange={(e) => {
          const f = e.target.files?.[0]
          setPicked(f ? { name: f.name, size: f.size } : null)
        }}
      />
      <input type="hidden" name={name} value={shown} />
      <button
        type="button"
        disabled={disabled}
        onClick={() => input.current?.click()}
        className="border-line-strong bg-surface hover:bg-selected inline-flex h-8 items-center gap-1.5 rounded-control border px-3 text-[13px] font-semibold transition-colors disabled:opacity-50"
      >
        <Upload className="size-3.5" aria-hidden />
        {picked ? "เปลี่ยนไฟล์" : "เลือกไฟล์"}
      </button>
      <MockTag tip="ต้นแบบไม่ได้เก็บไฟล์ ระบบบันทึกเฉพาะชื่อไฟล์ที่แนบ ไว้กับประวัติของงาน">บันทึกเฉพาะชื่อไฟล์</MockTag>
    </span>
  )
}
