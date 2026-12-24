import type { RoleKey } from "@mofhr/contracts"

/**
 * Who may open what. [mock] The POC has no sign-in: the role comes from the profile menu. In the real system the same
 * table would come from the person's rights, and the API would enforce it on every read too (today the API checks the
 * role on every action, and narrows what the civil servant, the applicant and the agency that owns a list are given).
 *
 * Two levels, since 22 Dec 2026:
 * 1. The menu: the permissions column of the SA's sheet "Side Bar" ("สิทธิ์ในแต่ละ Menu ว่าใครเข้ามาทำอะไรในระบบ"),
 *    `MENU_ROLES` below, one line an entry, in the sheet's order. The lead moves an entry in or out of a role there.
 * 2. The flow: a role the SA's flow gives a step to opens that one piece of work from "งานของฉัน" even where the sheet
 *    gives it no menu (`FLOW_ROLES`, `RECORD_ROLES` …), never the list. So no flow stops for want of a menu entry.
 */
const HR: RoleKey[] = ["hr"]
const EVERYONE: RoleKey[] = ["hr", "div", "head", "board", "owner", "ocsc", "cand", "emp"]

export const MENU_ROLES = {
  // System
  users: HR,
  master: HR,
  link: ["hr", "ocsc"],
  help: EVERYONE,
  notices: EVERYONE,
  // ภาพรวมผู้บริหาร: a director's overview is of their own division (the API narrows it)
  dashboard: ["head", "hr", "div"],
  workforce: ["head", "hr", "ocsc"],
  // not an entry of the sheet but its button "+เพิ่มแผนพัฒนา" on ทะเบียนประวัติ: whoever starts an IDP follows it here
  "develop/plan": ["hr", "emp"],
  "develop/approve": ["hr", "div"],
  "develop/record": ["hr", "emp", "ocsc"],
  // สรรหาและบรรจุ
  matching: ["hr", "head"],
  cases: ["hr", "head", "owner", "cand"],
  exams: ["hr", "board", "cand"],
  special: ["hr", "head", "board", "cand"],
  transfer: ["hr", "head", "emp"],
  // โครงสร้างและอัตรากำลัง
  org: ["hr", "div", "head", "board", "owner", "ocsc", "emp"],
  // not in the sheet, and set aside (`SET_ASIDE`)
  changes: ["hr", "div", "head", "ocsc"],
  // ข้อมูลบุคลากร: the civil servant's ทะเบียนประวัติ is their own profile (`landing`)
  people: ["hr", "emp", "ocsc"],
  record: HR,
  upkeep: HR,
  // not in the sheet: kept for the roles the API lets search (`TALENT_ROLES`)
  talent: ["hr", "div", "head"],
  "time/record": ["emp"],
  "time/certify": ["div", "hr"],
  "leave/request": ["emp"],
  "leave/review": ["div", "hr"],
  career: ["hr", "div", "head", "board", "emp"],
  qual: ["emp", "hr", "ocsc"],
  "decor/nominate": ["hr", "head"],
  "decor/check": ["hr", "div"],
  "decor/registry": ["hr", "emp"],
  // ประเมินผลและผลงาน
  "perf/setup": ["hr", "div", "emp"],
  // not in the sheet (the meeting of 22 Dec 2026): สบค. sets the competencies, the evaluator reads the levels expected;
  // the civil servant checks theirs on their own form, which the entry above opens
  "perf/competency": ["hr", "div"],
  "perf/round": ["div", "emp", "head"],
  "perf/probation": ["div", "board", "hr"],
  hipps: ["hr", "head", "board", "ocsc"],
  // ค่าตอบแทนและสิทธิประโยชน์
  "pay/round": ["hr", "head"],
  "pay/allowance": HR,
  "pay/rules": ["hr", "ocsc"],
  overtime: ["emp", "div", "hr"],
  benefits: ["hr", "emp"],
  // เลื่อนระดับและโยกย้าย
  relocate: ["emp", "hr", "head"],
  exit: ["hr", "head", "emp"],
  // วินัย
  "discipline/investigate": ["board", "hr"],
  "discipline/punish": ["head", "hr", "ocsc"],
  grievance: ["emp", "hr", "board"],
  appeal: ["emp", "hr", "board", "ocsc"],
} satisfies Record<string, RoleKey[]>
export type MenuKey = keyof typeof MENU_ROLES

