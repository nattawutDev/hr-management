/** Rows saved as a file the browser downloads, a CSV that Excel opens as a table; the mark at its head has Excel read the Thai. */
export function downloadCsv(name: string, rows: readonly (readonly (string | number)[])[]) {
  const csv = rows.map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n")
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }))
  Object.assign(document.createElement("a"), { href: url, download: name }).click()
  URL.revokeObjectURL(url)
}
