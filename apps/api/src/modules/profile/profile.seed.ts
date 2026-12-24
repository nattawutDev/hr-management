// Fictional staff for the demo. No name here belongs to a real person.
// Seventeen people are written by hand (the ones the demo's stories turn on); the rest of the establishment is
// generated from the posts of the office's chart, one person per post that is not vacant.
import { EMPTY_NAME, type PersonNameDto, type PersonalDto } from "@mofhr/contracts"

export interface PersonSeed {
  id: string
  name: string
  /** Date of birth, YYYY-MM-DD. */
  bornAt: string
  startedAt: string
  education: string
  skills: string[]
  otherDept: string | null
  promotedTo: string | null
  /** File name in apps/web/public/avatars/pool (AI-generated portraits ported from the MFA POC); null: initials only. */
  avatar: string | null
}
/** A post whose holder is to be invented (org.seed.ts). */
export interface StaffSlot {
  id: string
  title: string
  level: string
  head: boolean
}

export const PEOPLE_SEED: PersonSeed[] = [
  { id: "p01", name: "นางกัลยา บุญเรืองรัตน์", bornAt: "1967-11-08", startedAt: "1995-06-01", education: "รัฐประศาสนศาสตรมหาบัณฑิต", skills: ["บริหารงานบุคคล", "กฎหมายข้าราชการพลเรือน", "วางแผนอัตรากำลัง", "ภาษาอังกฤษ"], otherDept: "cgd", promotedTo: "อำนวยการ", avatar: "exec-f-2" },
  { id: "p02", name: "นายวรเมธ จันทร์ประเสริฐ", bornAt: "1975-03-21", startedAt: "2003-10-01", education: "รัฐศาสตรบัณฑิต", skills: ["สรรหาและบรรจุ", "ทะเบียนประวัติ"], otherDept: null, promotedTo: "ชำนาญการพิเศษ", avatar: "dir-m-1" },
  { id: "p03", name: "นางสาวพิมพ์ชนก ศรีวรากร", bornAt: "1988-07-14", startedAt: "2014-04-16", education: "บริหารธุรกิจบัณฑิต", skills: ["ทะเบียนประวัติ", "ประเมินผลการปฏิบัติราชการ"], otherDept: null, promotedTo: "ชำนาญการ", avatar: "prof-f-2" },
  { id: "p04", name: "นายปกรณ์ ศักดิ์สุนทร", bornAt: "1969-01-30", startedAt: "1996-02-01", education: "ศิลปศาสตรมหาบัณฑิต", skills: ["บริหารงานทั่วไป", "จัดประชุม", "งบประมาณ"], otherDept: null, promotedTo: "อำนวยการ", avatar: "exec-m-1" },
  { id: "p05", name: "นางสุภาวดี แก้วมณีโชติ", bornAt: "1968-05-17", startedAt: "1993-08-02", education: "ประกาศนียบัตรวิชาชีพชั้นสูง", skills: ["งานสารบรรณ", "จัดเก็บเอกสาร"], otherDept: null, promotedTo: "ชำนาญงาน", avatar: "exec-f-1" },
  { id: "p06", name: "นายธีรภัทร อินทรสุวรรณ", bornAt: "1977-09-02", startedAt: "2004-11-01", education: "เศรษฐศาสตรมหาบัณฑิต", skills: ["วิเคราะห์นโยบาย", "งบประมาณ", "ติดตามประเมินผล", "ภาษาอังกฤษ"], otherDept: "rd", promotedTo: "ชำนาญการพิเศษ", avatar: "dir-m-2" },
  { id: "p07", name: "นางสาวณิชาภา วงศ์ทองดี", bornAt: "1995-12-11", startedAt: "2021-07-01", education: "เศรษฐศาสตรบัณฑิต", skills: ["วิเคราะห์ข้อมูล", "จัดทำรายงาน", "ภาษาอังกฤษ", "ภาษาญี่ปุ่น"], otherDept: null, promotedTo: null, avatar: "prof-f-1" },
  { id: "p08", name: "นายอนุชา พรหมวิเศษ", bornAt: "1984-04-25", startedAt: "2011-03-01", education: "วิทยาศาสตรบัณฑิต (วิทยาการคอมพิวเตอร์)", skills: ["ดูแลระบบ", "ความมั่นคงปลอดภัยสารสนเทศ"], otherDept: "ex", promotedTo: "ชำนาญการ", avatar: "it-m-2" },
  { id: "p09", name: "นางสาวชลธิชา เพชรรุ่งเรือง", bornAt: "1997-08-19", startedAt: "2023-01-16", education: "วิศวกรรมศาสตรบัณฑิต (คอมพิวเตอร์)", skills: ["พัฒนาโปรแกรม", "ฐานข้อมูล", "ภาษาอังกฤษ"], otherDept: null, promotedTo: null, avatar: "it-f-2" },
  { id: "p10", name: "นายกิตติพัฒน์ มั่นคงสกุล", bornAt: "1976-02-06", startedAt: "2002-05-03", education: "นิติศาสตรมหาบัณฑิต", skills: ["ร่างคำสั่ง", "กฎหมายปกครอง", "ภาษาอังกฤษ"], otherDept: null, promotedTo: "ชำนาญการพิเศษ", avatar: "dir-m-4" },
  { id: "p11", name: "นางรัตนาภรณ์ ทองสัมฤทธิ์", bornAt: "1993-06-27", startedAt: "2019-09-02", education: "นิติศาสตรบัณฑิต", skills: ["ตรวจร่างสัญญา", "วินัยข้าราชการ"], otherDept: null, promotedTo: null, avatar: "dir-f-1" },
  { id: "p12", name: "นายสุรเชษฐ์ วงศ์ไพบูลย์", bornAt: "1981-10-13", startedAt: "2008-06-02", education: "บริหารธุรกิจบัณฑิต", skills: ["จัดซื้อจัดจ้าง", "บริหารสัญญา"], otherDept: null, promotedTo: "ชำนาญการ", avatar: "prof-m-2" },
  { id: "p13", name: "นางสาวอรอุมา ศิริโชคชัย", bornAt: "1996-03-04", startedAt: "2022-03-01", education: "บัญชีบัณฑิต", skills: ["ทะเบียนพัสดุ", "ตรวจรับ"], otherDept: null, promotedTo: null, avatar: "it-f-1" },
  { id: "p14", name: "นายประเสริฐ ธรรมรักษ์วงศ์", bornAt: "1968-08-22", startedAt: "1994-10-03", education: "เศรษฐศาสตรมหาบัณฑิต", skills: ["วางแผนยุทธศาสตร์", "งบประมาณ", "บริหารโครงการ", "ภาษาอังกฤษ", "ภาษาจีนกลาง"], otherDept: null, promotedTo: "อำนวยการ", avatar: "exec-m-2" },
  { id: "p15", name: "นางดวงพร กิตติวัฒนากูล", bornAt: "1973-12-01", startedAt: "2000-04-03", education: "วิทยาศาสตรมหาบัณฑิต (เทคโนโลยีสารสนเทศ)", skills: ["บริหารโครงการไอที", "สถาปัตยกรรมระบบ", "ภาษาอังกฤษ"], otherDept: null, promotedTo: "อำนวยการ", avatar: "dir-f-3" },
  { id: "p16", name: "นายภาณุวัฒน์ สุวรรณเกษม", bornAt: "1985-05-09", startedAt: "2012-08-01", education: "วิศวกรรมศาสตรบัณฑิต (คอมพิวเตอร์)", skills: ["เครือข่าย", "ศูนย์ข้อมูล"], otherDept: null, promotedTo: "ชำนาญการ", avatar: "it-m-1" },
  // The head of the agency: the persona of the "หัวหน้าส่วนราชการ" role (contracts ROLES), so the chart's root shows who the demo's approver is.
  { id: "p17", name: "นายสมชาย ใจดี", bornAt: "1967-10-02", startedAt: "1992-05-01", education: "เศรษฐศาสตรมหาบัณฑิต", skills: ["วางแผนยุทธศาสตร์", "บริหารงานทั่วไป", "งบประมาณ", "ภาษาอังกฤษ"], otherDept: null, promotedTo: "บริหาร", avatar: "exec-m-4" },
]

