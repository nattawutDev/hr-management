import { type CheckState, MATCH_MIN, type MatchCandidateDto, type MatchTier, type NominationStatus } from "@mofhr/contracts"
import type { Tone } from "@/shared/ui/pill"

// Addresses of the three matching screens (the SANHA guide's 01 list, 01b compare, 01c person). Everything a
// screen needs to show lives in its address, so a view can be shared and the back button works.

/** 01: the list for one vacant post. */
export function listHref(position: string): string {
  return `/insight/matching?position=${encodeURIComponent(position)}`
}
/** 01b: a few people side by side; `keys` null means the top of the ranking. */
export function compareHref(position: string, keys: string[] | null, pick?: string | null): string {
  const p = new URLSearchParams({ position })
  if (keys?.length) p.set("ids", keys.join(","))
  if (pick) p.set("pick", pick)
  return `/insight/matching/compare?${p.toString()}`
}
/** 01c: one person against the post. */
export function personHref(position: string, key: string): string {
  return `/insight/matching/person/${encodeURIComponent(key)}?position=${encodeURIComponent(position)}`
}

export const TIER: Record<MatchTier, { label: string; tone: Tone; bar: string; text: string }> = {
  strong: { label: "เหมาะสมมาก", tone: "ok", bar: "bg-ok-dot", text: "text-ok" },
  good: { label: "เหมาะสม", tone: "info", bar: "bg-primary", text: "text-primary" },
  fair: { label: "พอใช้ ต้องพัฒนา", tone: "warn", bar: "bg-warn-dot", text: "text-warn" },
  weak: { label: "ยังไม่แนะนำ", tone: "neutral", bar: "bg-faint", text: "text-muted" },
}

export const NOMINATION: Record<NominationStatus, { label: string; tone: Tone }> = {
  consent: { label: "รอความยินยอมจากต้นสังกัด", tone: "warn" },
  approved: { label: "ต้นสังกัดยินยอม · รอยืนยันตำแหน่ง", tone: "info" },
  declined: { label: "ต้นสังกัดไม่ยินยอม", tone: "danger" },
  imported: { label: "ยืนยันตำแหน่งแล้ว", tone: "ok" },
  withdrawn: { label: "ยกเลิกแล้ว", tone: "neutral" },
}

export const CHECK: Record<CheckState, { label: string; tone: Tone }> = {
  pass: { label: "ผ่าน", tone: "ok" },
  fail: { label: "ไม่ผ่าน", tone: "danger" },
  check: { label: "ต้องตรวจเพิ่ม", tone: "warn" },
}

/** A nomination that still holds the post's seat. */
export function isLive(status: NominationStatus | undefined): boolean {
  return status === "consent" || status === "approved"
}

/** Whether the list of a post offers this person: they match enough, or a request about them is already under way. */
export function isListed(c: MatchCandidateDto): boolean {
  return c.tier !== "weak" || isLive(c.nomination?.status)
}

/** Why this person cannot be put forward for the post right now, or null when they can. */
export function importBlock(m: { canNominate: boolean; blocked: string | null }, c: MatchCandidateDto): string | null {
  if (!m.canNominate) return "ยืนยันตำแหน่งได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.)"
  if (m.blocked) return m.blocked
  if (c.tier === "weak") return `ตรงกับตำแหน่งนี้ ${c.score}% ต้องตรงตั้งแต่ ${MATCH_MIN}% จึงยืนยันตำแหน่งได้`
  const failed = c.checks.filter((x) => x.state === "fail")
  if (failed.length) return `ยังไม่ผ่านคุณสมบัติตามหลักเกณฑ์ ก.พ.: ${failed.map((x) => x.label).join(", ")}`
  return null
}

/** Whose consent is asked: the home unit for สป.กค. staff, the home department for everyone else. */
export function consentFrom(c: Pick<MatchCandidateDto, "inOrg" | "unitName" | "deptName">): string {
  return c.inOrg ? c.unitName : c.deptName
}

/** Short name of a department for a tag: "กรมสรรพสามิต" → "สรรพสามิต", สป.กค. as it is usually written. */
export function deptShort(deptKey: string, deptName: string): string {
  return deptKey === "ops" ? "สป.กค." : deptName.replace(/^กรม/, "")
}
