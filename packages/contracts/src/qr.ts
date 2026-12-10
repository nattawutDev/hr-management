// A QR code (ISO/IEC 18004, Model 2) for a short text such as the address of a verification page.
// Pure: bytes in, a square of dark and light modules out. Byte mode, versions 1–6, error correction M
// (or L when M has no room), which is enough for an address of about 130 characters.
// Written here, not taken from a package, so the build needs nothing new; `qr.spec.ts` in the API checks the
// structure, and the picture was read back with a decoder when it was written (10 Dec 2026).

type Level = "L" | "M"
/** Per version 1–6: all codewords, then for L and M the error-correction codewords per block and the block count. */
const VERSIONS: { total: number; L: [number, number]; M: [number, number] }[] = [
  { total: 26, L: [7, 1], M: [10, 1] },
  { total: 44, L: [10, 1], M: [16, 1] },
  { total: 70, L: [15, 1], M: [26, 1] },
  { total: 100, L: [20, 1], M: [18, 2] },
  { total: 134, L: [26, 1], M: [24, 2] },
  { total: 172, L: [18, 2], M: [16, 4] },
]
const FORMAT_BITS: Record<Level, number> = { L: 1, M: 0 }

/** Multiply in GF(2^8) with the QR polynomial x^8 + x^4 + x^3 + x^2 + 1. */
function mul(x: number, y: number): number {
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z
}

function divisor(degree: number): number[] {
  const out = new Array<number>(degree).fill(0)
  out[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      out[j] = mul(out[j]!, root)
      if (j + 1 < degree) out[j]! ^= out[j + 1]!
    }
    root = mul(root, 2)
  }
  return out
}

function remainder(data: number[], div: number[]): number[] {
  const out = new Array<number>(div.length).fill(0)
  for (const b of data) {
    const factor = b ^ out.shift()!
    out.push(0)
    div.forEach((coef, i) => (out[i]! ^= mul(coef, factor)))
  }
  return out
}

function pick(bytes: number): { version: number; level: Level; data: number } {
  for (const level of ["M", "L"] as const) {
    for (let v = 1; v <= VERSIONS.length; v++) {
      const [ec, blocks] = VERSIONS[v - 1]![level]
      const data = VERSIONS[v - 1]!.total - ec * blocks
      // 4 bits of mode and 8 of length come before the bytes
      if (bytes + 2 <= data) return { version: v, level, data }
    }
  }
  throw new Error(`qr: ${bytes} bytes is too long for a version 6 code`)
}

