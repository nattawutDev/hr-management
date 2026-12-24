// Shared between apps/web and apps/api. Request bodies are zod schemas; responses are plain types.
import { z } from "zod"
import type { PlanPickDto } from "./plan"

// ── roles ───────────────────────────────────────────────────────────────────────────────────────
// One role per lane of the SA's swimlane. "sys" is the system lane and "auto" marks connector boxes
// the engine passes through by itself; neither can be chosen in the role switcher.
// "emp" since 21 Dec 2026: a civil servant of the office acting on their own record (the seven systems of the work engine)
export const ROLE_KEYS = ["div", "hr", "head", "owner", "board", "cand", "ocsc", "emp"] as const
export const RoleKey = z.enum(ROLE_KEYS)
export type RoleKey = z.infer<typeof RoleKey>
export type LaneKey = RoleKey | "sys" | "auto"

export interface RoleInfo {
  key: RoleKey
  name: string
  /** Fictional person shown in the top bar while this role is active. */
  persona: string
  /** [mock] AI-generated portrait of that fictional person. */
  avatar: string
  hint: string
}

export const ROLES: RoleInfo[] = [
  { key: "div", name: "กอง / สำนัก", persona: "ธนพล ศรีสุข", avatar: "/avatars/pool/dir-m-3.jpg", hint: "หน่วยงานที่มีตำแหน่งว่าง และผู้บังคับบัญชาช่วงทดลองงาน" },
  { key: "hr", name: "ส่วนบริหารงานบุคคล (สบค.)", persona: "อรุณี มีสุข", avatar: "/avatars/pool/dir-f-2.jpg", hint: "เจ้าของงานสรรหาเกือบทุกขั้น" },
  { key: "head", name: "หัวหน้าส่วนราชการ / ผู้มีอำนาจ ม.57", persona: "สมชาย ใจดี", avatar: "/avatars/pool/exec-m-4.jpg", hint: "เลือกช่องทาง ตั้งคณะกรรมการ สั่งบรรจุ" },
  { key: "owner", name: "ส่วนราชการเจ้าของบัญชี", persona: "เจ้าหน้าที่ กรม ก (สมมติ)", avatar: "/avatars/pool/prof-m-1.jpg", hint: "หน่วยงานภายนอกที่ถูกขอใช้บัญชี" },
  { key: "board", name: "คณะกรรมการ", persona: "วิชัย ปัญญาดี", avatar: "/avatars/pool/exec-m-3.jpg", hint: "ประชุมและประเมินความเหมาะสม" },
  { key: "cand", name: "ผู้สมัคร / ผู้ได้รับการคัดเลือก", persona: "ผู้ได้รับการคัดเลือก", avatar: "/avatars/pool/it-m-3.jpg", hint: "สมัคร รายงานตัว บันทึกทะเบียนประวัติ" },
  { key: "ocsc", name: "สำนักงาน ก.พ.", persona: "เจ้าหน้าที่ ก.พ.", avatar: "/avatars/pool/dir-f-4.jpg", hint: "รับรายงานการคัดเลือก" },
  { key: "emp", name: "ข้าราชการ (เจ้าของประวัติ)", persona: "นางสุภาวดี แก้วมณีโชติ", avatar: "/avatars/pool/exec-f-1.jpg", hint: "ทำแผนพัฒนา รับการประเมิน เบิกเงิน ร้องทุกข์ และอุทธรณ์" },
]

export function laneName(key: LaneKey): string {
  if (key === "sys") return "ระบบ"
  if (key === "auto") return "ต่อเนื่องอัตโนมัติ"
  return ROLES.find((r) => r.key === key)?.name ?? key
}

/** The role travels in this header (web → API) and in a cookie (browser → web). */
export const ROLE_HEADER = "x-demo-role"
export const ROLE_COOKIE = "mofhr-demo-role"
export const DEFAULT_ROLE: RoleKey = "hr"

// ── requests ────────────────────────────────────────────────────────────────────────────────────
export const StartCaseInput = z.object({
  positionNo: z.string().min(1).max(12),
  /** What the unit records when it reports the vacancy (box A01): the cause, its memo and the files it attaches. */
  fields: z.record(z.string().max(40), z.string().trim().max(240)).optional(),
  /**
   * "list": a case of channel (ก), started from its own page. The SA team asked on 22 Dec 2569 that such a case begin
   * at stage 3: the system passes stages 1 and 2 (the vacancy, the budget, the executive's choice of channel) and the
   * presenter tells what they do.
   */
  channel: z.enum(["list"]).optional(),
})
export type StartCaseInput = z.infer<typeof StartCaseInput>

export const CompleteStepInput = z.object({
  choice: z.number().int().min(0).max(9).nullable().optional(),
  /** What the person typed into the step's form, by field key. */
  fields: z.record(z.string().max(24), z.string().max(240)).optional(),
})
export type CompleteStepInput = z.infer<typeof CompleteStepInput>

export const AutoRunInput = z.object({ until: z.enum(["one", "appoint", "end"]) })
export type AutoRunInput = z.infer<typeof AutoRunInput>

// ── org ─────────────────────────────────────────────────────────────────────────────────────────
/** Where a vacant post stands. Null on a post that is held. */
export type VacancyState = "ready" | "recruiting" | "blocked"
export const VACANCY_LABEL: Record<VacancyState, string> = { ready: "พร้อมสรรหา", recruiting: "อยู่ระหว่างสรรหา", blocked: "ยังสรรหาไม่ได้" }

/**
 * The four types of a civil servant's post (พ.ร.บ. ระเบียบข้าราชการพลเรือน พ.ศ. 2551 มาตรา 45), read from the level
 * the chart writes: "บริหาร …" and "อำนวยการ …" name their type; the levels of a knowledge worker and of general
 * work are their own names.
 */
export const POST_TYPES = ["บริหาร", "อำนวยการ", "วิชาการ", "ทั่วไป"] as const
export type PostType = (typeof POST_TYPES)[number]
export function postTypeOf(level: string): PostType | null {
  if (level.startsWith("บริหาร")) return "บริหาร"
  if (level.startsWith("อำนวยการ")) return "อำนวยการ"
  if (/^(ปฏิบัติการ|ชำนาญการ|เชี่ยวชาญ|ทรงคุณวุฒิ)/.test(level)) return "วิชาการ"
  if (/^(ปฏิบัติงาน|ชำนาญงาน|อาวุโส|ทักษะพิเศษ)/.test(level)) return "ทั่วไป"
  return null
}
export interface PositionDto {
  no: string
  title: string
  level: string
  /** Title as written on an order: the level is joined on for operational grades. */
  fullTitle: string
  /** Name of the post in the office's management beside its line of work ("ผู้เชี่ยวชาญด้าน…"), when the chart gives one. */
  roleTitle: string | null
  unitId: string
  unitName: string
  occupant: PersonRef | null
  caseNo: string | null
  /** Why this vacant post cannot be recruited yet (no budget to hire). */
  blockNote: string | null
  /** The request to change this post that is under way (C…). */
  changeNo: string | null
  vacancy: VacancyState | null
  /** Why a post that is `blocked` is closed. Only `budget` can be lifted by hand (สบค. records that the money has come). */
  blockKind: PostBlockKind | null
  /**
   * For `abolished`: the request that gave the post up to pay for another post's change (C…, M2B box 05), or the work in
   * which its holder left because the post was done away with (EX…).
   */
  abolishedBy: string | null
  /** For `move`: the approved move or transfer the post is kept for (TR…). */
  heldFor: string | null
}
/**
 * Why a vacant post is closed to recruitment: no budget yet, a request to change it under way, given up for good (the
 * offset of a request that went through, or done away with), or kept for a move or a transfer that has been approved.
 */
export type PostBlockKind = "budget" | "change" | "abolished" | "move"
/** Why nothing can be started on this vacant post now, or null. */
export function postBlock(p: Pick<PositionDto, "blockNote" | "changeNo">): string | null {
  if (p.changeNo) return `อยู่ระหว่างขอเปลี่ยนตำแหน่ง (คำขอ ${p.changeNo})`
  return p.blockNote
}
/** The standings of someone who no longer holds a post here: left the service, or transferred to another agency. */
export const GONE = { left: "ออกจากราชการ", moved: "โอนไปส่วนราชการอื่น" } as const
/** Whether a person, by their standing, still serves in this office. */
export const inService = (status: string): boolean => status !== GONE.left && status !== GONE.moved
/** The little another module needs to show a person: who, in what standing, with which picture. */
export interface PersonRef {
  id: string
  name: string
  status: string
  avatarUrl: string | null
}
/** The four kinds of staff the office's chart counts. Civil servants have a post each; the other three are counted per unit. */
export const STAFF_KINDS = [
  { key: "gov", short: "ขรก.", name: "ข้าราชการ" },
  { key: "emp", short: "พรก.", name: "พนักงานราชการ" },
  { key: "perm", short: "ลจป.", name: "ลูกจ้างประจำ" },
  { key: "temp", short: "ลจช.", name: "ลูกจ้างชั่วคราว" },
] as const
export interface StaffFrameDto {
  emp: number
  perm: number
  temp: number
}
export interface UnitDto {
  id: string
  parentId: string | null
  name: string
  /** สำนักงาน · สำนัก · ศูนย์ · กลุ่ม · ส่วน · ฝ่าย · กลุ่มงาน */
  kind: string
  headTitle: string
  headName: string | null
  headAvatarUrl: string | null
  /** Positions of this unit only. */
  positions: PositionDto[]
  /** Counts of civil servants' posts over this unit and every unit below it. */
  total: number
  filled: number
  vacant: number
  /** The vacant posts by where they stand: ready + recruiting + blocked = vacant. */
  ready: number
  recruiting: number
  blocked: number
  /** พรก. · ลจป. · ลูกจ้างชั่วคราว of the unit as a whole, on the units the chart counts them for. */
  staff: StaffFrameDto | null
}

export type OrgChangeKind = "improve" | "move" | "retitle" | "restructure"
export const ORG_CHANGE_KINDS: { key: OrgChangeKind; label: string; hint: string }[] = [
  { key: "improve", label: "ปรับปรุงการกำหนดตำแหน่ง", hint: "เปลี่ยนระดับของตำแหน่ง ในสายงานเดิม" },
  { key: "retitle", label: "เปลี่ยนชื่อตำแหน่งในสายงาน", hint: "เปลี่ยนสายงานของตำแหน่ง เช่น จากเจ้าพนักงานธุรการเป็นนักจัดการงานทั่วไป" },
  { key: "move", label: "เกลี่ยอัตรากำลัง", hint: "ย้ายตำแหน่งไปสังกัดหน่วยงานอื่นใน สป.กค." },
  { key: "restructure", label: "จัดโครงสร้างการแบ่งงานภายใน", hint: "เปลี่ยนการแบ่งงานภายในของหน่วยงาน" },
]
export function orgChangeLabel(kind: string): string {
  return ORG_CHANGE_KINDS.find((k) => k.key === kind)?.label ?? kind
}
/** One change of the structure: what changed, by which resolution and order, from which day. */
export interface OrgOrderDto {
  no: string
  kind: OrgChangeKind
  kindLabel: string
  subject: string
  unitId: string
  unitName: string
  positionNo: string | null
  resolution: string
  order: string
  effectiveAt: string
  /** chart: noted on the office's chart · request: asked for and approved in this system. */
  source: "chart" | "request"
  /** The post's state before the change is known, so the chart can be drawn as it was. */
  reversible: boolean
}
export interface OrgChartDto {
  /** The day the chart is drawn for: today, or an earlier day that was asked for. */
  asOf: string
  today: string
  /** Units, posts and staff counts follow the office's own chart of this date. */
  frame: { name: string; asOf: string }
  /** The change in force on `asOf`: the last one that took effect on or before it. */
  basis: OrgOrderDto | null
  /** Every change of the structure on record, newest first. */
  orders: OrgOrderDto[]
  units: UnitDto[]
  totals: { total: number; filled: number; vacant: number; recruiting: number; ready: number; blocked: number; emp: number; perm: number; temp: number }
  /** Requests to change a post that are under way. */
  openChanges: number
  /** Holders, vacancies and position numbers are demo data; the frame is the chart's. */
  mock: true
}

