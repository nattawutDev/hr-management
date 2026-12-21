import type { RoleKey } from "@mofhr/contracts"
import { ArrowLeftRight, ArrowUpDown, Award, BadgeCheck, Bell, BriefcaseBusiness, CalendarClock, CalendarOff, ChartPie, CircleHelp, ClipboardCheck, Clock, Database, FileClock, FilePenLine, Gauge, GitCompareArrows, GraduationCap, House, IdCard, LayoutGrid, ListChecks, ListTodo, LogOut, type LucideIcon, Medal, MessageSquareWarning, Network, Plug, Replace, Route, Scale, Settings, Sparkles, Star, Trophy, UserCog, UserSearch, Users, Wallet } from "lucide-react"
import { type PageKey, ROLE_VIEWS, can } from "./role-views"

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
  children: (NavLeaf | NavSoon)[]
}
/** A system of the plan that is not built yet: listed in its menu, greyed out, opens nothing. */
export interface NavSoon {
  kind: "soon"
  label: string
  hint: string
  icon: LucideIcon
}
export type NavEntry = NavLeaf | NavGroup

/** The menu opened from the gear of the top bar, not from the side menu. */
export const SYSTEM_ID = "system"

const leaf = (page: PageKey, href: string, label: string, hint: string, icon: LucideIcon): NavLeaf => ({ kind: "leaf", page, href, label, hint, icon })
const soon = (label: string, hint: string, icon: LucideIcon): NavSoon => ({ kind: "soon", label, hint, icon })

/** The pages a menu entry leads to (a system not built yet leads nowhere). */
export function pagesIn(e: NavEntry): NavLeaf[] {
  return e.kind === "leaf" ? [e] : e.children.filter((c): c is NavLeaf => c.kind === "leaf")
}

/**
 * Every page a role can go to, in the modules of the plan's table "Module Slide" (the lead, 21 Dec 2026: "ตั้งกลุ่มเมนู
 * ตามนี้ และถ้าเมนูไหนยังไม่ได้ทำ ให้ disable รอไว้ก่อน"): home, then the executive overview for the roles that may see
 * it (the lead the same day: "ให้เอามาเป็น menu แรก"), the person's own work, then the modules in the table's order.
 * Each module lists the pages built for its systems, then its systems not built yet (`soon`). The table lists
 * "โครงสร้างและตำแหน่ง (Org Chart)" under both สรรหาและบรรจุ and เลื่อนระดับและโยกย้าย; it is listed once, under the
 * first, so that a page is lit in one menu only. The search lists all of it. "งานของฉัน" and System are not menus
 * any more (the lead, 21 Dec 2026: "เอาเมนูงานของฉัน ไปใส่ header ดีกว่าและ system ย้ายเป็นเมนูเหมือน setting"): the
 * first is a button of the top bar, the second its gear (`systemFor`); the drawer and the side menu list the rest
 * (`menuFor`, `sideFor`).
 */