/** The modules of the code for `text`, row by row; `true` is dark. No quiet zone. */
export function encodeQr(text: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)]
  const { version, level, data } = pick(bytes.length)
  const [ecLen, blockCount] = VERSIONS[version - 1]![level]

  // ── the data codewords ────────────────────────────────────────────────────────────────────────
  const bits: number[] = []
  const push = (value: number, length: number): void => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1)
  }
  push(0b0100, 4)
  push(bytes.length, 8)
  for (const b of bytes) push(b, 8)
  push(0, Math.min(4, data * 8 - bits.length))
  while (bits.length % 8) bits.push(0)
  const words: number[] = []
  for (let i = 0; i < bits.length; i += 8) words.push(bits.slice(i, i + 8).reduce((n, b) => (n << 1) | b, 0))
  for (let pad = 0xec; words.length < data; pad ^= 0xec ^ 0x11) words.push(pad)

  // ── error correction, block by block, then interleaved ────────────────────────────────────────
  const blockLen = data / blockCount
  const div = divisor(ecLen)
  const blocks = Array.from({ length: blockCount }, (_, i) => words.slice(i * blockLen, (i + 1) * blockLen))
  const ecs = blocks.map((b) => remainder(b, div))
  const stream: number[] = []
  for (let i = 0; i < blockLen; i++) for (const b of blocks) stream.push(b[i]!)
  for (let i = 0; i < ecLen; i++) for (const e of ecs) stream.push(e[i]!)

  // ── the fixed patterns ────────────────────────────────────────────────────────────────────────
  const size = 17 + 4 * version
  const dark = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const set = (x: number, y: number, on: boolean): void => {
    dark[y]![x] = on
    fixed[y]![x] = true
  }
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  const finder = (cx: number, cy: number): void => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx
        const y = cy + dy
        if (x < 0 || y < 0 || x >= size || y >= size) continue
        const ring = Math.max(Math.abs(dx), Math.abs(dy))
        set(x, y, ring !== 2 && ring !== 4)
      }
    }
  }
  finder(3, 3)
  finder(size - 4, 3)
  finder(3, size - 4)
  if (version >= 2) {
    const c = size - 7
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
  }
  const format = (mask: number): void => {
    const info = (FORMAT_BITS[level] << 3) | mask
    let rem = info
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    const word = ((info << 10) | rem) ^ 0x5412
    const bit = (i: number): boolean => ((word >>> i) & 1) === 1
    for (let i = 0; i <= 5; i++) set(8, i, bit(i))
    set(8, 7, bit(6))
    set(8, 8, bit(7))
    set(7, 8, bit(8))
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i))
    set(8, size - 8, true)
  }
  format(0) // reserves the cells; the real word is written once the mask is chosen

  // ── the data, in the zigzag from the bottom right ─────────────────────────────────────────────
  let at = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j
        const up = ((right + 1) & 2) === 0
        const y = up ? size - 1 - vert : vert
        if (fixed[y]![x] || at >= stream.length * 8) continue
        dark[y]![x] = ((stream[at >>> 3]! >>> (7 - (at & 7))) & 1) === 1
        at++
      }
    }
  }

  // ── the mask with the lowest penalty ──────────────────────────────────────────────────────────
  const MASKS: ((x: number, y: number) => boolean)[] = [
    (x, y) => (x + y) % 2 === 0,
    (_, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ]
  const flip = (mask: number): void => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y]![x] && MASKS[mask]!(x, y)) dark[y]![x] = !dark[y]![x]
  }
  let best = 0
  let low = Infinity
  for (let mask = 0; mask < 8; mask++) {
    flip(mask)
    format(mask)
    const p = penalty(dark)
    if (p < low) {
      low = p
      best = mask
    }
    flip(mask)
  }
  flip(best)
  format(best)
  return dark
}

/** The four penalty rules of the standard: runs, 2×2 blocks, finder-like runs, and the balance of dark and light. */
function penalty(m: boolean[][]): number {
  const size = m.length
  let score = 0
  const line = (get: (i: number) => boolean): void => {
    let run = 1
    for (let i = 1; i <= size; i++) {
      if (i < size && get(i) === get(i - 1)) run++
      else {
        if (run >= 5) score += run - 2
        run = 1
      }
    }
    // 1:1:3:1:1 with four light modules on either side
    for (let i = 0; i + 10 < size; i++) {
      const s = Array.from({ length: 11 }, (_, k) => (get(i + k) ? "1" : "0")).join("")
      if (s === "10111010000" || s === "00001011101") score += 40
    }
  }
  for (let y = 0; y < size; y++) line((x) => m[y]![x]!)
  for (let x = 0; x < size; x++) line((y) => m[y]![x]!)
  let darkCount = 0
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (m[y]![x]) darkCount++
      if (x + 1 < size && y + 1 < size && m[y]![x] === m[y]![x + 1] && m[y]![x] === m[y + 1]![x] && m[y]![x] === m[y + 1]![x + 1]) score += 3
    }
  }
  score += Math.floor(Math.abs((darkCount * 20) / (size * size) - 10)) * 10
  return score
}

/** The dark modules as one SVG path, with `quiet` light modules round it; draw it in a viewBox of `size`. */
export function qrPath(modules: boolean[][], quiet = 4): { d: string; size: number } {
  let d = ""
  modules.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (!row[x]) {
        x++
        continue
      }
      let end = x
      while (end < row.length && row[end]) end++
      d += `M${x + quiet} ${y + quiet}h${end - x}v1h-${end - x}z`
      x = end
    }
  })
  return { d, size: modules.length + quiet * 2 }
}
