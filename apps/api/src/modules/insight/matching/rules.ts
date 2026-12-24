// Position matching: who could fill a vacant post, how well, and why. Pure functions over plain data, so the
// rules can be read and tested on their own. [mock] The rules are a stand-in written for the demo, not a model.
import { type CheckState, type DevelopDto, type Gender, type LadderStepDto, MATCH_MIN, type MatchCandidateDto, type MatchChannelDto, type MatchFactorDto, type MatchFactorKey, type MatchMove, type MatchNeedDto, type MatchTier, type QualificationCheckDto, type SkillNeedDto } from "@mofhr/contracts"
import { NEEDS, type Need, UNIT_NEEDS } from "./needs.mock"

// ── levels ──────────────────────────────────────────────────────────────────────────────────────
export type Kind = "วิชาการ" | "ทั่วไป" | "อำนวยการ" | "บริหาร"

/** The ladders of the three kinds of post, lowest first, with the old C-grade band each level stands for. */
export const LADDERS: Record<Kind, LadderStepDto[]> = {
  วิชาการ: [
    { level: "ปฏิบัติการ", band: "3–5" },
    { level: "ชำนาญการ", band: "6–7" },
    { level: "ชำนาญการพิเศษ", band: "8" },
    { level: "เชี่ยวชาญ", band: "9" },
    { level: "ทรงคุณวุฒิ", band: "10–11" },
  ],
  ทั่วไป: [
    { level: "ปฏิบัติงาน", band: "1–4" },
    { level: "ชำนาญงาน", band: "5–6" },
    { level: "อาวุโส", band: "7–8" },
    { level: "ทักษะพิเศษ", band: "9" },
  ],
  อำนวยการ: [
    { level: "อำนวยการ ระดับต้น", band: "8" },
    { level: "อำนวยการ ระดับสูง", band: "9" },
  ],
  บริหาร: [
    { level: "บริหาร ระดับต้น", band: "9" },
    { level: "บริหาร ระดับสูง", band: "10–11" },
  ],
}

export function kindOf(level: string): { kind: Kind; rank: number } {
  for (const kind of ["วิชาการ", "ทั่วไป", "อำนวยการ", "บริหาร"] as const) {
    const rank = LADDERS[kind].findIndex((s) => s.level === level.trim())
    if (rank >= 0) return { kind, rank }
  }
  return { kind: level.startsWith("อำนวยการ") ? "อำนวยการ" : level.startsWith("บริหาร") ? "บริหาร" : "วิชาการ", rank: 0 }
}

/** "นิติกรชำนาญการพิเศษ" → title "นิติกร", level "ชำนาญการพิเศษ". Longest level names are tried first. */
export function splitTitle(full: string): { title: string; level: string } {
  const levels = Object.values(LADDERS).flat().map((s) => s.level).sort((a, b) => b.length - a.length)
  const level = levels.find((l) => full.endsWith(l))
  return level ? { title: full.slice(0, -level.length).trim(), level } : { title: full, level: "" }
}

// ── inputs ──────────────────────────────────────────────────────────────────────────────────────
/** The vacant post. */
export interface Seat {
  no: string
  title: string
  level: string
  fullTitle: string
  unitId: string
}
/** Someone who could fill it: a member of สป.กค. staff, or [mock] of another department. */
export interface Person {
  key: string
  personId: string | null
  name: string
  avatarUrl: string | null
  title: string
  level: string
  fullTitle: string
  unitId: string | null
  unitName: string
  deptKey: string
  deptName: string
  inOrg: boolean
  skills: string[]
  education: string
  years: number
  /** Buddhist-era year of birth, when known. */
  bornBe: number | null
  /** Buddhist-era year the person turns 60, when known. */
  retireBe: number | null
  onProbation: boolean
  /** Vacant posts already in the person's unit. */
  vacantInUnit: number
}

