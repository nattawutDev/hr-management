import type { ReactNode } from "react"

/**
 * The bar that floats at the foot of the screen with the one thing to do next, as a toast that stays (the lead, 22 Dec
 * 2026: "ควรเป็น toast ที่ stick ไว้ bottom"). Put it last in the page: it rides at the bottom while the page scrolls
 * and comes to rest under the last card, so it never hides the end. Give it a `key` of the state it speaks for, and it
 * rises again when the state changes.
 */
export function Dock({ visual, title, note, children }: { visual?: ReactNode; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label="ขั้นต่อไป" className="dock bg-primary text-primary-fg shadow-float sticky bottom-4 z-20 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card px-5 py-3.5 print:hidden">
      <div className="flex min-w-0 flex-1 basis-[260px] items-center gap-3">
        {visual}
        <div className="min-w-0" role="status">
          <p className="font-semibold">{title}</p>
          {note ? <p className="text-xs opacity-80">{note}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:justify-end">{children}</div>
    </section>
  )
}
