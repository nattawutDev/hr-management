import type { RoleKey } from "@mofhr/contracts"

/**
 * What each role sees. [mock] The POC has no sign-in: the role comes from the demo switcher. In the real
 * system the same table would come from the person's rights, and the API would enforce it on every read too
 * (today it does for the cross-department talent search only).
 *
 * Kept in one place so the lead can move a page in or out of a role in one line.
 */
export type PageKey = "home" | "tasks" | "people" | "profile" | "record" | "upkeep" | "users" | "talent" | "org" | "changes" | "recruitment" | "channels" | "case" | "matching" | "transfer" | "dashboard" | WorkPage
/**
 * The systems of the work engine (21 Dec 2026), each a page at /work/<key>, and the evaluation, rebuilt the same day as
 * its own pages at /perf (rounds, indicators, competencies, one form per person). Probation runs in the work engine at
 * /work/probation but is part of the evaluation's page: the module has two entries only (the lead, 21 Dec 2026:
 * "ประเมิน มีแค่ 2 submenu").
 */
export type WorkPage = "develop" | "perf" | "hipps" | "pay" | "discipline" | "grievance" | "appeal" | "time" | "leave" | "career" | "qual" | "decor" | "exit" | "relocate" | "workforce" | "overtime"
const WORK: WorkPage[] = ["develop", "perf", "hipps", "pay", "discipline", "grievance", "appeal", "time", "leave", "career", "qual", "decor", "exit", "relocate", "overtime"]
// บริหารกำลังคน (22 Dec 2026): the sheet "Side Bar" gives it to HR Exec and HR Admin only, so it is not among every role's WORK
const PLANNING: WorkPage[] = ["workforce"]

/** staff: the office's own side · exec: the head of the agency · partner: outside agencies · applicant: the person applying. */
export type Space = "staff" | "exec" | "committee" | "partner" | "applicant"

export interface RoleView {
  space: Space
  /** Short name for the header pill. */
  short: string
  /** One line on whose screen this is, under the greeting. */
  scope: string
  pages: PageKey[]
  /** Parts of a recruitment case this role sees. */
  caseView: { candidates: boolean; lists: boolean; history: boolean }
  /** May see which steps wait for other roles (the presenter's map of the flow). */
  seesOthersQueue: boolean
}

const ALL: PageKey[] = ["home", "tasks", "people", "profile", "record", "upkeep", "users", "talent", "org", "changes", "recruitment", "channels", "case", "matching", "transfer", "dashboard", ...WORK, ...PLANNING]
const FULL_CASE = { candidates: true, lists: true, history: true }