// A request to change a post (the SA's M2B: 13 boxes, 5 lanes).
/** Boxes of M2B that wait for a person. 12 (the system updates the post) and 13 (the half-yearly report) are not tasks of a request. */
export type OrgChangeStep = "03" | "04" | "05" | "06" | "07" | "08" | "09" | "10" | "11"
export interface PostShape {
  title: string
  level: string
  unitId: string
  unitName: string
}
export interface OrgChangeLogDto {
  step: string
  /** What happened, in this system's words. `text` is the box of the flow as drawn. */
  title: string
  text: string
  by: LaneKey
  byName: string
  at: string
  note: string | null
}
export interface OrgChangeTaskDto {
  step: OrgChangeStep
  /** The task, said to the person who does it. */
  title: string
  todo: string[]
  lane: RoleKey
  laneName: string
  canAct: boolean
  /** Buttons: one for a plain step, several at a decision. `blocked` says why a way out cannot be taken (step 04: the cost is worked out, so one way fits). */
  choices: { index: number; label: string; tone: "primary" | "outline" | "danger"; blocked: string | null }[]
  /** What the person fills in before pressing a button. */
  fields: { key: string; label: string; kind: "text" | "date" | "post"; required: boolean; hint: string | null }[]
  /** Vacant posts that can be given up to cover a higher cost (step 05), each with its average pay in baht a month. */
  offsets: { no: string; label: string; pay: number }[]
  /** Step 05: the rise the posts given up must cover, in baht a month. */
  need: number | null
}
/** What a change of a post costs by the OCSC's table of average pay (ว 2/2558 เอกสารแนบ 6), in baht a month. */
export interface OrgChangeCostDto {
  fromPay: number
  toPay: number
  /** What the change adds; 0 when it adds nothing. */
  increase: number
  /** Why no post need be given up though the cost rises, with its clause; null when there is no such reason. */
  exempt: string | null
  needsOffset: boolean
  /** The vacant posts given up (box 05), each with its average pay. */
  offsets: { no: string; title: string; unitName: string; pay: number }[]
  offsetSum: number
  /** What the posts given up are worth beyond the rise. */
  remainder: number
  /** The table the figures are read from. */
  source: string
  /** Box 04 has been passed: the figures are the ones recorded then. Before that they are a forecast. */
  recorded: boolean
}
/** One post on a report form of ว 2/2558 (แบบ บอ. 1). `pay` is null for a post given up, as the form asks. */
export interface PostOnFormDto {
  unitName: string
  no: string
  /** ชื่อตำแหน่งในการบริหาร: left empty for a post that has none. */
  roleTitle: string
  /** ชื่อตำแหน่งในสายงาน */
  title: string
  type: string
  /** The level, or the range of levels of a post defined as one ("ปฏิบัติการหรือชำนาญการ"). */
  level: string
  pay: number | null
  note: string
}
/** แบบ บอ. 1: the posts brought to a change, what they become, and what is left of their average pay. */
export interface OrgBo1Dto {
  no: string
  kindLabel: string
  ministry: string
  agency: string
  meeting: string | null
  resolvedAt: string | null
  part1: PostOnFormDto[]
  part1Sum: number
  part2: PostOnFormDto[]
  part2Sum: number
  remainder: number
  exempt: string | null
  source: string
}
export interface OrgStaffingRowDto {
  type: string
  level: string
  /** Posts with money before the change. */
  before: number
  /** Posts with money after it, and how many of them have a holder. */
  after: number
  occupied: number
}
/** แบบ บอ. 2: the office's staffing as a whole, before and after a change. */
export interface OrgBo2Dto {
  agency: string
  /** The request the "before" and "after" are about; null for the office as it stands today. */
  changeNo: string | null
  resolvedAt: string | null
  rows: OrgStaffingRowDto[]
  totals: { before: number; after: number; occupied: number }
  /** Posts left out as having no money (vacant, no budget to hire). */
  unfunded: number
  /** พนักงานราชการ · ลูกจ้างประจำ · ลูกจ้างชั่วคราว, as the office's chart counts them. */
  staff: { emp: number; perm: number; temp: number }
}
/** One definition of a post in a half-yearly report to the OCSC (M2B box 13). */
export interface OrgHalfYearRowDto {
  no: string
  kindLabel: string
  subject: string
  unitName: string
  positionNo: string | null
  resolution: string
  order: string
  effectiveAt: string
  /** Average pay before and after, and the posts given up: known for requests made in this system only. */
  fromPay: number | null
  toPay: number | null
  offsets: string[]
  offsetSum: number
  exempt: string | null
  source: "chart" | "request"
}
/** The report of the definitions of posts that the ministry sends to the OCSC twice a year, in April and in October (ว 2/2558 ข้อ 12.3). */
export interface OrgHalfYearDto {
  round: { key: string; label: string; from: string; to: string; dueBy: string; current: boolean }
  rounds: { key: string; label: string; count: number }[]
  rows: OrgHalfYearRowDto[]
  totals: { increase: number; offsetSum: number; givenUp: number }
  /** The office's staffing before and after the round's requests; given for the current round only. */
  staffing: OrgBo2Dto | null
}
export interface OrgChangeSummaryDto {
  no: string
  kind: OrgChangeKind
  kindLabel: string
  status: "open" | "done" | "rejected"
  statusLabel: string
  position: PositionDto | null
  unitId: string
  unitName: string
  from: PostShape
  to: PostShape
  createdAt: string
  effectiveAt: string | null
  /** Who the request waits for, when it is open. */
  waitingFor: string | null
  stepAt: number
  stepCount: number
}
export interface OrgChangeDetailDto extends OrgChangeSummaryDto {
  reason: string
  duty: string
  costMore: boolean | null
  /** The first post given up, as before several could be; `offsetNos` has them all. */
  offsetNo: string | null
  offsetNos: string[]
  /** Average pay before and after, the rise, and the posts given up; null for a row of the chart's own history. */
  cost: OrgChangeCostDto | null
  /** The committee approved: the report forms (แบบ บอ. 1, บอ. 2) can be opened. */
  papers: boolean
  resolution: string | null
  order: string | null
  task: OrgChangeTaskDto | null
  stages: StageDto[]
  log: OrgChangeLogDto[]
}
export interface OrgChangeFormDto {
  /** Posts a request can be made on: not being recruited, not already under a request. */
  posts: { position: PositionDto; blocked: string | null }[]
  units: { id: string; name: string }[]
  titles: string[]
  levels: string[]
  canCreate: boolean
}
export const OrgChangeInput = z.object({
  kind: z.enum(["improve", "move", "retitle"]),
  positionNo: z.string().min(1).max(12),
  toTitle: z.string().max(80).optional(),
  toLevel: z.string().max(40).optional(),
  toUnitId: z.string().max(12).optional(),
  reason: z.string().trim().min(10, "อธิบายเหตุผลความจำเป็นอย่างน้อย 10 ตัวอักษร").max(600),
  duty: z.string().trim().max(600).default(""),
})
export type OrgChangeInput = z.infer<typeof OrgChangeInput>
export const OrgChangeActInput = z.object({
  step: z.string().regex(/^\d{2}$/),
  choice: z.number().int().min(0).max(3),
  fields: z.record(z.string().max(24), z.string().max(240)).default({}),
})
export type OrgChangeActInput = z.infer<typeof OrgChangeActInput>

// ── profile ─────────────────────────────────────────────────────────────────────────────────────
export interface LedgerEntryDto {
  at: string
  type: string
  text: string
}
export interface PersonDto {
  id: string
  name: string
  bornBe: number
  /** Date of birth, once the record holds it. */
  bornAt: string | null
  /** The day the person leaves on reaching 60 (retireDate), worked out from the date of birth or, without one, the year. */
  retireAt: string
  startedAt: string
  education: string
  skills: string[]
  otherDept: string | null
  status: string
  viaCaseNo: string | null
  /** [mock] AI-generated portrait; no picture is of a real person. */
  avatarUrl: string | null
  /** How many of the nine items of personal data hold a value (0–9). */
  personalDone: number
  /** The e-record is still being made (M1A): the box it waits on. Null once done, and for records made before this system. */
  recordStep: RecordStep | null
}

/**
 * The day a civil servant leaves on reaching 60: the end of the fiscal year (30 September) in which they complete
 * 60 years (พ.ร.บ.บำเหน็จบำนาญข้าราชการ พ.ศ. 2494 ม.19). A year of age is complete on the eve of the birthday, so someone
 * born on 1 October completes 60 on 30 September and leaves that day; born on 2 October, a year later.
 * The SA's M1A box 06 writes the short form "พ.ศ. เกิด + 60".
 */
export function retireDate(bornAt: string): string {
  const [y, m, d] = bornAt.split("-").map(Number) as [number, number, number]
  const late = m > 10 || (m === 10 && d >= 2)
  return `${y + 60 + (late ? 1 : 0)}-09-30`
}

// The nine items of personal data the owner of a record enters themselves: M1A box 05, ว 8/2567 คู่มือ 2.2.1–2.2.9.
export interface AddressDto {
  line: string
  subdistrict: string
  district: string
  province: string
  postcode: string
}
export interface EducationRowDto {
  level: string
  /** Month and year of entry and of leaving, as YYYY-MM. */
  from: string
  to: string
  degree: string
  major: string
  school: string
}
export interface LicenceDto {
  name: string
  no: string
  issuedAt: string
  expiresAt: string
}
/**
 * A person's name in its four parts: how the e-record keeps its owner's name and, since the SA team asked for it
 * (their feedback of 11 Dec 2569), the name of each family member: "คำนำหน้าชื่อ · ชื่อ · ชื่อกลาง (ถ้ามี) · สกุล".
 */
export interface PersonNameDto {
  prefix: string
  firstName: string
  middleName: string
  lastName: string
}
export const EMPTY_NAME: PersonNameDto = { prefix: "", firstName: "", middleName: "", lastName: "" }
/** Prefixes offered when a name is typed; any other (a rank, a title) may be typed in. Longest first, for reading a name back. */
export const NAME_PREFIXES = ["เด็กหญิง", "เด็กชาย", "นางสาว", "นาง", "นาย"]
/** "นายสมศักดิ์ ใจงาม"; empty for a name with neither a first nor a last name. */
export function nameText(n: PersonNameDto | null | undefined): string {
  if (!n || (!n.firstName.trim() && !n.lastName.trim())) return ""
  return [`${n.prefix.trim()}${n.firstName.trim()}`, n.middleName.trim(), n.lastName.trim()].filter(Boolean).join(" ")
}
/**
 * A name read into its parts, whatever it was kept as: the four parts, or one string ("นายสมศักดิ์ ใจงาม"), which is
 * how family names were kept before 13 Dec 2026 and how a line typed by hand comes in.
 */
export function nameParts(x: unknown): PersonNameDto {
  if (x && typeof x === "object") {
    const o = x as Partial<Record<keyof PersonNameDto, unknown>>
    const part = (v: unknown): string => (typeof v === "string" ? v.trim() : "")
    return { prefix: part(o.prefix), firstName: part(o.firstName), middleName: part(o.middleName), lastName: part(o.lastName) }
  }
  const text = typeof x === "string" ? x.trim().replace(/\s+/g, " ") : ""
  if (!text) return { ...EMPTY_NAME }
  const prefix = NAME_PREFIXES.find((p) => text.startsWith(p)) ?? ""
  const words = text.slice(prefix.length).trim().split(" ")
  return { prefix, firstName: words[0] ?? "", middleName: words.slice(1, -1).join(" "), lastName: words.length > 1 ? words[words.length - 1]! : "" }
}
/**
 * Several names as one string, a name a line, its four parts separated by "|": how one field of a form carries a
 * list of names (the children, in a request to change personal data). A line without "|" is read as a typed name.
 */
export const namesText = (names: PersonNameDto[]): string => names.map((n) => [n.prefix, n.firstName, n.middleName, n.lastName].map((x) => x.trim()).join("|")).join("\n")
export function namesOf(text: string): PersonNameDto[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (!line.includes("|")) return nameParts(line)
      const [prefix = "", firstName = "", middleName = "", lastName = ""] = line.split("|").map((x) => x.trim())
      return { prefix, firstName, middleName, lastName }
    })
    .filter((n) => n.prefix || n.firstName || n.middleName || n.lastName)
}
const nameBegun = (n: PersonNameDto): boolean => !!(n.prefix.trim() || n.firstName.trim() || n.middleName.trim() || n.lastName.trim())
/** A name with the three parts every name has: prefix, first name, last name. The middle name is "ถ้ามี". */
export const nameWhole = (n: PersonNameDto): boolean => !!n.prefix.trim() && !!n.firstName.trim() && !!n.lastName.trim()
/**
 * What the family's names still lack, in words for the person typing; null when item 6 is complete. Father and mother
 * are always asked; the spouse and each child are "ถ้ามี", but a name begun must be whole.
 */
export function familyProblem(p: Pick<PersonalDto, "father" | "mother" | "spouse" | "children">): string | null {
  if (!nameWhole(p.father)) return "ระบุคำนำหน้าชื่อ ชื่อ และนามสกุลของบิดา"
  if (!nameWhole(p.mother)) return "ระบุคำนำหน้าชื่อ ชื่อ และนามสกุลของมารดา"
  if (nameBegun(p.spouse) && !nameWhole(p.spouse)) return "ระบุคำนำหน้าชื่อ ชื่อ และนามสกุลของคู่สมรสให้ครบ หรือเว้นว่างทุกช่องเมื่อไม่มีคู่สมรส"
  const i = p.children.findIndex((c) => !nameWhole(c))
  return i < 0 ? null : `ระบุคำนำหน้าชื่อ ชื่อ และนามสกุลของบุตรคนที่ ${i + 1} ให้ครบ หรือลบแถวนั้น`
}
/** Personal data as stored, with the family's names in four parts whichever way they were kept. Null stays null. */
export function readPersonal(raw: unknown): PersonalDto | null {
  if (!raw || typeof raw !== "object") return null
  const p = raw as PersonalDto & { father?: unknown; mother?: unknown; spouse?: unknown; children?: unknown }
  return { ...p, father: nameParts(p.father), mother: nameParts(p.mother), spouse: nameParts(p.spouse), children: Array.isArray(p.children) ? p.children.map(nameParts).filter((c) => nameText(c)) : [] }
}
export interface PersonalDto {
  prefix: string
  firstName: string
  middleName: string
  lastName: string
  /** 13 digits. The API masks it for roles that have no need of it. */
  nationalId: string
  bornAt: string
  homeAddress: AddressDto
  currentAddress: AddressDto
  /** A colour picture of at least 300 DPI. */
  photo: { url: string; dpi: number } | null
  /** Father and mother (not adoptive), the lawful spouse (an empty name when there is none) and the children, each in four parts. */
  father: PersonNameDto
  mother: PersonNameDto
  spouse: PersonNameDto
  children: PersonNameDto[]
  /** Kind of disability, or "ไม่มี". Empty until the owner answers. */
  disability: string
  education: EducationRowDto[]
  licences: LicenceDto[]
}
export const PERSONAL_ITEMS = [
  { no: 1, key: "name", label: "ชื่อ–นามสกุล", ref: "2.2.1", hint: "คำนำหน้า (รวมบรรดาศักดิ์หรือชั้นยศถ้ามี) ชื่อ ชื่อกลาง (ถ้ามี) นามสกุล" },
  { no: 2, key: "nationalId", label: "เลขประจำตัวประชาชน 13 หลัก", ref: "2.2.2", hint: "ดึงจากทะเบียนราษฎร กรมการปกครอง" },
  { no: 3, key: "born", label: "วัน เดือน ปีเกิด", ref: "2.2.3", hint: "ดึงจากทะเบียนราษฎร ใช้คำนวณวันครบเกษียณ" },
  { no: 4, key: "address", label: "ที่อยู่", ref: "2.2.4", hint: "ตามทะเบียนบ้านและที่อยู่ปัจจุบัน ละเอียดถึงรหัสไปรษณีย์" },
  { no: 5, key: "photo", label: "รูปถ่าย", ref: "2.2.5", hint: "รูปสี ความละเอียดอย่างน้อย 300 DPI" },
  { no: 6, key: "family", label: "ครอบครัว", ref: "2.2.6", hint: "บิดา มารดา คู่สมรสที่ชอบด้วยกฎหมาย และบุตร (ไม่นับบุญธรรม)" },
  { no: 7, key: "disability", label: "ความพิการ", ref: "2.2.7", hint: "ระบุประเภทความพิการ หรือระบุว่าไม่มี" },
  { no: 8, key: "education", label: "ประวัติการศึกษา", ref: "2.2.8", hint: "ทุกระดับตั้งแต่ประถมจนถึงระดับสูงสุด เฉพาะวุฒิที่ ก.พ. รับรอง" },
  { no: 9, key: "licence", label: "ใบอนุญาตประกอบวิชาชีพ", ref: "2.2.9", hint: "เฉพาะใบที่มาตรฐานกำหนดตำแหน่งกำหนดเป็นคุณสมบัติ (ถ้ามี)" },
] as const
export type PersonalItemKey = (typeof PERSONAL_ITEMS)[number]["key"]
const filledAddress = (a: AddressDto | undefined): boolean => !!a && !!a.line.trim() && !!a.province.trim() && /^\d{5}$/.test(a.postcode)
/**
 * Which of the nine items hold a value. Item 7 counts once the owner has answered (a kind, or "ไม่มี"); item 9 is
 * optional by the manual ("ถ้ามี"), so it counts as soon as the record exists.
 */
