import { PERF_COMP_KINDS, PERF_POST_LEVELS, type PerfCriteriaDto, type RoleKey } from "@mofhr/contracts"
import { addDays, daysBetween } from "../../../shared/dates"
import { type Competency, type FormState, type Kpi, type RoundState, SITTINGS, type Step, actForm, inputOf, newForm, openEnd, roundDates } from "./perf.machine"

/**
 * [mock] The starting libraries of a round and the demo's two rounds. The SA asks สป.กค. for the real lists (KPI Q1, Q2;
 * Competency Q1, Q2): until they come, a new round starts from these, or from the round before it, and ส่วนบริหารงานบุคคล
 * changes them on the round's pages.
 */

/**
 * [mock] The master indicators of the office (ตัวชี้วัดมาสเตอร์, the lead's meeting of 21 Dec 2026), passed down to every
 * unit of a round, each worked in its own part of the round: the bars of the round's timeline. Days from the round's start.
 */
const KPI_TEMPLATES: (Omit<Kpi, "from" | "to"> & { start: number; end: number | null })[] = [
  { id: "k1", group: "ตัวชี้วัดระดับ สป.กค. (ถ่ายทอด)", name: "ร้อยละของการเบิกจ่ายงบประมาณตามแผน", target: "ร้อยละ 95", criteria: "1 = ต่ำกว่าร้อยละ 80 · 2 = 80–84 · 3 = 85–89 · 4 = 90–94 · 5 = ร้อยละ 95 ขึ้นไป", weight: 20, unit: null, start: 0, end: null },
  { id: "k2", group: "ตัวชี้วัดระดับ สป.กค. (ถ่ายทอด)", name: "ระดับความสำเร็จของการขับเคลื่อนองค์กรดิจิทัล", target: "ระดับ 5", criteria: "1–5 ตามขั้นความสำเร็จที่ประกาศ", weight: 20, unit: null, start: 31, end: -16 },
  { id: "k3", group: "ตัวชี้วัดตามงานที่รับผิดชอบ", name: "ร้อยละของงานที่แล้วเสร็จตามแผนปฏิบัติราชการของหน่วยงาน", target: "ร้อยละ 90", criteria: "1 = ต่ำกว่าร้อยละ 70 · 2 = 70–79 · 3 = 80–89 · 4 = 90–94 · 5 = ร้อยละ 95 ขึ้นไป", weight: 30, unit: null, start: 0, end: 122 },
  { id: "k4", group: "ตัวชี้วัดตามงานที่รับผิดชอบ", name: "ร้อยละของบุคลากรที่ได้รับการพัฒนาตามแผนพัฒนารายบุคคล", target: "ร้อยละ 80", criteria: "1 = ต่ำกว่าร้อยละ 50 · 2 = 50–64 · 3 = 65–79 · 4 = 80–89 · 5 = ร้อยละ 90 ขึ้นไป", weight: 15, unit: null, start: 61, end: null },
  { id: "k5", group: "ตัวชี้วัดตามงานที่รับผิดชอบ", name: "ร้อยละความพึงพอใจของผู้รับบริการ", target: "ร้อยละ 85", criteria: "1 = ต่ำกว่าร้อยละ 65 · 2 = 65–74 · 3 = 75–79 · 4 = 80–84 · 5 = ร้อยละ 85 ขึ้นไป", weight: 15, unit: null, start: 106, end: null },
]

/** The master indicators of a round that has no round before it. */
export function defaultKpis(from: string, to: string): Kpi[] {
  return KPI_TEMPLATES.map(({ start, end, ...k }) => ({ ...k, from: addDays(from, start), to: end === null ? to : end < 0 ? addDays(to, end) : addDays(from, end) }))
}

/**
 * A library carried into the next round: each period moves with the round, and stays inside it. The two halves of a year
 * are not of one length, so an indicator worked to the end of its round is worked to the end of this one too.
 */
function carried(kpis: Kpi[], base: RoundState, from: string, to: string): Kpi[] {
  const by = daysBetween(base.from, from)
  const inside = (d: string) => (d < from ? from : d > to ? to : d)
  return kpis.map((k) => ({ ...k, from: inside(addDays(k.from ?? base.from, by)), to: !k.to || k.to === base.to ? to : inside(addDays(k.to, by)) }))
}