export const ROLE_VIEWS: Record<RoleKey, RoleView> = {
  hr: { space: "staff", short: "สบค.", scope: "เห็นทุกส่วนของระบบ ในฐานะเจ้าของงานสรรหา", pages: ALL, caseView: FULL_CASE, seesOthersQueue: true },
  div: { space: "staff", short: "กอง / สำนัก", scope: "เห็นโครงสร้าง ตำแหน่ง บุคลากร และงานสรรหาของหน่วยงาน", pages: ["home", "tasks", "people", "profile", "record", "upkeep", "talent", "org", "changes", "recruitment", "channels", "case", ...WORK], caseView: FULL_CASE, seesOthersQueue: true },
  head: { space: "exec", short: "ผู้บริหาร", scope: "เห็นภาพรวมผู้บริหาร งานที่รออนุมัติ และข้อมูลทั้งหมดเพื่อตัดสินใจ", pages: ALL, caseView: FULL_CASE, seesOthersQueue: true },
  board: { space: "committee", short: "คณะกรรมการ", scope: "เห็นเฉพาะงานสรรหาที่ต้องประเมิน", pages: ["home", "tasks", "recruitment", "case", "perf", "hipps", "discipline", "career", "decor"], caseView: FULL_CASE, seesOthersQueue: false },
  owner: { space: "partner", short: "เจ้าของบัญชี", scope: "หน่วยงานภายนอก เห็นเฉพาะคำขอใช้บัญชีที่ส่งถึงหน่วยงานของคุณ", pages: ["home", "tasks", "case"], caseView: { candidates: true, lists: true, history: false }, seesOthersQueue: false },
  // ก.พ. also stands in the "หน่วยงานกลาง" lane of a request to change a post (M2B boxes 08 and 11), and changes a date
  // of birth in the record for the agency, which cannot (M1B box 06)
  ocsc: { space: "partner", short: "ก.พ.", scope: "หน่วยงานภายนอก เห็นเฉพาะรายงานผลการคัดเลือก คำขอเปลี่ยนตำแหน่ง และคำขอแก้ไขวัน เดือน ปีเกิดที่ส่งถึง ก.พ.", pages: ["home", "tasks", "case", "changes", "upkeep", "grievance", "appeal", "qual"], caseView: { candidates: true, lists: false, history: false }, seesOthersQueue: false },
  // once appointed, the applicant is the owner of an e-record (M1A): they prove who they are and enter their own data;
  // afterwards they ask for a change to it (M1B box 03)
  cand: { space: "applicant", short: "ผู้สมัคร", scope: "เห็นเฉพาะขั้นตอนของตัวเอง ไม่เห็นข้อมูลของผู้สมัครคนอื่น", pages: ["home", "tasks", "case", "record", "upkeep"], caseView: { candidates: false, lists: false, history: false }, seesOthersQueue: false },
  // a civil servant of the office acting on their own record in the systems of the work engine (21 Dec 2026)
  emp: { space: "staff", short: "ข้าราชการ", scope: "เห็นงานของตัวเอง: เวลา การลา แผนพัฒนา การประเมิน การเบิกเงิน ค่าล่วงเวลา เครื่องราชฯ การโอนย้าย วินัย ร้องทุกข์ และอุทธรณ์", pages: ["home", "tasks", ...WORK], caseView: { candidates: false, lists: false, history: false }, seesOthersQueue: false },
}

/** Which page an address is. Unknown addresses are left to the router (404). */
export function pageOf(path: string): PageKey | null {
  if (path === "/") return "home"
  if (path === "/tasks") return "tasks"
  if (path === "/people") return "people"
  if (path.startsWith("/people/")) return "profile"
  if (path === "/talent") return "talent"
  if (path === "/records" || path.startsWith("/records/")) return "record"
  if (path === "/upkeep" || path.startsWith("/upkeep/")) return "upkeep"
  if (path === "/users" || path.startsWith("/users/")) return "users"
  if (path === "/org/changes" || path.startsWith("/org/changes/")) return "changes"
  if (path === "/org") return "org"
  // The hub and the list of cases (ก); the channels' own screens (ข), (ค); รับโอน reads other departments' staff, so it is open to the roles the matching is.
  if (path === "/recruitment" || path === "/recruitment/cases" || path === "/recruitment/cases/new") return "recruitment"
  if (path === "/recruitment/exams" || path.startsWith("/recruitment/exams/") || path === "/recruitment/special") return "channels"
  if (path === "/recruitment/transfer") return "transfer"
  if (path.startsWith("/recruitment/")) return "case"
  if (path === "/insight/matching" || path.startsWith("/insight/matching/")) return "matching"
  if (path === "/insight/dashboard") return "dashboard"
  if (path === "/perf" || path.startsWith("/perf/") || path === "/work/probation" || path.startsWith("/work/probation/")) return "perf"
  const work = /^\/work\/([a-z]+)/.exec(path)?.[1]
  if (work && ([...WORK, ...PLANNING] as string[]).includes(work)) return work as WorkPage
  return null
}

export function can(role: RoleKey, page: PageKey): boolean {
  return ROLE_VIEWS[role].pages.includes(page)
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
  channels: "สอบแข่งขัน และคัดเลือกพิเศษ",
  case: "งานสรรหา",
  matching: "จับคู่ตำแหน่งว่าง",
  transfer: "รับโอน",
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