export function personalDone(p: PersonalDto | null): Record<PersonalItemKey, boolean> {
  if (!p) return { name: false, nationalId: false, born: false, address: false, photo: false, family: false, disability: false, education: false, licence: false }
  return {
    name: !!p.prefix.trim() && !!p.firstName.trim() && !!p.lastName.trim(),
    nationalId: /^\d{13}$/.test(p.nationalId) || /^\d-\d{4}-[\dX]{5}-[\dX]{2}-[\dX]$/.test(p.nationalId),
    born: /^\d{4}-\d{2}-\d{2}$/.test(p.bornAt),
    address: filledAddress(p.homeAddress) && filledAddress(p.currentAddress),
    photo: !!p.photo && p.photo.dpi >= 300,
    family: familyProblem(p) === null,
    disability: !!p.disability.trim(),
    education: p.education.length > 0 && p.education.every((e) => !!e.level && !!e.school.trim()),
    licence: true,
  }
}
const Address = z.object({ line: z.string().trim().max(160), subdistrict: z.string().trim().max(60), district: z.string().trim().max(60), province: z.string().trim().max(60), postcode: z.string().trim().max(5) })
const Name = z.object({ prefix: z.string().trim().max(40), firstName: z.string().trim().max(60), middleName: z.string().trim().max(60), lastName: z.string().trim().max(80) })
export const PersonalInput = z.object({
  prefix: z.string().trim().max(40),
  firstName: z.string().trim().max(60),
  middleName: z.string().trim().max(60),
  lastName: z.string().trim().max(80),
  homeAddress: Address,
  currentAddress: Address,
  photo: z.object({ url: z.string().max(200), dpi: z.number().int().min(0).max(2400) }).nullable(),
  father: Name,
  mother: Name,
  spouse: Name,
  // a draft may be saved with a name half typed: what is still missing is said when the data is sent (`familyProblem`)
  children: z.array(Name).max(12),
  disability: z.string().trim().max(120),
  education: z.array(z.object({ level: z.string().trim().max(40), from: z.string().trim().max(7), to: z.string().trim().max(7), degree: z.string().trim().max(120), major: z.string().trim().max(120), school: z.string().trim().max(160) })).max(12),
  licences: z.array(z.object({ name: z.string().trim().min(1).max(120), no: z.string().trim().max(40), issuedAt: z.string().trim().max(10), expiresAt: z.string().trim().max(10) })).max(8),
})
export type PersonalInput = z.infer<typeof PersonalInput>

// The making of an e-record when someone is appointed (the SA's M1A: 12 boxes, 5 lanes).
/** Boxes of M1A that wait for a person. 01 is the order itself; 04, 11 and 12 are the systems' own. */
export type RecordStep = "02" | "03" | "05" | "06" | "08" | "09" | "10"
export const RECORD_STEPS: { step: RecordStep; lane: "hr" | "cand" | "head"; stage: number }[] = [
  { step: "02", lane: "hr", stage: 0 },
  { step: "03", lane: "cand", stage: 0 },
  { step: "05", lane: "cand", stage: 1 },
  { step: "06", lane: "hr", stage: 1 },
  { step: "08", lane: "cand", stage: 2 },
  { step: "09", lane: "hr", stage: 2 },
  { step: "10", lane: "head", stage: 2 },
]
export const RECORD_STAGES = ["เปิดเคสและยืนยันตัวตน", "บันทึกและตรวจสอบข้อมูล", "รับรองทะเบียนประวัติ"] as const
/** Who stands in each lane of M1A in this prototype. */
export const RECORD_LANES: Record<"hr" | "cand" | "head", string> = { hr: "ผู้จัดทำทะเบียนประวัติ (สบค.)", cand: "เจ้าของประวัติ", head: "ผู้ควบคุมทะเบียนประวัติ" }
export interface RecordLogDto {
  step: string
  /** What happened, in this system's words: the task as it was asked, or what the system did. */
  title: string
  /** The box of the flow, as drawn. Shown beside the title, never in place of it. */
  text: string
  byName: string
  at: string
  note: string | null
  /** What the person recorded at the box, labelled for the screen. A national id is masked for those who may not see it. */
  data: { label: string; value: string }[]
}
/** A value a box of M1A asks for. `sample` is what the demo offers; `required` stops the box without it. */
export interface RecordFieldDto {
  key: string
  label: string
  kind: "text" | "date" | "select"
  options: string[]
  sample: string
  hint: string | null
  required: boolean
}
export interface RecordTaskDto {
  step: RecordStep
  title: string
  todo: string[]
  lane: "hr" | "cand" | "head"
  laneName: string
  canAct: boolean
  /** Working days left, counted from the day the step began; null when the step has no limit. */
  dueAt: string | null
  choices: { index: number; label: string; tone: "primary" | "outline" | "danger" }[]
  fields: RecordFieldDto[]
}
export interface AccountDto {
  id: string
  personId: string
  personName: string
  /** [mock] The staff code this prototype gives an account. */
  username: string
  /** What the owner signs in with: the national id (ว 8/2567 คู่มือ ข้อ 1.1), masked. Null when it is not known. */
  loginId: string | null
  email: string | null
  phone: string | null
  /** How the owner was told to begin their record (box 02), when the account was made in this system. */
  notifiedVia: string | null
  status: "invited" | "active" | "closed"
  statusLabel: string
  createdByName: string
  createdAt: string
}
/** One electronic signature on the certified record (boxes 08, 09 and 10). */
export interface RecordSignatureDto {
  box: string
  /** The line under the signature on the form. */
  role: string
  name: string
  at: string
}
/** The code a finished record can be checked with (box 11, "ตรวจสอบด้วย QR Code"). */
export interface RecordVerifyRef {
  code: string
  issuedAt: string
}
/**
 * What the verification page says about a code. [mock] The real check is the SEIS of the OCSC; this one only proves
 * that the code belongs to a record certified in this prototype.
 */
export interface RecordVerifyDto {
  valid: boolean
  code: string
  docName: string
  /** For the page to look the owner's post up with; never shown. */
  ownerId: string | null
  ownerName: string
  agency: string
  ministry: string
  appointedAt: string | null
  issuedAt: string | null
  orderNo: string | null
  signatures: RecordSignatureDto[]
  mock: true
}
export interface RecordDto {
  person: PersonDto
  positionTitle: string | null
  unitName: string | null
  /** Null once the record is complete. */
  task: RecordTaskDto | null
  done: boolean
  stages: StageDto[]
  log: RecordLogDto[]
  account: AccountDto | null
  /** Sent back by the registrar with this note (box 07 "ไม่ – แจ้งแก้ไข"). */
  returned: string | null
  personal: PersonalDto | null
  items: Record<PersonalItemKey, boolean>
  /** The caller may change the nine items now. */
  canEdit: boolean
  appointedAt: string
  /** The order recorded at box 09 (P0203): its number and date, as the form prints them. */
  order: { no: string; date: string } | null
  signatures: RecordSignatureDto[]
  /** Set once the record is complete: the code behind its QR. */
  verify: RecordVerifyRef | null
  /** The profile being made ready once part 1 is complete (M1A-PF). Null before that, and for older records. */
  profile: ProfileSetupDto | null
  /** The record was begun for someone who had left and returned: it stands on the profile they already had (M1A-PF P03, P05). */
  linked: boolean
}
// After an e-record is complete: the person's profile on this platform is made ready (the SA's M1A-PF: 12 boxes).
/** Boxes of M1A-PF that wait for a person: the owner says the profile is right (P09), the registrar opens it (P10). */
export type ProfileStep = "P09" | "P10"
export interface ProfileSetupDto {
  /** Null once the profile is open for use. */
  step: ProfileStep | null
  active: boolean
  activeAt: string | null
  /** The profile was joined to one the person already had (P05), not made new (P04). */
  linked: boolean
  task: {
    step: ProfileStep
    title: string
    todo: string[]
    lane: "hr" | "cand"
    laneName: string
    canAct: boolean
    choices: { index: number; label: string; tone: "primary" | "outline" | "danger" }[]
  } | null
  log: RecordLogDto[]
}
export const ProfileActInput = z.object({ step: z.enum(["P09", "P10"]), choice: z.number().int().min(0).max(1).default(0) })
export type ProfileActInput = z.infer<typeof ProfileActInput>
export interface RecordSummaryDto {
  person: PersonDto
  /** Set while the profile waits to be confirmed or opened, after part 1 is complete. */
  profileStep: ProfileStep | null
  step: RecordStep | null
  taskTitle: string | null
  laneName: string | null
  mine: boolean
  done: boolean
  startedAt: string
}
export const RecordActInput = z.object({
  step: z.string().regex(/^\d{2}$/),
  choice: z.number().int().min(0).max(2).default(0),
  note: z.string().trim().max(300).default(""),
  /** What the box asks to be recorded: the owner's sign-in data at 02, the order at 09. */
  fields: z.record(z.string().max(40), z.string().trim().max(200)).default({}),
})
export type RecordActInput = z.infer<typeof RecordActInput>
/** The three cases an e-record is made for (ว 8/2567 หลักเกณฑ์ ข้อ 6). */
export const RECORD_CASES = ["บรรจุ", "บรรจุกลับ", "รับโอน"] as const
/**
 * A new e-record begun from the "create user" button: the owner as the order names them, and what they sign in
 * with. For someone whose order was not made through this system's own recruitment work.
 */
export const NewRecordInput = z.object({
  kind: z.enum(RECORD_CASES),
  prefix: z.enum(["นาย", "นาง", "นางสาว"]),
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(80),
  /** The day the order takes effect. */
  startedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  fields: z.record(z.string().max(40), z.string().trim().max(200)).default({}),
})
export type NewRecordInput = z.infer<typeof NewRecordInput>
export interface AccountListDto {
  accounts: AccountDto[]
  /** People appointed in this system who have no account yet. */
  waiting: { person: PersonDto; recordStep: RecordStep | null }[]
  /** Roles that may make a user account. */
  creators: RoleKey[]
  /** Roles the setting can be given to; the registrar's is fixed by the SA's M1A box 02. */
  options: { role: RoleKey; name: string; fixed: boolean; note: string }[]
  canCreate: boolean
  canSetPolicy: boolean
  mock: true
}
export const AccountPolicyInput = z.object({ creators: z.array(RoleKey).max(7) })
export type AccountPolicyInput = z.infer<typeof AccountPolicyInput>

// ── keeping a record up to date (the SA's M1B: 14 boxes, 5 lanes; ว 8/2567 คู่มือ 3.4, 3.5, 4.1) ──────
// Three kinds of work on a record that already exists: a movement the registrar records when an order is signed,
// a request by the owner to change personal data, and the yearly round that lists who retires next fiscal year.
export type UpkeepKind = "movement" | "edit" | "retire"
export const UPKEEP_KINDS: { key: UpkeepKind; label: string; hint: string }[] = [
  { key: "movement", label: "บันทึกความเคลื่อนไหว", hint: "เมื่อมีคำสั่งหรือประกาศ ผู้จัดทำทะเบียนประวัติบันทึกลงทะเบียนประวัติพร้อมแนบหลักฐาน ภายใน 5 วันทำการ" },
  { key: "edit", label: "คำขอแก้ไขข้อมูลส่วนตัว", hint: "เจ้าของประวัติยื่นคำขอพร้อมหลักฐาน ผู้จัดทำทะเบียนประวัติตรวจและยืนยัน ภายใน 5 วันทำการ" },
  { key: "retire", label: "ควบคุมเกษียณอายุ", hint: "รอบประจำปี: บัญชีผู้มีสิทธิได้รับบำเหน็จบำนาญที่จะอายุครบ 60 ปีในปีงบประมาณถัดไป" },
]
export function upkeepLabel(kind: string): string {
  return UPKEEP_KINDS.find((k) => k.key === kind)?.label ?? kind
}
/**
 * Boxes of M1B that wait for a person. 01, 03 and 09 are the starts (the item is made there); 04 is answered by
 * what the owner asks to change; 07, 08, 13 and 14 are the systems' own. Box 03 waits again when the registrar sends
 * a request back for a paper that is missing (the SA's answer of 11 Dec 2569).
 */