/**
 * The five core competencies of the OCSC's standard, and one of the office's own as a sample. The SA marks the core
 * list as from general knowledge, to be checked against the OCSC's letter (Competency Q1); the behaviours are ours.
 */
export const DEFAULT_COMPETENCIES: Competency[] = [
  { id: "c1", kind: PERF_COMP_KINDS[0], name: "การมุ่งผลสัมฤทธิ์", behavior: "ตั้งใจทำงานให้ได้ตามเป้าหมาย ปรับปรุงงานให้ดีขึ้น และใช้ทรัพยากรอย่างคุ้มค่า" },
  { id: "c2", kind: PERF_COMP_KINDS[0], name: "บริการที่ดี", behavior: "ให้บริการด้วยความเต็มใจ ถูกต้อง รวดเร็ว และเข้าใจความต้องการของผู้รับบริการ" },
  { id: "c3", kind: PERF_COMP_KINDS[0], name: "การสั่งสมความเชี่ยวชาญในงานอาชีพ", behavior: "ศึกษาหาความรู้ พัฒนาตนเอง และนำความรู้มาใช้ในงาน" },
  { id: "c4", kind: PERF_COMP_KINDS[0], name: "การยึดมั่นในความถูกต้องชอบธรรม และจริยธรรม", behavior: "ซื่อสัตย์ รักษาวินัย และปฏิบัติตามหลักจริยธรรมของข้าราชการ" },
  { id: "c5", kind: PERF_COMP_KINDS[0], name: "การทำงานเป็นทีม", behavior: "ร่วมมือ ช่วยเหลือ และสนับสนุนเพื่อนร่วมงานให้งานของหน่วยงานสำเร็จ" },
  { id: "c6", kind: PERF_COMP_KINDS[1], name: "การคิดวิเคราะห์", behavior: "แยกแยะปัญหา หาสาเหตุ และเสนอทางแก้ที่ใช้ได้จริง" },
]

/** [mock] The meaning of each level of the competency scale (CMP-01). */
export const DEFAULT_SCALE = [
  "ทำได้เมื่อได้รับคำแนะนำ",
  "ทำได้ด้วยตนเองในงานทั่วไป",
  "ทำได้ดีและเป็นแบบอย่างในหน่วยงาน",
  "ทำได้ดีมากและสอนผู้อื่นได้",
  "เป็นผู้นำและวางมาตรฐานในเรื่องนั้น",
]

/** [mock] The level each level of post is expected to show, by the usual ladder of the OCSC's standard (Competency Q1). */
export const DEFAULT_EXPECTED: Record<string, number> = Object.fromEntries(
  PERF_POST_LEVELS.map((l) => [
    l,
    { ปฏิบัติงาน: 1, ชำนาญงาน: 2, อาวุโส: 3, ทักษะพิเศษ: 4, ปฏิบัติการ: 1, ชำนาญการ: 2, ชำนาญการพิเศษ: 3, เชี่ยวชาญ: 4, ทรงคุณวุฒิ: 5, "อำนวยการ ระดับต้น": 3, "อำนวยการ ระดับสูง": 4, "บริหาร ระดับต้น": 4, "บริหาร ระดับสูง": 5 }[l] ?? 1,
  ]),
)

/** [mock] The criteria a new round starts from: 70:30, and the levels the SA's mock-up uses as its example (KPI Q1). */
export function defaultCriteria(from: string, to: string): PerfCriteriaDto {
  return {
    kpiShare: 70,
    levels: [
      { name: "ดีเด่น", min: 90 },
      { name: "ดีมาก", min: 80 },
      { name: "ดี", min: 70 },
      { name: "พอใช้", min: 60 },
      { name: "ต้องปรับปรุง", min: 0 },
    ],
    agreeFrom: from,
    agreeTo: addDays(from, 30),
    evalFrom: addDays(to, -30),
    evalTo: addDays(to, 15),
  }
}

export function newRound(fiscalYear: number, round: 1 | 2, criteria: PerfCriteriaDto, base: RoundState | null, by: string, at: string): RoundState {
  const { from, to } = roundDates(fiscalYear, round)
  return {
    v: 1,
    fiscalYear,
    round,
    from,
    to,
    criteria,
    // a round starts from the libraries of the one before it, still to be saved; the first from the samples above
    kpis: base ? carried(base.kpis, base, from, to) : defaultKpis(from, to),
    units: [...(base?.units ?? [])],
    scale: [...(base?.scale ?? DEFAULT_SCALE)],
    competencies: structuredClone(base?.competencies ?? DEFAULT_COMPETENCIES),
    expected: { ...(base?.expected ?? DEFAULT_EXPECTED) },
    done: { criteria: at },
    closingOpen: false,
    log: [{ box: "KPI-01", by: "hr", byName: by, at, note: "" }],
  }
}