/** The systems of the work engine, each a page at /work/<key>; "perf" is the evaluation, whose pages are at /perf. */
export type WorkPage = "develop" | "perf" | "hipps" | "pay" | "discipline" | "grievance" | "appeal" | "time" | "leave" | "career" | "qual" | "decor" | "exit" | "relocate" | "workforce" | "overtime"
export type PageKey = "home" | "tasks" | "people" | "profile" | "record" | "upkeep" | "users" | "talent" | "org" | "changes" | "recruitment" | "cases" | "exams" | "special" | "transfer" | "case" | "matching" | "dashboard" | WorkPage

/**
 * Pages set aside for now: no role opens them, so no menu, search, card, shortcut or link leads there; the code and the
 * API stay. คำขอเปลี่ยนตำแหน่ง (M2B) since 22 Dec 2026, the SA team's round of 22-12-2569: "คำขอเปลี่ยนตำแหน่งเอาออก
 * เพราะตำแหน่งจะเปลี่ยนและ อัพเดทตามกำลังคนที่มีในปัจจุบัน".
 */
const SET_ASIDE: MenuKey[] = ["changes"]

/** Whether the sheet gives this entry of the menu to the role. */
export function inMenu(role: RoleKey, key: MenuKey): boolean {
  return !SET_ASIDE.includes(key) && (MENU_ROLES[key] as RoleKey[]).includes(role)
}

/** The parts of a system the menu names, in its order: ["time/record", "time/certify"]; none for a system of one page. */
const partsOf = (page: string) => (Object.keys(MENU_ROLES) as MenuKey[]).filter((k) => k.startsWith(`${page}/`))
/** The parts of บริหารวงเงินและค่าตอบแทน that wait to be built have no page. */
const NOT_BUILT: MenuKey[] = ["pay/allowance", "pay/rules"]
const builtParts = (page: string) => partsOf(page).filter((k) => !NOT_BUILT.includes(k))

/**
 * The roles the SA's flows give a step in each system of the work engine (its lanes, `work/systems*.ts` of the API):
 * they open a piece of work, and start the kinds that are theirs, whether or not the menu lists the system for them.
 */
const FLOW_ROLES: Record<string, RoleKey[]> = {
  develop: ["emp", "div", "hr", "head"],
  probation: ["hr", "div", "emp", "board", "head"],
  hipps: ["board", "hr", "emp", "div"],
  pay: ["hr", "head", "emp"],
  discipline: ["emp", "head", "board", "div", "hr"],
  grievance: ["emp", "head", "ocsc", "div", "hr"],
  appeal: ["emp", "ocsc", "head", "hr"],
  time: ["emp", "hr", "div"],
  leave: ["emp", "div", "head", "hr"],
  career: ["hr", "emp", "board"],
  qual: ["emp", "div", "hr", "head", "ocsc"],
  decor: ["hr", "emp", "board", "head"],
  exit: ["emp", "div", "hr", "head"],
  workforce: ["hr", "head"],
  relocate: ["emp", "hr", "div", "head"],
  overtime: ["hr", "div", "head", "emp"],
}
/** A recruitment case (M3A, M3B): every lane of the two flows; the unit's notice of a vacancy (A01) is where one begins. */
const CASE_ROLES: RoleKey[] = ["hr", "div", "head", "board", "owner", "ocsc", "cand"]
const CASE_STARTERS: RoleKey[] = ["div", "hr"]
/** The hub of recruitment is no entry of the sheet: for the two roles that hold most of its channels. */
const HUB: RoleKey[] = ["hr", "head"]
/** The making of an e-record (M1A) and its upkeep (M1B); a director or the head may be given the right to make accounts. */
const RECORD_ROLES: RoleKey[] = ["hr", "cand", "head", "div"]
const UPKEEP_ROLES: RoleKey[] = ["hr", "cand", "head", "ocsc"]
/** The owner of a record has no menu for it, but the two flows start with them: their pages stay open to them. */
const RECORD_LISTS: RoleKey[] = ["cand"]
/** The rounds of the evaluation: whoever sets one up or takes part in it, and the committee that screens it (KPI-17). */
const ROUND_ROLES: RoleKey[] = ["hr", "div", "emp", "head", "board"]