export type UpkeepStep = "02" | "03" | "05" | "06" | "10" | "11" | "12"
/**
 * The twenty kinds of movement a registrar records, in the order and the words of the OCSC's handbook
 * (ว 8/2567 สิ่งที่ส่งมาด้วย 3 ข้อ 3.5.1 (1)–(20)), which the SA's box 02 points at.
 */
export const MOVEMENT_ITEMS: string[] = [
  "การบรรจุผู้สอบแข่งขันได้ ผู้ได้รับคัดเลือก และผู้มีความรู้ความสามารถและความชำนาญสูง",
  "การพ้นทดลองปฏิบัติหน้าที่ราชการ",
  "การย้าย",
  "การเลื่อน",
  "การโอน",
  "การบรรจุกลับ",
  "การแต่งตั้งผู้ขาดคุณสมบัติเฉพาะสำหรับตำแหน่ง",
  "การยกเว้นคุณสมบัติ",
  "การรักษาราชการแทน การรักษาการในตำแหน่ง",
  "การประจำส่วนราชการ",
  "การช่วยราชการ",
  "การให้ปฏิบัติหน้าที่",
  "การให้รับราชการต่อไป",
  "การเลื่อนเงินเดือน",
  "การได้รับเงินเดือน",
  "การได้รับเงินนอกเหนือจากเงินเดือน",
  "การลาตามระเบียบสำนักนายกรัฐมนตรีว่าด้วยการลาของข้าราชการ",
  "การพักราชการ การให้ออกจากราชการไว้ก่อน",
  "การพ้นจากราชการ",
  "การแก้ไขหรือยกเลิกคำสั่งหรือประกาศ",
]
/**
 * The twenty-nine headings of part 2 of the e-record ("ข้อมูลประวัติ" of แบบทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ 2/2,
 * at the end of the same handbook), in the form's order and words: where box 07 says a change is written.
 */
export const RECORD_CATEGORIES: string[] = [
  "รูปถ่าย",
  "ความพิการ",
  "การเปลี่ยนชื่อ-สกุล",
  "การแก้ไขวัน เดือน ปีเกิด",
  "ครอบครัว",
  "ผู้รับผลประโยชน์",
  "ที่อยู่",
  "ประวัติการศึกษา",
  "ใบอนุญาตประกอบวิชาชีพ",
  "ตำแหน่ง",
  "รักษาการในตำแหน่ง/รักษาราชการแทน/มอบหมายให้ปฏิบัติราชการ/ช่วยราชการ",
  "เงินเดือน/ค่าตอบแทนพิเศษ",
  "เงินค่าตอบแทนรายเดือน/เงินอื่นๆ",
  "การปฏิบัติราชการพิเศษ",
  "การประเมินผลการปฏิบัติราชการ",
  "เครื่องราชอิสริยาภรณ์",
  "ความผิดทางวินัยและการล้างมลทิน",
  "การฝ่าฝืนจริยธรรม",
  "ความดีความชอบ",
  "ผลงาน",
  "จำนวนวันลาหยุดราชการ ขาดราชการ มาสาย",
  "การลาไปศึกษา ฝึกอบรม ปฏิบัติการวิจัย หรือดูงาน/ลาไปปฏิบัติงานในองค์การระหว่างประเทศ/ลาติดตามคู่สมรส",
  "ประวัติการฝึกอบรม",
  "ความสามารถพิเศษ",
  "ความเชี่ยวชาญ",
  "กำลังคนคุณภาพ",
  "เวลาทวีคูณ",
  "ประวัติการออกจากราชการ",
  "ผลการสอบ",
]
export interface UpkeepPersonRef {
  id: string
  name: string
  avatarUrl: string | null
}
/** A value a form or a box of M1B asks for. `value` is what it starts with: the present value, or the demo's sample. */
export interface UpkeepFieldDto {
  key: string
  label: string
  /** `names`: a list of names, each asked in four parts; its value travels as `namesText` writes it. */
  kind: "text" | "date" | "select" | "area" | "file" | "names"
  options: string[]
  required: boolean
  hint: string | null
  value: string
}
export interface UpkeepSummaryDto {
  no: string
  kind: UpkeepKind
  kindLabel: string
  /** `rejected`: a retirement list the committee did not agree with; the round ends there. */
  status: "open" | "done" | "rejected"
  /** What it is about, in one line: the movement and its order, the item asked to change, the fiscal year. */
  subject: string
  /** Null for a retirement round, which is about the whole office. */
  person: UpkeepPersonRef | null
  createdAt: string
  /** The task that waits and whom it waits for; null once finished. */
  taskTitle: string | null
  waitingFor: string | null
  mine: boolean
  /** The day the waiting task is due, when the box sets a limit; `late` once that day has passed. */
  dueAt: string | null
  late: boolean
}
export interface UpkeepTaskDto {
  step: UpkeepStep
  title: string
  todo: string[]
  lane: RoleKey
  laneName: string
  canAct: boolean
  dueAt: string | null
  /** What the limit counts from, said for the tooltip. */
  dueNote: string | null
  choices: { index: number; label: string; tone: "primary" | "outline" | "danger" }[]
  fields: UpkeepFieldDto[]
  /** Set when the button is a signature: what it certifies, said in the dialog that asks for it. */
  sign: string | null
  /** Set when the step stands for another system or agency: what is simulated. */
  mock: string | null
}
export interface UpkeepLogDto {
  step: string
  /** What happened, in this system's words. `text` is the box of the flow as drawn. */
  title: string
  text: string
  byName: string
  at: string
  note: string | null
}
export interface RetireRowDto {
  id: string
  name: string
  /** Masked for a caller who may not see it in full. */
  nationalId: string
  bornAt: string
  retireAt: string
  /** The registrar's remark, e.g. an extension of service. */
  note: string
}
export interface UpkeepDetailDto extends UpkeepSummaryDto {
  task: UpkeepTaskDto | null
  stages: StageDto[]
  log: UpkeepLogDto[]
  /** What the item holds, labelled for the screen. */
  facts: { label: string; value: string }[]
  /** A request to change personal data: the item, as it is and as asked, and the heading of part 2 it is written under. */
  change: { item: string; before: string; after: string; category: string } | null
  /** What the registrar asked the owner to put right, while a request sent back waits for them (box 05 → 03). */
  returned: string | null
  /** A retirement round: the list and what was decided about it. */
  retire: {
    fiscalBe: number
    rows: RetireRowDto[]
    meeting: string | null
    resolvedAt: string | null
    preparedBy: { name: string; at: string } | null
    signedBy: { name: string; at: string } | null
    /** Why the committee did not agree to the list (box 11's second way out); such a list is never signed. */
    refused: string | null
    sentNo: string | null
    sentAt: string | null
    /** The day the list must have gone out: the end of July before the fiscal year begins. */
    sendBy: string
  } | null
  seesId: boolean
}
/** What a "new" form needs: who may start the work, and the choices it offers. */
export interface UpkeepFormDto {
  canCreate: boolean
  /** Why the caller cannot start this work, said to them. */
  blocked: string | null
  people: UpkeepPersonRef[]
  /** The person named in the address, when there is one and the work can be about them. */
  person: UpkeepPersonRef | null
  movementItems: { no: number; label: string }[]
  /** What an owner may ask to change, each with its fields holding the present values. */
  editItems: { key: string; label: string; note: string | null; before: string; fields: UpkeepFieldDto[] }[]
  fiscalYears: { be: number; count: number; taken: string | null; sendBy: string }[]
  today: string
}
export const NewUpkeepInput = z.object({
  kind: z.enum(["movement", "edit", "retire"]),
  personId: z.string().max(24).optional(),
  fields: z.record(z.string().max(40), z.string().trim().max(600)).default({}),
})
export type NewUpkeepInput = z.infer<typeof NewUpkeepInput>
export const UpkeepActInput = z.object({
  step: z.string().regex(/^\d{2}$/),
  choice: z.number().int().min(0).max(2).default(0),
  fields: z.record(z.string().max(60), z.string().trim().max(600)).default({}),
})
export type UpkeepActInput = z.infer<typeof UpkeepActInput>
/** Part 2 of someone's e-record as this system holds it: the form's twenty-nine headings, each with its rows. */
export interface ServiceRecordDto {
  person: PersonDto
  personal: PersonalDto | null
  seesId: boolean
  asOf: string
  categories: { no: number; name: string; head: string[]; rows: string[][] }[]
  /** How many of the headings hold at least one row. */
  filled: number
  /** Work under way on this record (M1B), newest first. */
  open: UpkeepSummaryDto[]
}

export interface PersonDetailDto extends PersonDto {
  ledger: LedgerEntryDto[]
  /** Share of the nine items of personal data that hold a value, 0–100. */
  completeness: number
  personal: PersonalDto | null
  items: Record<PersonalItemKey, boolean>
  account: AccountDto | null
  /** The national id is shown in full to this caller. */
  seesId: boolean
  /** Set when this person's e-record was certified in this system: the code behind its QR. */
  recordVerify: RecordVerifyRef | null
  /** Where the profile stands after that: waiting for the owner or the registrar, or open for use. Null for older records. */
  profile: { step: ProfileStep | null; active: boolean } | null
}
export const OTHER_DEPTS: Record<string, { name: string; short: string; data: string }> = {
  rd: { name: "กรมสรรพากร", short: "สร", data: "ข้อมูลภาษีเงินได้ / ค่าลดหย่อน" },
  ex: { name: "กรมสรรพสามิต", short: "สส", data: "ประวัติการปฏิบัติงานในสังกัด" },
  cgd: { name: "กรมบัญชีกลาง", short: "บก", data: "เงินเดือน บำเหน็จบำนาญ สวัสดิการ" },
}

// ── recruitment ─────────────────────────────────────────────────────────────────────────────────
export interface FlowIssueDto {
  ph: string
  no: string
  title: string
  ask: string
}
export interface StepChoiceDto {
  index: number
  /** The way out as the SA labels it: "มี". */
  label: string
  /** The same in this system's words, where the label is too short to stand alone: "มีงบประมาณ". */
  title: string
  /** One line on what sets it apart from the others. */
  note: string | null
  blocked: string | null
  /** Where the case goes when this is chosen: "ส่งต่อให้ …" or how it ends. */
  next: string
  /** Asked for only when this is chosen: the budget's source, or why the answer is not the one the system proposes. */
  fields: StepFieldDto[]
}
/** One thing the system compared: what it is, what was found, and whether it is in order. */
export interface CheckLineDto {
  label: string
  value: string
  ok: boolean
}
/** What the system worked out for a step, so that the person confirms it instead of answering from nowhere. */
export interface StepFindingDto {
  title: string
  note: string | null
  lines: CheckLineDto[]
  /** The answer it proposes at a decision (a choice's index); null where it only shows what was found. */
  propose: number | null
}
/** By what the applicants of a case are marked (box A22): the criteria, whose full marks add up to 100, and the total that passes. */
export interface MarkRulesDto {
  criteria: { name: string; full: number }[]
  pass: number
}
/** The sheet of box B05: who is marked, each with the marks it opens with, in the order of the criteria. */
export interface MarkSheetDto extends MarkRulesDto {
  method: string | null
  rows: { no: number; name: string; marks: number[] }[]
}
/** A paper the step receives, or a document it sends out, drawn as the official paper it is. [mock] No file is read or made. */
export interface DocSampleDto {
  dir: "in" | "out"
  /** memo บันทึกข้อความ · letter หนังสือภายนอก · order คำสั่ง · notice ประกาศ · form แบบ */
  form: "memo" | "letter" | "order" | "notice" | "form"
  /** Name of the sample, on its tab: "กรณีลาออก". */
  label: string
  no: string
  date: string
  from: string
  to: string
  subject: string
  body: string[]
  /** The signer's position, under the name. */
  signer: string
  /** The registry's stamp on a paper that came in. */
  stamp: string | null
  /** A ruled table under the text, as on a report form. */
  table?: { head: string[]; rows: string[][] }
  /** The signer's name, in brackets under the signature. [mock] An invented name. */
  signerName?: string
  /** The lines under the office's name at the top right of an external letter: its address. */
  address?: string[]
  /** "อ้างถึง" of an external letter. */
  refs?: string[]
  /** "สิ่งที่ส่งมาด้วย" of an external letter. */
  attach?: string[]
  /** The foot of an external letter: the office that owns the matter, its telephone and e-mail. */
  contact?: string[]
  /** The telephone beside "ส่วนราชการ" on a memorandum. */
  tel?: string
  /** "ด่วนที่สุด", "ด่วนมาก" or "ด่วน", in red above the reference. */
  urgency?: string
  /** The printed name of a form, above its "เรื่อง": "แบบใบลาป่วย ลาคลอดบุตร ลากิจส่วนตัว". */
  heading?: string
  /** "เขียนที่" of a paper a person writes (a leave form, a letter of resignation, an appeal), at the top right. */
  place?: string
  /** The closing above the signature of a form: "ขอแสดงความนับถือ". */
  close?: string
  /** The paper as signed: the ink shows though this office issued it (a paper in the work's history). */
  signed?: boolean
  /** Boxes under the signature, each signed: "ความเห็นผู้บังคับบัญชา", "คำสั่ง" on a leave form. */
  boxes?: { title: string; lines: string[]; signer: string; signerName?: string; signed?: boolean }[]
  /** A list attached to an order or an announcement, drawn on its own sheet: "บัญชีรายละเอียดแนบท้ายคำสั่ง…". */
  annex?: { title: string; head: string[]; rows: string[][] }
}
export interface StepFieldDto {
  key: string
  label: string
  kind: "text" | "date" | "select" | "file"
  options: string[]
  /** [mock] The value the demo fills in; the person may change it. */
  sample: string
  hint: string | null
}
/** The unit's first step of a case, before the case exists: the vacant post, and what reporting the vacancy asks for. */
export interface StartFormDto {
  position: PositionDto
  title: string
  todo: string[]
  fields: StepFieldDto[]
  /** Why a case cannot be opened on this post now; null when it can. */
  blocked: string | null
  canStart: boolean
  /** The papers of the notice for each cause, with `{memoNo}` and `{memoDate}` left for the page to fill in while they are typed. */
  papers: { cause: string; docs: DocSampleDto[] }[]
}
/**
 * A box of the flow as a task: what to do, on which screen, with what. The wording is this system's own, written from
 * the box; the SA's text stays beside it untouched (StepViewDto.text).
 */
