import { OTHER_DEPTS, type PositionDto, type WorkFieldDto, holdLabel } from "@mofhr/contracts"
import { type LogEntry, WorkError } from "../engine"

/**
 * การโอนย้าย (M10A) on the posts of the office's own chart: which posts a person may move to, which are open to somebody
 * from another agency, and what each form asks about them. The boxes say the system reads them from the chart (T04 "ดึง
 * ตำแหน่งว่าง ผัง Org Chart", T09 "ดึงผัง Org Chart เลขที่ตำแหน่ง และอัตราว่างในกรม"); until 24 Dec 2026 the forms asked
 * for them to be typed, so nothing could follow from them. Pure: `move.spec.ts` holds the rules, `../effects.ts` what the
 * end of a move changes.
 */

/** The names a move's values are kept under: the screens' own where they have one (`docs/flow-specs/trn.json`). */
export const K = {
  wish: "ประเภทความประสงค์ (ย้ายภายในกรม / ส่งโอน / รับโอน)",
  goal: "ตำแหน่งเป้าหมาย",
  place: "สังกัด",
  why: "เหตุผลความจำเป็น",
  away: "ตำแหน่งที่ขอโอนไป",
  source: "ที่มา (หนังสือขอตัวจากส่วนราชการอื่น / เสนอชื่อโดยฝ่ายบริหาร / ผู้ขอโอนจากส่วนราชการอื่น)",
  letter: "เลขรับหนังสือ",
  dept: "ส่วนราชการอื่น",
  who: "ผู้ขอรับโอนและส่วนราชการต้นทาง",
  seat: "เลขที่ตำแหน่งว่าง และสถานะตำแหน่ง (ระบบดึง)",
  seatUnit: "สังกัด สำนัก และกอง (ระบบดึง)",
  seatLine: "สายงาน ระดับตำแหน่ง และกรอบเงินเดือน (ระบบดึง)",
  to: "หน่วยงานปลายทาง",
  swap: "เลขที่ตำแหน่งที่เปิดว่าง หรือตำแหน่งสำหรับย้ายสับเปลี่ยน",
  tree: "ผังโครงสร้างองค์กรภายในกรม (ระบบดึง)",
  held: "สถานะการครองตำแหน่ง (ระบบดึง)",
  fromTo: "เลขที่ตำแหน่งเดิม → ใหม่",
  fromToMove: "ตำแหน่งและหน่วยงานเดิม → ใหม่",
  late: "ตำแหน่งที่จะไปดำรง",
} as const
export const WITHIN = "ย้ายภายในกรม"
export const AWAY = "โอนไปส่วนราชการอื่น"
const LETTER = "หนังสือขอตัวจากส่วนราชการอื่น"
export const NOMINATED = "เสนอชื่อโดยฝ่ายบริหาร"
const APPLICANT = "ผู้ขอโอนจากส่วนราชการอื่น"

/** Which of the three lines a piece of work is on, from its kind and what สบค. chose at T02 and T03. */
export type Line = "in" | "out" | "move"
export function lineOf(kind: string, log: Pick<LogEntry, "box" | "choice">[]): Line {
  const took = (b: string) => log.findLast((e) => e.box === b)?.choice
  if (kind === "incoming" || took("T03") === "รับโอนเข้ากรม") return "in"
  return took("T02") === "การโอน (ภายนอกกรม)" ? "out" : "move"
}

/** [mock] The agencies a transfer is to or from: the ministry's own departments, and one outside it. */
export const AGENCIES = [...new Set([...Object.values(OTHER_DEPTS).map((d) => d.name), "กรมศุลกากร", "กรมธนารักษ์", "กรมส่งเสริมการปกครองท้องถิ่น"])]
/**
 * [mock] The person a transfer in is about, who has no record here until it ends: the name its form opens with, and what
 * the other agency's record would say of them.
 */
export const STRANGER = { name: "นายธีรวัฒน์ ใจกว้าง", unit: "กองการเงินและบัญชี", postNo: "412", bornBe: 2536, startedAt: "2019-10-01", education: "ปริญญาตรี สาขาการบัญชี", skills: ["งบประมาณ", "บัญชีภาครัฐ", "จัดซื้อจัดจ้าง"] }

