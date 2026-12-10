// How an official Thai document writes numbers and dates: Thai numerals, and the month in full.
const SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
const FULL = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]

/** "10 ธ.ค. 2569 เลขที่ 12" → "๑๐ ธ.ค. ๒๕๖๙ เลขที่ ๑๒". An e-mail address or a web address keeps its own digits. */
export function thaiDigits(text: string): string {
  return text
    .split(/(\s+)/)
    .map((word) => (/@|https?:|www\./.test(word) ? word : word.replace(/\d/g, (d) => "๐๑๒๓๔๕๖๗๘๙"[Number(d)]!)))
    .join("")
}

/**
 * A short month becomes the full one where it stands in a date: "10 ธ.ค. 2569" → "10 ธันวาคม 2569". Only between a
 * day and a year: "ก.พ." alone is the Civil Service Commission, not February.
 */
export function longMonths(text: string): string {
  const months = SHORT.map((m) => m.replaceAll(".", "\\.")).join("|")
  return text.replace(new RegExp(`(\\d{1,2})\\s(${months})\\s(\\d{4})`, "g"), (_, day: string, month: string, year: string) => `${day} ${FULL[SHORT.indexOf(month)]} ${year}`)
}

/** "2026-12-10" → "10 ธันวาคม 2569"; with `era`, "10 ธันวาคม พ.ศ. 2569" as an order or an announcement dates itself. */
export function docDate(iso: string, era = false): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  return `${d} ${FULL[(m ?? 1) - 1]} ${era ? "พ.ศ. " : ""}${(y ?? 0) + 543}`
}

/** "2026-12-10T14:32" → "10 ธันวาคม 2569 เวลา 14.32 น."; a date alone stays a date. */
export function docDateTime(stamp: string): string {
  const time = /T(\d{2}):(\d{2})/.exec(stamp)
  return `${docDate(stamp)}${time ? ` เวลา ${time[1]}.${time[2]} น.` : ""}`
}

/** A sentence as official paper prints it: months in full, Thai numerals. */
export const docText = (text: string): string => thaiDigits(longMonths(text))