export const WEIGHTS: { key: MatchFactorKey; label: string; max: number; how: string }[] = [
  { key: "skills", label: "ทักษะตรงกับตำแหน่ง", max: 45, how: "ทักษะหลักนับ 2 ทักษะเสริมนับ 1 ได้เต็มเมื่อครบ 6 แต้ม (เช่น ทักษะหลัก 3 ด้าน)" },
  { key: "line", label: "สายงาน", max: 25, how: "สายงานเดียวกันได้เต็ม สายงานใกล้เคียงได้ครึ่งหนึ่ง ต่างสายงานไม่ได้" },
  { key: "education", label: "คุณวุฒิ", max: 15, how: "วุฒิตรงกับสายงานได้เต็ม ไม่ตรงได้ 4 คะแนน ตำแหน่งที่ไม่มีเกณฑ์วุฒิได้ครึ่งหนึ่ง" },
  { key: "level", label: "ระดับและประสบการณ์", max: 15, how: "ระดับเท่ากับตำแหน่ง 10 ต่ำกว่า 1 ขั้น 7 ต่างประเภท 4 บวกอายุราชการ 1 คะแนนต่อ 2 ปี สูงสุด 5" },
]
const MAX = Object.fromEntries(WEIGHTS.map((w) => [w.key, w.max])) as Record<MatchFactorKey, number>

// ── what the post needs ────────────────────────────────────────────────────────────────────────
export interface SeatNeed extends Need {
  source: "profile" | "holders"
}

/**
 * The written profile of the line of work (with the unit's own list when there is one); otherwise the skills that
 * at least half of the people holding the same post have.
 */
export function needOf(seat: Seat, pool: Person[]): SeatNeed {
  const line = NEEDS[seat.title] ?? (seat.title.startsWith("ผู้อำนวยการ") ? NEEDS["ผู้อำนวยการ"] : undefined)
  if (line) return { ...line, ...UNIT_NEEDS[`${seat.title}@${seat.unitId}`], source: "profile" }
  const holders = pool.filter((p) => p.title === seat.title)
  const counts = new Map<string, number>()
  // a language a holder happens to speak is not a need of the line of work
  for (const p of holders) for (const k of p.skills) if (!k.startsWith("ภาษา")) counts.set(k, (counts.get(k) ?? 0) + 1)
  const ranked = [...counts].sort((a, b) => b[1] - a[1])
  const core = ranked.filter(([, n]) => n * 2 >= holders.length).map(([k]) => k).slice(0, 4)
  return { core, plus: ranked.map(([k]) => k).filter((k) => !core.includes(k)).slice(0, 4), eduKeys: [], education: "ยังไม่มีเกณฑ์", related: [], source: "holders" }
}

export function needDto(seat: Seat, need: SeatNeed): MatchNeedDto {
  return { line: seat.title, kind: `ประเภท${kindOf(seat.level).kind}`, core: need.core, plus: need.plus, education: need.education, source: need.source }
}

/** Read from the title in the name. "นางสาว" and "นาง" are tried before "นาย". */
export function genderOf(name: string): Gender | null {
  if (/^(นางสาว|นาง|น\.ส\.)/.test(name)) return "หญิง"
  if (/^นาย/.test(name)) return "ชาย"
  return null
}

// ── scoring ─────────────────────────────────────────────────────────────────────────────────────
export type Scored = { ok: true; candidate: MatchCandidateDto } | { ok: false; reason: string }

export function tierOf(score: number): MatchTier {
  return score >= 80 ? "strong" : score >= 65 ? "good" : score >= MATCH_MIN ? "fair" : "weak"
}

function list(xs: string[]): string {
  return xs.join(", ")
}

/**
 * Score one person against one post, or say why they are left out. `mentors` counts the สป.กค. staff holding each
 * skill, so a gap can point at people who could teach it.
 */
