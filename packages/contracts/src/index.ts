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
  totals: { vacant: number; units: number; recruiting: number; channelsInUse: number; idle: number; appointed: number }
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
  /** People who score 65 or more. */
  fits: number
  /** Staff of other departments whose match is at least "fair" (50 or more): what the transfer screen counts. */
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