export const NAV: NavEntry[] = [
  leaf("home", "/", "หน้าหลัก", "งานถัดไปของคุณ และภาพรวม", House),
  leaf("dashboard", "/insight/dashboard", "ภาพรวมผู้บริหาร", "อัตรากำลัง การเกษียณ และงานสรรหา", ChartPie),
  leaf("tasks", "/tasks", "งานของฉัน", "ขั้นตอนที่รอคุณดำเนินการ", ListTodo),
  {
    kind: "group",
    id: SYSTEM_ID,
    label: "System",
    hint: "สิทธิ์เข้าใช้งาน ข้อมูลพื้นฐาน การเชื่อมต่อ ช่วยเหลือ และการแจ้งเตือน",
    icon: Settings,
    children: [
      leaf("users", "/users", "ผู้ใช้งานและสิทธิ์", "การจัดการสิทธิ์เข้าใช้งาน: บัญชีผู้ใช้งาน และใครสร้างผู้ใช้งานได้", UserCog),
      soon("ข้อมูลพื้นฐาน (Master)", "ตารางรหัสและค่าตั้งต้นของระบบ", Database),
      soon("การถ่ายโอนข้อมูล API", "เชื่อมต่อและส่งข้อมูลกับระบบภายนอก", Plug),
      soon("ช่วยเหลือการใช้งาน", "คู่มือและคำแนะนำการใช้งาน (ตอนนี้มีคำอธิบายเมื่อชี้ที่ปุ่มและหัวข้อ)", CircleHelp),
      soon("แจ้งเตือน", "ตั้งค่าและประวัติการแจ้งเตือน (ตอนนี้งานที่รอคุณดูได้ที่ปุ่มงานของฉันมุมขวาบน)", Bell),
    ],
  },
  {
    kind: "group",
    id: "recruit",
    label: "สรรหาและบรรจุ",
    hint: "โครงสร้างและตำแหน่ง ตำแหน่งว่าง และช่องทางสรรหาแต่ละช่องทางจนบรรจุและรายงานตัว",
    icon: BriefcaseBusiness,
    // The recruitment pages follow the SANHA guide: a hub, then one entry per channel (lead, 9 Dec 2026).
    children: [
      { ...leaf("org", "/org", "ผังองค์กร", "โครงสร้าง อัตรากำลัง 4 ประเภท ตำแหน่งว่าง และเริ่มสรรหา", Network), exact: true },
      leaf("changes", "/org/changes", "คำขอเปลี่ยนตำแหน่ง", "ขอปรับปรุง เกลี่ย หรือเปลี่ยนชื่อตำแหน่ง และติดตามมติ", Replace),
      { ...leaf("recruitment", "/recruitment", "ภาพรวมสรรหา", "ตำแหน่งว่าง ช่องทางสรรหา และสิ่งที่เพิ่งเกิดขึ้น", LayoutGrid), exact: true },
      leaf("matching", "/insight/matching", "คัดสรร · จับคู่ตำแหน่งว่าง", "หาคนที่เหมาะกับตำแหน่งว่าง เปรียบเทียบ แล้วนำเข้าตำแหน่ง", GitCompareArrows),
      { ...leaf("recruitment", "/recruitment/cases", "คัดเลือกจากบัญชี", "ขอใช้บัญชีผู้สอบแข่งขันได้ของส่วนราชการอื่น ทำทีละงานจนสั่งบรรจุ", ListChecks), also: /^\/recruitment\/R\d/ },
      leaf("channels", "/recruitment/exams", "แข่งขัน", "ตำแหน่งสอบแข่งขัน ผู้สมัคร และผลสอบ", Trophy),
      leaf("channels", "/recruitment/special", "คัดเลือกพิเศษ", "ผู้เชี่ยวชาญเฉพาะทาง และนักเรียนทุนรัฐบาล", Award),
      leaf("transfer", "/recruitment/transfer", "รับโอน", "รับโอนข้าราชการจากกรมอื่นเข้าตำแหน่งว่าง", ArrowLeftRight),
    ],
  },
  {
    kind: "group",
    id: "people",
    label: "ข้อมูลบุคลากร",
    hint: "ทะเบียนประวัติ การปรับปรุงทะเบียนประวัติ และค้นหาคนตามทักษะ",
    icon: Users,
    children: [
      leaf("people", "/people", "ทะเบียนประวัติ", "รายชื่อและโปรไฟล์บุคลากรของ สป.กค.", IdCard),
      leaf("record", "/records", "จัดทำทะเบียนประวัติ", "ทะเบียนประวัติของผู้บรรจุใหม่: สร้างผู้ใช้งาน บันทึกข้อมูล 9 รายการ ลงนามรับรอง", FilePenLine),
      leaf("upkeep", "/upkeep", "ปรับปรุงทะเบียนประวัติ", "จัดการข้อมูลบุคลากร: ความเคลื่อนไหว คำขอแก้ไขข้อมูลส่วนตัว และควบคุมเกษียณอายุ", FileClock),
      leaf("talent", "/talent", "ค้นหาตามทักษะ", "หาคนจากทักษะ ใน สป.กค. หรือข้ามกรมในกระทรวง", UserSearch),
      soon("ระบบบันทึกเวลา", "บันทึกเวลาเข้าออกงาน", Clock),
      soon("การลา", "ยื่นใบลา อนุมัติ และสรุปวันลา", CalendarOff),
      soon("เส้นทางความก้าวหน้าทางอาชีพ", "เกณฑ์และความคืบหน้าตามเส้นทางอาชีพ", Route),
      soon("รับรองคุณวุฒิ", "ขอรับรองคุณวุฒิและปรับเงินเดือนตามคุณวุฒิ", BadgeCheck),
      soon("เครื่องราชอิสริยาภรณ์", "ตรวจสิทธิ์ เสนอขอ และทะเบียนเครื่องราชฯ", Medal),
    ],
  },
  {
    kind: "group",
    id: "develop",
    label: "พัฒนาและอบรม",
    hint: "พัฒนาบุคลากร",
    icon: GraduationCap,
    children: [leaf("develop", "/work/develop", "พัฒนาบุคลากร", "แผนพัฒนารายบุคคล คำขอฝึกอบรม และผลการอบรม", GraduationCap)],
  },
  {
    kind: "group",
    id: "evaluate",
    label: "ประเมินผลและผลงาน",
    hint: "ประเมินการปฏิบัติราชการ และระบบ HiPPS",
    icon: ClipboardCheck,
    children: [
      // two entries only (the lead, 21 Dec 2026); probation is a tab of the evaluation's page
      leaf("perf", "/perf", "ประเมินการปฏิบัติราชการ", "KPI · Competency · ทดลองปฏิบัติหน้าที่ราชการ", ClipboardCheck),
      leaf("hipps", "/work/hipps", "ระบบ HiPPS", "ระบบข้าราชการผู้มีผลสัมฤทธิ์สูง", Star),
    ],
  },
  {
    kind: "group",
    id: "pay",
    label: "เงินเดือน",
    hint: "บริหารวงเงินและค่าตอบแทน และค่าล่วงเวลา",
    icon: Wallet,
    children: [
      leaf("pay", "/work/pay", "บริหารวงเงินและค่าตอบแทน", "รอบเลื่อนเงินเดือน เบิกจ่าย และหักหนี้", Wallet),
      soon("ค่าล่วงเวลา", "เบิกค่าตอบแทนการปฏิบัติงานนอกเวลาราชการ", CalendarClock),
    ],
  },
  {
    kind: "group",
    id: "move",
    label: "เลื่อนระดับและโยกย้าย",
    hint: "การโอนย้าย และการออกจากราชการ (ผังองค์กรและตำแหน่งอยู่ในเมนูสรรหาและบรรจุ)",
    icon: ArrowUpDown,
    children: [
      soon("การโอนย้าย", "ย้ายภายใน และโอนไปส่วนราชการอื่น", ArrowLeftRight),
      soon("การออกจากราชการ", "ลาออก ให้ออก และส่งมอบงาน", LogOut),
    ],
  },
  {
    kind: "group",
    id: "overview",
    label: "บริหารภาพรวม",
    hint: "บริหารกำลังคน",
    icon: Gauge,
    children: [soon("บริหารกำลังคน", "แผนกำลังคนและแผนสืบทอดตำแหน่ง", Sparkles)],
  },
  {
    kind: "group",
    id: "discipline",
    label: "วินัย",
    hint: "วินัย ร้องทุกข์ และอุทธรณ์",
    icon: Scale,
    children: [
      leaf("discipline", "/work/discipline", "การดำเนินการทางวินัย", "รับเรื่อง สืบสวน สอบสวน และสั่งลงโทษ", Scale),
      leaf("grievance", "/work/grievance", "ร้องทุกข์", "ยื่นและติดตามเรื่องร้องทุกข์", MessageSquareWarning),
      leaf("appeal", "/work/appeal", "อุทธรณ์", "ยื่นและติดตามเรื่องอุทธรณ์คำสั่งลงโทษ", Scale),
    ],
  },
  // The table's last module, มาตรฐานทางจริยธรรม (one system of the same name, not built), was taken out of the menu at
  // the lead's word (21 Dec 2026, "เอาออกก่อน"): it read as the same name twice and opened nothing. Put it back here,
  // after วินัย, when its system is built.
]

