"use client"

import { X } from "lucide-react"
import { type ReactNode, useId, useRef } from "react"
import { type Size, type Variant, buttonClass } from "./button"
import { SubmitButton } from "./submit-button"

/**
 * A button for something that cannot be undone or that others will see: it opens a dialog that says what will
 * happen, and only the dialog's own button carries it out. `blocked` disables the button and says why on hover.
 */
export function ConfirmButton({ action, label, title, children, confirm, pending = "กำลังบันทึก…", variant = "primary", size = "md", danger, blocked, tip, className }: {
  action: () => Promise<void>
  label: ReactNode
  title: string
  children: ReactNode
  confirm: string
  pending?: string
  variant?: Variant
  size?: Size
  danger?: boolean
  blocked?: string | null
  tip?: string
  className?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  const button = (
    <button type="button" disabled={Boolean(blocked)} data-tip={blocked ? undefined : tip} onClick={() => dialog.current?.showModal()} className={buttonClass(variant, size, className)}>
      {label}
    </button>
  )
  return (
    <>
      {/* A disabled button gets no pointer events, so the reason sits on a wrapper the tooltip can find. */}
      {blocked ? (
        <span data-tip={blocked} className="inline-flex cursor-not-allowed" tabIndex={0}>
          {button}
        </span>
      ) : (
        button
      )}
      {blocked ? null : (
        <dialog
          ref={dialog}
          aria-labelledby={id}
          onClick={(e) => e.target === dialog.current && dialog.current?.close()}
          className="bg-surface border-line shadow-float text-ink m-auto w-[min(500px,calc(100vw-32px))] rounded-card border p-0 text-left backdrop:bg-[var(--scrim)] backdrop:backdrop-blur-sm"
        >
          {/* Close when the action is done: the same button may stay on screen for the next step. */}
          <form
            action={async () => {
              await action()
              dialog.current?.close()
            }}
            className="flex flex-col gap-4 p-6"
          >
            <header className="flex items-start justify-between gap-3">
              <h2 id={id} className="text-[18px]">
                {title}
              </h2>
              <button type="button" onClick={() => dialog.current?.close()} className="text-muted hover:bg-surface-muted -mt-1 -mr-2 grid size-8 shrink-0 place-items-center rounded-full" aria-label="ปิด">
                <X className="size-4" aria-hidden />
              </button>
            </header>
            <div className="text-ink-2 flex flex-col gap-3 text-[13.5px] leading-relaxed whitespace-normal">{children}</div>
            <footer className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => dialog.current?.close()} className={buttonClass("outline")}>
                ยกเลิก
              </button>
              <SubmitButton variant={danger ? "danger" : "primary"} pendingLabel={pending}>
                {confirm}
              </SubmitButton>
            </footer>
          </form>
        </dialog>
      )}
    </>
  )
}
