// Dates travel as ISO strings (YYYY-MM-DD) in the domain and the DTOs, and as DATE columns in the database.
export function iso(d: Date): string {
  return d.toISOString().slice(0, 10)
}
export function toDate(s: string): Date {
  return new Date(`${s}T00:00:00.000Z`)
}
export function addDays(s: string, n: number): string {
  const d = toDate(s)
  d.setUTCDate(d.getUTCDate() + n)
  return iso(d)
}
/** Today in the server's own time zone. */
export function today(): string {
  const now = new Date()
  return iso(new Date(now.getTime() - now.getTimezoneOffset() * 60_000))
}
/** Whole days from `a` to `b` (negative when b is earlier). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000)
}
const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
/** "2026-12-03" → "3 ธ.ค. 2569", for sentences the API writes (status lines, event logs). */
export function thDate(s: string): string {
  const [y, m, d] = s.split("-").map(Number)
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${(y ?? 0) + 543}`
}
/** Buddhist-era year of an ISO date. */
export function beYear(s: string): number {
  return Number(s.slice(0, 4)) + 543
}
/** `n` working days after `s`: Saturdays and Sundays are stepped over. [mock] Public holidays are not known here. */
export function addWorkingDays(s: string, n: number): string {
  const d = toDate(s)
  for (let left = n; left > 0; ) {
    d.setUTCDate(d.getUTCDate() + 1)
    const day = d.getUTCDay()
    if (day !== 0 && day !== 6) left -= 1
  }
  return iso(d)
}