export function score(seat: Seat, need: SeatNeed, p: Person, nowBe: number, mentors: Map<string, number> = new Map()): Scored {
  if (p.onProbation) return { ok: false, reason: "อยู่ระหว่างทดลองปฏิบัติหน้าที่ราชการ" }
  if (p.inOrg && p.unitId === seat.unitId) return { ok: false, reason: "อยู่หน่วยงานเดียวกับตำแหน่งนี้แล้ว" }
  if (p.retireBe !== null && p.retireBe <= nowBe) return { ok: false, reason: "เกษียณอายุราชการภายในปีนี้" }

  // Level: how far the person stands from the post on the ladder.
  const s = kindOf(seat.level)
  const k = kindOf(p.level)
  let fit: number
  let promote = false
  let crossKind = false
  if (s.kind === "อำนวยการ") {
    if (k.kind === "อำนวยการ") {
      if (k.rank > s.rank) return { ok: false, reason: "ระดับสูงกว่าตำแหน่งนี้" }
      fit = k.rank === s.rank ? 1 : 0.7
      promote = k.rank < s.rank
    } else if (k.kind === "วิชาการ" && k.rank >= 2) {
      fit = 0.7
      promote = true
    } else return { ok: false, reason: "ระดับยังไม่ถึงตำแหน่งประเภทอำนวยการ" }
  } else if (k.kind === "อำนวยการ") {
    return { ok: false, reason: "ดำรงตำแหน่งประเภทอำนวยการอยู่แล้ว" }
  } else if (k.kind === s.kind) {
    const diff = k.rank - s.rank
    if (diff > 0) return { ok: false, reason: "ระดับสูงกว่าตำแหน่งนี้" }
    if (diff < -1) return { ok: false, reason: "ระดับต่ำกว่าตำแหน่งนี้เกิน 1 ขั้น" }
    fit = diff === 0 ? 1 : 0.7
    promote = diff === -1
  } else {
    if (s.kind === "วิชาการ" && !p.education.includes("บัณฑิต")) return { ok: false, reason: "คุณวุฒิต่ำกว่าปริญญาตรี (ตำแหน่งประเภทวิชาการ)" }
    if (k.rank !== s.rank) return { ok: false, reason: "ต่างประเภทตำแหน่งและต่างระดับ" }
    fit = 0.4
    crossKind = true
  }

  const reasons: string[] = []
  const cautions: string[] = []
  const factors: MatchFactorDto[] = []
  const add = (key: MatchFactorKey, share: number, note: string): void => {
    const w = WEIGHTS.find((x) => x.key === key)!
    factors.push({ key, label: w.label, points: Math.round(MAX[key] * Math.min(1, share)), max: MAX[key], note })
  }

  // Skills
  const has = new Set(p.skills)
  const coreHit = need.core.filter((x) => has.has(x))
  const plusHit = need.plus.filter((x) => has.has(x))
  const coreMiss = need.core.filter((x) => !has.has(x))
  if (need.core.length + need.plus.length === 0) {
    add("skills", 0.5, "ตำแหน่งนี้ยังไม่มีข้อมูลทักษะที่ต้องการ ให้คะแนนกลาง")
  } else {
    add("skills", (2 * coreHit.length + plusHit.length) / 6, `ทักษะหลัก ${coreHit.length}/${need.core.length} · ทักษะเสริม ${plusHit.length}/${need.plus.length}`)
    if (coreHit.length) reasons.push(`มีทักษะหลักที่ตำแหน่งต้องการ ${coreHit.length} จาก ${need.core.length}: ${list(coreHit)}`)
    if (plusHit.length) reasons.push(`มีทักษะเสริม: ${list(plusHit)}`)
    if (coreMiss.length) cautions.push(`ยังขาดทักษะหลัก: ${list(coreMiss)}`)
  }

  // Line of work
  const sameLine = p.title === seat.title
  const related = !sameLine && need.related.includes(p.title)
  if (sameLine) {
    add("line", 1, `สายงาน${p.title}เดียวกัน`)
    reasons.push(`อยู่สายงาน${p.title}อยู่แล้ว ไม่ต้องเปลี่ยนสายงาน`)
  } else if (related) {
    add("line", 0.5, `สายงานใกล้เคียง (${p.title})`)
    reasons.push(`มาจากสายงานใกล้เคียง (${p.title}) ประสบการณ์ใช้ต่อได้บางส่วน`)
    cautions.push("ต้องเปลี่ยนสายงาน ตรวจคุณสมบัติเฉพาะตำแหน่งก่อน")
  } else {
    add("line", 0, `ต่างสายงาน (${p.title})`)
    cautions.push(`ต่างสายงาน (${p.title}) ต้องเปลี่ยนสายงานและตรวจคุณสมบัติเฉพาะตำแหน่ง`)
  }

  // Education
  const eduOk = need.eduKeys.some((w) => p.education.includes(w))
  if (!need.eduKeys.length) add("education", 0.5, "ตำแหน่งนี้ยังไม่มีเกณฑ์คุณวุฒิ ให้คะแนนกลาง")
  else if (eduOk) {
    add("education", 1, `${p.education} ตรงกับสายงาน`)
    reasons.push(`คุณวุฒิ${p.education}ตรงกับที่ตำแหน่งต้องการ`)
  } else {
    add("education", 4 / 15, `${p.education} ไม่ตรงกับที่ต้องการ (${need.education})`)
    cautions.push(`คุณวุฒิ${p.education}ไม่ตรงกับสายงาน (ต้องการ ${need.education})`)
  }

  // Level and experience
  const yearsShare = Math.min(1, p.years / 10)
  factors.push({ key: "level", label: "ระดับและประสบการณ์", points: Math.round(10 * fit + 5 * yearsShare), max: MAX.level, note: `${p.level || "ไม่ระบุระดับ"} · รับราชการ ${p.years} ปี` })
  if (promote) {
    reasons.push(`เป็นโอกาสเลื่อนจาก${p.level}เป็น${seat.level}`)
    cautions.push("ต้องมีคุณสมบัติครบสำหรับการเลื่อนระดับ (ระยะเวลาในระดับเดิม ผลการประเมิน)")
  } else if (crossKind) cautions.push(`ต่างประเภทตำแหน่ง (${k.kind} → ${s.kind})`)
  else reasons.push(`ระดับ${p.level}เท่ากับตำแหน่ง ไม่ต้องเลื่อนระดับ`)
  if (p.years >= 10) reasons.push(`รับราชการมาแล้ว ${p.years} ปี`)
  if (p.years < 2) cautions.push(`รับราชการมาไม่ถึง 2 ปี`)

  // Effects beyond the person
  if (p.retireBe !== null && p.retireBe - nowBe <= 2) cautions.push(`จะเกษียณในปี ${p.retireBe} อยู่ในตำแหน่งได้อีกไม่เกิน ${p.retireBe - nowBe} ปี`)
  if (p.inOrg) cautions.push(`ถ้าย้าย ${p.unitName} จะมีตำแหน่งว่างเป็น ${p.vacantInUnit + 1} อัตรา`)
  else cautions.push(`ต้องขอข้อมูลจาก${p.deptName}ผ่าน Integration Hub (PDPA) และ${p.deptName}ต้องยินยอมให้โอน`)

  // The ก.พ. criteria this system can check. Only a definite "fail" blocks an import; "check" is for a person to do.
  const eduState: CheckState = !need.eduKeys.length ? "check" : eduOk ? "pass" : "fail"
  const checks: QualificationCheckDto[] = [
    { label: "คุณวุฒิตรงตามมาตรฐานกำหนดตำแหน่ง", state: eduState, note: !need.eduKeys.length ? "ตำแหน่งนี้ยังไม่มีเกณฑ์คุณวุฒิในระบบ" : eduOk ? p.education : `${p.education} · ต้องการ ${need.education}` },
    { label: "ระดับและประเภทตำแหน่ง", state: promote || crossKind ? "check" : "pass", note: promote ? `เลื่อนจาก${p.level}: ต้องครบระยะเวลาในระดับเดิมและผ่านการประเมิน` : crossKind ? `ต่างประเภทตำแหน่ง (${k.kind} → ${s.kind})` : `ระดับ${p.level}เท่ากับตำแหน่ง` },
    { label: "สายงาน", state: sameLine ? "pass" : "check", note: sameLine ? `สายงาน${p.title}เดียวกัน` : `เปลี่ยนสายงานจาก${p.title}: ต้องผ่านคุณสมบัติเฉพาะของสายงานนี้` },
    { label: "ผลการประเมิน 2 รอบล่าสุด", state: "check", note: "ยังไม่เชื่อมผลการประเมินจาก DPIS" },
    { label: "ไม่อยู่ระหว่างถูกดำเนินการทางวินัย", state: "check", note: "ยังไม่เชื่อมข้อมูลวินัย" },
  ]
  const develop: DevelopDto[] = [
    ...coreMiss.map((skill) => ({ skill, core: true, mentors: mentors.get(skill) ?? 0, how: "ทักษะหลัก: อบรมและฝึกกับพี่เลี้ยง ก่อนหรือภายใน 6 เดือนแรก" })),
    ...need.plus.filter((x) => !has.has(x)).map((skill) => ({ skill, core: false, mentors: mentors.get(skill) ?? 0, how: "ทักษะเสริม: เรียนรู้ระหว่างปฏิบัติงาน" })),
  ]

  const total = factors.reduce((sum, f) => sum + f.points, 0)
  const move: MatchMove = p.inOrg ? (promote ? "promote" : "move") : promote ? "transfer-promote" : "transfer"
  const moveLabel = `${p.inOrg ? "ย้ายภายใน สป.กค." : `รับโอนจาก${p.deptName}`}${promote ? " และเลื่อนระดับ" : ""}${sameLine ? "" : " · เปลี่ยนสายงาน"}`
  const skills: SkillNeedDto[] = [...need.core.map((name) => ({ name, core: true, held: has.has(name) })), ...need.plus.map((name) => ({ name, core: false, held: has.has(name) }))]
  const wanted = new Set([...need.core, ...need.plus])
  return {
    ok: true,
    candidate: {
      key: p.key, personId: p.personId, name: p.name, avatarUrl: p.avatarUrl, fullTitle: p.fullTitle, level: p.level, unitName: p.unitName,
      deptKey: p.deptKey, deptName: p.deptName, inOrg: p.inOrg, years: p.years,
      score: total, tier: tierOf(total), move, moveLabel, factors, reasons, cautions, skills,
      extraSkills: p.skills.filter((x) => !wanted.has(x)),
      line: p.title, education: p.education, age: p.bornBe !== null ? nowBe - p.bornBe : null, gender: genderOf(p.name), checks, develop, nomination: null,
    },
  }
}

