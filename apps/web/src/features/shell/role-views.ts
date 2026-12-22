import type { RoleKey } from "@mofhr/contracts"
import { type PageKey, can } from "@/shared/lib/access"

// Who may open what is one table, `shared/lib/access.ts` (the SA's sheet "Side Bar"); this file holds how a role's
// screens are worded and drawn. Both are read through here by the features.
export { type MenuKey, OWN_PERSON, type PageKey, type WorkPage, can, inMenu, landing, mayOpen, pageOf, partsFor } from "@/shared/lib/access"

/** staff: the office's own side · exec: the head of the agency · partner: outside agencies · applicant: the person applying. */
export type Space = "staff" | "exec" | "committee" | "partner" | "applicant"

export interface RoleView {
  space: Space
  /** Short name for the header pill. */
  short: string
  /** One line on whose screen this is, under the greeting. */
  scope: string
  /** Parts of a recruitment case this role sees. */
  caseView: { candidates: boolean; lists: boolean; history: boolean }
  /** May see which steps wait for other roles (the presenter's map of the flow). */
  seesOthersQueue: boolean
}

const FULL_CASE = { candidates: true, lists: true, history: true }

export const ROLE_VIEWS: Record<RoleKey, RoleView> = {
  hr: { space: "staff", short: "สบค.", scope: "เห็นทุกส่วนของระบบ ในฐานะเจ้าของงานบริหารงานบุคคล", caseView: FULL_CASE, seesOthersQueue: true },
  div: { space: "staff", short: "กอง / สำนัก", scope: "ดูแลบุคลากรในหน่วยงาน: ภาพรวมของกอง รับรองเวลา วันลา แผนพัฒนา และผลการปฏิบัติราชการ", caseView: FULL_CASE, seesOthersQueue: true },
  head: { space: "exec", short: "ผู้บริหาร", scope: "เห็นภาพรวมผู้บริหาร และเรื่องที่รออนุมัติหรือมีคำสั่ง", caseView: FULL_CASE, seesOthersQueue: true },
  board: { space: "committee", short: "คณะกรรมการ", scope: "เห็นเฉพาะเรื่องที่คณะกรรมการพิจารณา: การสอบและคัดเลือก การประเมิน และงานวินัย", caseView: FULL_CASE, seesOthersQueue: false },
  owner: { space: "partner", short: "เจ้าของบัญชี", scope: "หน่วยงานภายนอก เห็นเฉพาะคำขอใช้บัญชีที่ส่งถึงหน่วยงานของคุณ", caseView: { candidates: true, lists: true, history: false }, seesOthersQueue: false },
  // ก.พ. also changes a date of birth in the record for the agency, which cannot (M1B box 06)
  ocsc: { space: "partner", short: "ก.พ.", scope: "หน่วยงานภายนอก ตรวจกรอบอัตรากำลัง ทะเบียนประวัติ คุณวุฒิ และรายงานที่ส่งถึง ก.พ.", caseView: { candidates: true, lists: false, history: false }, seesOthersQueue: false },
  // once appointed, the applicant is the owner of an e-record (M1A): they prove who they are and enter their own data;
  // afterwards they ask for a change to it (M1B box 03)
  cand: { space: "applicant", short: "ผู้สมัคร", scope: "เห็นเฉพาะการสมัครและขั้นตอนของตัวเอง ไม่เห็นข้อมูลของผู้สมัครคนอื่น", caseView: { candidates: false, lists: false, history: false }, seesOthersQueue: false },
  // a civil servant of the office acting on their own record in the systems of the work engine (21 Dec 2026)
  emp: { space: "staff", short: "ข้าราชการ", scope: "เห็นข้อมูลและงานของตัวเอง: ทะเบียนประวัติ เวลา การลา การพัฒนา การประเมิน ค่าล่วงเวลา และสิทธิต่างๆ", caseView: { candidates: false, lists: false, history: false }, seesOthersQueue: false },
}

/** What the search can find for a role (it looks only through what the role may open). */
export function searchHint(role: RoleKey): string {
  const finds = [can(role, "profile") ? "คน" : null, can(role, "talent") ? "ทักษะ" : null, can(role, "cases") ? "งานสรรหา" : null].filter(Boolean)
  return finds.length ? `ค้นหา${finds.join(" ")} หรือชื่อหน้า` : "ค้นหาหน้าที่ต้องการ"
}

export const PAGE_NAMES: Record<PageKey, string> = {
  home: "หน้าหลัก",
  tasks: "งานของฉัน",
  people: "ทะเบียนประวัติ",
  profile: "โปรไฟล์บุคลากร",
  record: "จัดทำทะเบียนประวัติ",
  upkeep: "ปรับปรุงทะเบียนประวัติ",
  users: "ผู้ใช้งานและสิทธิ์",
  changes: "คำขอเปลี่ยนตำแหน่ง",
  talent: "ค้นหาตามทักษะ",
  org: "โครงสร้างและอัตรากำลัง",
  recruitment: "ภาพรวมสรรหา",
  cases: "สรรหา โดยคัดเลือกจากบัญชี",
  exams: "สรรหา โดยสอบแข่งขัน",
  special: "สรรหา โดยคัดเลือกพิเศษ",
  case: "งานสรรหา",
  matching: "จับคู่ตำแหน่งว่าง",
  transfer: "สรรหา โดยรับโอน",
  dashboard: "ภาพรวมผู้บริหาร",
  develop: "พัฒนาบุคลากร",
  perf: "ประเมินการปฏิบัติราชการ",
  hipps: "ระบบ HiPPS",
  pay: "บริหารวงเงินและค่าตอบแทน",
  discipline: "การดำเนินการทางวินัย",
  grievance: "ร้องทุกข์",
  appeal: "อุทธรณ์",
  time: "ระบบบันทึกเวลา",
  leave: "การลา",
  career: "เส้นทางความก้าวหน้าทางอาชีพ",
  qual: "รับรองคุณวุฒิ",
  decor: "เครื่องราชอิสริยาภรณ์",
  exit: "การออกจากราชการ",
  relocate: "การโอนย้าย",
  workforce: "บริหารกำลังคน",
  overtime: "ค่าล่วงเวลา",
}
