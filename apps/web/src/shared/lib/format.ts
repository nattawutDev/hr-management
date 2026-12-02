const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]

/** "2026-12-03" → "3 ธ.ค. 2569" */
export function thDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${(y ?? 0) + 543}`
}

/** First letter of the given name, for an avatar without a photo. */
export function initial(name: string): string {
  return name.replace(/^(นางสาว|นาง|นาย)/, "").trim().charAt(0) || "?"
}
