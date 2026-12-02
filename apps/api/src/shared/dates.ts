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
/** Buddhist-era year of an ISO date. */
export function beYear(s: string): number {
  return Number(s.slice(0, 4)) + 543
}