// ── a post, as a move names it ──────────────────────────────────────────────────────────────────────────────────
/** A post as a list says it, and as it is kept: number, name with its level, unit, then who holds it when it is a swap. */
export const postText = (p: Pick<PositionDto, "no" | "fullTitle" | "unitName">, holder?: string): string => [`เลขที่ ${p.no}`, p.fullTitle, p.unitName, ...(holder ? [holder] : [])].join(" · ")
/** What such a text names; null for anything else, as work begun before posts were picked from the chart has it. */
export function readPost(text: string | undefined): { no: string; title: string; unit: string; holder: string | null } | null {
  const [first = "", title, unit, holder] = (text ?? "").split(" · ")
  const no = /^เลขที่ (\S+)$/.exec(first)?.[1]
  return no && title && unit ? { no, title, unit, holder: holder ?? null } : null
}
/** The post a move or a taking-in goes to, as สบค. chose it; null while nobody has. */
export const chosen = (values: Record<string, string>) => readPost(values[K.late]) ?? readPost(values[K.swap]) ?? readPost(values[K.seat])

/** Grades filled as one range: a post of either level may be taken, and its level goes with whoever holds it. */
const RANGES = [["ปฏิบัติงาน", "ชำนาญงาน"], ["ปฏิบัติการ", "ชำนาญการ"]]
const fitsLevel = (post: string, own: string) => post === own || RANGES.some((r) => r.includes(post) && r.includes(own))
/** A post's full title as whoever takes it holds it: with their own level, where the post is of the same range. */
export function titleAt(fullTitle: string, level: string): string {
  const its = RANGES.find((r) => r.includes(level))?.find((l) => fullTitle.endsWith(l))
  return its ? `${fullTitle.slice(0, -its.length)}${level}` : fullTitle
}

export interface Target {
  no: string
  title: string
  unit: string
  /** How the lists of the forms word it (`postText`). */
  text: string
  group: string
}
export const OPEN = "ตำแหน่งว่าง"
export const SWAP = "ย้ายสับเปลี่ยนกับผู้ครองตำแหน่ง"
const OTHER_LINE = "ตำแหน่งว่างสายงานอื่น"
const target = (p: PositionDto, group: string, holder?: string): Target => ({ no: p.no, title: p.fullTitle, unit: p.unitName, text: postText(p, holder), group })

/**
 * Where a person could move within the office, as T09 reads the chart: the vacant posts of their line of work in other
 * units, then the posts of their line and level held there, for a swap. Nothing that is being recruited, changed or kept
 * for another move. With none of either, the vacant posts of other lines at their level, which ask for its qualification.
 */
export function targets(me: PositionDto | undefined, posts: PositionDto[]): Target[] {
  if (!me) return []
  const elsewhere = posts.filter((p) => p.unitId !== me.unitId && !p.heldFor)
  const open = elsewhere.filter((p) => p.vacancy === "ready" && fitsLevel(p.level, me.level))
  const line = [
    ...open.filter((p) => p.title === me.title).map((p) => target(p, OPEN)),
    ...elsewhere.filter((p) => p.occupant?.status === "รับราชการ" && p.title === me.title && p.level === me.level && !p.changeNo).map((p) => target(p, SWAP, p.occupant!.name)),
  ]
  return line.length ? line : open.map((p) => target(p, OTHER_LINE))
}
/** The vacant posts a person of another agency may be taken into (T04). */
export const openPosts = (posts: PositionDto[]): Target[] => posts.filter((p) => p.vacancy === "ready").map((p) => target(p, ""))

// ── the forms ───────────────────────────────────────────────────────────────────────────────────────────────────
export interface MoveForm {
  kind: string
  box: string
  line: Line
  /** The post the person holds now; none for somebody of another agency. */
  me?: PositionDto
  posts: PositionDto[]
  values: Record<string, string>
}

const field = (key: string, label: string, kind: WorkFieldDto["kind"], rest: Partial<WorkFieldDto> = {}): WorkFieldDto => ({ key, label, hint: "", kind, options: [], value: "", ...rest })
/** A post picked from a list that opens on none, so that nobody is moved by leaving the first line as it was. */
function choose(key: string, label: string, list: Target[], value: string | undefined, rest: Partial<WorkFieldDto> = {}): WorkFieldDto {
  const options = list.map((t) => t.text)
  const groups = list.map((t) => t.group)
  // the same post, though its text may have changed since (a swap's holder)
  const no = readPost(value)?.no
  return field(key, label, "select", { options, ...(groups.some(Boolean) ? { groups } : {}), empty: "เลือกตำแหน่ง", required: true, value: list.find((t) => t.no === no)?.text ?? "", ...rest })
}
const agency = (value: string | undefined, label: string, rest: Partial<WorkFieldDto> = {}): WorkFieldDto => {
  const list = value && !AGENCIES.includes(value) ? [value, ...AGENCIES] : AGENCIES
  return field(K.dept, label, "select", { options: list, value: value || list[0]!, ...rest })
}