export const roundNo = (fiscalYear: number, round: number) => `PR${fiscalYear}-${round}`
export const formNo = (round: string, personId: string) => `${round}-${personId}`

/** A person the demo's forms are made for. */
export interface SeedPerson { id: string; unit: string; postLevel: string }

/** [mock] The units of the demo's rounds: the clerk p05's own and seven more, the "7 8 9 หน่วยงาน" of the lead's meeting. */
export const SEED_UNITS = ["sbk4a", "kpr", "kkm", "kts", "ksn", "sbc1", "sbc3", "sbk2a"]

/** [mock] A number in [0, 1) that is a pure function of its key, so the seed comes out the same every time. */
function chance(key: string): number {
  let h = 2166136261
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return (h % 10007) / 10007
}
/** [mock] How well a unit is doing this round, 0.75–1.15: units differ, so the board has something to show. */
const paceOf = (unit: string, round: string) => 0.75 + chance(`${unit}:${round}`) * 0.4
/** Share of a period gone on a day, 0–1. */
const elapsed = (k: Kpi, day: string) => Math.max(0, Math.min(1, daysBetween(k.from, day) / Math.max(1, daysBetween(k.from, k.to))))

/**
 * [mock] The demo's two rounds, for the people of the eight units: round 2/2569 has every form through and waits for the
 * committee (KPI-17); round 1/2570, the round running now, has its forms spread over the start and the middle of the round.
 * The forms of p05's unit (ฝ่ายสารบรรณ, `unit`) are scripted: one waits on each role, and the role "ข้าราชการ" is p05.
 * Every form is walked by the machine itself.
 */