// ── generated staff ────────────────────────────────────────────────────────────────────────────
/** A small seeded generator: the same slot always gives the same person. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = <T>(rnd: () => number, list: readonly T[]): T => list[Math.floor(rnd() * list.length)]!
const between = (rnd: () => number, a: number, b: number): number => a + Math.floor(rnd() * (b - a + 1))
const two = (n: number): string => String(n).padStart(2, "0")

const FIRST_M = ["กฤตภาส", "คมสัน", "จักรพันธ์", "ชนาธิป", "ณรงค์ศักดิ์", "ดนุพล", "ทรงวุฒิ", "ธนากร", "นพรัตน์", "บัณฑิต", "ปริญญา", "พิสิษฐ์", "ภูวดล", "มงคล", "ยุทธนา", "รัฐพล", "วัชรินทร์", "ศราวุธ", "สิทธิชัย", "อภิวัฒน์", "เอกชัย", "อดิศร", "ไพโรจน์", "เกรียงไกร", "สมเกียรติ", "วีรยุทธ", "ชัยวัฒน์", "ปิยะพงษ์"]
const FIRST_F = ["กนกวรรณ", "ขนิษฐา", "จารุวรรณ", "ชุติกาญจน์", "ณัฐธิดา", "ดวงกมล", "ทิพวรรณ", "ธัญญารัตน์", "นงลักษณ์", "บุษบา", "ปาริชาติ", "พัชราภรณ์", "ภัทรา", "มาลินี", "เยาวลักษณ์", "รุ่งนภา", "วิไลวรรณ", "ศิริพร", "สุนันทา", "อัญชลี", "อรทัย", "เพ็ญศรี", "กัญญารัตน์", "จิราพร", "นันทิยา", "ปวีณ์สุดา", "วรรณิศา", "สุกัญญา", "อารีรัตน์", "ลัดดาวัลย์"]
const LAST_A = ["กิตติ", "จันทร", "ชัย", "ธน", "บุญ", "พงศ์", "ภักดี", "มณี", "รัตน", "วงศ์", "ศรี", "สุข", "อุดม", "เพชร", "ทอง", "แก้ว", "พูน", "เจริญ", "วิริยะ", "อนันต์"]
const LAST_B = ["วัฒนากุล", "ประสิทธิ์ผล", "ไพศาลกิจ", "สถาพรชัย", "ธำรงสกุล", "พิทักษ์ธรรม", "รุ่งเรืองศิลป์", "เกษมทรัพย์", "วรโชติกุล", "สุนทรวิภาต", "อมรเวช", "นิธิวัฒน์", "บวรกิตติ์", "ทวีสินโสภา", "เลิศปัญญากร", "ศักดิ์ดำรง", "มหาโชค", "ภิญโญสวัสดิ์", "วิจิตรกาญจน์", "หิรัญรักษ์"]

/** Skills each line of work is likely to hold. The words reuse those of the hand-written staff and of needs.mock.ts. */
const LINE_SKILLS: Record<string, string[]> = {
  นักทรัพยากรบุคคล: ["บริหารงานบุคคล", "สรรหาและบรรจุ", "ทะเบียนประวัติ", "กฎหมายข้าราชการพลเรือน", "วางแผนอัตรากำลัง", "ประเมินผลการปฏิบัติราชการ", "พัฒนาบุคลากร"],
  นิติกร: ["กฎหมายปกครอง", "ร่างคำสั่ง", "ตรวจร่างสัญญา", "วินัยข้าราชการ", "กฎหมายข้าราชการพลเรือน"],
  นักวิเคราะห์นโยบายและแผน: ["วิเคราะห์นโยบาย", "วิเคราะห์ข้อมูล", "ติดตามประเมินผล", "วางแผนยุทธศาสตร์", "งบประมาณ", "จัดทำรายงาน", "บริหารโครงการ"],
  นักวิชาการคอมพิวเตอร์: ["พัฒนาโปรแกรม", "ฐานข้อมูล", "ดูแลระบบ", "เครือข่าย", "ความมั่นคงปลอดภัยสารสนเทศ", "วิเคราะห์ข้อมูล", "สถาปัตยกรรมระบบ"],
  เจ้าพนักงานเครื่องคอมพิวเตอร์: ["ดูแลระบบ", "เครือข่าย", "ศูนย์ข้อมูล", "บำรุงรักษาเครื่องคอมพิวเตอร์"],
  นักจัดการงานทั่วไป: ["บริหารงานทั่วไป", "งานสารบรรณ", "จัดประชุม", "งบประมาณ", "จัดทำรายงาน"],
  เจ้าพนักงานธุรการ: ["งานสารบรรณ", "จัดเก็บเอกสาร", "จัดประชุม", "บริหารงานทั่วไป"],
  นักวิชาการเงินและบัญชี: ["บัญชีภาครัฐ", "เบิกจ่ายเงิน", "งบประมาณ", "ตรวจสอบใบสำคัญ", "จัดทำรายงาน"],
  เจ้าพนักงานการเงินและบัญชี: ["เบิกจ่ายเงิน", "ตรวจสอบใบสำคัญ", "บัญชีภาครัฐ"],
  นักวิชาการพัสดุ: ["จัดซื้อจัดจ้าง", "บริหารสัญญา", "ทะเบียนพัสดุ", "ตรวจรับ", "งบประมาณ"],
  เจ้าพนักงานพัสดุ: ["ทะเบียนพัสดุ", "ตรวจรับ", "จัดซื้อจัดจ้าง"],
  นักวิชาการตรวจสอบภายใน: ["ตรวจสอบภายใน", "ประเมินความเสี่ยง", "บัญชีภาครัฐ", "ตรวจสอบใบสำคัญ", "จัดทำรายงาน"],
  นักประชาสัมพันธ์: ["ประชาสัมพันธ์", "เขียนข่าว", "สื่อสังคมออนไลน์", "จัดทำรายงาน"],
  เจ้าพนักงานโสตทัศนศึกษา: ["โสตทัศนูปกรณ์", "ถ่ายภาพและวีดิทัศน์", "จัดประชุม"],
  เจ้าพนักงานเผยแพร่ประชาสัมพันธ์: ["ประชาสัมพันธ์", "สื่อสังคมออนไลน์", "ถ่ายภาพและวีดิทัศน์"],
  นักวิชาการคลัง: ["วิเคราะห์นโยบาย", "งบประมาณ", "วิเคราะห์ข้อมูล"],
}
/** [mock] Language skills and how often a generated person has each: one in three English, fewer the others. */
const LANGUAGES: [number, string][] = [[3, "ภาษาอังกฤษ"], [11, "ภาษาจีนกลาง"], [13, "ภาษาญี่ปุ่น"], [17, "ภาษามลายู"]]
/** A skill that is a language: shown in its own colour on a profile, and never read as a need of a line of work. */
export const isLanguage = (skill: string): boolean => skill.startsWith("ภาษา")
const EXEC_SKILLS = ["บริหารงานทั่วไป", "วางแผนยุทธศาสตร์", "บริหารโครงการ", "งบประมาณ", "บริหารงานบุคคล", "ติดตามประเมินผล"]

