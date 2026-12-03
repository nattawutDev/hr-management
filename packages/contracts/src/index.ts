// Shared between apps/web and apps/api. Request bodies are zod schemas; responses are plain types.
import { z } from "zod"

// ── roles ───────────────────────────────────────────────────────────────────────────────────────
// One role per lane of the SA's swimlane. "sys" is the system lane and "auto" marks connector boxes
// the engine passes through by itself; neither can be chosen in the role switcher.
export const ROLE_KEYS = ["div", "hr", "head", "owner", "board", "cand", "ocsc"] as const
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
export const StartCaseInput = z.object({ positionNo: z.string().min(1).max(12) })
export type StartCaseInput = z.infer<typeof StartCaseInput>

export const CompleteStepInput = z.object({ choice: z.number().int().min(0).max(9).nullable().optional() })
export type CompleteStepInput = z.infer<typeof CompleteStepInput>

export const AutoRunInput = z.object({ until: z.enum(["one", "appoint", "end"]) })
export type AutoRunInput = z.infer<typeof AutoRunInput>

// ── org ─────────────────────────────────────────────────────────────────────────────────────────
export interface PositionDto {
  no: string
  title: string
  level: string
  /** Title as written on an order: the level is joined on for operational grades. */
  fullTitle: string
  unitId: string
  unitName: string
  occupant: PersonRef | null
  caseNo: string | null
}
/** The little another module needs to show a person: who, in what standing, with which picture. */
export interface PersonRef {
  id: string
  name: string
  status: string
  avatarUrl: string | null
}
export interface UnitDto {
  id: string
  parentId: string | null
  name: string
  headTitle: string
  headName: string | null
  headAvatarUrl: string | null
  /** Positions of this unit only. */
  positions: PositionDto[]
  /** Counts over this unit and every unit below it. */
  total: number
  filled: number
  vacant: number
}
export interface OrgChartDto {
  asOf: string
  units: UnitDto[]
  totals: { total: number; filled: number; vacant: number; recruiting: number }
  /** Every figure comes from invented demo data. */
  mock: true
}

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
  startedAt: string
  education: string
  skills: string[]
  otherDept: string | null
  status: string
  viaCaseNo: string | null
  /** [mock] AI-generated portrait; no picture is of a real person. */
  avatarUrl: string | null
}
export interface PersonDetailDto extends PersonDto {
  ledger: LedgerEntryDto[]
  /** Share of the profile fields that hold a value, 0–100. */
  completeness: number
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
  label: string
  blocked: string | null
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
}
export interface CandidateDto {
  no: number
  name: string
  status: string
  score: number | null
  rank: number | null
}
export interface EligibleListDto {
  agency: string
  title: string
  remain: number
  expires: string
}
export interface CaseLogDto {
  box: string
  text: string
  by: LaneKey
  byName: string
  at: string
  choice: string | null
}
export interface StageDto {
  name: string
  note: string
  state: "done" | "now" | "todo"
}
export interface CaseSummaryDto {
  no: string
  position: PositionDto
  status: "open" | "closed"
  openedAt: string
  tokens: string[]
  stageName: string
  waitingFor: string[]
  outcome: { box: string; text: string } | null
}
export interface CaseDetailDto extends CaseSummaryDto {
  stages: StageDto[]
  active: StepViewDto[]
  lists: EligibleListDto[]
  listIdx: number | null
  listsSearched: boolean
  candidates: CandidateDto[]
  currentRank: number | null
  appointee: PersonRef | null
  log: CaseLogDto[]
}
export interface TaskDto {
  caseNo: string
  positionTitle: string
  step: { id: string; text: string; lane: LaneKey; laneName: string }
  mine: boolean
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

// ── concept pages (not in the SA flow; every number is demo data) ──────────────────────────────
export interface DashboardDto {
  people: number
  vacant: number
  openCases: number
  retiringWithinBe: number
  retiring: { id: string; name: string; title: string; yearBe: number }[]
  byUnit: { unitName: string; filled: number; vacant: number }[]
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
}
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
  /** People who score 65 or more. */
  fits: number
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
  hits: TalentHitDto[]
  /** Every skill held in the scope, with how many people hold it, most common first: the filter chips. */
  skillCounts: { name: string; count: number }[]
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
