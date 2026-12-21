import type { TaskDto } from "@mofhr/contracts"

/**
 * What the menu's badges count since 22 Dec 2026: the steps waiting for the role that this browser has not opened yet
 * (the lead: "นับที่ยังไม่เปิดดู และถ้ามีทดสอบทำรายการก็ค่อยแสดง"). Until then a badge counted every step waiting, so the
 * steps the demo is seeded with stayed on the menu after a reset. The browser keeps the steps it has seen in a cookie:
 * on its first visit, and after a reset, every step waiting is taken as seen (read as สบค., who sees every step), so a
 * badge appears only when a step arrives afterwards, by someone's action, and goes when its page is opened. The count on
 * the top bar's "งานของฉัน" stays the whole of the role's waiting work.
 *
 * Plain module: the shell reads it on the server and `SeenTracker` in the browser.
 */
export const SEEN_COOKIE = "mofhr-seen"
/** A cookie holds about 4 KB; the newest keys are kept (each seven characters at most, and a dot). */
const MAX_KEYS = 360

/** A waiting step, short: the work and the box it waits at (FNV-1a of "kind:no:box", base 36). */
export function taskKey(t: Pick<TaskDto, "kind" | "caseNo" | "step">): string {
  const s = `${t.kind}:${t.caseNo}:${t.step.id}`
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}

/** The steps seen, or null when this browser has no starting point yet. */
export function readSeen(value: string | undefined): Set<string> | null {
  return value === undefined ? null : new Set(value.split(".").filter(Boolean))
}

export function seenValue(keys: Iterable<string>): string {
  return [...new Set(keys)].slice(-MAX_KEYS).join(".")
}

/** The page a task is done on, without its query. */
export const taskPath = (href: string) => href.split(/[?#]/)[0] ?? href

export const SEEN_MAX_AGE = 60 * 60 * 24 * 365