/**
 * The time limit a waiting step stands under, worked out from what its case recorded. The flow asks the system to
 * remind of these (the SA's M3B box B34); nothing is sent by e-mail here, the task itself says it.
 */
export interface StepDueDto {
  /** due: the work is to be finished by `date` · event: something is set for `date` (the day to report). */
  kind: "due" | "event"
  date: string
  /** The rule in words, with the day it counts from. */
  basis: string
  /** late: `date` has passed · soon: today or tomorrow · ok: further off. */
  state: "ok" | "soon" | "late"
  /** Days from today to `date`, in working days when the rule counts those; negative once it has passed. */
  left: number
  /** "ครบกำหนด 18 ธ.ค. 2569 · เหลือ 3 วันทำการ" */
  text: string
}
export interface StepTaskDto {
  title: string
  todo: string[]
  docs: DocSampleDto[]
  fields: StepFieldDto[]
  /** The button of a step with no choice. */
  done: string
  /** Where the case goes once a plain step is recorded. */
  next: string
  /** The screen the work itself is done on, when it is not the case's. */
  /** `aid`: the screen only helps the work (figures to look at); the step is still finished on this page. */
  link: { href: string; label: string; aid?: boolean } | null
}
export interface StepViewDto {
  id: string
  /** Step number in the ministry's own 18-step picture, when the box is one of them. */
  spk: number | null
  /** Text of the box exactly as the SA wrote it (escaped, may contain <b>). */
  text: string
  source: string
  lane: LaneKey
  laneName: string
  pending: boolean
  condition: string | null
  rule: string | null
  issues: FlowIssueDto[]
  side: { id: string; text: string; lane: LaneKey; laneName: string }[]
  /** May the caller's role complete this box? */
  canAct: boolean
  system: boolean
  choices: StepChoiceDto[] | null
  fork: number
  task: StepTaskDto
  /** The step's time limit, when its box states one and the case has recorded what it counts from. */
  due: StepDueDto | null
  /** What the decision needs to know of the case, beyond the head of its page. */
  facts: { label: string; value: string }[]
  finding: StepFindingDto | null
  /** The step works on the table of lists: to read it, or to choose one in it. */
  lists: "read" | "pick" | null
  /** Box A22: what the form of the criteria opens with. */
  rules: MarkRulesDto | null
  /** Box B05: the sheet of marks. */
  sheet: MarkSheetDto | null
}
export interface CandidateDto {
  no: number
  name: string
  status: string
  score: number | null
  rank: number | null
  /** The competitive exam: marks of part ข (of 200) and part ค (of 100); `score` is their sum. */
  b?: number | null
  c?: number | null
  /** Channel (ก): the mark for each of the board's criteria (`CaseDetailDto.rules`); `score` is their sum. */
  marks?: number[] | null
}
export interface EligibleListDto {
  agency: string
  title: string
  remain: number
  expires: string
  /** The six points a list is chosen by, as compared today. */
  points: CheckLineDto[]
  usable: boolean
  /** Why it cannot be used; null when it can. */
  why: string | null
  /** Its owner has refused it in this case: it is not offered again. */
  refused: boolean
  /** The one the system would take. */
  best: boolean
}
export interface CaseLogDto {
  box: string
  text: string
  /** The step as a task: what was done. */
  title: string
  by: LaneKey
  byName: string
  at: string
  choice: string | null
  /** The choice in this system's words: "มีงบประมาณ" for "มี", the channel's full name for "(ก)". */
  said: string | null
  /** What was recorded on the step's form. */
  data: { label: string; value: string }[]
}
export interface StageDto {
  name: string
  note: string
  state: "done" | "now" | "todo"
}
export interface CaseSummaryDto {
  no: string
  position: PositionDto
  /** The channel the case runs through in this engine: a list of another agency (ก), or the competitive exam (ข). */
  channel: "list" | "exam"
  status: "open" | "closed"
  openedAt: string
  tokens: string[]
  stageName: string
  waitingFor: string[]
  /** The first task that waits, said to whoever does it; null once the case is closed. */
  nextTask: string | null
  /** `note`: what the ending means for the post and what can be done next, in this system's words, where one is written. */
  outcome: { box: string; text: string; note?: string } | null
  /** Names on the list the owning agency sent, once it has. */
  candidateCount: number
  /** The stage under way, counted from 1, of `stageCount` stages. */
  stageAt: number
  stageCount: number
}
export interface CaseDetailDto extends CaseSummaryDto {
  stages: StageDto[]
  active: StepViewDto[]
  lists: EligibleListDto[]
  listIdx: number | null
  listsSearched: boolean
  candidates: CandidateDto[]
  /** What the applicants of channel (ก) were marked by, once they are. */
  rules: MarkRulesDto | null
  currentRank: number | null
  appointee: PersonRef | null
  log: CaseLogDto[]
}
/** One thing that waits for someone: a step of a recruitment case, of an e-record (M1A), of its upkeep (M1B) or of a change of a post (M2B). */
export interface TaskDto {
  kind: "recruit" | "record" | "change" | "upkeep" | "work"
  /** R001 · the person's id · C001 · MV001 */
  caseNo: string
  /** The task, said to the person who does it. */
  title: string
  /** The screen the task is done on, and its name. */
  href: string
  screen: string
  /** What it is about: the post, the person. */
  positionTitle: string
  step: { id: string; text: string; lane: LaneKey; laneName: string }
  mine: boolean
  /** The step's time limit, when it has one (recruitment steps, since 13 Dec 2026). */
  due?: StepDueDto | null
}
export interface ChannelDto {
  name: string
  rule: string
  inScope: boolean
}
export interface FlowInfoDto {
  source: string[]
  boxes: number
  channels: ChannelDto[]
}

// ── recruitment channels (screens follow the SANHA guide, 9 Dec 2026) ──────────────────────────
// The SA's flow names four channels at A06 and draws one, (ก). The SANHA guide gives the menu its shape: a hub of
// vacant posts and one work screen per channel. "select" is the guide's คัดสรร (the position matching); "list" is
// the SA's (ก); "exam", "special" and "transfer" are the SA's (ข), (ค) and (ง), whose steps here come from the guide.
export type ChannelKey = "select" | "list" | "exam" | "special" | "transfer"

/** What a vacant post is held by: a case (ก) R…, an exam (ข) E…, a special selection (ค) S…, a scholars' batch G…. */
export type HoldKind = "case" | "exam" | "special"
export function holdKind(no: string): HoldKind {
  return no.startsWith("E") ? "exam" : no.startsWith("S") || no.startsWith("G") ? "special" : "case"
}
/** "งานสรรหา R001" · "การสอบแข่งขัน E001" · "การคัดเลือกพิเศษ S001" */
export function holdLabel(no: string): string {
  const kind = holdKind(no)
  return `${kind === "exam" ? "การสอบแข่งขัน" : kind === "special" ? "การคัดเลือกพิเศษ" : "งานสรรหา"} ${no}`
}

// (ข) competitive exam: the guide's screens 02, 02b, 02c.
export const EXAM_STEPS = ["เปิดรับสมัคร", "ตรวจคุณสมบัติ", "สอบข้อเขียน", "สอบสัมภาษณ์", "ประกาศผล / บรรจุ"] as const
export type ExamStatus = "draft" | "open" | "done" | "cancelled"
export type ExamTone = "ok" | "info" | "warn" | "neutral"
/** Dates as YYYY-MM-DD; the two optional ones may be null. */
export interface ExamScheduleDto {
  applyFrom: string
  applyTo: string
  eligibleAt: string | null
  writtenAt: string
  interviewAt: string | null
  resultAt: string
}
export interface ExamPartDto {
  key: "a" | "b" | "c"
  name: string
  method: string
  full: number | null
  pass: number | null
}
export interface ExamSummaryDto {
  no: string
  position: PositionDto
  status: ExamStatus
  /** Step under way, 0–4 (EXAM_STEPS); 5 once the result is announced. */
  step: number
  statusLabel: string
  tone: ExamTone
  degree: string
  quals: string
  seats: number
  schedule: ExamScheduleDto
  applicants: number
  /** The third figure changes with the step: checked, then eligible, then passed. */
  third: { label: string; value: number }
  appointee: PersonRef | null
  createdAt: string
}
export type QualState = "wait" | "pass" | "fail"
/** [mock] One applicant. There is no online application system yet: the list is generated for the demo. */
export interface ExamApplicantDto {
  no: string
  name: string
  degree: string
  school: string
  gpa: number
  /** Passed the OCSC general exam (ภาค ก). */
  partA: boolean
  appliedAt: string
  qual: QualState
  qualNote: string | null
  /** Fit out of 100 from open rules over the application; `fitWhy` lists the points. */
  fit: number
  fitWhy: string[]
  written: number | null
  interview: number | null
  total: number | null
  rank: number | null
  result: "appointed" | "listed" | "failed" | null
}
export type ExamAction = "check" | "close" | "announce" | "written" | "interview" | "appoint"
/** What the person in charge can do on this exam now. */
export interface ExamNextDto {
  action: ExamAction
  label: string
  hint: string
  /** Why it cannot be done yet, or null. */
  blocked: string | null
  /** The step is simulated (scores are generated). */
  mock: boolean
}
export interface ExamDetailDto extends ExamSummaryDto {
  parts: ExamPartDto[]
  /** The applicant's view: `list` holds their own application only. */
  own: boolean
  list: ExamApplicantDto[]
  counts: { all: number; wait: number; pass: number; fail: number }
  next: ExamNextDto[]
  canManage: boolean
  events: { at: string; text: string }[]
  mock: true
}
const DateOrEmpty = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/)
export const ExamInput = z.object({
  /** An existing draft to overwrite. */
  draftNo: z.string().regex(/^E\d{3}$/).nullable().optional(),
  /** true = publish the announcement; false = keep as a draft. */
  publish: z.boolean(),
  positionNo: z.string().regex(/^[0-9A-Za-z-]{0,12}$/),
  degree: z.string().max(160),
  quals: z.string().max(800),
  applyFrom: DateOrEmpty,
  applyTo: DateOrEmpty,
  eligibleAt: DateOrEmpty,
  writtenAt: DateOrEmpty,
  interviewAt: DateOrEmpty,
  resultAt: DateOrEmpty,
  fullB: z.number().int().min(10).max(1000),
  fullC: z.number().int().min(10).max(1000),
})
export type ExamInput = z.infer<typeof ExamInput>
export type ExamFields = Omit<ExamInput, "draftNo" | "publish">
export type ExamField = "positionNo" | "degree" | "applyFrom" | "applyTo" | "eligibleAt" | "writtenAt" | "interviewAt" | "resultAt"
/** The six dates of an exam in the order they must fall (the guide's 02b, section 3); `required` ones carry a star. */
export const EXAM_DATES: { key: Exclude<ExamField, "positionNo" | "degree">; label: string; required: boolean }[] = [
  { key: "applyFrom", label: "เปิดรับสมัคร", required: true },
  { key: "applyTo", label: "ปิดรับสมัคร", required: true },
  { key: "eligibleAt", label: "ประกาศรายชื่อผู้มีสิทธิ์สอบ", required: false },
  { key: "writtenAt", label: "สอบข้อเขียน", required: true },
  { key: "interviewAt", label: "สอบสัมภาษณ์", required: false },
  { key: "resultAt", label: "ประกาศผล", required: true },
]
/**
 * What stops an exam from being published, by field. The form shows these as it is filled; the API checks the same
 * rules again on publish. A draft may be saved with any of them open.
 */
export function examProblems(i: ExamFields, today: string): Partial<Record<ExamField, string>> {
  const out: Partial<Record<ExamField, string>> = {}
  if (!i.positionNo) out.positionNo = "เลือกตำแหน่งว่างที่จะเปิดสอบ"
  if (!i.degree.trim()) out.degree = "ระบุคุณวุฒิ"
  let before: { value: string; label: string } | null = null
  for (const d of EXAM_DATES) {
    const value = i[d.key]
    if (!value) {
      if (d.required) out[d.key] = `ระบุวัน${d.label}`
      continue
    }
    if (before && value <= before.value) out[d.key] = `ต้องอยู่หลังวัน${before.label}`
    before = { value, label: d.label }
  }
  if (i.applyTo && i.applyTo < today && !out.applyTo) out.applyTo = "วันปิดรับสมัครผ่านมาแล้ว"
  return out
}
export const ExamActionInput = z.object({ action: z.enum(["check", "close", "announce", "written", "interview", "appoint"]) })
/** A vacant post as a choice in the exam form: open only when nothing else holds it. */
export interface ExamPostOptionDto {
  position: PositionDto
  blocked: string | null
  /** Degrees the line of work accepts. [mock] The real ones come from the position standards. */
  degrees: string[]
  salary: string
  quals: string
}
export interface ExamDraftDto {
  no: string
  title: string
  savedAt: string
  input: Omit<ExamInput, "draftNo" | "publish">
}
export interface ExamListDto {
  exams: ExamSummaryDto[]
  drafts: ExamDraftDto[]
  canManage: boolean
  mock: true
}
export interface ExamFormDto {
  posts: ExamPostOptionDto[]
  draft: ExamDraftDto | null
  today: string
  canManage: boolean
}