/** The menu one role sees: pages it may not open are dropped; a menu left with one page becomes that page. */
// (Until 10 Dec 2026 such a page took the menu's label; no role had a one-page menu then.)
function seesPlan(role: RoleKey): boolean {
  const space = ROLE_VIEWS[role].space
  return space === "staff" || space === "exec"
}

// Systems not built yet are shown to the office's own staff and its executives only, not to outside agencies,
// the committee or applicants, who would only ever see a few pages of the system.
function kidsFor(role: RoleKey, g: NavGroup): NavGroup["children"] {
  return g.children.filter((c) => (c.kind === "soon" ? seesPlan(role) : can(role, c.page)))
}

export function navFor(role: RoleKey, from: NavEntry[] = NAV): NavEntry[] {
  const out: NavEntry[] = []
  for (const e of from) {
    if (e.kind === "leaf") {
      if (can(role, e.page)) out.push(e)
      continue
    }
    const kids = kidsFor(role, e)
    const pages = kids.filter((c): c is NavLeaf => c.kind === "leaf")
    // one page left of a menu and nothing waiting in it: it stands under its own name, which says more than the menu's
    if (kids.length === 1 && pages.length === 1) out.push(pages[0]!)
    else if (kids.length) out.push({ ...e, children: kids })
  }
  return out
}