/** [mock] The person the role "ข้าราชการ (เจ้าของประวัติ)" stands for: `EMP_PERSON` of the API's work engine. */
export const OWN_PERSON = "p05"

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
  if (path === "/recruitment") return "recruitment"
  if (path === "/recruitment/cases" || path === "/recruitment/cases/new") return "cases"
  if (path === "/recruitment/exams" || path.startsWith("/recruitment/exams/")) return "exams"
  if (path === "/recruitment/special") return "special"
  if (path === "/recruitment/transfer") return "transfer"
  // links name what holds a post as /recruitment/<no>: an exam (E…) and a special selection (S…, G…) have their own pages
  if (/^\/recruitment\/E\d{3}$/.test(path)) return "exams"
  if (/^\/recruitment\/[SG]\d{3}$/.test(path)) return "special"
  if (path.startsWith("/recruitment/")) return "case"
  if (path === "/insight/matching" || path.startsWith("/insight/matching/")) return "matching"
  if (path === "/insight/dashboard") return "dashboard"
  if (path === "/perf" || path.startsWith("/perf/") || path === "/work/probation" || path.startsWith("/work/probation/")) return "perf"
  const work = /^\/work\/([a-z]+)/.exec(path)?.[1]
  return work && work in FLOW_ROLES ? (work as WorkPage) : null
}

/** Whether a role may open a page: for a system of several parts, any of them; "profile" is the profile of anyone. */
export function can(role: RoleKey, page: PageKey): boolean {
  switch (page) {
    case "home":
    case "tasks":
      return true
    case "profile":
      return role !== "emp" && inMenu(role, "people")
    case "recruitment":
      return HUB.includes(role)
    case "case":
      return CASE_ROLES.includes(role)
    default: {
      const parts = builtParts(page)
      return parts.length ? parts.some((k) => inMenu(role, k)) : page in MENU_ROLES && inMenu(role, page as MenuKey)
    }
  }
}

/** Whether a role may open an address, the address of one piece of work included. Unknown ones are the router's (404). */
export function mayOpen(role: RoleKey, href: string): boolean {
  const path = href.split(/[?#]/)[0] || "/"
  const page = pageOf(path)
  if (!page) return true
  if (page === "changes") return can(role, page)
  const [, a, b, c] = path.split("/")
  if (a === "people" && b) return can(role, "profile") || (role === "emp" && b === OWN_PERSON)
  if (a === "records") return can(role, page) || (b ? RECORD_ROLES : RECORD_LISTS).includes(role)
  if (a === "upkeep") return can(role, page) || (b ? UPKEEP_ROLES : RECORD_LISTS).includes(role)
  if (path === "/users/new") return ["hr", "div", "head"].includes(role)
  if (path === "/recruitment/cases/new") return CASE_STARTERS.includes(role)
  if (a === "perf") {
    // the address itself only leads on to the round under way
    if (!b) return inMenu(role, "perf/round") || inMenu(role, "perf/setup")
    if (c === "competencies") return inMenu(role, "perf/competency") || (b !== "setup" && inMenu(role, "perf/setup"))
    if (b === "setup" || b === "new" || /^(criteria|kpis|forms)$/.test(c ?? "")) return inMenu(role, "perf/setup")
    // the civil servant reads their own form, not a colleague's nor an indicator person by person
    if (role === "emp" && c && c !== OWN_PERSON) return false
    return ROUND_ROLES.includes(role)
  }
  if (a === "work" && b) {
    if (b === "probation" && !c) return inMenu(role, "perf/probation")
    if (!c) return can(role, page)
    if (c === "part") {
      const key = `${b}/${path.split("/")[4]}`
      return key in MENU_ROLES ? inMenu(role, key as MenuKey) : true
    }
    return can(role, page) || FLOW_ROLES[b]!.includes(role)
  }
  return can(role, page)
}

/** The parts of a system a role may open, as the API keys them: all of them, some, or none. */
export function partsFor(role: RoleKey, system: string): { keys: string[]; whole: boolean } {
  const all = builtParts(system)
  const mine = all.filter((k) => inMenu(role, k))
  return { keys: mine.map((k) => k.slice(system.length + 1)), whole: mine.length === all.length }
}

/**
 * Where an address leads for a role that has only a part of what is there: a system's whole list becomes the first part
 * the role may open, and the register of everyone the civil servant's own profile. Null: the address stands.
 */
export function landing(role: RoleKey, path: string): string | null {
  if (path === "/people" && role === "emp") return `/people/${OWN_PERSON}`
  const system = /^\/work\/([a-z]+)$/.exec(path)?.[1]
  if (!system) return null
  const { keys, whole } = partsFor(role, system)
  return !whole && keys.length ? `/work/${system}/part/${keys[0]}` : null
}