// (ค) special selection: the guide's screens 03 (experts) and 03b (government scholars).
export interface ExpertApplicantDto {
  key: string
  rank: number
  name: string
  background: string
  /** One entry per must-have criterion. */
  musts: boolean[]
  works: number
  years: number
  /** Score out of 100 per weighted criterion, in the criteria's order. */
  scores: number[]
  weighted: number
  status: "interview" | "reserve" | "appointed"
}
export interface ExpertDto {
  no: string
  position: PositionDto
  field: string
  closesAt: string
  status: "open" | "done"
  musts: string[]
  criteria: { label: string; weight: number }[]
  funnel: { applicants: number; passed: number; interview: number; selected: number }
  /** Those who met every must-have, by weighted score. */
  passed: ExpertApplicantDto[]
  appointee: PersonRef | null
}
export type ScholarState = "ready" | "busy" | "no-seat" | "asked" | "placed"
export interface ScholarDto {
  id: string
  name: string
  fund: string
  unitName: string
  degree: string
  school: string
  graduated: string
  bondYears: number
  /** Line of work the degree leads to. */
  line: string
  match: { position: PositionDto; fit: number; why: string[] } | null
  state: ScholarState
  note: string
  person: PersonRef | null
}
export interface SpecialDto {
  /** The applicant's view: `expert.passed` holds their own application only, with no marks, and no scholar is named. */
  own: boolean
  expert: ExpertDto | null
  scholars: ScholarDto[]
  scholarStats: { graduated: number; ready: number; waiting: number; placed: number }
  canManage: boolean
  mock: true
}
export const ExpertSelectInput = z.object({ key: z.string().regex(/^[a-z0-9]{1,8}$/) })

// The hub: every vacant post, what is under way on it, and what just happened (the guide's screen 00).
export interface HoldRef {
  kind: HoldKind | "match"
  /** Case / exam / selection number, or the position number for a nomination from the matching. */
  no: string
}
export interface VacancyRowDto {
  position: PositionDto
  /** Channel under way on this post, or null when nothing has started. */
  channel: ChannelKey | null
  ref: HoldRef | null
  detail: string
  /** How far what is under way has come: step `at` of `of`, with the step's name. Null when nothing has started. */
  progress: { at: number; of: number; label: string } | null
  /** Why nothing can be started on this post yet (no budget, a change of the post under way); null when something can. */
  blocked: string | null
  /** People whose match is at least "fair" (50 or more): สป.กค. staff, and other departments' staff when the role may see them. */
  poolIn: number
  poolOut: number
}
export interface RecruitActivityDto {
  at: string
  channel: ChannelKey
  title: string
  /** Plain text, or a box of the SA's flow (escaped, may hold <b>) when `flow` is true. */
  text: string
  flow: boolean
  ref: HoldRef
}
export interface RecruitOverviewDto {
  asOf: string
  /** vacant = recruiting + idle (free to start) + blocked (cannot be recruited yet). */
  totals: { vacant: number; units: number; recruiting: number; channelsInUse: number; idle: number; blocked: number; appointed: number }
  channels: { key: ChannelKey; a: { label: string; value: number }; b: { label: string; value: number } }[]
  vacancies: VacancyRowDto[]
  activity: RecruitActivityDto[]
  /** The caller may open a case from a vacant post (กอง / สำนัก, สบค.). */
  canStart: boolean
  /** The caller may open exams and selections and put people forward (สบค.). */
  canManage: boolean
  mock: true
}

// ── concept pages (not in the SA flow; every number is demo data) ──────────────────────────────
export interface DashboardDto {
  /** The division a director's overview is of, with the names of all its units; null for the whole office. */
  scope: { id: string; name: string; units: string[] } | null
  people: number
  vacant: number
  /** Civil servants' posts in the frame: filled + vacant. */
  posts: number
  /** The vacant posts by where they stand (ready + recruiting + blocked = vacant). */
  vacancy: { ready: number; recruiting: number; blocked: number }
  openCases: number
  retiringWithinBe: number
  retiring: { id: string; name: string; title: string; unitName: string; avatarUrl: string | null; yearBe: number; retireAt: string }[]
  byUnit: { unitName: string; filled: number; vacant: number }[]
  /** Posts by type of post, read from the level the chart gives (บริหาร · อำนวยการ · วิชาการ · ทั่วไป). */
  byType: { type: string; posts: number; filled: number; vacant: number }[]
  /** Civil servants in service by age on today's date, youngest band first. */
  ages: { label: string; count: number }[]
  cases: CaseSummaryDto[]
  mock: true
}
// ── position matching (concept page) ───────────────────────────────────────────────────────────
// A score out of 100 from four open rules (skills, line of work, education, level and experience) over demo
// data. It is not a trained model: every point can be traced to a fact shown on the screen.

export type MatchFactorKey = "skills" | "line" | "education" | "level"
export interface MatchFactorDto {
  key: MatchFactorKey
  label: string
  points: number
  max: number
  /** One line on how the points were given. */
  note: string
}
/** One skill the post needs, held or not by the person in view. */
export interface SkillNeedDto {
  name: string
  core: boolean
  held: boolean
}
export type MatchTier = "strong" | "good" | "fair" | "weak"
/**
 * The lowest score at which a person is offered for a post (the client's meeting of 22 Dec 2569: whoever matches less
 * than half is neither listed nor to be ticked). Below it a person is "weak": counted, looked up on request, never
 * put forward.
 */
export const MATCH_MIN = 50
/** What placing this person in the post would be, in civil-service terms. */
export type MatchMove = "move" | "promote" | "transfer" | "transfer-promote"
export interface MatchCandidateDto {
  /** Person id for สป.กค. staff, the mock id for other departments. */
  key: string
  /** Set for สป.กค. staff only: their profile can be opened. */
  personId: string | null
  name: string
  avatarUrl: string | null
  fullTitle: string
  level: string
  unitName: string
  deptKey: string
  deptName: string
  inOrg: boolean
  years: number
  score: number
  tier: MatchTier
  move: MatchMove
  moveLabel: string
  factors: MatchFactorDto[]
  reasons: string[]
  cautions: string[]
  skills: SkillNeedDto[]
  /** Skills the person holds beyond what the post asks for. */
  extraSkills: string[]
  /** Line of work: the title without its level. Used by the list's filters. */
  line: string
  /** Highest degree, as the record gives it. */
  education: string
  /** Age in years, when the year of birth is known. */
  age: number | null
  /** Read from the title in the name (นาย / นาง / นางสาว). */
  gender: Gender | null
  /** The checks of the ก.พ. criteria that this system can make; a "fail" blocks the import. */
  checks: QualificationCheckDto[]
  /** What to develop: the post's skills the person lacks, core first, with how many สป.กค. staff hold each. */
  develop: DevelopDto[]
  /** This person's nomination for this post, if they were put forward. */
  nomination: NominationDto | null
}
export type Gender = "ชาย" | "หญิง"
/** pass = meets it · fail = does not (blocks the import) · check = cannot be told from the data here: check by hand. */
export type CheckState = "pass" | "fail" | "check"
export interface QualificationCheckDto {
  label: string
  state: CheckState
  note: string
}
export interface DevelopDto {
  skill: string
  core: boolean
  /** สป.กค. staff who hold the skill: possible mentors, found through the talent search. */
  mentors: number
  how: string
}

// A person put forward for a vacant post (the SANHA guide's "นำเข้าตำแหน่งว่าง"): the home agency is asked for
// consent, then the person is imported into the post. Not in the SA's flow; channel (ก) runs through cases instead.
export type NominationStatus = "consent" | "declined" | "approved" | "imported" | "withdrawn"
export interface NominationDto {
  id: string
  positionNo: string
  key: string
  name: string
  deptName: string
  score: number
  status: NominationStatus
  /** Dates as YYYY-MM-DD. */
  createdAt: string
  byName: string
  decidedAt: string | null
  importedAt: string | null
  /** The profile the import moved or created. */
  personId: string | null
}
export const NominateInput = z.object({ positionNo: z.string().min(1).max(12), key: z.string().regex(/^[a-zA-Z0-9]{1,16}$/) })
export type NominateInput = z.infer<typeof NominateInput>
export const NominationReplyInput = z.object({ agree: z.boolean() })
export type NominationReplyInput = z.infer<typeof NominationReplyInput>
/** What the post asks for. [mock] Written for the demo; the real ones would come from the position standards. */
export interface MatchNeedDto {
  line: string
  kind: string
  core: string[]
  plus: string[]
  education: string
  /** "profile": a written profile of the post · "holders": read from the skills of people holding the same post. */
  source: "profile" | "holders"
}
export interface MatchVacancyDto extends PositionDto {
  best: number | null
  bestName: string | null
  /** People who reach `MATCH_MIN`: as many as the list of the post shows. */
  fits: number
  /** Those of them from other departments: what the transfer screen counts. */
  others: number
}
export type MatchChannelKey = "move" | "transfer" | "list"
export interface MatchChannelDto {
  key: MatchChannelKey
  name: string
  rule: string | null
  /** The POC can walk this channel end to end (the SA flow, channel ก). */
  inFlow: boolean
  fits: number
  best: number | null
  bestName: string | null
  recommended: boolean
  why: string
}
export interface LadderStepDto {
  level: string
  /** The old C-grade band the level stands for. */
  band: string
}
export interface MatchDto {
  position: PositionDto | null
  vacancies: MatchVacancyDto[]
  need: MatchNeedDto | null
  /** Ranked, best first. */
  candidates: MatchCandidateDto[]
  /** The person in view: the one asked for, else the first. */
  pick: MatchCandidateDto | null
  /** People left out before scoring, by reason. */
  excluded: { reason: string; count: number }[]
  channels: MatchChannelDto[]
  /** The career ladder of the post's kind, lowest first. */
  ladder: LadderStepDto[]
  /** Other departments were searched (only roles that may see them). */
  crossDept: boolean
  weights: { key: MatchFactorKey; label: string; max: number; how: string }[]
  /** The caller may put people forward and import them (สบค. only). */
  canNominate: boolean
  /** Why no one can be put forward for this post now (it is filled, a case is open, a nomination is under way), or null. */
  blocked: string | null
  /** The nomination under way for this post: one seat, so at most one at a time. */
  active: NominationDto | null
  /** People of other departments already brought in by transfer, newest first, whatever the post (the transfer screen). */
  transferred: NominationDto[]
  mock: true
}

/** One person against one post, in depth (the SANHA guide's screen 01c). */
export interface MatchPersonDto {
  position: PositionDto
  need: MatchNeedDto
  candidate: MatchCandidateDto
  rank: number
  total: number
  ladder: LadderStepDto[]
  weights: { key: MatchFactorKey; label: string; max: number; how: string }[]
  canNominate: boolean
  blocked: string | null
  active: NominationDto | null
  /** สป.กค. staff only, from their profile; other departments' records are asked for under PDPA. */
  profile: {
    positionNo: string | null
    bornBe: number
    startedAt: string
    education: string
    status: string
    /** When the person reached their present level, from the career ledger, if it says. */
    levelSince: string | null
    ledger: LedgerEntryDto[]
  } | null
  mock: true
}

/** One person found by skill. Staff of สป.กค. link to their profile; people of other departments of the
 *  ministry do not — their record is asked for through the Integration Hub under PDPA. */
export interface TalentHitDto {
  personId: string | null
  name: string
  avatarUrl: string | null
  title: string
  unitName: string
  deptKey: string
  deptName: string
  inOrg: boolean
  skills: string[]
  /** Skills of this person that the search asked for. */
  matched: string[]
  years: number
}
export type TalentScope = "org" | "mof"
export interface TalentSearchDto {
  q: string
  skills: string[]
  scope: TalentScope
  dept: string | null
  /** The first of the people found, the best match first: as many as were asked for (`limit`), of `total`. */
  hits: TalentHitDto[]
  total: number
  /** Every skill held in the scope, with how many people hold it, most common first; the few that stand as buttons are marked, the rest are typed. */
  skillCounts: { name: string; count: number; button: boolean }[]
  /** Departments in the scope with the number of hits in each. */
  depts: { key: string; name: string; count: number }[]
  /** People of other departments are invented; สป.กค. staff are the demo data. */
  mock: true
}
/** Roles that may look people up by skill: the office's own staff side. */
export const TALENT_ROLES: RoleKey[] = ["div", "hr", "head"]

/** RFC 9457 problem details: the shape of every API error. */
export interface ProblemDto {
  type: string
  title: string
  status: number
  code: string
  detail?: string
}

export * from "./qr"
export * from "./boards"
export * from "./plan"

// ── the work engine: seven systems walked box by box from the SA's flows (built 21 Dec 2026) ─────────────────────
// the last six were built on 21 Dec 2026 from the same folder of the SA (`work/systems-hr.ts`)
// บริหารกำลังคน and การโอนย้าย from the SA's flows of 22 Dec 2026 (`work/systems-move.ts`); ค่าล่วงเวลา from the SA's flows
// M4.3A–C brought the same day in Flow-SA-20261222_2 (`work/systems-ot.ts`)
export const WORK_SYSTEMS = ["develop", "probation", "hipps", "pay", "discipline", "grievance", "appeal", "time", "leave", "career", "qual", "decor", "exit", "workforce", "relocate", "overtime"] as const
export const WorkSystemKey = z.enum(WORK_SYSTEMS)
export type WorkSystemKey = z.infer<typeof WorkSystemKey>

