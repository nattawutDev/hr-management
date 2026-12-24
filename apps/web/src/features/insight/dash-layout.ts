import type { RoleKey } from "@mofhr/contracts"
import { can } from "@/shared/lib/access"

// How the widgets of the executive dashboard are laid out (the lead, 22 Dec 2026: "ตั้งค่าได้ จัดเรียงได้เหมือน widget
// ของ iphone"): a list in reading order, each with its size and whether it is on the page. The grid has cells of one
// height, and a size is a whole number of them, so any order packs without ragged edges. Kept in a cookie per role, as
// the side menu's fold is, so the server draws the page already in order.

export type WidgetId = "score" | "cases" | "fill" | "paid" | "today" | "people" | "retiring" | "tasks" | "insight"
export type WidgetSize = "s" | "m" | "l" | "w" | "b"
export interface Placed {
  id: WidgetId
  size: WidgetSize
  on: boolean
}

/** Each size's name and the cells it takes. A wide one is a column wide on a phone, where there is only one. */
export const SIZES: Record<WidgetSize, { label: string; span: string }> = {
  s: { label: "เล็ก", span: "row-span-1" },
  m: { label: "กลาง", span: "row-span-2" },
  l: { label: "ใหญ่", span: "row-span-3" },
  w: { label: "กว้าง", span: "row-span-2 md:col-span-2" },
  b: { label: "กว้าง", span: "row-span-1 md:col-span-2" },
}

/** The widgets there are, with the sizes each has a drawing for. */
export const WIDGETS: Record<WidgetId, { name: string; sizes: WidgetSize[] }> = {
  score: { name: "ผลการประเมินเฉลี่ย", sizes: ["s", "m"] },
  cases: { name: "งานสรรหาที่เปิดอยู่", sizes: ["s", "m"] },
  fill: { name: "อัตราการครองตำแหน่ง", sizes: ["s", "m", "w"] },
  paid: { name: "จ่ายเงินล่าสุด", sizes: ["s", "m"] },
  today: { name: "วันนี้ใครขาด ลา มาสาย", sizes: ["s", "b", "m"] },
  people: { name: "บุคลากรทั้งหมด", sizes: ["s", "m"] },
  retiring: { name: "ผู้จะครบเกษียณ", sizes: ["m", "l", "w"] },
  tasks: { name: "งานที่รอคุณ", sizes: ["s", "m", "l"] },
  insight: { name: "สิ่งที่ควรรู้วันนี้", sizes: ["s", "b"] },
}

/** Every card, as the page comes. The small one is last: the grid is dense, so it fills the cell left under the ring. */
const DEFAULT_LAYOUT: Placed[] = [
  { id: "score", size: "m", on: true },
  { id: "cases", size: "m", on: true },
  { id: "fill", size: "m", on: true },
  { id: "paid", size: "s", on: true },
  { id: "today", size: "b", on: true },
  { id: "people", size: "m", on: true },
  { id: "retiring", size: "l", on: true },
  { id: "tasks", size: "l", on: true },
  { id: "insight", size: "s", on: true },
]

/** The cards a role has: the pay card only where the role may open the pay page it adds up. */
export const defaultLayout = (role: RoleKey): Placed[] => DEFAULT_LAYOUT.filter((p) => p.id !== "paid" || can(role, "pay"))

export const dashCookie = (role: RoleKey): string => `mofhr-dash-${role}`

/** "score.m_-fill.s": reading order, a minus before a hidden one. */
export function writeLayout(layout: Placed[]): string {
  return layout.map((p) => `${p.on ? "" : "-"}${p.id}.${p.size}`).join("_")
}

/** The layout a role's cookie holds. What it does not name (a widget added since) comes last, and what no longer exists, or is not the role's, is dropped. */
export function readLayout(value: string | undefined, role: RoleKey): Placed[] {
  const all = defaultLayout(role)
  const out: Placed[] = []
  for (const part of (value ?? "").split("_")) {
    const [, off, name, size] = /^(-?)([a-z]+)\.([a-z])$/.exec(part) ?? []
    const base = all.find((p) => p.id === name)
    if (!base || out.some((p) => p.id === base.id)) continue
    out.push({ id: base.id, size: WIDGETS[base.id].sizes.find((s) => s === size) ?? base.size, on: !off })
  }
  return [...out, ...all.filter((p) => !out.some((o) => o.id === p.id))]
}

/** `id` taken out and put where `to` stands. */
export function moveTo(layout: Placed[], id: WidgetId, to: WidgetId): Placed[] {
  const from = layout.findIndex((p) => p.id === id)
  const at = layout.findIndex((p) => p.id === to)
  if (from < 0 || at < 0 || from === at) return layout
  const next = [...layout]
  const [one] = next.splice(from, 1)
  next.splice(at, 0, one!)
  return next
}
