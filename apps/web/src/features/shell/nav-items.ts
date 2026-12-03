import type { RoleKey } from "@mofhr/contracts"
import { BriefcaseBusiness, ChartPie, GitCompareArrows, House, IdCard, ListTodo, type LucideIcon, Network, UserSearch, Users } from "lucide-react"
import { type PageKey, can } from "./role-views"

export interface NavLeaf {
  kind: "leaf"
  page: PageKey
  href: string
  label: string
  /** One line saying what the page is for: shown in menus and as the link's title. */
  hint: string
  icon: LucideIcon
  /** A concept page, not in the SA flow: tagged "แนวคิด". */
  concept?: boolean
}
export interface NavGroup {
  kind: "group"
  id: string
  label: string
  hint: string
  icon: LucideIcon
  children: NavLeaf[]
}
export type NavEntry = NavLeaf | NavGroup

const leaf = (page: PageKey, href: string, label: string, hint: string, icon: LucideIcon, concept?: boolean): NavLeaf => ({ kind: "leaf", page, href, label, hint, icon, concept })

/**
 * The top menu, sorted by what people come to do: their work first, then people, structure, recruitment,
 * and the executives' view last. Related pages share one menu so the bar holds at most six items.
 */
export const NAV: NavEntry[] = [
  leaf("home", "/", "หน้าหลัก", "งานถัดไปของคุณ และภาพรวม", House),
  leaf("tasks", "/tasks", "งานของฉัน", "ขั้นตอนที่รอคุณดำเนินการ", ListTodo),
  {
    kind: "group",
    id: "people",
    label: "บุคลากร",
    hint: "ทะเบียนประวัติ และค้นหาคนตามทักษะ",
    icon: Users,
    children: [
      leaf("people", "/people", "ทะเบียนประวัติ", "รายชื่อและโปรไฟล์บุคลากรของ สป.กค.", IdCard),
      leaf("talent", "/talent", "ค้นหาตามทักษะ", "หาคนจากทักษะ ใน สป.กค. หรือข้ามกรมในกระทรวง", UserSearch),
    ],
  },
  leaf("org", "/org", "โครงสร้างและอัตรากำลัง", "ผังองค์กร ตำแหน่งว่าง และเริ่มสรรหา", Network),
  {
    kind: "group",
    id: "recruit",
    label: "สรรหาและบรรจุ",
    hint: "งานสรรหาตาม flow ของ SA และการจับคู่ตำแหน่ง",
    icon: BriefcaseBusiness,
    children: [
      leaf("recruitment", "/recruitment", "งานสรรหา", "ทุกงานสรรหา เดินทีละขั้นตาม flow ของ SA", BriefcaseBusiness),
      leaf("matching", "/insight/matching", "จับคู่ตำแหน่งว่าง", "คนภายในที่เหมาะกับตำแหน่งว่าง", GitCompareArrows, true),
    ],
  },
  leaf("dashboard", "/insight/dashboard", "ภาพรวมผู้บริหาร", "อัตรากำลัง การเกษียณ และงานสรรหา", ChartPie, true),
]

/** The menu one role sees: pages it may not open are dropped; a menu left with one page becomes that page. */
export function navFor(role: RoleKey): NavEntry[] {
  const out: NavEntry[] = []
  for (const e of NAV) {
    if (e.kind === "leaf") {
      if (can(role, e.page)) out.push(e)
      continue
    }
    const kids = e.children.filter((c) => can(role, c.page))
    if (kids.length === 1) out.push({ ...kids[0]!, label: e.label, icon: e.icon })
    else if (kids.length > 1) out.push({ ...e, children: kids })
  }
  return out
}

export function isActive(href: string, path: string): boolean {
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`)
}

export function entryActive(e: NavEntry, path: string): boolean {
  return e.kind === "leaf" ? isActive(e.href, path) : e.children.some((c) => isActive(c.href, path))
}

export function entryKey(e: NavEntry): string {
  return e.kind === "leaf" ? e.href : `group:${e.id}`
}
