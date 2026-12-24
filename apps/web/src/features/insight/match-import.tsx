"use client"

import type { MatchCandidateDto, PositionDto } from "@mofhr/contracts"
import { ArrowRight, Check, X } from "lucide-react"
import Link from "next/link"
import { useRef } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { type Size, buttonClass } from "@/shared/ui/button"
import { PersonName } from "@/shared/ui/person-name"
import { SubmitButton } from "@/shared/ui/submit-button"
import { nominate } from "./actions"
import { consentFrom, isLive, personHref } from "./match-ui"

const NEXT_STEPS = ["คัดกรองโดยระบบ", "เพิ่มในรายชื่อคัดสรร", "ขอความยินยอมจากต้นสังกัด", "ยืนยันตำแหน่ง"]

/**
 * "ยืนยันตำแหน่ง" (the SANHA guide's "นำเข้าตำแหน่งว่าง" on 01, 01b and 01c, renamed at the SA team's word of 22 Dec
 * 2569): a confirm dialog that says who goes into which
 * post and what happens next, then sends the consent request. A person already under way gets "ติดตามสถานะ" instead.
 */
export function ImportButton({ position, c, block, size = "md", variant = "primary", className }: { position: PositionDto; c: MatchCandidateDto | null; block: string | null; size?: Size; variant?: "primary" | "inverse"; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  if (c && isLive(c.nomination?.status))
    return (
      <Link href={`${personHref(position.no, c.key)}#status`} className={buttonClass(variant === "inverse" ? "inverse" : "outline", size, className)} data-tip="ดูว่าคำขอถึงขั้นไหนแล้ว">
        ติดตามสถานะ
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    )
  const reason = !c ? "เลือก 1 คนเพื่อยืนยันตำแหน่ง" : block
  const button = (
    <button
      type="button"
      disabled={Boolean(reason)}
      data-tip={reason ? undefined : `นำ ${c!.name} เข้าตำแหน่ง ${position.fullTitle}\nเริ่มจากขอความยินยอมจากต้นสังกัด`}
      onClick={() => dialog.current?.showModal()}
      className={buttonClass(variant, size, className)}
    >
      ยืนยันตำแหน่ง
      <ArrowRight className="size-4" aria-hidden />
    </button>
  )
  return (
    <>
      {/* A disabled button gets no pointer events, so the reason sits on a wrapper the tooltip can find. */}
      {reason ? (
        <span data-tip={reason} className="inline-flex cursor-not-allowed" tabIndex={0} aria-label={`ยืนยันตำแหน่งไม่ได้: ${reason}`}>
          {button}
        </span>
      ) : (
        button
      )}
      {c && !reason ? (
        <dialog
          ref={dialog}
          aria-labelledby={`import-${c.key}`}
          onClick={(e) => e.target === dialog.current && dialog.current?.close()}
          className="bg-surface border-line shadow-float text-ink m-auto w-[min(520px,calc(100vw-32px))] rounded-card border p-0 backdrop:bg-[var(--scrim)] backdrop:backdrop-blur-sm"
        >
          <form action={nominate.bind(null, position.no, c.key)} className="flex flex-col gap-4 p-6">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 id={`import-${c.key}`} className="text-[18px]">
                  ยืนยันตำแหน่ง
                </h2>
                <p className="text-muted mt-0.5 text-[13px]">ตรวจรายละเอียดก่อนส่งคำขอความยินยอม</p>
              </div>
              <button type="button" onClick={() => dialog.current?.close()} className="text-muted hover:bg-surface-muted grid size-8 place-items-center rounded-full" aria-label="ปิด">
                <X className="size-4" aria-hidden />
              </button>
            </header>
            <div className="border-line flex items-center gap-3 rounded-control border p-3">
              <Avatar name={c.name} src={c.avatarUrl} className="size-11 text-sm" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  <PersonName name={c.name} />
                </p>
                <p className="text-muted truncate text-xs">
                  {c.fullTitle} · {c.inOrg ? c.unitName : c.deptName}
                </p>
              </div>
              <span className="text-primary shrink-0 text-[15px] font-bold tabular-nums">{c.score}%</span>
            </div>
            <div className="bg-selected rounded-control px-4 py-3">
              <p className="text-muted text-xs">เข้าตำแหน่ง</p>
              <p className="font-semibold">{position.fullTitle}</p>
              <p className="text-muted text-xs">
                {position.unitName} · เลขที่ {position.no} · อัตราว่าง 1
              </p>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-semibold">ขั้นต่อไป</p>
              <ol className="flex flex-col gap-1.5 text-[13px]">
                {NEXT_STEPS.map((s, i) => (
                  <li key={s} className="flex items-center gap-2">
                    <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[12px] font-bold", i < 2 ? "bg-ok-bg text-ok" : i === 2 ? "bg-primary text-primary-fg" : "bg-surface-muted text-muted")}>
                      {i < 2 ? <Check className="size-3" aria-hidden /> : i + 1}
                    </span>
                    <span className={i === 2 ? "font-semibold" : undefined}>
                      {s}
                      {i === 2 ? <span className="text-muted font-normal"> · ส่งถึง {consentFrom(c)}</span> : null}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="text-muted mt-2 text-xs">
                ตำแหน่งนี้มี 1 อัตรา ระหว่างรอคำตอบจะเสนอคนอื่นเข้าตำแหน่งเดียวกันไม่ได้ ยกเลิกคำขอได้จากหน้าข้อมูลบุคคล
                {c.inOrg ? "" : ` · ข้อมูลเต็มของบุคลากร${c.deptName}ต้องขอผ่าน Integration Hub (PDPA)`}
              </p>
            </div>
            <footer className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => dialog.current?.close()} className={buttonClass("outline")}>
                ยกเลิก
              </button>
              <SubmitButton pendingLabel="กำลังส่งคำขอ…">ยืนยันและขอความยินยอม</SubmitButton>
            </footer>
          </form>
        </dialog>
      ) : null}
    </>
  )
}
