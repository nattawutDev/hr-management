// A day as the office writes one: 24 ธ.ค. 2569. Pure; the field that uses it is `shared/ui/date-field.tsx`.

export const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"] as const
export const MONTHS_SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."] as const
/** The Buddhist Era is this many years ahead of the Common Era. */
export const BE = 543

const two = (n: number) => String(n).padStart(2, "0")
export const isoOf = (y: number, m: number, d: number): string => `${y}-${two(m)}-${two(d)}`
/** How many days a month has; `m` from 1. */
export const daysIn = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate()
/** The weekday a month begins on, Monday 0. */
export const firstWeekday = (y: number, m: number): number => (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
/** Today in Bangkok. */
export const todayIso = (): string => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)

/** "2026-12-24" → "24 ธ.ค. 2569" · "2026-12" → "ธ.ค. 2569" */
export function beText(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  if (!y || !m) return ""
  return `${d ? `${d} ` : ""}${MONTHS_SHORT[m - 1]} ${y + BE}`
}

/** A year as it is written: 2569, 69 (both of the Buddhist Era) or 2026. */
function yearOf(raw: string): number | null {
  const n = Number(raw)
  if (raw.length === 2) return 2500 + n - BE
  if (raw.length !== 4) return null
  if (n >= 2400) return n - BE
  return n >= 1900 ? n : null
}

const bare = (s: string) => s.replace(/[.\s]/g, "")
function monthOf(raw: string): number | null {
  if (/^\d{1,2}$/.test(raw)) return Number(raw) >= 1 && Number(raw) <= 12 ? Number(raw) : null
  const at = MONTHS.findIndex((m, i) => bare(raw) === m || bare(raw) === bare(MONTHS_SHORT[i]!))
  return at < 0 ? null : at + 1
}

/**
 * What was typed, as YYYY-MM-DD, or null where it names no day: 24/12/2569 · 24-12-69 · 24.12.2569 · 24122569 ·
 * 24 ธ.ค. 2569 · 24 ธันวาคม 2569, in Thai numerals too, and a year of the Common Era. With `month`, a month and a year
 * (YYYY-MM): 12/2569 · ธ.ค. 2569.
 */
export function readDate(typed: string, month = false): string | null {
  const t = typed.replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 0x0e50)).trim()
  if (month) {
    const p = t.match(/^(\d{1,2})\s*[/\-. ]\s*(\d{4}|\d{2})$/) ?? t.match(/^(\d{2})(\d{4})$/) ?? t.match(/^([ก-์. ]+?)\s*(\d{4}|\d{2})$/)
    if (!p) return null
    const [y, m] = [yearOf(p[2]!), monthOf(p[1]!)]
    return y && m ? `${y}-${two(m)}` : null
  }
  const p = t.match(/^(\d{1,2})\s*[/\-. ]\s*(\d{1,2})\s*[/\-. ]\s*(\d{4}|\d{2})$/) ?? t.match(/^(\d{2})(\d{2})(\d{4}|\d{2})$/) ?? t.match(/^(\d{1,2})\s*([ก-์. ]+?)\s*(\d{4}|\d{2})$/)
  if (!p) return null
  const [d, m, y] = [Number(p[1]), monthOf(p[2]!), yearOf(p[3]!)]
  return y && m && d >= 1 && d <= daysIn(y, m) ? isoOf(y, m, d) : null
}
