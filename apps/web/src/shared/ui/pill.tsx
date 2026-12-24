import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"

export type Tone = "ok" | "warn" | "danger" | "info" | "neutral" | "mock"

const TONE: Record<Tone, { box: string; dot: string }> = {
  ok: { box: "bg-ok-bg text-ok", dot: "bg-ok-dot" },
  warn: { box: "bg-warn-bg text-warn", dot: "bg-warn-dot" },
  danger: { box: "bg-danger-bg text-danger", dot: "bg-danger-dot" },
  info: { box: "bg-info-bg text-primary", dot: "bg-primary" },
  neutral: { box: "bg-surface-muted text-ink-2", dot: "bg-faint" },
  mock: { box: "bg-sand text-warn", dot: "bg-warn-dot" },
}

/** A status in words, with a dot so the tone is never carried by colour alone. */
export function Pill({ tone = "neutral", dot = true, children, className, ...rest }: { tone?: Tone; dot?: boolean; children: ReactNode; className?: string; "data-tip"?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", TONE[tone].box, className)} {...rest}>
      {dot ? <span className={cn("size-1.5 rounded-full", TONE[tone].dot)} aria-hidden /> : null}
      {children}
    </span>
  )
}

export type TagTone = "neutral" | "accent" | "info" | "ok" | "warn" | "danger"

const TAG: Record<TagTone, string> = {
  neutral: "bg-surface-muted text-ink-2",
  accent: "bg-lavender-300 text-primary",
  info: "bg-info-bg text-primary",
  ok: "bg-ok-bg text-ok",
  warn: "bg-sand text-warn",
  danger: "bg-danger-bg text-danger",
}

/** A square-cornered label (the Figma "Tag"): a kind or a category, not a status. Statuses use Pill. */
export function Tag({ tone = "neutral", children, className, ...rest }: { tone?: TagTone; children: ReactNode; className?: string; "data-tip"?: string }) {
  return (
    <span className={cn("rounded-tag inline-flex items-center gap-1 px-2 py-0.5 text-xs leading-[1.6] font-semibold whitespace-nowrap", TAG[tone], className)} {...rest}>
      {children}
    </span>
  )
}

/**
 * Marks in the code anything that is not the real thing yet: invented data, a simulated system, a concept page; its
 * label and tip say what is invented. It draws nothing since 21 Dec 2026 (the lead: "เอาป้าย chip พวกจำลอง ออกหน้าหน้าจอด้วย"):
 * the screens look like the real system, and each use stays where it was as the record of what a page simulates.
 */
export function MockTag(_: { children?: ReactNode; tip?: string }): null {
  return null
}

export function statusTone(status: string): Tone {
  if (["รับราชการ", "บรรจุแล้ว", "ผ่านเกณฑ์", "ขึ้นบัญชี", "รายงานตัวแล้ว"].includes(status)) return "ok"
  if (["ออกจากราชการ", "โอนไปส่วนราชการอื่น", "หมดสิทธิ", "ไม่ผ่านเกณฑ์"].includes(status)) return "danger"
  if (["ทดลองปฏิบัติหน้าที่ราชการ", "เรียกรายงานตัว", "สมัครแล้ว"].includes(status)) return "warn"
  return "neutral"
}