/** A piece of work in one of the seven systems: what it is, about whom, and what waits now. */
export interface WorkSummaryDto {
  no: string
  system: WorkSystemKey
  kind: string
  kindName: string
  title: string
  /** What it is about, as picked when it started (the subject of a complaint); null where its kind asks nothing. */
  about: string | null
  person: { id: string; name: string; title: string; photo: string | null } | null
  status: "open" | "done"
  /** What waits now, each with whose turn it is. */
  /** `to` is whom the system told: the person by name where the step is theirs, else the lane; `mine`: the role's own. */
  waiting: { box: string; title: string; lane: LaneKey; laneName: string; to: string; mine: boolean }[]
  /** The stage the work is in (a picture of the SA's file), when the work spans more than one. */
  stage: string | null
  startedAt: string
  updatedAt: string
  /** How it ended, in this system's words, once done. */
  ended: string | null
  mine: boolean
  /** การโอนย้าย: the number of the post it goes to, once สบค. has chosen one. */
  post?: string
}

export interface WorkFieldDto {
  /** The field as the screen's spec words it, which is also the name its value is kept under. */
  key: string
  label: string
  /** The rule or example the spec gives in brackets after the name, shown under it. */
  hint: string
  /**
   * "auto": the system fills it in, shown, not typed; "select": one of `options`; "file": only the file's name is kept;
   * "period": from one day to another, kept as "2026-12-28/2026-12-30".
   */
  kind: "text" | "long" | "date" | "number" | "select" | "auto" | "file" | "period"
  options: string[]
  /** The heading each option stands under, in the options' order, where the list has headings. */
  groups?: string[]
  /** Said in the field while nothing is chosen, where an answer must be picked rather than left at the first option. */
  empty?: string
  /** What was recorded under the same name earlier in this work, shown to whoever reviews it. */
  value: string
  /** The step is not sent without it. */
  required?: boolean
  /** May be left out: a file starts with nothing attached. */
  optional?: boolean
  /** Asked only while all of these hold (a leave form, whose questions follow from the type and the days). */
  when?: WorkFieldWhen[]
}
/** What another field of the same form must hold: one of `in`; a day (a period: its first) before `before` days from today; a leave of at least `days`. */
export interface WorkFieldWhen {
  key: string
  in?: string[]
  before?: number
  days?: number
}

/** One type of leave as its rule counts it (ระเบียบสำนักนายกรัฐมนตรีว่าด้วยการลาของข้าราชการ พ.ศ. 2555). */
export interface LeaveRuleDto {
  type: string
  /** Working days only (ข้อ 10: sick, personal, vacation, and helping a wife who gave birth), or every day in a row. */
  count: "work" | "all"
  /** The most days: of the fiscal year where `used` is given, else of this one leave; null where the rule sets none. */
  most: number | null
  /** Days of this type already used this fiscal year. */
  used: number | null
  /** Past the most it is refused; else the days past it are without pay. */
  firm: boolean
  /** It must be allowed before it begins, so it cannot be asked for a day gone by. */
  ahead: boolean
  note: string
}
/** What the form counts with, so that the person sees the sums the API will record (M4.1A A02). */
export interface LeaveSumsDto {
  rules: LeaveRuleDto[]
  /** Public holidays by day. */
  holidays: Record<string, string>
  today: string
  /** The last day that may be asked for. */
  until: string
  fiscalYear: number
}