/** From which post to which, as the draft of the order says it; the side outside the office is its agency. */
export function fromTo(c: Pick<MoveForm, "line" | "me" | "values">): string {
  const dept = c.values[K.dept] || c.values[K.to] || AGENCIES[0]!
  const to = chosen(c.values)
  const now = c.me ? postText(c.me) : "ตำแหน่งเดิม"
  const next = to ? `เลขที่ ${to.no} · ${titleAt(to.title, c.me?.level ?? "")} · ${to.unit}` : "ตำแหน่งใหม่"
  return c.line === "in" ? `${dept} → ${next}` : `${now} → ${c.line === "out" ? dept : next}`
}

/** What a step of a move asks, from what its screen lists (`asks`): the posts come from the chart, not from the keyboard. */
export function moveFields(asks: WorkFieldDto[], c: MoveForm): WorkFieldDto[] {
  const v = c.values
  const put = (key: string, f: WorkFieldDto | WorkFieldDto[] | null) => (list: WorkFieldDto[]) => list.flatMap((a) => (a.key === key ? (f ?? []) : a))
  const change = (...edits: ((list: WorkFieldDto[]) => WorkFieldDto[])[]) => edits.reduce((list, f) => f(list), asks)
  const own = targets(c.me, c.posts)
  const list = c.line === "in" ? openPosts(c.posts) : own
  // work that passed T04 or T09 before posts were picked from the chart still has to say which one it goes to
  const late = c.line !== "out" && !chosen(v) && list.length ? [choose(K.late, "ตำแหน่งที่จะไปดำรง", list, undefined)] : []
  switch (c.box) {
    case "T01A": {
      const within = [{ key: K.wish, in: [WITHIN] }]
      const away = [{ key: K.wish, in: [AWAY] }]
      return change(
        put(K.wish, field(K.wish, "ต้องการย้ายหรือโอน", "select", { options: [WITHIN, AWAY], value: v[K.wish] ?? WITHIN })),
        put(K.goal, [
          own.length ? choose(K.goal, "ตำแหน่งที่ต้องการย้ายไป", own, v[K.goal], { when: within }) : field(K.goal, "ตำแหน่งที่ต้องการย้ายไป", "text", { when: within, value: v[K.goal] ?? "" }),
          agency(v[K.dept], "ส่วนราชการที่ต้องการโอนไป", { when: away }),
          field(K.away, "ตำแหน่งที่ต้องการโอนไป", "text", { when: away, value: v[K.away] ?? c.me?.fullTitle ?? "" }),
        ]),
        // the unit is part of the post picked
        put(K.place, null),
      )
    }
    case "T01B": {
      const from = c.kind === "incoming" ? [APPLICANT, NOMINATED] : [LETTER, NOMINATED]
      const letter = c.kind === "incoming" ? undefined : [{ key: K.source, in: [LETTER] }]
      return change(
        put(K.source, field(K.source, "ที่มา", "select", { options: from, value: v[K.source] ?? from[0]! })),
        put(K.letter, field(K.letter, K.letter, "text", { when: letter, value: v[K.letter] ?? "" })),
        put(K.dept, agency(v[K.dept], c.kind === "incoming" ? "ส่วนราชการต้นทาง" : "ส่วนราชการที่ขอตัว", { when: letter })),
      )
    }
    case "T04":
      return change(
        put(K.who, field(K.who, "ชื่อผู้ขอรับโอน", "text", { hint: "คำนำหน้า ชื่อ และนามสกุล", required: true, value: v[K.who] ?? STRANGER.name })),
        put(K.seat, list.length ? choose(K.seat, "ตำแหน่งว่างที่จะรับโอน", list, v[K.seat]) : field(K.seat, "ตำแหน่งว่างที่จะรับโอน", "auto", { value: "ยังไม่มีตำแหน่งว่างที่พร้อมรับโอน" })),
        // both are said by the post picked
        put(K.seatUnit, null),
        put(K.seatLine, null),
      )
    case "T07":
      return change(put(K.to, { ...agency(v[K.to] || v[K.dept], "หน่วยงานปลายทาง"), key: K.to }))
    case "T09": {
      const open = own.filter((t) => t.group !== SWAP).length
      return change(
        put(K.tree, field(K.tree, "ตำแหน่งในผังที่ย้ายไปได้", "auto", { value: own.length ? `ว่าง ${open} ตำแหน่ง · ย้ายสับเปลี่ยนได้ ${own.length - open} ตำแหน่ง` : "ไม่มีตำแหน่งที่ย้ายไปได้ในขณะนี้" })),
        put(K.swap, own.length ? choose(K.swap, "ตำแหน่งที่จะย้ายไป", own, v[K.swap] ?? v[K.goal]) : null),
        put(K.held, null),
      )
    }
    case "T06":
      return [...late, ...change(put(K.fromTo, field(K.fromTo, "ตำแหน่งเดิม → ใหม่", "auto", { value: fromTo(c) })))]
    case "T11":
      return [...late, ...change(put(K.fromToMove, field(K.fromToMove, "ตำแหน่งเดิม → ใหม่", "auto", { value: fromTo(c) })))]
    case "T13":
      return [...late, ...asks]
  }
  return asks
}