export interface Ranking {
  need: SeatNeed
  candidates: MatchCandidateDto[]
  excluded: { reason: string; count: number }[]
}

/** Everyone in the pool against one post: ranked, best first; the people left out counted by reason. */
export function rank(seat: Seat, pool: Person[], nowBe: number): Ranking {
  const need = needOf(seat, pool)
  const mentors = new Map<string, number>()
  for (const p of pool) if (p.inOrg) for (const k of p.skills) mentors.set(k, (mentors.get(k) ?? 0) + 1)
  const candidates: MatchCandidateDto[] = []
  const out = new Map<string, number>()
  for (const p of pool) {
    const r = score(seat, need, p, nowBe, mentors)
    if (r.ok) candidates.push(r.candidate)
    else out.set(r.reason, (out.get(r.reason) ?? 0) + 1)
  }
  // Ties: สป.กค. staff first (no transfer to arrange), then the longer-serving.
  candidates.sort((a, b) => b.score - a.score || Number(b.inOrg) - Number(a.inOrg) || b.years - a.years)
  return { need, candidates, excluded: [...out].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count) }
}

// ── channels ────────────────────────────────────────────────────────────────────────────────────
export const FIT = 65
export const STRONG = 80

/**
 * Which way to fill the post. Move inside the office when someone fits very well (fastest, no list to wait for);
 * else transfer from another department when someone there does; else the eligible list, channel (ก).
 */
