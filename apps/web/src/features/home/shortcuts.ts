import type { RoleKey } from "@mofhr/contracts"
import { CalendarOff, ChartPie, Clock, FileClock, FilePenLine, FilePlus2, GitCompareArrows, LayoutGrid, ListTodo, type LucideIcon, Network, Replace, UserSearch } from "lucide-react"
import { can, pageOf } from "@/features/shell/role-views"

// The few things each role comes to the system to start, one press from the home page. An entry is shown only when
// the role may open its page; the ones that start work are listed only for the roles the API lets start it.

export interface Shortcut {
  href: string
  title: string
  note: string
  icon: LucideIcon
}

const START: Shortcut = { href: "/recruitment/cases/new", title: "เริ่มสรรหาตำแหน่งว่าง", note: "เปิดงานสรรหาจากตำแหน่งว่าง", icon: FilePlus2 }
const TALENT: Shortcut = { href: "/talent", title: "ค้นหาคนตามทักษะ", note: "ใน สป.กค. หรือข้ามกรมในกระทรวง", icon: UserSearch }
const ORG: Shortcut = { href: "/org", title: "เปิดผังองค์กร", note: "โครงสร้าง อัตรากำลัง และตำแหน่งว่าง", icon: Network }
const TASKS: Shortcut = { href: "/tasks", title: "งานของฉัน", note: "ขั้นตอนทั้งหมดที่รอคุณดำเนินการ", icon: ListTodo }

const BY_ROLE: Record<RoleKey, Shortcut[]> = {
  div: [START, { href: "/org/changes/new", title: "ขอเปลี่ยนตำแหน่ง", note: "ปรับปรุง เกลี่ย หรือเปลี่ยนชื่อตำแหน่ง", icon: Replace }, ORG, TALENT],
  hr: [
    START,
    { href: "/insight/matching", title: "หาคนที่เหมาะกับตำแหน่งว่าง", note: "จับคู่จากทักษะ สายงาน วุฒิ และระดับ", icon: GitCompareArrows },
    { href: "/records", title: "จัดทำทะเบียนประวัติ", note: "ทะเบียนประวัติของผู้บรรจุใหม่", icon: FilePenLine },
    TALENT,
  ],
  head: [{ href: "/insight/dashboard", title: "ภาพรวมผู้บริหาร", note: "อัตรากำลัง การเกษียณ และงานสรรหา", icon: ChartPie }, { ...TASKS, title: "งานที่รอการตัดสินใจ", note: "เรื่องที่รอคุณอนุมัติหรือมีคำสั่ง" }, ORG, TALENT],
  board: [TASKS, { href: "/recruitment", title: "ภาพรวมสรรหา", note: "ตำแหน่งว่างและช่องทางสรรหา", icon: LayoutGrid }],
  owner: [TASKS],
  ocsc: [
    TASKS,
    { href: "/org/changes", title: "คำขอเปลี่ยนตำแหน่ง", note: "คำขอและมติที่ส่งถึงหน่วยงานกลาง", icon: Replace },
    { href: "/upkeep", title: "คำขอแก้ไขวันเดือนปีเกิด", note: "คำขอที่ส่งถึง ก.พ. พิจารณา", icon: FileClock },
  ],
  cand: [
    TASKS,
    { href: "/records", title: "ทะเบียนประวัติของฉัน", note: "บันทึกและตรวจข้อมูลส่วนบุคคลของคุณ", icon: FilePenLine },
    { href: "/upkeep", title: "ขอแก้ไขข้อมูลส่วนตัว", note: "ยื่นคำขอแก้ไขข้อมูลในทะเบียนประวัติ", icon: FileClock },
  ],
  emp: [
    TASKS,
    // the two things a civil servant opens most, built 21 Dec 2026 night: their time and their leave
    { href: "/work/time/part/record", title: "เวลาปฏิบัติราชการของฉัน", note: "ลงเวลา ดูเวลาทั้งเดือน และขอแก้ไขเวลา", icon: Clock },
    { href: "/work/leave/part/request", title: "ยื่นใบลา", note: "วันลาคงเหลือ ยื่นใบลา และติดตามผล", icon: CalendarOff },
    { href: "/work/develop", title: "แผนพัฒนารายบุคคล", note: "IDP คำขอไปอบรม และผลการพัฒนา", icon: FilePenLine },
  ],
}

export function shortcutsFor(role: RoleKey): Shortcut[] {
  return BY_ROLE[role].filter((s) => {
    const page = pageOf(s.href.split("?")[0]!)
    return page !== null && can(role, page)
  })
}
