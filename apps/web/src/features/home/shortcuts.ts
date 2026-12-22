import type { RoleKey } from "@mofhr/contracts"
import { Award, CalendarOff, ChartPie, Clock, FileClock, FilePenLine, FilePlus2, GitCompareArrows, IdCard, ListChecks, ListTodo, type LucideIcon, Network, Replace, Trophy, UserSearch, UsersRound } from "lucide-react"
import { mayOpen } from "@/features/shell/role-views"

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
  div: [START, { href: "/org/changes/new", title: "ขอเปลี่ยนตำแหน่ง", note: "ปรับปรุง เกลี่ย หรือเปลี่ยนชื่อตำแหน่ง", icon: Replace }, { href: "/insight/dashboard", title: "ภาพรวมของหน่วยงาน", note: "อัตรากำลัง การเกษียณ และผลการประเมินของกอง", icon: ChartPie }, ORG, TALENT],
  hr: [
    START,
    { href: "/insight/matching", title: "หาคนที่เหมาะกับตำแหน่งว่าง", note: "จับคู่จากทักษะ สายงาน วุฒิ และระดับ", icon: GitCompareArrows },
    { href: "/records", title: "จัดทำทะเบียนประวัติ", note: "ทะเบียนประวัติของผู้บรรจุใหม่", icon: FilePenLine },
    TALENT,
  ],
  head: [{ href: "/insight/dashboard", title: "ภาพรวมผู้บริหาร", note: "อัตรากำลัง การเกษียณ และงานสรรหา", icon: ChartPie }, { ...TASKS, title: "งานที่รอการตัดสินใจ", note: "เรื่องที่รอคุณอนุมัติหรือมีคำสั่ง" }, ORG, TALENT],
  board: [TASKS, { href: "/recruitment/exams", title: "สอบแข่งขัน", note: "ตำแหน่งที่เปิดสอบ ผู้สมัคร และคะแนน", icon: Trophy }, { href: "/recruitment/special", title: "คัดเลือกพิเศษ", note: "ผู้เชี่ยวชาญเฉพาะทางและนักเรียนทุน", icon: Award }],
  owner: [TASKS, { href: "/recruitment/cases", title: "คำขอใช้บัญชี", note: "คำขอที่ส่งถึงหน่วยงานของคุณ และบัญชีที่ส่งไปแล้ว", icon: ListChecks }],
  ocsc: [
    TASKS,
    { href: "/org/changes", title: "คำขอเปลี่ยนตำแหน่ง", note: "คำขอและมติที่ส่งถึงหน่วยงานกลาง", icon: Replace },
    { href: "/work/workforce", title: "บริหารกำลังคน", note: "กรอบอัตรากำลังและแผนของส่วนราชการ", icon: UsersRound },
    { href: "/people", title: "ทะเบียนประวัติ", note: "ตรวจทะเบียนประวัติข้าราชการ (ก.พ. 7)", icon: IdCard },
  ],
  cand: [
    TASKS,
    { href: "/recruitment/exams", title: "สอบแข่งขัน", note: "ตำแหน่งที่เปิดสอบ และสถานะการสมัครของคุณ", icon: Trophy },
    { href: "/records", title: "ทะเบียนประวัติของฉัน", note: "บันทึกและตรวจข้อมูลส่วนบุคคลของคุณ", icon: FilePenLine },
    { href: "/upkeep", title: "ขอแก้ไขข้อมูลส่วนตัว", note: "ยื่นคำขอแก้ไขข้อมูลในทะเบียนประวัติ", icon: FileClock },
  ],
  emp: [
    TASKS,
    // the two things a civil servant opens most, built 21 Dec 2026 night: their time and their leave
    { href: "/work/time/part/record", title: "เวลาปฏิบัติราชการของฉัน", note: "ลงเวลา ดูเวลาทั้งเดือน และขอแก้ไขเวลา", icon: Clock },
    { href: "/work/leave/part/request", title: "ยื่นใบลา", note: "วันลาคงเหลือ ยื่นใบลา และติดตามผล", icon: CalendarOff },
    { href: "/people", title: "ทะเบียนประวัติของฉัน", note: "ประวัติ ตำแหน่ง และเพิ่มแผนพัฒนาของคุณ", icon: IdCard },
  ],
}

export function shortcutsFor(role: RoleKey): Shortcut[] {
  return BY_ROLE[role].filter((s) => mayOpen(role, s.href))
}
