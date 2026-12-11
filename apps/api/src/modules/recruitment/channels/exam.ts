// (ข) Competitive exam: the five steps of the SANHA guide's screens 02–02c as pure rules. No database, no clock.
// WAITS FOR A FLOW (11 Dec 2026): the SA's drawing has this channel only as "Flow เดิม" (M3A A25–A34, M3B B38–B42) and
// the office's own flow has not come. Whether to build those fifteen boxes meanwhile is asked of the SA (the report's
// "คำถามถึง SA"); until they answer, these five steps stand and no box of the drawing is tied to them.
// [mock] Applicants and their scores are generated: there is no application system and no feed of exam results yet.
// The same exam always yields the same people, so a list can be paged, sorted and reopened.
import type { ExamAction, ExamApplicantDto, ExamNextDto, ExamPartDto, ExamScheduleDto, ExamStatus, ExamTone } from "@mofhr/contracts"
import { addDays, daysBetween, thDate } from "../../../shared/dates"
import { FIRST_F, FIRST_M, LAST, SCHOOLS, lineExam } from "./exam.mock"

/** What an exam keeps besides its post, status and step. */
export interface ExamData {
  degree: string
  quals: string
  seats: number
  schedule: ExamScheduleDto
  fullB: number
  fullC: number
  /** Applicants whose qualifications have been checked, counted in order of application. */
  checked: number
  /** The day applications were closed by hand, if they were. */
  closedAt: string | null
  events: { at: string; text: string }[]
}

/** Each part must be passed at this share of its full score. */
export const PASS_RATE = 0.6
/** People who pass but are not appointed stay on the eligible list this long. */
export const LIST_YEARS = 2

const FIT = { degree: 45, partA: 25, gpa: 20, higher: 10 }

export function passMark(full: number): number {
  return Math.ceil(full * PASS_RATE)
}

export function examParts(d: Pick<ExamData, "fullB" | "fullC">): ExamPartDto[] {
  return [
    { key: "a", name: "ภาค ก · ความรู้ความสามารถทั่วไป", method: "ใช้ผลสอบผ่านของ ก.พ.", full: null, pass: null },
    { key: "b", name: "ภาค ข · ความรู้ความสามารถที่ใช้เฉพาะตำแหน่ง", method: "สอบข้อเขียน", full: d.fullB, pass: passMark(d.fullB) },
    { key: "c", name: "ภาค ค · ความเหมาะสมกับตำแหน่ง", method: "สอบสัมภาษณ์", full: d.fullC, pass: passMark(d.fullC) },
  ]
}