/** What a step is sent with, kept to what its form asked: a post must be one of those offered. */
export function moveInput(sent: Record<string, string>, asks: WorkFieldDto[], c: MoveForm): Record<string, string> {
  const fields = moveFields(asks, c)
  const answers = (key: string) => (sent[key] ?? "").trim() || (fields.find((f) => f.key === key)?.value ?? "")
  const asked = fields.filter((f) => f.kind !== "auto" && (f.when ?? []).every((w) => !w.in || w.in.includes(answers(w.key))))
  for (const f of asked) {
    if (f.empty && !f.options.includes(sent[f.key] ?? "")) throw new WorkError("post_required", `เลือก${f.label}จากรายการ`)
    if (f.key === K.who && !answers(f.key)) throw new WorkError("name_required", "ระบุชื่อผู้ขอรับโอน")
  }
  const known = new Set(asked.map((f) => f.key))
  return Object.fromEntries(Object.entries(sent).filter(([key]) => known.has(key)))
}

/**
 * Why the move cannot be approved as it stands, or null: the post chosen has been taken, opened to recruitment or kept
 * for another move since. The flow has no way back from T12, so what is left is to refuse it and begin again.
 */
export function approveProblem(c: Pick<MoveForm, "line" | "posts" | "values">, no: string): string | null {
  const to = c.line === "out" ? null : chosen(c.values)
  if (!to) return null
  const p = c.posts.find((x) => x.no === to.no)
  const why = !p
    ? "ไม่มีในผังแล้ว"
    : p.heldFor && p.heldFor !== no
      ? `กันไว้ให้เรื่อง ${p.heldFor} แล้ว`
      : p.caseNo
        ? `เปิดสรรหาไปแล้ว (${holdLabel(p.caseNo)})`
        : p.changeNo
          ? `อยู่ระหว่างขอเปลี่ยนตำแหน่ง (คำขอ ${p.changeNo})`
          : p.blockNote && !p.heldFor
            ? "ปิดไว้ ยังรับคนไม่ได้"
            : p.occupant && p.occupant.name !== to.holder
              ? "มีผู้ครองคนใหม่แล้ว"
              : null
  return why ? `อนุมัติไม่ได้ ตำแหน่งเลขที่ ${to.no} ${why} กด "ไม่อนุมัติ" แล้วให้ สบค. เริ่มเรื่องใหม่กับตำแหน่งอื่น` : null
}

/** [mock] What the seeded pieces of work recorded on their way, so that each names real posts of the chart. */
export function moveSample(kind: string, box: string, me: PositionDto | undefined, posts: PositionDto[]): Record<string, string> {
  const first = targets(me, posts)[0]?.text
  switch (`${kind}/${box}`) {
    case "request/T01A":
      return { [K.wish]: WITHIN, ...(first ? { [K.goal]: first } : {}), [K.why]: "ต้องการพัฒนาประสบการณ์ในงานที่ตรงกับคุณวุฒิ และดูแลบิดามารดาซึ่งพักอาศัยใกล้หน่วยงานดังกล่าว" }
    case "named/T01B":
      return { [K.source]: LETTER, [K.letter]: "กค 0402/1201", [K.dept]: "กรมบัญชีกลาง" }
    case "named/T07":
      return { [K.to]: "กรมบัญชีกลาง" }
    case "incoming/T01B":
      return { [K.source]: APPLICANT, [K.dept]: "กรมบัญชีกลาง" }
    case "incoming/T04": {
      // an accountant's post when one is open, since the person comes from an accounts division
      const list = openPosts(posts)
      const seat = list.find((t) => t.text.includes("บัญชี")) ?? list[0]
      return { [K.who]: STRANGER.name, ...(seat ? { [K.seat]: seat.text } : {}) }
    }
  }
  return {}
}