export function seedRounds(people: SeedPerson[], unit: string, names: Record<RoleKey, string>, self: string): { no: string; round: RoundState; forms: { no: string; personId: string; form: FormState }[] }[] {
  const out: ReturnType<typeof seedRounds> = []
  const mine = people.filter((p) => p.unit === unit).sort((a, b) => (a.id === self ? -1 : b.id === self ? 1 : a.id.localeCompare(b.id)))
  const others = people.filter((p) => p.unit !== unit)
  const units = [unit, ...new Set(others.map((p) => p.unit))]

  // round 2/2569: through; the scripted unit has four results and one person who did not sign
  {
    const fy = 2569
    const { from, to } = roundDates(fy, 2)
    const r = newRound(fy, 2, defaultCriteria(from, to), null, names.hr, addDays(from, -20))
    r.units = units
    setupDone(r, names.hr, addDays(from, -10))
    r.closingOpen = true
    r.log.push({ box: "KPI-09", by: "sys", byName: "ระบบ", at: addDays(to, -30), note: "" })
    const no = roundNo(fy, 2)
    const scripted = [
      { kpi: [4, 4, 5, 4, 4], cmp: [3, 2, 3, 3, 3, 2] },
      { kpi: [5, 5, 5, 5, 4], cmp: [3, 3, 3, 3, 3, 3] },
      { kpi: [3, 4, 4, 3, 4], cmp: [2, 2, 2, 2, 2, 2] },
      { kpi: [3, 3, 3, 3, 2], cmp: [1, 2, 1, 2, 2, 1] },
    ]
    const forms = [...mine, ...others].map((p, i) => {
      const own = i < mine.length
      let f = newForm(no, r, { unit: p.unit, postLevel: p.postLevel }, addDays(from, -5))
      const at = (d: number) => addDays(from, d)
      const pace = paceOf(p.unit, no)
      const ids = r.kpis.map((k) => k.id)
      // a score per indicator: the scripted ones, or how the unit and the person did
      const sc = own
        ? scripted[i % scripted.length]!
        : {
            kpi: ids.map((k) => {
              const v = pace * 0.6 + chance(`${p.id}:${no}:${k}`) * 0.5
              return v > 1 ? 5 : v > 0.85 ? 4 : v > 0.68 ? 3 : v > 0.55 ? 2 : 1
            }),
            cmp: f.comps.map((c, j) => (chance(`${p.id}:${no}:c${j}`) < 0.2 && c.expected > 1 ? c.expected - 1 : c.expected)),
          }
      const pctOf = (score: number, j: number) => ({ 5: 108, 4: 102, 3: 100, 2: 86, 1: 72 })[score]! + Math.round(chance(`${p.id}:pct:${j}`) * 4)
      f = walk(f, r, names, [
        ["assign", at(5), { kpiIds: ids, note: "ใช้ตัวชี้วัดของหน่วยงานตามที่ถ่ายทอดมา" }],
        ["agree", at(10), { rows: rowsOf(f, r), choice: "ถูกต้อง" }],
        ["approve", at(12), { choice: "เห็นชอบ" }],
        ["progress", at(90), { rows: r.kpis.map((k) => ({ ...blankRow, progress: "ดำเนินการได้ตามแผน", pct: Math.round(elapsed(k, at(90)) * 100 * pace) })) }],
        ["follow", at(95), { choice: "ไม่เปลี่ยน", note: "ทำงานได้ตามแผน" }],
      ])
      f = openEnd(f, true, addDays(to, -30))
      const unsigned = own && i === 3
      f = walk(f, r, names, [
        ["report", addDays(to, -20), { rows: sc.kpi.map((s, j) => ({ ...blankRow, result: "ตามรายงานผลที่แนบ", evidence: "รายงานผลรอบ 2-2569.pdf", pct: pctOf(s, j) })), comps: f.comps.map((c) => ({ ...blankComp, self: Math.min(c.expected + 1, 5) })) }],
        ["evaluate", addDays(to, -10), { rows: sc.kpi.map((s) => ({ ...blankRow, score: s })), comps: f.comps.map((c, j) => ({ ...blankComp, level: sc.cmp[j] ?? c.expected, note: (sc.cmp[j] ?? c.expected) < c.expected ? "ยังต้องได้รับคำแนะนำในบางเรื่อง" : "" })), idp: "อบรมการเขียนหนังสือราชการ และฝึกใช้ระบบสารบรรณอิเล็กทรอนิกส์" }],
        ["notify", addDays(to, 5), { note: "แจ้งผลพร้อมเหตุผลเป็นรายบุคคลแล้ว" }],
        unsigned ? ["ack", addDays(to, 7), { choice: "ไม่ลงชื่อ", comment: "ไม่เห็นด้วยกับคะแนนตัวชี้วัดที่ 5" }] : ["ack", addDays(to, 7), { choice: "ลงชื่อรับทราบ" }],
        ...(unsigned ? [["witness", addDays(to, 8), { witness: "นายประเสริฐ ทองดี นักจัดการงานทั่วไปชำนาญการ" }] as WalkStep] : []),
        ["confirm", addDays(to, 20), { note: "" }],
      ])
      return { no: formNo(no, p.id), personId: p.id, form: f }
    })
    out.push({ no, round: r, forms })
  }

  // round 1/2570: running. The scripted unit: one form waiting on the evaluator, one on the person, one on both the
  // evaluator and สบค., one in the middle of the round. The other units: spread from the agreement to the wait for the end.
  {
    const fy = 2570
    const { from, to } = roundDates(fy, 1)
    const r = newRound(fy, 1, defaultCriteria(from, to), null, names.hr, addDays(from, -20))
    r.units = units
    setupDone(r, names.hr, addDays(from, -10))
    const no = roundNo(fy, 1)
    const at = (d: number) => addDays(from, d)
    const reportDay = at(70)
    const progressOf = (p: SeedPerson, f: FormState) =>
      f.rows.map((x, j) => {
        const k = r.kpis.find((y) => y.id === x.kpiId)
        const gone = k ? elapsed(k, reportDay) : 0
        // an indicator whose period has not begun is not reported yet
        return { ...blankRow, progress: gone ? "ดำเนินการตามแผน รายละเอียดตามรายงานที่แนบ" : "", pct: gone ? Math.round(gone * 100 * paceOf(p.unit, no) * (0.8 + chance(`${p.id}:${no}:${j}`) * 0.5)) : null }
      })
    const own = mine.map((p, i) => {
      let f = newForm(no, r, { unit: p.unit, postLevel: p.postLevel }, at(-5))
      const assign: WalkStep = ["assign", at(8), { kpiIds: ["k1", "k3", "k4", "k5"], note: "งานสารบรรณของฝ่าย: ลงรับ ส่งต่อ และจัดเก็บหนังสือ" }]
      const plan: WalkStep[] =
        i === 0
          ? [assign] // the persona: makes the agreement and checks the competencies
          : i === 1
            ? [] // the evaluator: assigns the work
            : i === 2
              ? [assign, ["agree", at(15), { rows: rowsOf({ rows: [] }, r, ["k1", "k3", "k4", "k5"]), choice: "ไม่ถูกต้อง", comment: "ระดับที่คาดหวังสูงกว่าระดับตำแหน่งของข้าพเจ้า" }]]
              : [assign, ["agree", at(15), { rows: rowsOf({ rows: [] }, r, ["k1", "k3", "k4", "k5"]), choice: "ถูกต้อง" }], ["approve", at(18), { choice: "เห็นชอบ" }]]
      f = walk(f, r, names, plan)
      if (i >= 3) f = walk(f, r, names, [["progress", reportDay, { rows: progressOf(p, f) }]])
      return { no: formNo(no, p.id), personId: p.id, form: f }
    })
    const rest = others.map((p) => {
      let f = newForm(no, r, { unit: p.unit, postLevel: p.postLevel }, at(-5))
      const ids = r.kpis.map((k) => k.id)
      const where = chance(`${p.id}:${no}:where`)
      const plan: WalkStep[] = []
      if (where >= 0.05) plan.push(["assign", at(6), { kpiIds: ids, note: "ใช้ตัวชี้วัดของหน่วยงานตามที่ถ่ายทอดมา" }])
      if (where >= 0.13) plan.push(["agree", at(14), { rows: rowsOf({ rows: [] }, r, ids), choice: "ถูกต้อง" }], ["approve", at(20), { choice: "เห็นชอบ" }])
      f = walk(f, r, names, plan)
      if (where >= 0.38) f = walk(f, r, names, [["progress", reportDay, { rows: progressOf(p, f) }]])
      if (where >= 0.66) f = walk(f, r, names, [["follow", addDays(reportDay, 6), { choice: "ไม่เปลี่ยน", note: "ติดตามแล้ว ทำงานตามแผน" }]])
      return { no: formNo(no, p.id), personId: p.id, form: f }
    })
    out.push({ no, round: r, forms: [...own, ...rest] })
  }
  return out
}

