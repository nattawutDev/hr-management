// [mock] (ค) Special selection: the people and the criteria behind the SANHA guide's screens 03 and 03b.
// Every name is invented; none is a real person. The real criteria are set per post by the committee.

export const EXPERT_FIELD = "ด้านความมั่นคงปลอดภัยไซเบอร์"
/** Step 1: every one must be met, or the applicant goes no further. */
export const EXPERT_MUSTS = [
  "ปริญญาโทขึ้นไปด้านคอมพิวเตอร์หรือความมั่นคงปลอดภัยสารสนเทศ และประสบการณ์ 10 ปีขึ้นไป",
  "ใบรับรองวิชาชีพด้านความมั่นคงปลอดภัยที่ยังไม่หมดอายุ อย่างน้อย 1 ใบ",
  "ประสบการณ์รับมือเหตุภัยคุกคามไซเบอร์ระดับองค์กรอย่างน้อย 5 ปี",
]
/** Step 2: the committee scores each out of 100; the weights add up to 100. */
export const EXPERT_CRITERIA = [
  { label: "ผลงานและโครงการที่รับผิดชอบ", weight: 30 },
  { label: "ประสบการณ์เฉพาะทาง", weight: 30 },
  { label: "วิสัยทัศน์และการนำเสนอ", weight: 20 },
  { label: "ใบรับรอง / รางวัล", weight: 10 },
  { label: "ภาษาอังกฤษ", weight: 10 },
]
/** Everyone who applied; those not listed below failed a must-have. */
export const EXPERT_APPLICANTS = 23
/** How many of the best the committee calls to interview. */
export const EXPERT_INTERVIEWS = 3

export interface MockExpert {
  key: string
  name: string
  background: string
  education: string
  skills: string[]
  bornBe: number
  works: number
  years: number
  /** One score per criterion, in the order of EXPERT_CRITERIA. */
  scores: number[]
}

export const EXPERTS: MockExpert[] = [
  { key: "e1", name: "นายภูริวัจน์ เกียรติไพศาลกุล", background: "ปร.ด. วิทยาการคอมพิวเตอร์ · หัวหน้าศูนย์ปฏิบัติการความมั่นคงปลอดภัย ภาคการเงิน", education: "ปรัชญาดุษฎีบัณฑิต (วิทยาการคอมพิวเตอร์)", skills: ["ความมั่นคงปลอดภัยสารสนเทศ", "สถาปัตยกรรมระบบ", "บริหารโครงการไอที"], bornBe: 2524, works: 14, years: 12, scores: [95, 92, 88, 85, 90] },
  { key: "e2", name: "นางสาวนลินทิพย์ วรโชติพัฒน์", background: "ปร.ด. ความมั่นคงปลอดภัยสารสนเทศ · ผู้เชี่ยวชาญ หน่วยงานกำกับดูแล", education: "ปรัชญาดุษฎีบัณฑิต (ความมั่นคงปลอดภัยสารสนเทศ)", skills: ["ความมั่นคงปลอดภัยสารสนเทศ", "เครือข่าย", "วิเคราะห์ข้อมูล"], bornBe: 2526, works: 9, years: 11, scores: [85, 90, 88, 80, 92] },
  { key: "e3", name: "นายธนดล ศิริวัฒนเมธา", background: "วศ.ม. วิศวกรรมคอมพิวเตอร์ · อาจารย์มหาวิทยาลัยและที่ปรึกษา", education: "วิศวกรรมศาสตรมหาบัณฑิต (คอมพิวเตอร์)", skills: ["ความมั่นคงปลอดภัยสารสนเทศ", "ศูนย์ข้อมูล", "ดูแลระบบ"], bornBe: 2520, works: 18, years: 15, scores: [96, 85, 75, 82, 78] },
  { key: "e4", name: "นายกัมพล อัศวเมธากุล", background: "วท.ม. เทคโนโลยีสารสนเทศ · นักวิชาการคอมพิวเตอร์ชำนาญการพิเศษ ส่วนราชการอื่น", education: "วิทยาศาสตรมหาบัณฑิต (เทคโนโลยีสารสนเทศ)", skills: ["ความมั่นคงปลอดภัยสารสนเทศ", "ดูแลระบบ"], bornBe: 2523, works: 6, years: 13, scores: [78, 84, 72, 76, 74] },
  { key: "e5", name: "นางสาวพัชรินทร์ จิรโชติวงศ์", background: "ปร.ด. วิทยาการคอมพิวเตอร์ · องค์การระหว่างประเทศ", education: "ปรัชญาดุษฎีบัณฑิต (วิทยาการคอมพิวเตอร์)", skills: ["ความมั่นคงปลอดภัยสารสนเทศ", "วิเคราะห์ข้อมูล"], bornBe: 2528, works: 5, years: 10, scores: [72, 76, 74, 70, 78] },
]

export interface MockScholar {
  id: string
  name: string
  fund: string
  /** The unit the scholarship contract binds the scholar to (org_unit.id). */
  unitId: string
  degree: string
  education: string
  school: string
  graduated: string
  bondYears: number
  /** Line of work the degree leads to (a position title without its level). */
  line: string
  /** 0–10: how well the studies went, the last part of the fit. */
  merit: number
  bornBe: number
  skills: string[]
}

export const SCHOLARS: MockScholar[] = [
  { id: "g1", name: "นางสาวณัฐณิชา พงศ์พิทักษ์ธรรม", fund: "ทุนรัฐบาล (ก.พ.)", unitId: "stt", degree: "ป.โท Computer Science", education: "วิทยาศาสตรมหาบัณฑิต (วิทยาการคอมพิวเตอร์)", school: "University of Edinburgh · สหราชอาณาจักร", graduated: "ก.ย. 2569", bondYears: 4, line: "นักวิชาการคอมพิวเตอร์", merit: 7, bornBe: 2543, skills: ["พัฒนาโปรแกรม", "วิเคราะห์ข้อมูล", "ฐานข้อมูล"] },
  { id: "g2", name: "นายธีรเดช อนันตศิริกุล", fund: "ทุนกระทรวงการคลัง", unitId: "kkm", degree: "ป.โท Public Law", education: "นิติศาสตรมหาบัณฑิต", school: "University of Melbourne · ออสเตรเลีย", graduated: "ส.ค. 2569", bondYears: 4, line: "นิติกร", merit: 4, bornBe: 2542, skills: ["กฎหมายปกครอง", "ตรวจร่างสัญญา"] },
  { id: "g3", name: "นางสาวกานต์ธิดา วรรณศิลป์ชัย", fund: "ทุนรัฐบาล (ก.พ.)", unitId: "sny", degree: "ป.โท Public Policy", education: "ศิลปศาสตรมหาบัณฑิต (นโยบายสาธารณะ)", school: "National University of Singapore · สิงคโปร์", graduated: "มิ.ย. 2569", bondYears: 4, line: "นักวิเคราะห์นโยบายและแผน", merit: 6, bornBe: 2543, skills: ["วิเคราะห์นโยบาย", "วิเคราะห์ข้อมูล"] },
  { id: "g4", name: "นายปัณณวัฒน์ จิตต์เกษมสุข", fund: "ทุนกระทรวงการคลัง", unitId: "sbc", degree: "ป.โท Human Resource Management", education: "วิทยาศาสตรมหาบัณฑิต (การจัดการทรัพยากรมนุษย์)", school: "University of Manchester · สหราชอาณาจักร", graduated: "ก.ค. 2569", bondYears: 4, line: "นักทรัพยากรบุคคล", merit: 5, bornBe: 2542, skills: ["บริหารงานบุคคล", "สรรหาและบรรจุ"] },
]