/** [bachelor's, master's] by line of work. General-category lines hold a vocational certificate. */
const LINE_DEGREE: Record<string, [string, string]> = {
  นักทรัพยากรบุคคล: ["รัฐศาสตรบัณฑิต", "รัฐประศาสนศาสตรมหาบัณฑิต"],
  นิติกร: ["นิติศาสตรบัณฑิต", "นิติศาสตรมหาบัณฑิต"],
  นักวิเคราะห์นโยบายและแผน: ["เศรษฐศาสตรบัณฑิต", "เศรษฐศาสตรมหาบัณฑิต"],
  นักวิชาการคอมพิวเตอร์: ["วิทยาศาสตรบัณฑิต (วิทยาการคอมพิวเตอร์)", "วิทยาศาสตรมหาบัณฑิต (เทคโนโลยีสารสนเทศ)"],
  นักจัดการงานทั่วไป: ["ศิลปศาสตรบัณฑิต", "รัฐประศาสนศาสตรมหาบัณฑิต"],
  นักวิชาการเงินและบัญชี: ["บัญชีบัณฑิต", "บริหารธุรกิจมหาบัณฑิต"],
  นักวิชาการพัสดุ: ["บริหารธุรกิจบัณฑิต", "บริหารธุรกิจมหาบัณฑิต"],
  นักวิชาการตรวจสอบภายใน: ["บัญชีบัณฑิต", "บัญชีมหาบัณฑิต"],
  นักประชาสัมพันธ์: ["นิเทศศาสตรบัณฑิต", "นิเทศศาสตรมหาบัณฑิต"],
  นักวิชาการคลัง: ["เศรษฐศาสตรบัณฑิต", "เศรษฐศาสตรมหาบัณฑิต"],
}
const VOCATIONAL = "ประกาศนียบัตรวิชาชีพชั้นสูง"

