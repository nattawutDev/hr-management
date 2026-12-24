import type { RoleKey } from "@mofhr/contracts"
import { ArrowLeftRight, ArrowUpDown, Award, BadgeCheck, Bell, BriefcaseBusiness, CalendarClock, CalendarOff, ChartColumnBig, ChartNoAxesColumnIncreasing, ChartPie, CircleHelp, ClipboardCheck, ClipboardList, Clock, Database, FileCheck2, FileClock, FilePenLine, FileSearch, Gauge, Gavel, GitCompareArrows, GraduationCap, HandCoins, House, IdCard, ListChecks, ListTodo, LogOut, type LucideIcon, Medal, MessageSquareWarning, Network, Plug, Replace, Route, Scale, Settings, Star, Target, Trophy, UserCheck, UserCog, UserSearch, Users, Wallet } from "lucide-react"
import { type MenuKey, type PageKey, ROLE_VIEWS, inMenu } from "./role-views"

export interface NavLeaf {
  kind: "leaf"
  /** Its line in the table of rights (`shared/lib/access.ts`); home and งานของฉัน are every role's. */
  menu: MenuKey | "home" | "tasks"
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
/**
 * The second level of a menu when the SA's sheet gives it a third (21 Dec 2026): a row that opens its pages. `base` is
 * the address of its system: a page under it that none of its entries names (one piece of work) lights the row.
 */
export interface NavBranch {
  kind: "branch"
  label: string
  hint: string
  icon: LucideIcon
  base?: string
  children: (NavLeaf | NavSoon)[]
}
export interface NavGroup {
  kind: "group"
  id: string
  label: string
  hint: string
  icon: LucideIcon
  /** The module's own page, if it has one that no entry names: being on it lights the menu. */
  base?: string
  children: (NavLeaf | NavBranch | NavSoon)[]
}
/** A system of the plan that is not built yet: listed in its menu, greyed out, opens nothing; `parts` are its third level. */
export interface NavSoon {
  kind: "soon"
  menu: MenuKey
  label: string
  hint: string
  icon: LucideIcon
  parts?: string[]
}
export type NavEntry = NavLeaf | NavGroup

/** The menu opened from the gear of the top bar, not from the side menu. */
export const SYSTEM_ID = "system"

const leaf = (menu: NavLeaf["menu"], href: string, label: string, hint: string, icon: LucideIcon): NavLeaf => ({ kind: "leaf", menu, page: menu.split("/")[0] as PageKey, href, label, hint, icon })
const soon = (menu: MenuKey, label: string, hint: string, icon: LucideIcon, parts?: string[]): NavSoon => ({ kind: "soon", menu, label, hint, icon, ...(parts ? { parts } : {}) })
const branch = (label: string, hint: string, icon: LucideIcon, base: string | undefined, children: NavBranch["children"]): NavBranch => ({ kind: "branch", label, hint, icon, ...(base ? { base } : {}), children })

/** The pages a menu entry leads to, its third level included (a system not built yet leads nowhere). */
export function pagesIn(e: NavEntry | NavBranch): NavLeaf[] {
  if (e.kind === "leaf") return [e]
  return e.children.flatMap((c) => (c.kind === "leaf" ? [c] : c.kind === "branch" ? pagesIn(c) : []))
}

/**
 * Every page a role can go to. Since 21 Dec 2026 the modules, their order, their entries and the third level are the
 * SA's sheet "Side Bar" (the lead: "ปรับเมนู และ nested menu ตาม ชีทของ SA", the spreadsheet "MOF - HR : List Module
 * 10/12/2026"): System · ภาพรวมผู้บริหาร · สรรหาและบรรจุ · โครงสร้างและอัตรากำลัง · ข้อมูลบุคลากร · ประเมินผลและผลงาน ·
 * ค่าตอบแทนและสิทธิประโยชน์ · เลื่อนระดับและโยกย้าย · วินัย, as the SA updated it on 22 Dec 2026 (the lead: "ชีท side bar
 * มีอัพเดทด้วย"): the module ภาพรวมผู้บริหาร took the place of บริหารภาพรวม and of พัฒนาและอบรม, and holds the executive
 * overview, บริหารกำลังคน and พัฒนาบุคลากร; making a development plan (IDP/Course) left the menu for a button
 * "+เพิ่มแผนพัฒนา" on ทะเบียนประวัติ, so พัฒนาบุคลากร's third level is the approval and the record of training (its work
 * of making plans still counts on the row's own address). Labels are the sheet's; where the sheet adds a name in
 * brackets the menu keeps the short name and the hint the rest. Home comes first; the module ภาพรวมผู้บริหาร is the first
 * of the side menu, as the executive overview was before (the lead, 21 Dec 2026: "ให้เอามาเป็น menu แรก"). บริหารกำลังคน
 * is the SA's flow M9A (22 Dec 2026), whose overview is the sheet's "ภาพรวมอัตราว่าง-ครอง, สัดส่วนกำลังคน". "งานของฉัน" and System are not menus (the lead, 21 Dec 2026: "เอาเมนูงานของฉัน ไปใส่
 * header ดีกว่าและ system ย้ายเป็นเมนูเหมือน setting"): the first is a button of the top bar, the second its gear
 * (`systemFor`); the drawer and the side menu list the rest (`menuFor`, `sideFor`).
 *
 * The sheet's permissions column is applied since the evening of 22 Dec 2026 (the lead: "Sidebar แก้ไขเรียบร้อย รวมถึง
 * สิทธิ์ในแต่ละ Menu ว่าใครเข้ามาทำอะไรในระบบ"): each entry names its line of `MENU_ROLES` (`shared/lib/access.ts`), and the
 * same update shortened three labels (ประเมินผลประจำรอบ, จัดทำรอบการเลื่อนเงินเดือน, ผลการลงโทษ).
 *
 * Pages built before the sheet that it does not name keep a place beside their nearest entry, each marked below:
 * คำขอเปลี่ยนตำแหน่ง, the record pages under จัดการข้อมูลบุคลากร, ค้นหาตามทักษะ; so does ตั้งค่าสมรรถนะ (Competency), which the
 * sheet has not taken in yet. The hub of recruitment (/recruitment) has no entry; being on it lights its menu.
 */
export const NAV: NavEntry[] = [
  leaf("home", "/", "หน้าหลัก", "งานถัดไปของคุณ และภาพรวม", House),
  leaf("tasks", "/tasks", "งานของฉัน", "ขั้นตอนที่รอคุณดำเนินการ", ListTodo),
  {
    kind: "group",
    id: SYSTEM_ID,
    // the SA's sheet "Side Bar" calls this module "System"; the screen shows it in Thai
    label: "ตั้งค่าระบบ",
    hint: "สิทธิ์เข้าใช้งาน ข้อมูลพื้นฐาน การเชื่อมต่อ ช่วยเหลือ และการแจ้งเตือน",
    icon: Settings,
    children: [
      leaf("users", "/users", "การจัดการสิทธิ์เข้าใช้งาน", "บัญชีผู้ใช้งาน และใครสร้างผู้ใช้งานได้", UserCog),
      soon("master", "ข้อมูลพื้นฐาน (Master)", "ตารางรหัสและค่าตั้งต้นของระบบ", Database),
      soon("link", "การถ่ายโอนข้อมูล API", "เชื่อมโยง ก.พ.7 อิเล็กทรอนิกส์ และ DPIS", Plug),
      soon("help", "ช่วยเหลือการใช้งาน (Tool Tip)", "คู่มือและคำแนะนำการใช้งาน (ตอนนี้มีคำอธิบายเมื่อชี้ที่ปุ่มและหัวข้อ)", CircleHelp),
      soon("notices", "แจ้งเตือน", "ตั้งค่าและประวัติการแจ้งเตือน (ตอนนี้งานที่รอคุณดูได้ที่ปุ่มงานของฉันมุมขวาบน)", Bell),
    ],
  },
  {
    kind: "group",
    id: "overview",
    label: "ภาพรวมผู้บริหาร",
    hint: "ภาพรวมผู้บริหาร บริหารกำลังคน และพัฒนาบุคลากร",
    icon: Gauge,
    children: [
      leaf("dashboard", "/insight/dashboard", "ภาพรวมผู้บริหาร", "อัตรากำลัง การเกษียณ และงานสรรหา", ChartPie),
      // the SA's flow M9A (22 Dec 2026)
      leaf("workforce", "/work/workforce", "บริหารกำลังคน", "อัตราว่าง-ครอง แผนอัตรากำลัง และขออนุมัติกรอบ", ChartColumnBig),
      // a plan is made from the person's record (ทะเบียนประวัติ, "+เพิ่มแผนพัฒนา"), so the sheet lists the approval and the record only
      branch("พัฒนาบุคลากร", "อนุมัติแผนพัฒนา และผลและประวัติการฝึกอบรม", GraduationCap, "/work/develop", [
        leaf("develop/approve", "/work/develop/part/approve", "อนุมัติแผนพัฒนาและอบรม", "เห็นชอบ IDP แผนประจำปีและงบประมาณ และอนุมัติให้ไปอบรม", FileCheck2),
        leaf("develop/record", "/work/develop/part/record", "บันทึกผลและประวัติการฝึกอบรม", "ส่งหลักฐาน ประเมินผล และรับรองประวัติการอบรม", GraduationCap),
      ]),
    ],
  },
  {
    kind: "group",
    id: "recruit",
    label: "สรรหาและบรรจุ",
    hint: "สรรหาแต่ละช่องทางจนบรรจุและรายงานตัว",
    icon: BriefcaseBusiness,
    base: "/recruitment",
    children: [
      leaf("matching", "/insight/matching", "สรรหา โดยจับคู่ตำแหน่งว่าง", "หาคนที่เหมาะกับตำแหน่งว่าง เปรียบเทียบ แล้วยืนยันตำแหน่ง", GitCompareArrows),
      { ...leaf("cases", "/recruitment/cases", "สรรหา โดยคัดเลือกจากบัญชี", "ขอใช้บัญชีผู้สอบแข่งขันได้ของส่วนราชการอื่น ทำทีละงานจนสั่งบรรจุ", ListChecks), also: /^\/recruitment\/R\d/ },
      leaf("exams", "/recruitment/exams", "สรรหา โดยสอบแข่งขัน", "ตำแหน่งสอบแข่งขัน ผู้สมัคร และผลสอบ", Trophy),
      leaf("special", "/recruitment/special", "สรรหา โดยคัดเลือกพิเศษ", "ผู้เชี่ยวชาญเฉพาะทาง และนักเรียนทุนรัฐบาล", Award),
      leaf("transfer", "/recruitment/transfer", "สรรหา โดยรับโอน", "รับโอนข้าราชการจากกรมอื่นเข้าตำแหน่งว่าง", ArrowLeftRight),
    ],
  },
  {
    kind: "group",
    id: "structure",
    label: "โครงสร้างและอัตรากำลัง",
    hint: "ผังองค์กร อัตรากำลัง 4 ประเภท และตำแหน่งว่าง",
    icon: Network,
    children: [
      { ...leaf("org", "/org", "ผังองค์กร", "Org Chart: โครงสร้าง อัตรากำลัง 4 ประเภท ตำแหน่งว่าง และเริ่มสรรหา", Network), exact: true },
      // not in the sheet: a request to change a post changes the structure, so it stands beside the chart
      leaf("changes", "/org/changes", "คำขอเปลี่ยนตำแหน่ง", "ขอปรับปรุง เกลี่ย หรือเปลี่ยนชื่อตำแหน่ง และติดตามมติ", Replace),
    ],
  },
  {
    kind: "group",
    id: "people",
    label: "ข้อมูลบุคลากร",
    hint: "ทะเบียนประวัติ เวลา การลา ความก้าวหน้า คุณวุฒิ และเครื่องราชฯ",
    icon: Users,
    children: [
      leaf("people", "/people", "ทะเบียนประวัติ", "ก.พ.7 / สมุดประวัติ: รายชื่อและโปรไฟล์บุคลากรของ สป.กค.", IdCard),
      // the sheet's "จัดการข้อมูลบุคลากร" checks the evidence before it goes into the record: the two flows that do (M1A, M1B)
      branch("จัดการข้อมูลบุคลากร", "ตรวจสอบหลักฐานก่อนลงทะเบียนประวัติ", FilePenLine, undefined, [
        leaf("record", "/records", "จัดทำทะเบียนประวัติ", "ทะเบียนประวัติของผู้บรรจุใหม่: สร้างผู้ใช้งาน บันทึกข้อมูล 9 รายการ ลงนามรับรอง", FilePenLine),
        leaf("upkeep", "/upkeep", "ปรับปรุงทะเบียนประวัติ", "ความเคลื่อนไหว คำขอแก้ไขข้อมูลส่วนตัว และควบคุมเกษียณอายุ", FileClock),
      ]),
      // not in the sheet
      leaf("talent", "/talent", "ค้นหาตามทักษะ", "หาคนจากทักษะ ใน สป.กค. หรือข้ามกรมในกระทรวง", UserSearch),
      // built on 21 Dec 2026 night from the SA's folder (the lead: "ขึ้นเมนูที่ยังขาดในเว็บเรา"), parts as the sheet names them
      branch("ระบบบันทึกเวลา", "ลงเวลาปฏิบัติราชการ และผู้บังคับบัญชารับรองเวลา", Clock, "/work/time", [
        leaf("time/record", "/work/time/part/record", "บันทึกเวลา", "ลงเวลาเข้า–ออก ดูเวลาของตนเองทั้งเดือน และขอแก้ไขเวลา", Clock),
        leaf("time/certify", "/work/time/part/certify", "รับรองเวลา", "เวลาของหน่วยวันนี้ คำขอแก้ไขเวลา และรับรองสรุปรายเดือน", ClipboardCheck),
      ]),
      branch("การลา", "ยื่นใบลา อนุมัติ และสรุปวันลาตามระเบียบว่าด้วยการลา", CalendarOff, "/work/leave", [
        leaf("leave/request", "/work/leave/part/request", "ยื่นใบลา", "วันลาคงเหลือ ยื่นใบลา 11 ประเภท และติดตามผล", CalendarOff),
        leaf("leave/review", "/work/leave/part/review", "สรุปและตรวจสอบวันลา", "ใบลาที่รอความเห็นและการอนุญาต ผู้ลาวันนี้ และสรุปวันลาของหน่วย", ListChecks),
      ]),
      leaf("career", "/work/career", "เส้นทางความก้าวหน้าทางอาชีพ", "Career Path: เกณฑ์เลื่อนระดับ ผู้มีคุณสมบัติ และคำขอประเมิน", Route),
      leaf("qual", "/work/qual", "รับรองคุณวุฒิ", "ยื่นขอรับรองคุณวุฒิ ตรวจหลักฐาน และปรับเงินเดือนตามคุณวุฒิ", BadgeCheck),
      branch("เครื่องราชอิสริยาภรณ์", "เสนอขอ ตรวจคุณสมบัติ และทะเบียนเครื่องราชฯ", Medal, "/work/decor", [
        leaf("decor/nominate", "/work/decor/part/nominate", "เสนอขอเครื่องราชฯ", "รอบปี คณะกรรมการระดับกระทรวง และส่ง สลค.", Medal),
        leaf("decor/check", "/work/decor/part/check", "ตรวจสอบคุณสมบัติ", "ผู้มีสิทธิ์ตามเกณฑ์ รับรองคุณสมบัติตนเอง และตรวจระดับกรม", ClipboardCheck),
        leaf("decor/registry", "/work/decor/part/registry", "ประกาศรายชื่อ/คืนเครื่องราชฯ", "ราชกิจจานุเบกษา ทะเบียนผู้ได้รับ จ่ายดวงตรา และเรียกคืน", Award),
      ]),
    ],
  },
  {
    kind: "group",
    id: "evaluate",
    label: "ประเมินผลและผลงาน",
    hint: "ประเมินการปฏิบัติราชการ และระบบ HiPPS",
    icon: ClipboardCheck,
    children: [
      // lit by its base on a round's pages for สบค., whose rights are the set-up and probation
      branch("ประเมินการปฏิบัติราชการ", "KPI · Competency · Probation", ClipboardCheck, "/perf", [
        { ...leaf("perf/setup", "/perf/setup", "ตั้งค่าตัวชี้วัด/ข้อตกลง (KPI)", "ตั้งรอบ คลังตัวชี้วัด และสร้างใบประเมิน หรือทำข้อตกลงของคุณ", Target), also: /^\/perf\/(new|[^/]+\/(criteria|kpis|forms))$/ },
        // not in the sheet: the meeting of 22 Dec 2026 asked for the competencies to be set from an entry of their own
        { ...leaf("perf/competency", "/perf/setup/competencies", "ตั้งค่าสมรรถนะ (Competency)", "มาตรวัด คลังสมรรถนะ และระดับที่คาดหวังของแต่ละระดับตำแหน่ง", ChartNoAxesColumnIncreasing), also: /^\/perf\/[^/]+\/competencies$/ },
        leaf("perf/round", "/perf", "ประเมินผลประจำรอบ", "รอบละ 6 เดือน: ภาพรวมของรอบ ตัวชี้วัด สถานะใบประเมิน และใบประเมินรายบุคคล", ClipboardList),
        leaf("perf/probation", "/work/probation", "ประเมินทดลองปฏิบัติหน้าที่ราชการ", "ผู้บรรจุใหม่: มอบหมายงาน พัฒนา บันทึกผล ประเมิน จนมีคำสั่ง", UserCheck),
      ]),
      leaf("hipps", "/work/hipps", "ระบบ HiPPS", "ระบบข้าราชการผู้มีผลสัมฤทธิ์สูง", Star),
    ],
  },
  {
    kind: "group",
    id: "pay",
    label: "ค่าตอบแทนและสิทธิประโยชน์",
    hint: "บริหารวงเงินและค่าตอบแทน ค่าล่วงเวลา และสิทธิประโยชน์",
    icon: Wallet,
    children: [
      branch("บริหารวงเงินและค่าตอบแทน", "รอบเลื่อนเงินเดือน เบิกจ่าย และหักหนี้", Wallet, "/work/pay", [
        leaf("pay/round", "/work/pay/part/round", "จัดทำรอบการเลื่อนเงินเดือน", "ปีละ 2 รอบ: เปิดรอบ ตรวจสิทธิ จัดสรรวงเงิน ลงนามคำสั่ง แล้วเบิกจ่าย", HandCoins),
        soon("pay/allowance", "จัดการเงินประจำตำแหน่ง/เงินเพิ่ม", "เงินประจำตำแหน่ง เงินเพิ่ม และค่าตอบแทนอื่นนอกจากเงินเดือน", Wallet),
        soon("pay/rules", "ตั้งค่าเกณฑ์การคำนวณเงินเดือน", "ร้อยละฐานในการคำนวณตามกฎ ก.พ. ว่าด้วยการเลื่อนเงินเดือน", Settings),
      ]),
      // the SA's flows M4.3A–C (22 Dec 2026): set up, request and report, the month's evidence for payment
      leaf("overtime", "/work/overtime", "ค่าล่วงเวลา", "ขออนุมัติ ลงเวลา รายงานผล และเบิกค่าตอบแทนนอกเวลาราชการ", CalendarClock),
      soon("benefits", "สิทธิประโยชน์ข้าราชการ ตามลำดับชั้น", "สิทธิประโยชน์ตามระดับตำแหน่ง", Award),
    ],
  },
  {
    kind: "group",
    id: "move",
    label: "เลื่อนระดับและโยกย้าย",
    hint: "การโอนย้าย และการออกจากราชการ",
    icon: ArrowUpDown,
    children: [
      // built 22 Dec 2026 from the SA's flow M10A; the sheet gives it no third level
      leaf("relocate", "/work/relocate", "การโอนย้าย", "รับโอน ให้โอน และย้ายภายในกรม", ArrowLeftRight),
      leaf("exit", "/work/exit", "การออกจากราชการ", "ลาออก ให้ออก เกษียณ และส่งมอบงาน", LogOut),
    ],
  },
  {
    kind: "group",
    id: "discipline",
    label: "วินัย",
    hint: "การดำเนินการทางวินัย ร้องทุกข์ และอุทธรณ์",
    icon: Scale,
    children: [
      branch("การดำเนินการทางวินัย", "รับเรื่อง สืบสวน สอบสวน ลงโทษ และรายงาน", Scale, "/work/discipline", [
        leaf("discipline/investigate", "/work/discipline/part/investigate", "สืบสวน/สอบสวนทางวินัย", "รับเรื่อง สืบสวน วินิจฉัยมูล แจ้งข้อกล่าวหา และสอบสวน", FileSearch),
        leaf("discipline/punish", "/work/discipline/part/punish", "ผลการลงโทษ", "ออกคำสั่ง แจ้งคำสั่ง และรายงาน อ.ก.พ. หรือ ก.พ.", Gavel),
      ]),
      leaf("grievance", "/work/grievance", "ร้องทุกข์", "ยื่นและติดตามเรื่องร้องทุกข์", MessageSquareWarning),
      leaf("appeal", "/work/appeal", "อุทธรณ์", "ยื่นและติดตามเรื่องอุทธรณ์คำสั่งลงโทษ", Scale),
    ],
  },
  // มาตรฐานทางจริยธรรม was taken out at the lead's word (21 Dec 2026, "เอาออกก่อน"); the SA's sheet has no such menu.
]

/** Whether an entry of the tree is the role's: its line in the table of rights, for a system not built yet as well. */
function holds(role: RoleKey, e: NavLeaf | NavSoon): boolean {
  return e.menu === "home" || e.menu === "tasks" || inMenu(role, e.menu)
}

function kidsFor(role: RoleKey, g: NavGroup): NavGroup["children"] {
  const out: NavGroup["children"] = []
  for (const c of g.children) {
    if (c.kind !== "branch") {
      if (holds(role, c)) out.push(c)
      continue
    }
    const kids = c.children.filter((k) => holds(role, k))
    const first = kids[0]
    if (kids.some((k) => k.kind === "leaf")) out.push({ ...c, children: kids })
    // a branch with nothing built that the role may open: its planned parts
    else if (first?.kind === "soon") out.push(soon(first.menu, c.label, c.hint, c.icon, kids.map((k) => k.label)))
  }
  return out
}

/** The office's own staff and its executives: their menu keeps the sheet's tree even where one page of a module is left. */
function keepsTree(role: RoleKey): boolean {
  const space = ROLE_VIEWS[role].space
  return space === "staff" || space === "exec"
}

/**
 * The menu one role sees: the entries the sheet gives it (22 Dec 2026), those not built yet included. For a role from
 * outside the office, a menu left with one page becomes that page; the office's own roles see the sheet's tree as it is.
 */
export function navFor(role: RoleKey, from: NavEntry[] = NAV): NavEntry[] {
  const out: NavEntry[] = []
  for (const e of from) {
    if (e.kind === "leaf") {
      if (holds(role, e)) out.push(e)
      continue
    }
    const kids = kidsFor(role, e)
    const only = kids.length === 1 ? kids[0] : undefined
    if (only?.kind === "leaf" && !keepsTree(role)) out.push(only)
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
 * that has nothing in it. System has no third level.
 */
export function systemFor(role: RoleKey): (Omit<NavGroup, "children"> & { children: (NavLeaf | NavSoon)[] }) | null {
  const g = NAV.find((e): e is NavGroup => e.kind === "group" && e.id === SYSTEM_ID)
  const kids = g ? kidsFor(role, g).filter((c): c is NavLeaf | NavSoon => c.kind !== "branch") : []
  return g && kids.length ? { ...g, children: kids } : null
}

export function isActive(href: string, path: string): boolean {
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`)
}

export function leafActive(l: NavLeaf, path: string): boolean {
  if (l.also?.test(path)) return true
  return l.exact ? path === l.href : isActive(l.href, path)
}

/**
 * The one entry lit at an address: an entry that names the address among its own (`also`) first, then the one whose
 * address is the longest match, then the first in the menu's order. A page named twice lights
 * once, and a page under another entry's address (a round's set-up under /perf) lights its own entry only.
 */
export function litLeaf(entries: NavEntry[], path: string): NavLeaf | null {
  let best: NavLeaf | null = null
  let score = -1
  for (const l of entries.flatMap(pagesIn)) {
    if (!leafActive(l, path)) continue
    const s = l.also?.test(path) ? 10_000 : l.href.length
    if (s > score) {
      best = l
      score = s
    }
  }
  return best
}

/** Whether a branch is where you are: one of its pages is lit, or, with none lit anywhere, you are under its system. */
export function branchActive(b: NavBranch, path: string, lit: NavLeaf | null): boolean {
  if (lit) return b.children.includes(lit)
  return !!b.base && isActive(b.base, path)
}

export function entryActive(e: NavEntry, path: string, lit: NavLeaf | null): boolean {
  if (e.kind === "leaf") return e === lit
  if (e.children.some((c) => (c.kind === "leaf" ? c === lit : c.kind === "branch" && branchActive(c, path, lit)))) return true
  return !lit && !!e.base && isActive(e.base, path)
}

/**
 * How many steps wait for the role on each page of its menus, keyed by the page's address (the lead, 21 Dec 2026:
 * "ถ้ามีการทำรายการอะไรที่จะอยากให้มี badges ขึ้นมาในเมนูข้างซ้ายด้วย จะได้รู้ว่ามีงานใหม่เข้ามา"). Given the steps this
 * browser has not opened yet since 22 Dec 2026 (`seen.ts`), so a badge is news, not the whole queue. A task counts on the
 * entry its link would light; a piece of work whose page no entry names counts on its system's row of the third level
 * (keyed by that row's `base`); a task the role has no entry for counts nowhere but in "งานของฉัน".
 */
export function badgesFor(role: RoleKey, hrefs: string[]): Record<string, number> {
  const entries = navFor(role)
  const bases = entries.flatMap((e) => (e.kind === "group" ? [...e.children.flatMap((c) => (c.kind === "branch" && c.base ? [c.base] : [])), ...(e.base ? [e.base] : [])] : []))
  const out: Record<string, number> = {}
  for (const h of hrefs) {
    const path = h.split(/[?#]/)[0] ?? h
    const key = litLeaf(entries, path)?.href ?? bases.find((b) => isActive(b, path))
    if (key) out[key] = (out[key] ?? 0) + 1
  }
  return out
}

/** The waiting steps under an entry of the menu, all its levels counted once each. */
export function countIn(e: NavGroup | NavBranch, badges: Record<string, number>): number {
  const keys = new Set([...pagesIn(e).map((l) => l.href), ...(e.base ? [e.base] : []), ...e.children.flatMap((c) => (c.kind === "branch" && c.base ? [c.base] : []))])
  return [...keys].reduce((s, k) => s + (badges[k] ?? 0), 0)
}

export function entryKey(e: NavEntry): string {
  return e.kind === "leaf" ? e.href : `group:${e.id}`
}
