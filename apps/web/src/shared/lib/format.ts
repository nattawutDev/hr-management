const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]

/** "2026-12-03" → "3 ธ.ค. 2569" */
export function thDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${(y ?? 0) + 543}`
}

/** "2026-11-24", "2026-12-15" → "24 พ.ย. – 15 ธ.ค. 2569"; what the two dates share is written once. */
export function thRange(from: string, to: string): string {
  const [y1, m1, d1] = from.split("-").map(Number)
  const [y2, m2] = to.split("-").map(Number)
  if (y1 !== y2) return `${thDate(from)} – ${thDate(to)}`
  return `${d1}${m1 === m2 ? "" : ` ${MONTHS[(m1 ?? 1) - 1]}`} – ${thDate(to)}`
}

/** 1284 → "1,284" */
export function num(n: number): string {
  return n.toLocaleString("en-US")
}

/** First letter of the given name, for an avatar without a photo. */
export function initial(name: string): string {
  return name.replace(/^(นางสาว|นาง|นาย)/, "").trim().charAt(0) || "?"
}
