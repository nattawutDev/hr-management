import type { MatchTier } from "@mofhr/contracts"
import type { Tone } from "@/shared/ui/pill"

/** The address of one view: which vacant post, and whose match is open. Everything lives in the URL. */
export function matchHref(position: string, pick?: string | null): string {
  const p = new URLSearchParams({ position })
  if (pick) p.set("pick", pick)
  return `/insight/matching?${p.toString()}`
}

export const TIER: Record<MatchTier, { label: string; tone: Tone; bar: string }> = {
  strong: { label: "เหมาะสมมาก", tone: "ok", bar: "bg-ok-dot" },
  good: { label: "เหมาะสม", tone: "info", bar: "bg-primary" },
  fair: { label: "พอใช้ ต้องพัฒนา", tone: "warn", bar: "bg-warn-dot" },
  weak: { label: "ยังไม่แนะนำ", tone: "neutral", bar: "bg-faint" },
}

/** Below this, a person is folded away under the list: shown on request, not by default. */
export const SHOW_FROM = 40

/** Short name of a department for a tag: "กรมสรรพสามิต" → "สรรพสามิต", สป.กค. as it is usually written. */
export function deptShort(deptKey: string, deptName: string): string {
  return deptKey === "ops" ? "สป.กค." : deptName.replace(/^กรม/, "")
}