/** The cookie that keeps the side menu folded or open, so the server draws it as it was left. */
export const NAV_COOKIE = "mofhr-nav"

/** What the top bar holds instead of a menu: "งานของฉัน" (its own button) and System (the gear). */
function inTopBar(e: NavEntry): boolean {
  return e.kind === "leaf" ? e.page === "tasks" : e.id === SYSTEM_ID
}

/** The menus of a role, as the phone's drawer lists them: all of `navFor` but what sits in the top bar. */
export function menuFor(role: RoleKey): NavEntry[] {
  return navFor(role, NAV.filter((e) => !inTopBar(e)))
}

/**
 * What the side menu lists (the team's Figma, "Direction · Side Menu B", 17 Dec 2569; applied 21 Dec 2026): the
 * menus of the role but home, which is the seal at its top and the first crumb of every page.
 */
export function sideFor(role: RoleKey): NavEntry[] {
  return menuFor(role).filter((e) => e.kind === "group" || e.page !== "home")
}

/**
 * System as the gear of the top bar shows it (the lead, 21 Dec 2026: "system ย้ายเป็นเมนูเหมือน setting"): the pages
 * of the menu this role may open and the systems not built yet, never folded into one page; none for a role
 * that has nothing in it.
 */
export function systemFor(role: RoleKey): NavGroup | null {
  const g = NAV.find((e): e is NavGroup => e.kind === "group" && e.id === SYSTEM_ID)
  const kids = g ? kidsFor(role, g) : []
  return g && kids.length ? { ...g, children: kids } : null
}

export function isActive(href: string, path: string): boolean {
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`)
}

export function leafActive(l: NavLeaf, path: string): boolean {
  if (l.also?.test(path)) return true
  return l.exact ? path === l.href : isActive(l.href, path)
}

export function entryActive(e: NavEntry, path: string): boolean {
  return e.kind === "leaf" ? leafActive(e, path) : e.children.some((c) => c.kind === "leaf" && leafActive(c, path))
}

/**
 * How many steps wait for the role on each page of its menus, keyed by the page's address (the lead, 21 Dec 2026:
 * "ถ้ามีการทำรายการอะไรที่จะอยากให้มี badges ขึ้นมาในเมนูข้างซ้ายด้วย จะได้รู้ว่ามีงานใหม่เข้ามา"). A task counts on the
 * page its link opens, as the menu would light it there; a task whose page the role has no entry for counts nowhere
 * but in "งานของฉัน".
 */
export function badgesFor(role: RoleKey, hrefs: string[]): Record<string, number> {
  const pages = navFor(role).flatMap(pagesIn)
  const out: Record<string, number> = {}
  for (const h of hrefs) {
    const page = pages.find((l) => leafActive(l, h.split(/[?#]/)[0] ?? h))
    if (page) out[page.href] = (out[page.href] ?? 0) + 1
  }
  return out
}

export function entryKey(e: NavEntry): string {
  return e.kind === "leaf" ? e.href : `group:${e.id}`
}