type WalkStep = [Step, string, Partial<Parameters<typeof inputOf>[0]>]
const blankRow = { name: "", target: "", weight: 0, progress: "", result: "", evidence: "", score: 0, pct: null as number | null }
const blankComp = { expected: 0, self: 0, selfNote: "", level: 0, note: "" }

function walk(f: FormState, r: RoundState, names: Record<RoleKey, string>, steps: WalkStep[]): FormState {
  for (const [step, at, input] of steps) {
    const who = SITTINGS[step].who
    f = actForm(f, r, step, who, names[who], at, inputOf(input), r.kpis)
  }
  return f
}

/** The agreement as assigned: the library's targets, weights spread to add up to 100. */
function rowsOf(f: Pick<FormState, "rows">, r: RoundState, ids?: string[]) {
  const kpis = ids ? r.kpis.filter((k) => ids.includes(k.id)) : f.rows.length ? f.rows.map((x) => r.kpis.find((k) => k.id === x.kpiId)!).filter(Boolean) : r.kpis
  const each = Math.floor(100 / kpis.length)
  return kpis.map((k, i) => ({ ...blankRow, name: k.name, target: k.target, weight: i === 0 ? 100 - each * (kpis.length - 1) : each }))
}

function setupDone(r: RoundState, by: string, at: string) {
  r.done = { criteria: r.done.criteria, kpis: at, competencies: at, forms: at }
  for (const box of ["KPI-02", "CMP-01", "CMP-02", "OM01-02", "OM01-04", "OM01-07", "KPI-03", "CMP-03"])
    r.log.push({ box, by: box.startsWith("KPI-03") || box.startsWith("CMP-03") || box === "OM01-04" ? "sys" : "hr", byName: box === "KPI-03" || box === "CMP-03" || box === "OM01-04" ? "ระบบ" : by, at, note: "" })
}