type Band = "entry" | "mid" | "senior" | "top"
function bandOf(level: string): Band {
  if (/^(ปฏิบัติการ|ปฏิบัติงาน)$/.test(level)) return "entry"
  if (/^(ชำนาญการ|ชำนาญงาน)$/.test(level)) return "mid"
  if (/^(ชำนาญการพิเศษ|อาวุโส)$/.test(level)) return "senior"
  return "top"
}
/** Years of birth (Buddhist era) by band. Nobody is born before 2510: they would have retired by the demo's year, 2569. */
const BORN: Record<Band, [number, number]> = { entry: [2534, 2544], mid: [2524, 2536], senior: [2514, 2526], top: [2510, 2515] }

/**
 * [mock] The portraits the prototype has: 25 pictures, so one face stands for several people. Each list takes turns
 * between the kinds of picture, and everyone draws on the whole list of their title so that faces repeat as seldom
 * as they can; only the grey-haired ones are kept from the young.
 */
const PORTRAITS = {
  f: ["dir-f-1", "it-f-1", "exec-f-1", "dir-f-2", "prof-f-1", "exec-f-2", "dir-f-3", "it-f-2", "exec-f-3", "dir-f-4", "prof-f-2", "it-f-3"],
  m: ["dir-m-1", "it-m-1", "exec-m-1", "dir-m-2", "prof-m-1", "exec-m-2", "dir-m-3", "it-m-2", "exec-m-3", "dir-m-4", "prof-m-2", "exec-m-4", "it-m-3"],
}
const GREY_HAIRED = new Set(["exec-f-1", "exec-m-1", "exec-m-3", "dir-m-3"])
/**
 * The portrait of an invented person who was given none: by the title in the name, then by the number in the id, so
 * that people listed side by side (ids run in the order of the chart) get different faces; someone under 40 whose
 * turn falls on a grey-haired face takes the one four places on. A pure function of the person: the list, the profile
 * and the chart all show the same picture. The lead asked that every mock person have a picture (11 Dec 2026).
 */
