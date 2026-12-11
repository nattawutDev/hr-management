import type { RoleKey } from "@mofhr/contracts"
import { ArrowLeftRight, Award, BriefcaseBusiness, ChartPie, FileClock, FilePenLine, GitCompareArrows, House, IdCard, LayoutGrid, ListChecks, ListTodo, type LucideIcon, Network, Replace, Trophy, UserCog, UserSearch, Users } from "lucide-react"
import { type PageKey, can } from "./role-views"

export interface NavLeaf {
  kind: "leaf"
  page: PageKey
  href: string
  label: string
  /** One line saying what the page is for: shown in menus and as the link's title. */
  hint: string
  icon: LucideIcon
  /** Lit only at this address, not at the ones under it (a hub whose sub-pages have their own entries). */
  exact?: boolean
  /** Other addresses that belong to this entry. */
  also?: RegExp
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

const leaf = (page: PageKey, href: string, label: string, hint: string, icon: LucideIcon): NavLeaf => ({ kind: "leaf", page, href, label, hint, icon })

/**
 * Every page a role can go to, sorted by what people come to do: their work first, then people, structure,
 * recruitment, and the executives' view last. The phone's drawer and the search list all of it; the bar across
 * the top shows only its menus (`barFor`).
 */
export const NAV: NavEntry[] = [
  leaf("home", "/", "หน้าหลัก", "งานถัดไปของคุณ และภาพรวม", House),
  leaf("tasks", "/tasks", "งานของฉัน", "ขั้นตอนที่รอคุณดำเนินการ", ListTodo),
  {
    kind: "group",
    id: "people",
    label: "บุคลากร",
    hint: "ทะเบียนประวัติ การปรับปรุงทะเบียนประวัติ ผู้ใช้งาน และค้นหาคนตามทักษะ",
    icon: Users,
    children: [
      leaf("people", "/people", "ทะเบียนประวัติ", "รายชื่อและโปรไฟล์บุคลากรของ สป.กค.", IdCard),
      leaf("record", "/records", "จัดทำทะเบียนประวัติ", "ทะเบียนประวัติของผู้บรรจุใหม่: สร้างผู้ใช้งาน บันทึกข้อมูล 9 รายการ ลงนามรับรอง", FilePenLine),
      leaf("upkeep", "/upkeep", "ปรับปรุงทะเบียนประวัติ", "บันทึกความเคลื่อนไหว คำขอแก้ไขข้อมูลส่วนตัว และควบคุมเกษียณอายุ", FileClock),
      leaf("users", "/users", "ผู้ใช้งานและสิทธิ์", "บัญชีผู้ใช้งาน และใครสร้างผู้ใช้งานได้", UserCog),
      leaf("talent", "/talent", "ค้นหาตามทักษะ", "หาคนจากทักษะ ใน สป.กค. หรือข้ามกรมในกระทรวง", UserSearch),
    ],
  },
  {
    kind: "group",
    id: "org",
    label: "โครงสร้างและอัตรากำลัง",
    hint: "ผังองค์กร ตำแหน่งว่าง และคำขอเปลี่ยนตำแหน่ง",
    icon: Network,
    children: [
      { ...leaf("org", "/org", "ผังองค์กร", "โครงสร้าง อัตรากำลัง 4 ประเภท ตำแหน่งว่าง และเริ่มสรรหา", Network), exact: true },
      leaf("changes", "/org/changes", "คำขอเปลี่ยนตำแหน่ง", "ขอปรับปรุง เกลี่ย หรือเปลี่ยนชื่อตำแหน่ง และติดตามมติ", Replace),
    ],
  },
  {
    kind: "group",
    id: "recruit",
    label: "สรรหาและบรรจุ",
    hint: "ตำแหน่งว่าง และช่องทางสรรหาแต่ละช่องทาง",
    icon: BriefcaseBusiness,
    // The shape of this menu follows the SANHA guide: a hub, then one entry per channel (lead, 9 Dec 2026).
    children: [
      { ...leaf("recruitment", "/recruitment", "ภาพรวมสรรหา", "ตำแหน่งว่าง ช่องทางสรรหา และสิ่งที่เพิ่งเกิดขึ้น", LayoutGrid), exact: true },
      leaf("matching", "/insight/matching", "คัดสรร · จับคู่ตำแหน่งว่าง", "หาคนที่เหมาะกับตำแหน่งว่าง เปรียบเทียบ แล้วนำเข้าตำแหน่ง", GitCompareArrows),
      { ...leaf("recruitment", "/recruitment/cases", "คัดเลือกจากบัญชี", "ขอใช้บัญชีผู้สอบแข่งขันได้ของส่วนราชการอื่น ทำทีละงานจนสั่งบรรจุ", ListChecks), also: /^\/recruitment\/R\d/ },
      leaf("channels", "/recruitment/exams", "แข่งขัน", "ตำแหน่งสอบแข่งขัน ผู้สมัคร และผลสอบ", Trophy),
      leaf("channels", "/recruitment/special", "คัดเลือกพิเศษ", "ผู้เชี่ยวชาญเฉพาะทาง และนักเรียนทุนรัฐบาล", Award),
      leaf("transfer", "/recruitment/transfer", "รับโอน", "รับโอนข้าราชการจากกรมอื่นเข้าตำแหน่งว่าง", ArrowLeftRight),
    ],
  },
  leaf("dashboard", "/insight/dashboard", "ภาพรวมผู้บริหาร", "อัตรากำลัง การเกษียณ และงานสรรหา", ChartPie),
]

/** The menu one role sees: pages it may not open are dropped; a menu left with one page becomes that page. */
// (Until 10 Dec 2026 such a page took the menu's label; no role had a one-page menu then.)
export function navFor(role: RoleKey): NavEntry[] {
  const out: NavEntry[] = []
  for (const e of NAV) {
    if (e.kind === "leaf") {
      if (can(role, e.page)) out.push(e)
      continue
    }
    const kids = e.children.filter((c) => can(role, c.page))
    // one page left of a menu: it stands in the bar under its own name, which says more than the menu's
    if (kids.length === 1) out.push(kids[0]!)
    else if (kids.length > 1) out.push({ ...e, children: kids })
  }
  return out
}

/** Pages that stand outside the bar's menus: home is the seal, the work list is the bell, the overview an icon. */
const OFF_BAR: PageKey[] = ["home", "tasks", "dashboard"]

/**
 * What the bar across the top shows: the menus of the modules and nothing else (the lead, 11 Dec 2026: "เมนูมัน
 * เยอะไป", the three module menus "ดีแล้ว"). A role with fewer than two entries of its own (an outside agency, a
 * committee, an applicant) keeps "งานของฉัน" in the bar, because that page is where their work is.
 */
export function barFor(role: RoleKey): NavEntry[] {
  const all = navFor(role)
  const menus = all.filter((e) => e.kind === "group" || !OFF_BAR.includes(e.page))
  return menus.length >= 2 ? menus : all.filter((e) => e.kind === "group" || (e.page !== "home" && e.page !== "dashboard"))
}

export function isActive(href: string, path: string): boolean {
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`)
}

export function leafActive(l: NavLeaf, path: string): boolean {
  if (l.also?.test(path)) return true
  return l.exact ? path === l.href : isActive(l.href, path)
}

export function entryActive(e: NavEntry, path: string): boolean {
  return e.kind === "leaf" ? leafActive(e, path) : e.children.some((c) => leafActive(c, path))
}

export function entryKey(e: NavEntry): string {
  return e.kind === "leaf" ? e.href : `group:${e.id}`
}
