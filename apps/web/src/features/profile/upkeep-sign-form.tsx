"use client"

import type { UpkeepFieldDto } from "@mofhr/contracts"
import { PenLine, X } from "lucide-react"
import { useActionState, useId, useRef } from "react"
import type { ActionResult } from "@/shared/ui/action-form"
import { buttonClass } from "@/shared/ui/button"
import { SubmitButton } from "@/shared/ui/submit-button"
import { UpkeepFields } from "./upkeep-fields"

/**
 * A step that ends in an electronic signature and asks for values first (M1B box 11: the committee's meeting, then
 * the controller's signature on the list). The values are checked before the dialog opens; the dialog says what the
 * signature certifies, and only its own button gives it.
 */
export function UpkeepSignForm({ action, fields, today, label, text }: { action: (form: FormData) => Promise<ActionResult>; fields: UpkeepFieldDto[]; today: string; label: string; text: string }) {
  const form = useRef<HTMLFormElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [state, run] = useActionState<ActionResult, FormData>(async (_prev, data) => {
    const result = await action(data)
    dialog.current?.close()
    return result
  }, null)
  return (
    <form ref={form} action={run} className="border-line flex flex-col gap-4 border-t pt-4">
      <UpkeepFields fields={fields} today={today} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => form.current?.reportValidity() && dialog.current?.showModal()} className={buttonClass("primary")}>
          <PenLine className="size-4" aria-hidden />
          {label}
        </button>
      </div>
      {state && "error" in state ? (
        <p role="alert" className="bg-danger-bg text-danger rounded-control px-3 py-2 text-[13px] font-medium">
          {state.error}
        </p>
      ) : null}
      <dialog
        ref={dialog}
        aria-labelledby={id}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="bg-surface border-line shadow-float text-ink m-auto w-[min(500px,calc(100vw-32px))] rounded-card border p-0 text-left backdrop:bg-[var(--scrim)] backdrop:backdrop-blur-sm"
      >
        <div className="flex flex-col gap-4 p-6">
          <header className="flex items-start justify-between gap-3">
            <h2 id={id} className="text-[18px]">
              ยืนยันการลงลายมือชื่ออิเล็กทรอนิกส์
            </h2>
            <button type="button" onClick={() => dialog.current?.close()} className="text-muted hover:bg-surface-muted -mt-1 -mr-2 grid size-8 shrink-0 place-items-center rounded-full" aria-label="ปิด">
              <X className="size-4" aria-hidden />
            </button>
          </header>
          <div className="text-ink-2 flex flex-col gap-3 text-[13.5px] leading-relaxed">
            <p>{text}</p>
            <p className="text-muted text-xs">ต้นแบบบันทึกชื่อผู้ลงนามและเวลาไว้กับบัญชี ในระบบจริงการลงลายมือชื่ออิเล็กทรอนิกส์ทำผ่านระบบ SEIS ของสำนักงาน ก.พ.</p>
          </div>
          <footer className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className={buttonClass("outline")}>
              ยกเลิก
            </button>
            <SubmitButton pendingLabel="กำลังลงลายมือชื่อ…">ยืนยันลงลายมือชื่อ</SubmitButton>
          </footer>
        </div>
      </dialog>
    </form>
  )
}