// ── generated applicants ────────────────────────────────────────────────────────────────────────
function seedOf(text: string): number {
  let h = 2166136261
  for (const ch of text) {
    h ^= ch.codePointAt(0)!
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
/** mulberry32: small, fast, and the same on every machine. */
function rng(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = <T>(list: T[], r: () => number): T => list[Math.floor(r() * list.length)]!
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

interface Raw {
  idx: number
  name: string
  degree: string
  school: string
  gpa: number
  partA: boolean
  degreeOk: boolean
  higher: boolean
  /** Day of the application window the person applies on, from 0. */
  day: number
  /** Share of the full score in the written exam and in the interview. */
  written: number
  interview: number
}

/** Everyone who applies by the planned last day, in order of application. */
export function applicantPool(no: string, title: string, d: Pick<ExamData, "schedule">): Raw[] {
  const line = lineExam(title)
  const total = 96 + (seedOf(no) % 72)
  const span = Math.max(0, daysBetween(d.schedule.applyFrom, d.schedule.applyTo))
  const used = new Set<string>()
  const out: Raw[] = []
  for (let idx = 0; idx < total; idx += 1) {
    const r = rng(seedOf(`${no}:${idx}`))
    const female = r() < 0.56
    let name = ""
    do name = `${female ? "นางสาว" : "นาย"}${pick(female ? FIRST_F : FIRST_M, r)} ${pick(LAST, r)}`
    while (used.has(name))
    used.add(name)
    const degreeOk = r() < 0.9
    const higher = degreeOk && r() < 0.12
    const level = higher ? (line.level === "ปวส." ? "ป.ตรี" : "ป.โท") : line.level
    const gpa = Math.round((2.3 + r() * 1.6) * 100) / 100
    out.push({
      idx, name, degree: degreeOk ? `${level} ${pick(line.fields, r)}` : pick(line.off, r), school: pick(SCHOOLS, r), gpa, partA: r() < 0.95, degreeOk, higher,
      day: Math.floor(r() * (span + 1)),
      written: clamp(0.3 + ((gpa - 2) / 2) * 0.45 + r() * 0.35, 0.2, 0.98),
      interview: clamp(0.5 + r() * 0.47, 0.3, 0.98),
    })
  }
  return out.sort((a, b) => a.day - b.day || a.idx - b.idx)
}

export interface ExamView {
  list: ExamApplicantDto[]
  counts: { all: number; wait: number; pass: number; fail: number }
  /** Passed the written exam (known from step 3 on). */
  passedWritten: number
  /** Passed every part, best first (known from step 4 on). */
  ranked: ExamApplicantDto[]
}

const EMPTY: ExamView = { list: [], counts: { all: 0, wait: 0, pass: 0, fail: 0 }, passedWritten: 0, ranked: [] }

/** The applicants as they stand at this step on this day. */
export function examView(no: string, title: string, status: ExamStatus, stage: number, d: ExamData, today: string): ExamView {
  if (status === "draft") return EMPTY
  // Applications count up to the day they were closed, else up to today or the planned last day.
  const last = d.closedAt ?? (today < d.schedule.applyTo ? today : d.schedule.applyTo)
  const applied = applicantPool(no, title, d).filter((a) => addDays(d.schedule.applyFrom, a.day) <= last)
  const list: ExamApplicantDto[] = applied.map((a, i) => {
    const seq = i + 1
    const checked = seq <= d.checked
    const qual = !checked ? "wait" : a.partA && a.degreeOk ? "pass" : "fail"
    const points = [a.degreeOk ? FIT.degree : 10, a.partA ? FIT.partA : 0, Math.round(((a.gpa - 2) / 2) * FIT.gpa), a.higher ? FIT.higher : 0]
    const written = stage >= 3 && qual === "pass" ? Math.round(a.written * d.fullB) : null
    const interview = stage >= 4 && written !== null && written >= passMark(d.fullB) ? Math.round(a.interview * d.fullC) : null
    return {
      no: `${no}-${String(seq).padStart(4, "0")}`, name: a.name, degree: a.degree, school: a.school, gpa: a.gpa, partA: a.partA, appliedAt: addDays(d.schedule.applyFrom, a.day),
      qual, qualNote: qual !== "fail" ? null : !a.partA ? "ไม่มีผลภาค ก" : "วุฒิไม่ตรงตามประกาศ",
      fit: points.reduce((sum, p) => sum + p, 0),
      fitWhy: [`วุฒิตรงตามประกาศ ${points[0]}/${FIT.degree}`, `ผลภาค ก ของ ก.พ. ${points[1]}/${FIT.partA}`, `ผลการเรียน (เกรดเฉลี่ย ${a.gpa.toFixed(2)}) ${points[2]}/${FIT.gpa}`, `วุฒิสูงกว่าที่ประกาศ ${points[3]}/${FIT.higher}`],
      written, interview, total: null, rank: null, result: null,
    }
  })
  const passedWritten = list.filter((a) => a.written !== null && a.written >= passMark(d.fullB)).length
  const ranked = list.filter((a) => a.interview !== null && a.interview >= passMark(d.fullC)).map((a) => ({ a, total: a.written! + a.interview! })).sort((x, y) => y.total - x.total || x.a.no.localeCompare(y.a.no)).map((x) => x.a)
  ranked.forEach((a, i) => {
    a.total = a.written! + a.interview!
    a.rank = i + 1
    if (status === "done") a.result = i < d.seats ? "appointed" : "listed"
  })
  if (status === "done") for (const a of list) if (a.written !== null && a.result === null) a.result = "failed"
  return { list, counts: { all: list.length, wait: list.filter((a) => a.qual === "wait").length, pass: list.filter((a) => a.qual === "pass").length, fail: list.filter((a) => a.qual === "fail").length }, passedWritten, ranked }
}

// ── what the cards say ──────────────────────────────────────────────────────────────────────────
export function examStatus(status: ExamStatus, stage: number, d: ExamData, v: ExamView, today: string): { label: string; tone: ExamTone } {
  if (status === "draft") return { label: "ร่าง ยังไม่เผยแพร่", tone: "neutral" }
  if (status === "cancelled") return { label: "ยกเลิกการสอบแล้ว", tone: "neutral" }
  if (status === "done") return { label: `ประกาศผลแล้ว · บรรจุ ${Math.min(d.seats, v.ranked.length)} จาก ${d.seats} อัตรา`, tone: "neutral" }
  const s = d.schedule
  if (stage === 0) {
    if (today < s.applyFrom) return { label: `เปิดรับสมัคร ${thDate(s.applyFrom)}`, tone: "neutral" }
    if (today > s.applyTo) return { label: "ครบกำหนดรับสมัคร · รอปิดรับ", tone: "warn" }
    const left = daysBetween(today, s.applyTo)
    return { label: left ? `เปิดรับสมัคร · เหลือ ${left} วัน` : "เปิดรับสมัคร · วันสุดท้าย", tone: "ok" }
  }
  if (stage === 1) return v.counts.wait ? { label: `ตรวจคุณสมบัติ · รอตรวจ ${v.counts.wait} คน`, tone: "warn" } : { label: "ตรวจคุณสมบัติครบ · รอประกาศรายชื่อ", tone: "info" }
  if (stage === 2) return { label: `รอสอบข้อเขียน ${thDate(s.writtenAt)}`, tone: "info" }
  if (stage === 3) return { label: s.interviewAt ? `รอสอบสัมภาษณ์ ${thDate(s.interviewAt)}` : "รอสอบสัมภาษณ์", tone: "info" }
  return { label: `รอประกาศผล ${thDate(s.resultAt)}`, tone: "info" }
}

/** The third figure on an exam's card changes with the step, as in the guide. */
export function thirdFigure(status: ExamStatus, stage: number, d: ExamData, v: ExamView): { label: string; value: number } {
  if (status === "done" || stage >= 4) return { label: "สอบได้", value: v.ranked.length }
  if (stage >= 2) return { label: "มีสิทธิ์สอบ", value: v.counts.pass }
  return { label: "ตรวจคุณสมบัติแล้ว", value: Math.min(d.checked, v.counts.all) }
}

/** What the person in charge can do now, the most useful first. */
export function examNext(positionTitle: string, status: ExamStatus, stage: number, d: ExamData, v: ExamView, today: string): ExamNextDto[] {
  if (status !== "open") return []
  const check: ExamNextDto = {
    action: "check", label: "ตรวจคุณสมบัติอัตโนมัติ", hint: `ตรวจวุฒิและผลภาค ก ของผู้สมัครที่รอตรวจ ${v.counts.wait} คน`,
    blocked: v.counts.wait ? null : v.counts.all ? "ไม่มีผู้รอตรวจแล้ว" : "ยังไม่มีผู้สมัคร", mock: false,
  }
  if (stage === 0) {
    const early = today < d.schedule.applyTo
    const close: ExamNextDto = {
      action: "close", label: early ? "ปิดรับสมัครก่อนกำหนด" : "ปิดรับสมัคร", hint: `หยุดรับใบสมัครที่ ${v.counts.all} คน แล้วไปขั้นตรวจคุณสมบัติ${early ? ` (กำหนดเดิม ${thDate(d.schedule.applyTo)})` : ""}`,
      blocked: v.counts.all ? null : "ยังไม่มีผู้สมัคร", mock: false,
    }
    return v.counts.wait ? [check, close] : [close, check]
  }
  if (stage === 1) {
    const announce: ExamNextDto = {
      action: "announce", label: "ประกาศรายชื่อผู้มีสิทธิ์สอบ", hint: `ผู้ผ่านคุณสมบัติ ${v.counts.pass} คน มีสิทธิ์เข้าสอบข้อเขียน`,
      blocked: v.counts.wait ? `ยังมีผู้รอตรวจคุณสมบัติ ${v.counts.wait} คน` : v.counts.pass ? null : "ไม่มีผู้ผ่านคุณสมบัติ", mock: false,
    }
    return v.counts.wait ? [check, announce] : [announce]
  }
  if (stage === 2) return [{ action: "written", label: "บันทึกผลสอบข้อเขียน", hint: `คะแนนภาค ข ของผู้มีสิทธิ์สอบ ${v.counts.pass} คน เกณฑ์ผ่าน ${passMark(d.fullB)} จาก ${d.fullB}`, blocked: null, mock: true }]
  if (stage === 3) return [{ action: "interview", label: "บันทึกผลสอบสัมภาษณ์", hint: `คะแนนภาค ค ของผู้ผ่านข้อเขียน ${v.passedWritten} คน เกณฑ์ผ่าน ${passMark(d.fullC)} จาก ${d.fullC}`, blocked: v.passedWritten ? null : "ไม่มีผู้ผ่านสอบข้อเขียน", mock: true }]
  const top = v.ranked.slice(0, d.seats)
  const listed = Math.max(0, v.ranked.length - d.seats)
  return [{
    action: "appoint", label: "ประกาศผลและบรรจุ",
    hint: top.length ? `ลำดับที่ 1 ${top[0]!.name} บรรจุเข้าตำแหน่ง${positionTitle}${listed ? ` · ผู้สอบได้ลำดับถัดไป ${listed} คน ขึ้นบัญชีไว้ ${LIST_YEARS} ปี` : ""}` : "ยังไม่มีผู้สอบได้",
    blocked: top.length ? null : "ไม่มีผู้สอบได้ ยกเลิกการสอบแล้วเปิดใหม่ได้", mock: false,
  }]
}

export type ExamMove = { ok: true; status: ExamStatus; stage: number; data: ExamData; appoint: ExamApplicantDto | null } | { ok: false; reason: string }

/** Carry out one action. The appointment itself (profile, post) is left to the service. */
export function examAct(no: string, title: string, status: ExamStatus, stage: number, d: ExamData, action: ExamAction, today: string): ExamMove {
  const v = examView(no, title, status, stage, d, today)
  const offered = examNext(title, status, stage, d, v, today).find((n) => n.action === action)
  if (!offered) return { ok: false, reason: "ขั้นนี้ทำไม่ได้ในสถานะปัจจุบันของการสอบ" }
  if (offered.blocked) return { ok: false, reason: offered.blocked }
  const log = (text: string): ExamData["events"] => [...d.events, { at: today, text }]
  switch (action) {
    case "check": {
      const data = { ...d, checked: v.counts.all }
      const after = examView(no, title, status, stage, data, today).counts
      return { ok: true, status, stage, data: { ...data, events: log(`ตรวจคุณสมบัติผู้สมัคร ${v.counts.wait} คน · รวมผ่าน ${after.pass} ไม่ผ่าน ${after.fail}`) }, appoint: null }
    }
    case "close":
      return { ok: true, status, stage: 1, data: { ...d, closedAt: today < d.schedule.applyTo ? today : d.schedule.applyTo, events: log(`ปิดรับสมัคร ผู้สมัคร ${v.counts.all} คน`) }, appoint: null }
    case "announce":
      return { ok: true, status, stage: 2, data: { ...d, events: log(`ประกาศรายชื่อผู้มีสิทธิ์สอบ ${v.counts.pass} คน`) }, appoint: null }
    case "written": {
      const after = examView(no, title, status, 3, d, today)
      return { ok: true, status, stage: 3, data: { ...d, events: log(`บันทึกผลสอบข้อเขียน ผ่าน ${after.passedWritten} จาก ${v.counts.pass} คน`) }, appoint: null }
    }
    case "interview": {
      const after = examView(no, title, status, 4, d, today)
      return { ok: true, status, stage: 4, data: { ...d, events: log(`บันทึกผลสอบสัมภาษณ์ สอบได้ ${after.ranked.length} คน`) }, appoint: null }
    }
    case "appoint": {
      const top = v.ranked[0]!
      const listed = Math.max(0, v.ranked.length - d.seats)
      return { ok: true, status: "done", stage: 5, data: { ...d, events: log(`ประกาศผล บรรจุ ${top.name}${listed ? ` · ขึ้นบัญชี ${listed} คน` : ""}`) }, appoint: top }
    }
  }
}
