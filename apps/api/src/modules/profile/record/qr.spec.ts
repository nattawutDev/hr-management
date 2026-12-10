import { encodeQr, qrPath } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"

/** The 7×7 finder pattern: dark ring, light ring, 3×3 dark centre. */
function isFinder(m: boolean[][], x0: number, y0: number): boolean {
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      const ring = Math.max(Math.abs(x - 3), Math.abs(y - 3))
      if (m[y0 + y]![x0 + x] !== (ring !== 2)) return false
    }
  }
  return true
}

/** The 15 format bits read from beside the top-left finder, unmasked: level and mask, then their BCH check. */
function formatOf(m: boolean[][]): { level: number; mask: number; ok: boolean } {
  const at: [number, number][] = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]]
  const word = at.reduce((n, [x, y], i) => n | ((m[y]![x] ? 1 : 0) << i), 0) ^ 0x5412
  const info = word >>> 10
  let rem = info
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
  return { level: info >>> 3, mask: info & 7, ok: (word & 0x3ff) === rem }
}

describe("the QR code of a certified record", () => {
  const url = "https://web-mof-hr-management-demo.up.railway.app/verify/K7QF-2M9X-4TPA"

  it("is a square with the three finder patterns, the timing lines and the dark module", () => {
    for (const text of ["A", url, "x".repeat(100)]) {
      const m = encodeQr(text)
      const size = m.length
      expect((size - 17) % 4).toBe(0)
      expect(m.every((row) => row.length === size)).toBe(true)
      expect(isFinder(m, 0, 0) && isFinder(m, size - 7, 0) && isFinder(m, 0, size - 7)).toBe(true)
      for (let i = 8; i < size - 8; i++) {
        expect(m[6]![i]).toBe(i % 2 === 0)
        expect(m[i]![6]).toBe(i % 2 === 0)
      }
      expect(m[size - 8]![8]).toBe(true)
    }
  })

  it("writes format bits that pass their own check, at level M while the text fits", () => {
    const f = formatOf(encodeQr(url))
    expect(f.ok).toBe(true)
    expect(f.level).toBe(0) // M
    expect(formatOf(encodeQr("y".repeat(130))).level).toBe(1) // L: M has no room in version 6
  })

  it("picks the smallest version that holds the text, and refuses what version 6 cannot hold", () => {
    expect(encodeQr("A")).toHaveLength(21)
    expect(encodeQr(url)).toHaveLength(37) // version 5: 71 bytes
    expect(() => encodeQr("z".repeat(140))).toThrow(/too long/)
  })

  it("is the same picture every time, and draws as one path inside its quiet zone", () => {
    expect(encodeQr(url)).toEqual(encodeQr(url))
    const { d, size } = qrPath(encodeQr(url))
    expect(size).toBe(37 + 8)
    expect(d.startsWith("M")).toBe(true)
  })
})