export function portraitOf(id: string, name: string, bornBe: number): string {
  const list = PORTRAITS[/^(นางสาว|นาง)/.test(name) ? "f" : "m"]
  const digits = id.replace(/\D/g, "")
  let n = digits ? Number(digits) : [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  while (2569 - bornBe < 40 && GREY_HAIRED.has(list[n % list.length]!)) n += 4
  return list[n % list.length]!
}

/** One invented person per post that is held. The slot's index seeds everything, so a reset gives the same staff. */
export function generatedStaff(slots: StaffSlot[]): PersonSeed[] {
  const taken = new Set(PEOPLE_SEED.map((p) => p.name.replace(/^(นางสาว|นาง|นาย)/, "")))
  return slots.map((slot, i) => {
    const rnd = mulberry32(7919 * (i + 1))
    const female = rnd() < 0.56
    let rest = ""
    for (let guard = 0; guard < 50; guard += 1) {
      rest = `${pick(rnd, female ? FIRST_F : FIRST_M)} ${pick(rnd, LAST_A)}${pick(rnd, LAST_B)}`
      if (!taken.has(rest)) break
    }
    taken.add(rest)
    const band = bandOf(slot.level)
    const [from, to] = BORN[band]
    const bornBe = Math.max(2510, between(rnd, from, to) - (slot.head && band !== "top" ? 2 : 0))
    const bornAt = `${bornBe - 543}-${two(between(rnd, 1, 12))}-${two(between(rnd, 1, 28))}`
    const startBe = Math.min(2568, bornBe + between(rnd, 22, 26))
    const startedAt = `${startBe - 543}-${two(pick(rnd, [1, 2, 4, 6, 8, 10, 11]))}-${two(pick(rnd, [1, 2, 3, 16]))}`
    const degrees = LINE_DEGREE[slot.title]
    const exec = /^(ผู้อำนวยการ|ปลัด|รองปลัด|ผู้ตรวจราชการ|ผู้ช่วยปลัด)/.test(slot.title)
    const education = exec ? pick(rnd, ["รัฐประศาสนศาสตรมหาบัณฑิต", "เศรษฐศาสตรมหาบัณฑิต", "บริหารธุรกิจมหาบัณฑิต"]) : degrees ? degrees[band === "senior" || band === "top" ? 1 : rnd() < 0.25 ? 1 : 0] : VOCATIONAL
    const pool = exec ? EXEC_SKILLS : (LINE_SKILLS[slot.title] ?? ["บริหารงานทั่วไป", "จัดทำรายงาน"])
    const want = Math.min(pool.length, band === "entry" ? 2 : band === "mid" ? 3 : 4)
    const skills: string[] = []
    while (skills.length < want) {
      const k = pick(rnd, pool)
      if (!skills.includes(k)) skills.push(k)
    }
    // [mock] A language beside the skills of the line, so that a profile and the talent search have some to show.
    // Taken from the slot's id, not from the random stream: the rest of a generated person stays as it was.
    const tone = [...slot.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
    for (const [every, language] of LANGUAGES) if (tone % every === 0) skills.push(language)
    const prefix = female ? (rnd() < 0.45 && band !== "entry" ? "นาง" : "นางสาว") : "นาย"
    const promotedTo = band === "entry" ? null : exec ? (slot.level.startsWith("บริหาร") ? "บริหาร" : "อำนวยการ") : slot.level
    return { id: slot.id, name: `${prefix}${rest}`, bornAt, startedAt, education, skills, otherDept: null, promotedTo, avatar: portraitOf(slot.id, `${prefix}${rest}`, bornBe) }
  })
}

// ── the nine items of personal data ────────────────────────────────────────────────────────────
const HOMES: [string, string, string, string][] = [
  ["ตำบลในเมือง", "อำเภอเมืองนครราชสีมา", "นครราชสีมา", "30000"],
  ["ตำบลสุเทพ", "อำเภอเมืองเชียงใหม่", "เชียงใหม่", "50200"],
  ["ตำบลหมากแข้ง", "อำเภอเมืองอุดรธานี", "อุดรธานี", "41000"],
  ["ตำบลบ่อยาง", "อำเภอเมืองสงขลา", "สงขลา", "90000"],
  ["ตำบลพระปฐมเจดีย์", "อำเภอเมืองนครปฐม", "นครปฐม", "73000"],
  ["ตำบลหน้าเมือง", "อำเภอเมืองราชบุรี", "ราชบุรี", "70000"],
  ["ตำบลปากน้ำ", "อำเภอเมืองสมุทรปราการ", "สมุทรปราการ", "10270"],
  ["ตำบลในเมือง", "อำเภอเมืองขอนแก่น", "ขอนแก่น", "40000"],
  ["ตำบลท่าประดู่", "อำเภอเมืองระยอง", "ระยอง", "21000"],
  ["ตำบลในเมือง", "อำเภอเมืองพิษณุโลก", "พิษณุโลก", "65000"],
]
const NOW_HOMES: [string, string, string][] = [
  ["แขวงพญาไท", "เขตพญาไท", "10400"],
  ["แขวงสามเสนใน", "เขตพญาไท", "10400"],
  ["แขวงลาดยาว", "เขตจตุจักร", "10900"],
  ["แขวงบางซื่อ", "เขตบางซื่อ", "10800"],
  ["แขวงดินแดง", "เขตดินแดง", "10400"],
  ["แขวงบางกะปิ", "เขตห้วยขวาง", "10310"],
]
const ROADS = ["ถนนพระรามที่ 6", "ถนนพหลโยธิน", "ถนนประดิพัทธ์", "ถนนวิภาวดีรังสิต", "ถนนรัชดาภิเษก", "ถนนลาดพร้าว"]

/** A 13-digit number with a correct check digit, so the form's check passes. [mock] It belongs to no one. */
function mockNationalId(rnd: () => number): string {
  const d = [between(rnd, 1, 3), ...Array.from({ length: 11 }, () => between(rnd, 0, 9))]
  const sum = d.reduce((s, x, i) => s + x * (13 - i), 0)
  return [...d, (11 - (sum % 11)) % 10].join("")
}

/** [mock] The nine items for a member of staff whose record was made before this system, invented from the seed. */
export function mockPersonal(p: PersonSeed, index: number): PersonalDto {
  const rnd = mulberry32(104729 * (index + 3))
  const m = p.name.match(/^(นางสาว|นาง|นาย)(\S+)\s+(.+)$/)
  const prefix = m?.[1] ?? ""
  const firstName = m?.[2] ?? p.name
  const lastName = m?.[3] ?? ""
  const bornBe = Number(p.bornAt.slice(0, 4)) + 543
  const home = pick(rnd, HOMES)
  const now = pick(rnd, NOW_HOMES)
  const married = prefix === "นาง" || (prefix === "นาย" && bornBe < 2530 && rnd() < 0.6)
  const maiden = `${pick(rnd, LAST_A)}${pick(rnd, LAST_B)}`
  const family = prefix === "นาง" ? maiden : lastName
  const named = (pre: string, first: string, last: string): PersonNameDto => ({ prefix: pre, firstName: first, middleName: "", lastName: last })
  const children = married ? Array.from({ length: between(rnd, 0, 2) }, (_, i) => named(i % 2 ? "เด็กหญิง" : "เด็กชาย", pick(rnd, i % 2 ? FIRST_F : FIRST_M), family)) : []
  const ym = (be: number, month: number): string => `${be - 543}-${two(month)}`
  const master = p.education.includes("มหาบัณฑิต")
  const vocational = p.education.startsWith("ประกาศนียบัตร")
  const school = `โรงเรียน${pick(rnd, ["ประจำจังหวัด", "วิทยาคม", "พิทยาคม", "ราษฎร์บำรุง"])}${home[2]} (สมมติ)`
  const uni = `มหาวิทยาลัย${pick(rnd, ["ก", "ข", "ค", "ง"])} (สมมติ)`
  const bachelor = master ? p.education.replace("มหาบัณฑิต", "บัณฑิต") : p.education
  const majorOf = (degree: string): string => degree.match(/\((.+)\)/)?.[1] ?? degree.replace(/(มหา)?บัณฑิต$/, "").replace(/ศาสตร$/, "ศาสตร์")
  const education: PersonalDto["education"] = [
    { level: "ประถมศึกษา", from: ym(bornBe + 7, 5), to: ym(bornBe + 13, 3), degree: "ประถมศึกษาปีที่ 6", major: "", school: `โรงเรียนอนุบาล${home[2]} (สมมติ)` },
    { level: "มัธยมศึกษาตอนต้น", from: ym(bornBe + 13, 5), to: ym(bornBe + 16, 3), degree: "มัธยมศึกษาปีที่ 3", major: "", school },
    vocational
      ? { level: "ประกาศนียบัตรวิชาชีพ", from: ym(bornBe + 16, 5), to: ym(bornBe + 19, 3), degree: "ประกาศนียบัตรวิชาชีพ (ปวช.)", major: "พณิชยการ", school: `วิทยาลัยอาชีวศึกษา${home[2]} (สมมติ)` }
      : { level: "มัธยมศึกษาตอนปลาย", from: ym(bornBe + 16, 5), to: ym(bornBe + 19, 3), degree: "มัธยมศึกษาปีที่ 6", major: "", school },
    vocational
      ? { level: "ประกาศนียบัตรวิชาชีพชั้นสูง", from: ym(bornBe + 19, 5), to: ym(bornBe + 21, 3), degree: p.education, major: "การจัดการสำนักงาน", school: `วิทยาลัยอาชีวศึกษา${home[2]} (สมมติ)` }
      : { level: "ปริญญาตรี", from: ym(bornBe + 19, 6), to: ym(bornBe + 23, 3), degree: bachelor, major: majorOf(bachelor), school: uni },
  ]
  if (master) education.push({ level: "ปริญญาโท", from: ym(bornBe + 26, 6), to: ym(bornBe + 28, 5), degree: p.education, major: majorOf(p.education), school: uni })
  return {
    prefix, firstName, middleName: "", lastName,
    nationalId: mockNationalId(rnd),
    bornAt: p.bornAt,
    homeAddress: { line: `${between(rnd, 1, 220)} หมู่ที่ ${between(rnd, 1, 12)}`, subdistrict: home[0], district: home[1], province: home[2], postcode: home[3] },
    currentAddress: { line: `${between(rnd, 1, 99)}/${between(rnd, 1, 40)} ${pick(rnd, ROADS)}`, subdistrict: now[0], district: now[1], province: "กรุงเทพมหานคร", postcode: now[2] },
    // every invented person has a portrait (the hand-written staff their own, the others one from the pool), and it is
    // the photo of their record too
    photo: p.avatar ? { url: `/avatars/pool/${p.avatar}.jpg`, dpi: 300 } : null,
    father: named("นาย", pick(rnd, FIRST_M), family),
    mother: named("นาง", pick(rnd, FIRST_F), family),
    spouse: married ? named(prefix === "นาย" ? "นาง" : "นาย", pick(rnd, prefix === "นาย" ? FIRST_F : FIRST_M), lastName) : { ...EMPTY_NAME },
    children,
    disability: "ไม่มี",
    education,
    licences: [],
  }
}