/** The two days of a period as a field keeps it; one day alone is a period of that day. */
export function periodOf(value: string | undefined): { from: string; to: string } | null {
  const m = /^(\d{4}-\d{2}-\d{2})(?:\/(\d{4}-\d{2}-\d{2}))?$/.exec(value ?? "")
  return m ? { from: m[1]!, to: m[2] ?? m[1]! } : null
}
/** How many days a leave takes, both of its ends counted, and what was stepped over on the way. */
export function leaveDays(from: string, to: string, count: LeaveRuleDto["count"], holidays: Record<string, string>): { days: number; weekend: number; holidays: string[] } {
  const out = { days: 0, weekend: 0, holidays: [] as string[] }
  const d = new Date(`${from}T00:00:00.000Z`)
  // a leave to follow a spouse is the longest, two years at a time
  for (let i = 0; i < 1500; i++) {
    const iso = d.toISOString().slice(0, 10)
    if (iso > to) break
    const off = d.getUTCDay() === 0 || d.getUTCDay() === 6
    if (count === "all" || (!off && !holidays[iso])) out.days += 1
    else if (off) out.weekend += 1
    else out.holidays.push(holidays[iso]!)
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return out
}
/** Why a leave cannot be asked for as it stands, or null. Said by the form as the days are picked, and by the API. */
export function leaveProblem(r: LeaveRuleDto, from: string, to: string, days: number, today: string): string | null {
  if (!from || !to) return "เลือกวันเริ่มลาและวันสิ้นสุดก่อน"
  if (to < from) return "วันสิ้นสุดต้องไม่มาก่อนวันเริ่มลา"
  if (r.ahead && from < today) return `${r.type}ต้องได้รับอนุญาตก่อนจึงหยุดได้ เลือกวันเริ่มลาตั้งแต่วันนี้เป็นต้นไป`
  if (!days) return "วันที่เลือกเป็นวันหยุดทั้งหมด ไม่ต้องยื่นใบลา"
  const unit = r.count === "work" ? "วันทำการ" : "วัน"
  if (r.firm && r.most !== null && days > r.most - (r.used ?? 0)) return r.used === null ? `${r.type}ได้ครั้งละไม่เกิน ${r.most} ${unit} ที่เลือกไว้คือ ${days} ${unit}` : `${r.type}เหลือ ${r.most - r.used} ${unit} แต่ที่เลือกไว้คือ ${days} ${unit}`
  return null
}

/** One step waiting for someone, as the person who does it sees it. */
export interface WorkTaskDto {
  box: string
  title: string
  purpose: string
  lane: LaneKey
  laneName: string
  mine: boolean
  /** The screen's type: a form takes values; a review shows what was recorded and asks for a decision. */
  type: string
  fields: WorkFieldDto[]
  /** Values recorded earlier that this step looks at (a review). */
  shows: WorkFieldDto[]
  /** The decision's choices, as the SA's flow words them; empty when the step only goes on. */
  choices: string[]
  /** The box whose choices these are (the step itself, or the decision right after it, decided in the same sitting). */
  choiceBox: string | null
  /** The button that sends a step without choices. */
  send: string
  /** Checks the system makes right after this step, each with its possible results (the first is the usual one). */
  checks: { box: string; text: string; options: string[]; usual: string }[]
  /** The box as the SA's flow words it, and its number, for "รายละเอียดขั้นตอน". */
  boxes: { id: string; text: string }[]
  /**
   * The official papers of this step, drawn as the documents they are (the lead, 22 Dec 2026: "เอกสารต้องเป็นเอกสาร
   * เหมือนจริง ทุกจุดที่เป็นเอกสารราชการ"): a paper the step receives, or the draft of one it issues, made from the work's
   * own data. Empty for a step with no paper.
   */
  docs: DocSampleDto[]
  /** What a step of เส้นทางความก้าวหน้าทางอาชีพ shows beside its inputs. */
  career?: CareerStepDto
  /** What a leave form counts its days with. */
  leave?: LeaveSumsDto
  /** What a development plan is chosen from (M4A A10), for the one who fills it in. */
  plan?: PlanPickDto
}

/**
 * A step of a request to be promoted (M7A A06–A09), after the SA's prototype of 23 Dec 2026: the three sides the system
 * checked and the rounds of evaluation behind them, the posts the owner may ask for, the request as it was sent, and
 * what สบค. found.
 */
export interface CareerStepDto {
  /** The post held now. */
  post: string
  /** `source` is the system the figure comes from. */
  sides: { text: string; has: string; ok: boolean; source: string }[]
  /** What is still missing, in words; empty when all three sides are met. */
  gaps: string[]
  /** Newest first; `counted` when the criteria count it. */
  rounds: { label: string; result: string; ok: boolean; counted: boolean }[]
  /** The posts ahead (A07); `why` says why one is closed. */
  paths: { to: string; type: string; need: string; ok: boolean; why?: string }[]
  /** The request as sent, on the steps that weigh it (A08, A09); `doc` is the label of the sheet among the step's `docs`. */
  request: { to: string; type: string; title: string; period: string; share: string; summary: string; idea: string; wrong: string; files: { label: string; name: string; doc: string | null }[] } | null
  /** สบค.'s check of the request, on the step that decides. */
  review: { text: string; ok: boolean }[]
  /** What สบค. asked to be corrected, when the request came back to its owner. */
  returned: string | null
}

export interface WorkLogDto {
  box: string
  /** The line in this system's words. */
  title: string
  /** The box text, for its tooltip. */
  text: string
  laneName: string
  byName: string
  choice: string | null
  note: string | null
  values: { label: string; value: string }[]
  at: string
  auto: boolean
}

export interface WorkDetailDto extends WorkSummaryDto {
  tasks: WorkTaskDto[]
  log: WorkLogDto[]
  /** The stages of this kind of work (the pictures of the SA's file), with where the work is. */
  stages: { title: string; note?: string; state: "done" | "now" | "next" }[]
  /** The next steps by the usual way, after what waits now. */
  ahead: { title: string; laneName: string }[]
  source: string[]
  /** The papers issued or received so far, oldest first: each step that has passed, with its papers as signed. */
  papers: { box: string; title: string; at: string; docs: DocSampleDto[] }[]
  /**
   * How it ended, in the system's own words, where "ended" alone says too little (a promotion: the post, the order), and
   * where what it changed can be seen (the chart, the person's record).
   */
  outcome?: { tone: "ok" | "warn"; title: string; note: string; links?: { label: string; href: string }[] }
  /** การโอนย้าย: `post` as the chart has it now; `open`, vacant, so that others may be looked for to fill it too. */
  seat?: { no: string; title: string; unit: string; unitId: string; open: boolean }
}

export interface WorkKindDto {
  key: string
  name: string
  /** What starting it does, as its button says ("แจ้งเรื่องร้องเรียน"). */
  verb: string
  hint: string
  canStart: boolean
  /** Who may start it, when this role may not. */
  startedBy: string
  /** The role that starts it, so a role that may not can switch to it in one press. [mock] */
  starter: RoleKey
  subject: "person" | "none"
  /** How many of this kind are under way in the whole system, in whichever part of the menu each one waits. */
  open: number
}

/** A part of a system as the side menu's third level names it (the SA's sheet "Side Bar"), with how much work is in it. */
export interface WorkPartDto {
  key: string
  name: string
  hint: string
  count: number
}
export interface WorkSystemDto {
  key: WorkSystemKey
  name: string
  module: string
  hint: string
  kinds: WorkKindDto[]
  /** Its parts, when the menu names them; `part` is the one the list is narrowed to, if any. */
  parts: WorkPartDto[]
  part: WorkPartDto | null
  items: WorkSummaryDto[]
  /** The pictures of the SA's file this system walks, in order. */
  stages: string[]
  lanes: { lane: LaneKey; laneName: string; does: string }[]
  source: string[]
}

export interface WorkFormDto {
  system: WorkSystemKey
  kind: WorkKindDto
  systemName: string
  /** The menu's module the system stands in, for the breadcrumb. */
  module: string
  people: { id: string; name: string; title: string; unit: string; photo: string | null }[]
  /** How the form names the person, where the kind has its own words ("ร้องเรียนใคร"). */
  whom?: string
  /** What the work is about, asked beside the person, where the kind asks it. */
  about?: WorkFieldDto
  /** The first step of this kind of work, which the starter does on starting it, if it is theirs. */
  first: WorkTaskDto | null
}

export const NewWorkInput = z.object({
  kind: z.string().min(1),
  personId: z.string().optional(),
  values: z.record(z.string(), z.string()).default({}),
  choice: z.string().optional(),
  checks: z.record(z.string(), z.string()).default({}),
  note: z.string().max(2000).optional(),
})
export type NewWorkInput = z.infer<typeof NewWorkInput>

export const WorkActInput = z.object({
  box: z.string().min(1),
  values: z.record(z.string(), z.string()).default({}),
  choice: z.string().optional(),
  /** Results of the system's checks right after this step, by box (the usual one when left out). */
  checks: z.record(z.string(), z.string()).default({}),
  note: z.string().max(2000).optional(),
})
export type WorkActInput = z.infer<typeof WorkActInput>

// ── performance evaluation: ประเมินการปฏิบัติราชการ (rebuilt 21 Dec 2026) ────────────────────────────────────────────
// After the SA's "Work Flow KPI v1" (KPI-01–KPI-20) and "Work Flow Competency v1" (CMP-01–CMP-10), with the import of
// "Work Flow OM01": ส่วนบริหารงานบุคคล sets up a round once (its criteria, the library of indicators, the library of
// competencies), the system makes one evaluation form per civil servant of the units in the round, each form walks its
// own steps, and the round as a whole is screened, approved, filed and announced. The lead, 21 Dec 2026: "ต้องตั้งรอบ
// การประเมินก่อน ตั้งตัวชี้วัด ตั้งสมรรถนะ และจะมีใบประเมินเพื่อประเมินแต่ละคน … เน้นให้ทำงานได้ตาม flow SA".

/** The five levels of a result, best first (ว 20/2552 ข้อ 5: at least five; พอใช้ starts at 60 or higher). */
export const PERF_LEVEL_NAMES = ["ดีเด่น", "ดีมาก", "ดี", "พอใช้", "ต้องปรับปรุง"] as const
/** Levels of posts, for the competency level each is expected to show (CMP-02). */
export const PERF_POST_LEVELS = [
  "ปฏิบัติงาน", "ชำนาญงาน", "อาวุโส", "ทักษะพิเศษ", "ปฏิบัติการ", "ชำนาญการ", "ชำนาญการพิเศษ", "เชี่ยวชาญ", "ทรงคุณวุฒิ",
  "อำนวยการ ระดับต้น", "อำนวยการ ระดับสูง", "บริหาร ระดับต้น", "บริหาร ระดับสูง",
] as const
export const PERF_COMP_KINDS = ["สมรรถนะหลัก", "สมรรถนะที่ สป.กค. กำหนด"] as const

export interface PerfLevelDto { name: string; min: number }
export interface PerfCriteriaDto {
  /** Share of the result of work in percent (KPI-01; ว 20/2552 ข้อ 4: 70 or more); competencies are the rest. */
  kpiShare: number
  /** Best first; the last starts at 0. */
  levels: PerfLevelDto[]
  agreeFrom: string
  agreeTo: string
  evalFrom: string
  evalTo: string
}
export interface PerfKpiDto {
  id: string
  group: string
  name: string
  target: string
  /** How a result scores 1 to 5. */
  criteria: string
  /** Suggested weight in an agreement, percent. */
  weight: number
  /** The unit it is passed down to; null: every unit of the round. */
  unit: string | null
  /** The period it is worked in, inside the round: a bar of the round's timeline. */
  from: string
  to: string
}
export interface PerfCompetencyDto { id: string; kind: string; name: string; behavior: string }
/**
 * A person's skill gap and the courses that close it, for the IDP (the SA's M4A A07–A09, asked again in the round of
 * 22-12-2569: "ระบบตรวจสอบจากระบบประเมินว่าขาด Skill อะไรบ้าง แสดง Skill Gap และ Suggest หลักสูตรที่แนะนำ").
 * `GET /perf/gap/:person`. The levels are the evaluator's (S3) on the person's newest form with every competency
 * assessed; `self` is the person's own (S1), shown but never counted (A09: Gap = Target − S3). `source` is null when the
 * person has no such form. `group` is A08's: core competencies are Soft, the office's own Hard, managerial Leadership.
 */
export interface SkillGapDto {
  person: { id: string; name: string; title: string; unit: string; photo: string | null }
  source: { form: string; round: string } | null
  /** The meaning of levels 1–5. */
  scale: string[]
  skills: { id: string; name: string; kind: string; group: "Hard" | "Soft" | "Leadership"; target: number; level: number; self: number | null; gap: number }[]
  /** The courses of the skills with a gap, the widest gap first. */
  courses: { skill: string; title: string; provider: string; mode: string; hours: number }[]
  /** What the person's plan is chosen from (A10): every competency, with its courses still to begin. */
  plan: PlanPickDto
}

/** A unit of the chart with how many hold a post in it; `inRound` when the round's indicators are passed down to it. */
export interface PerfUnitDto { id: string; name: string; people: number; inRound: boolean }
export interface PerfLogDto { box: string; title: string; by: string; at: string; note: string }
/** A step waiting now, of a round or of a form: its boxes, who does it, and whether that is the role reading it. */
export interface PerfStepDto {
  key: string
  boxes: string[]
  title: string
  purpose: string
  lane: LaneKey
  laneName: string
  mine: boolean
}
export interface PerfFormSummaryDto {
  no: string
  person: { id: string; name: string; title: string; unit: string; photo: string | null }
  /** What waits now: "" once the form is through. */
  waiting: PerfStepDto[]
  stage: string
  status: "open" | "done"
  /** The board's column: "agree" | "during" | "end" | "done". */
  column: string
  /** Mean share of the targets reached, percent, as last reported; null before any report. */
  pct: number | null
  total: number | null
  level: string | null
}
export type PerfRoundStage = "setup" | "running" | "screening" | "approval" | "filing" | "announce" | "done"
export interface PerfRoundSummaryDto {
  no: string
  title: string
  from: string
  to: string
  stage: PerfRoundStage
  stageName: string
  forms: number
  formsDone: number
  waiting: PerfStepDto[]
}
export interface PerfRoundDto extends PerfRoundSummaryDto {
  fiscalYear: number
  round: 1 | 2
  criteria: PerfCriteriaDto
  kpis: PerfKpiDto[]
  competencies: PerfCompetencyDto[]
  /** The meaning of each level of the competency scale, 1 to 5 (CMP-01). */
  scale: string[]
  /** The competency level each level of post is expected to show (CMP-02). */
  expected: Record<string, number>
  units: PerfUnitDto[]
  /** Which of the set-up steps are done, in their order. */
  setup: { criteria: boolean; kpis: boolean; competencies: boolean; forms: boolean }
  closingOpen: boolean
  formsList: PerfFormSummaryDto[]
  /** Results by unit and the names of the two best levels, once every form is through. */
  results: { byUnit: { unit: string; count: number; avg: number; levels: Record<string, number> }[]; best: { name: string; unit: string; level: string; total: number }[] } | null
  log: PerfLogDto[]
  /** The SA's text of each box the round's pages name, for "รายละเอียดขั้นตอน". */
  boxes: Record<string, string>
  /** The round at a glance (the lead's meeting of 21 Dec 2026): every unit, or the one chosen. */
  board: PerfBoardDto
}

/**
 * The display the lead's meeting of 21 Dec 2026 asked for ("เหมือนเป็น display เลยว่า 7 8 9 หน่วยงานเนี้ยประเมินคนไปแล้ว
 * เท่าไหร่ มีตัวชี้วัดอะไรบ้างที่เป็นตัวชี้วัดมาสเตอร์ ... success ไม่ success เท่าไหร่ หน้าตามันจะคล้าย ๆ Gantt chart"), laid out
 * after the picture the lead gave: the indicators on a timeline, filled to the share of their target reached; the forms in
 * columns by where they are; how far each unit has got.
 */
export interface PerfBoardKpiDto {
  id: string
  /** A, B, C… in the library's order. */
  letter: string
  name: string
  group: string
  target: string
  from: string
  to: string
  unit: string | null
  /** People whose agreement has this indicator. */
  people: number
  /** Average share of the target reached, of those who reported; null while nobody has. */
  pct: number | null
  /** Share of the indicator's period gone today, percent: where the work should be by now. */
  planned: number
  /** Met (a score of 3 or more once scored; before that, at or ahead of the share of the period gone), did not, not reported yet. */
  reached: number
  missed: number
  pending: number
}
export interface PerfBoardUnitDto {
  id: string
  name: string
  forms: number
  /** Forms per column of the board. */
  columns: number[]
  /** The evaluator has followed up the work in the round (KPI-08 done). */
  followed: number
  /** Scored at the end of the round (KPI-11 done). */
  evaluated: number
  pct: number | null
  reached: number
  missed: number
}
export type PerfBoardCardDto =
  | { kind: "unit"; id: string; name: string; count: number; photos: string[]; pct: number | null }
  | { kind: "form"; no: string; personId: string; name: string; title: string; photo: string | null; step: string; mine: boolean; pct: number | null; level: string | null }
export interface PerfBoardDto {
  /** The unit chosen, or null for every unit of the round. */
  unit: string | null
  today: string
  /** Whether any form has been scored: "reached" then means a score of 3 or more. */
  scored: boolean
  kpis: PerfBoardKpiDto[]
  units: PerfBoardUnitDto[]
  columns: { key: string; name: string; cards: PerfBoardCardDto[] }[]
}
/** One indicator of a round, unit by unit and person by person. */
export interface PerfKpiDetailDto {
  round: { no: string; title: string; from: string; to: string }
  kpi: PerfBoardKpiDto & { criteria: string; weight: number }
  scored: boolean
  units: { id: string; name: string; people: number; pct: number | null; reached: number; missed: number; pending: number }[]
  people: { personId: string; no: string; name: string; title: string; unit: string; photo: string | null; pct: number | null; score: number | null; progress: string; result: string; reached: boolean | null }[]
}
/**
 * The scores of a form (KPI-12, CMP-09), worked out here so that the scorecard shows the very figures the API will
 * record. [mock] The SA leaves the method to สป.กค. (Q1, Q2 of both flows): each indicator scores 1–5 and weighs its
 * weight, so the result of work is Σ score × weight ÷ 5 out of 100; a competency counts the level shown against the level
 * expected, at most full, averaged; the two meet by the round's share; the level is the first whose lowest score the
 * total reaches.
 */
export function perfScores(rows: { score: number | null; weight: number }[], comps: { level: number | null; expected: number }[], c: Pick<PerfCriteriaDto, "kpiShare" | "levels">): { kpiPct: number; cmpPct: number; total: number; level: string } {
  const round2 = (n: number) => Math.round(n * 100) / 100
  const kpiPct = round2(rows.reduce((a, r) => a + (r.score ?? 0) * r.weight, 0) / 5)
  const cmpPct = comps.length ? round2((comps.reduce((a, r) => a + Math.min((r.level ?? 0) / Math.max(r.expected, 1), 1), 0) / comps.length) * 100) : 0
  const total = round2((kpiPct * c.kpiShare + cmpPct * (100 - c.kpiShare)) / 100)
  const level = c.levels.find((l) => total >= l.min)?.name ?? c.levels.at(-1)!.name
  return { kpiPct, cmpPct, total, level }
}

export interface PerfRowDto {
  kpiId: string | null
  name: string
  target: string
  weight: number
  progress: string
  result: string
  evidence: string
  score: number | null
  /** Share of the target reached, percent, as last reported (KPI-07, KPI-10). */
  pct: number | null
}
export interface PerfCompRowDto {
  id: string
  kind: string
  name: string
  behavior: string
  expected: number
  self: number | null
  selfNote: string
  level: number | null
  note: string
  gap: number | null
}
export interface PerfFormDto {
  no: string
  round: { no: string; title: string; from: string; to: string; closingOpen: boolean; criteria: PerfCriteriaDto; scale: string[] }
  person: { id: string; name: string; title: string; level: string; unit: string; photo: string | null }
  status: "open" | "done"
  /** 0–4: ข้อตกลง · ระหว่างรอบ · ประเมินสิ้นรอบ · แจ้งผลและรับทราบ · เห็นชอบ; 5 once through. */
  stage: number
  waiting: PerfStepDto[]
  /** The indicators of the round passed down to this person's unit, for KPI-04. */
  choices: PerfKpiDto[]
  assigned: string
  rows: PerfRowDto[]
  comps: PerfCompRowDto[]
  idp: string
  kpiPct: number | null
  cmpPct: number | null
  total: number | null
  level: string | null
  ack: { signed: boolean; comment: string; review: string; witness: string } | null
  confirmNote: string
  /** The last time a step was sent back, and why. */
  returned: { box: string; reason: string } | null
  /** Waiting for the end of the round (KPI-08 "ไม่เปลี่ยน", before KPI-09 opens the forms). */
  waitEnd: boolean
  log: PerfLogDto[]
  boxes: Record<string, string>
}

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const NewPerfRoundInput = z.object({
  fiscalYear: z.coerce.number().int().min(2560).max(2600),
  round: z.coerce.number().int().min(1).max(2),
  kpiShare: z.coerce.number().int(),
  /** Lowest score of ดีเด่น, ดีมาก, ดี and พอใช้. */
  mins: z.array(z.coerce.number()).length(4),
  /** The periods of the agreement and of the evaluation; a new round takes its defaults when they are left out. */
  agreeFrom: day.optional(),
  agreeTo: day.optional(),
  evalFrom: day.optional(),
  evalTo: day.optional(),
})
export type NewPerfRoundInput = z.infer<typeof NewPerfRoundInput>
export const PerfKpisInput = z.object({
  units: z.array(z.string()).default([]),
  kpis: z.array(z.object({ group: z.string().max(200), name: z.string().max(300), target: z.string().max(200), criteria: z.string().max(500), weight: z.coerce.number().int().min(0).max(100), unit: z.string().nullable(), from: day.optional(), to: day.optional() })).max(40),
})
export type PerfKpisInput = z.infer<typeof PerfKpisInput>
export const PerfCompetenciesInput = z.object({
  scale: z.array(z.string().max(200)).length(5),
  competencies: z.array(z.object({ kind: z.string().max(100), name: z.string().max(200), behavior: z.string().max(500) })).max(30),
  expected: z.record(z.string(), z.coerce.number().int().min(1).max(5)),
})
export type PerfCompetenciesInput = z.infer<typeof PerfCompetenciesInput>
/** One sitting of a round: the steps of the round after its set-up. */
export const PerfRoundActInput = z.object({
  step: z.enum(["close", "screen", "approve", "file", "announce", "confirmAll"]),
  note: z.string().max(2000).default(""),
})
export type PerfRoundActInput = z.infer<typeof PerfRoundActInput>
/** One sitting of a form: the boxes one person answers at once (`PerfStepDto.key`). */
export const PerfActInput = z.object({
  step: z.enum(["assign", "agree", "approve", "fixcmp", "progress", "follow", "report", "evaluate", "notify", "ack", "witness", "confirm"]),
  choice: z.string().optional(),
  note: z.string().max(2000).default(""),
  kpiIds: z.array(z.string()).default([]),
  rows: z.array(z.object({ name: z.string().max(300).default(""), target: z.string().max(200).default(""), weight: z.coerce.number().int().min(0).max(100).default(0), progress: z.string().max(1000).default(""), result: z.string().max(1000).default(""), evidence: z.string().max(300).default(""), score: z.coerce.number().int().min(0).max(5).default(0), pct: z.number().min(0).max(300).nullable().default(null) })).default([]),
  comps: z.array(z.object({ expected: z.coerce.number().int().min(0).max(5).default(0), self: z.coerce.number().int().min(0).max(5).default(0), selfNote: z.string().max(1000).default(""), level: z.coerce.number().int().min(0).max(5).default(0), note: z.string().max(1000).default("") })).default([]),
  idp: z.string().max(2000).default(""),
  comment: z.string().max(2000).default(""),
  review: z.string().max(2000).default(""),
  witness: z.string().max(300).default(""),
})
export type PerfActInput = z.infer<typeof PerfActInput>