export function channels(candidates: MatchCandidateDto[], flowChannels: { name: string; rule: string; inScope: boolean }[], crossDept: boolean): MatchChannelDto[] {
  const own = candidates.filter((c) => c.inOrg)
  const other = candidates.filter((c) => !c.inOrg)
  const best = (xs: MatchCandidateDto[]): number | null => (xs.length ? Math.max(...xs.map((c) => c.score)) : null)
  const fits = (xs: MatchCandidateDto[]): number => xs.filter((c) => c.score >= FIT).length
  const bestOwn = best(own)
  const bestOther = best(other)
  const transferCh = flowChannels.find((c) => c.name.startsWith("(ง)"))
  const listCh = flowChannels.find((c) => c.name.startsWith("(ก)"))
  const pick: MatchChannelDto["key"] = (bestOwn ?? 0) >= STRONG ? "move" : (bestOther ?? 0) >= STRONG ? "transfer" : "list"
  const topOther = other[0]
  const bestAny = Math.max(bestOwn ?? 0, bestOther ?? 0)
  const why = {
    move: `มีบุคลากรภายในที่เหมาะสมมาก (${bestOwn}%) ย้ายได้เร็วที่สุด ไม่ต้องรอบัญชี`,
    transfer: `ภายใน สป.กค. ยังไม่มีคนที่ตรงพอ${bestOwn !== null ? ` (สูงสุด ${bestOwn}%)` : ""} แต่${topOther?.deptName ?? "กรมอื่น"}มีคนที่ตรง ${bestOther}%`,
    list:
      bestAny >= FIT
        ? `ผู้เหมาะสมสูงสุด ${bestAny}% ยังไม่ถึงเกณฑ์เหมาะสมมาก (${STRONG}%) จึงแนะนำให้คัดเลือกจากบัญชีผู้สอบแข่งขันได้`
        : `${crossDept ? "ทั้งภายในและข้ามกรม" : "ภายใน สป.กค."}ยังไม่มีคนที่ตรงพอ${bestAny ? ` (สูงสุด ${bestAny}%)` : ""} จึงแนะนำให้คัดเลือกจากบัญชีผู้สอบแข่งขันได้`,
  }
  // A channel that is not picked says why not; the figures on its card say the rest.
  const notPicked = (best: number | null, none: string): string => (best === null ? none : `ยังไม่ถึงเกณฑ์เหมาะสมมาก (${STRONG}%)`)
  return [
    { key: "move", name: "ย้ายภายใน สป.กค.", rule: "ย้ายภายในส่วนราชการ ไม่ใช่การสรรหาบุคคลเข้าใหม่", inFlow: false, fits: fits(own), best: bestOwn, bestName: own[0]?.name ?? null, recommended: pick === "move", why: pick === "move" ? why.move : notPicked(bestOwn, "ไม่มีบุคลากรภายในที่เข้าเกณฑ์") },
    { key: "transfer", name: transferCh?.name ?? "(ง) รับโอน / บรรจุกลับ", rule: transferCh?.rule ?? null, inFlow: Boolean(transferCh?.inScope), fits: fits(other), best: bestOther, bestName: topOther?.name ?? null, recommended: pick === "transfer", why: !crossDept ? "บทบาทนี้ไม่เห็นบุคลากรของกรมอื่น" : pick === "transfer" ? why.transfer : notPicked(bestOther, "ไม่มีบุคลากรกรมอื่นที่เข้าเกณฑ์") },
    { key: "list", name: listCh?.name ?? "(ก) คัดเลือกจากบัญชีผู้สอบแข่งขันได้", rule: listCh?.rule ?? null, inFlow: Boolean(listCh?.inScope), fits: 0, best: null, bestName: null, recommended: pick === "list", why: pick === "list" ? why.list : "ใช้ได้เสมอ ถ้าทางอื่นไม่สำเร็จ" },
  ]
}
