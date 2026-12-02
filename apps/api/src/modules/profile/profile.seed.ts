// Fictional staff for the demo. No name here belongs to a real person.
export interface PersonSeed {
  id: string
  name: string
  bornBe: number
  startedAt: string
  education: string
  skills: string[]
  otherDept: string | null
  promotedTo: string | null
  /** File name in apps/web/public/avatars/pool (AI-generated portraits ported from the MFA POC). */
  avatar: string
}

export const PEOPLE_SEED: PersonSeed[] = [
  { id: "p01", name: "นางกัลยา บุญเรืองรัตน์", bornBe: 2510, startedAt: "1995-06-01", education: "รัฐประศาสนศาสตรมหาบัณฑิต", skills: ["บริหารงานบุคคล", "กฎหมายข้าราชการพลเรือน", "วางแผนอัตรากำลัง"], otherDept: "cgd", promotedTo: "อำนวยการ", avatar: "exec-f-2" },
  { id: "p02", name: "นายวรเมธ จันทร์ประเสริฐ", bornBe: 2518, startedAt: "2003-10-01", education: "รัฐศาสตรบัณฑิต", skills: ["สรรหาและบรรจุ", "ทะเบียนประวัติ"], otherDept: null, promotedTo: "ชำนาญการพิเศษ", avatar: "dir-m-1" },
  { id: "p03", name: "นางสาวพิมพ์ชนก ศรีวรากร", bornBe: 2531, startedAt: "2014-04-16", education: "บริหารธุรกิจบัณฑิต", skills: ["ทะเบียนประวัติ", "ประเมินผลการปฏิบัติราชการ"], otherDept: null, promotedTo: "ชำนาญการ", avatar: "prof-f-2" },
  { id: "p04", name: "นายปกรณ์ ศักดิ์สุนทร", bornBe: 2512, startedAt: "1996-02-01", education: "ศิลปศาสตรมหาบัณฑิต", skills: ["บริหารงานทั่วไป", "จัดประชุม", "งบประมาณ"], otherDept: null, promotedTo: "อำนวยการ", avatar: "exec-m-1" },
  { id: "p05", name: "นางสุภาวดี แก้วมณีโชติ", bornBe: 2511, startedAt: "1993-08-02", education: "ประกาศนียบัตรวิชาชีพชั้นสูง", skills: ["งานสารบรรณ", "จัดเก็บเอกสาร"], otherDept: null, promotedTo: "ชำนาญงาน", avatar: "exec-f-1" },
  { id: "p06", name: "นายธีรภัทร อินทรสุวรรณ", bornBe: 2520, startedAt: "2004-11-01", education: "เศรษฐศาสตรมหาบัณฑิต", skills: ["วิเคราะห์นโยบาย", "งบประมาณ", "ติดตามประเมินผล"], otherDept: "rd", promotedTo: "ชำนาญการพิเศษ", avatar: "dir-m-2" },
  { id: "p07", name: "นางสาวณิชาภา วงศ์ทองดี", bornBe: 2538, startedAt: "2021-07-01", education: "เศรษฐศาสตรบัณฑิต", skills: ["วิเคราะห์ข้อมูล", "จัดทำรายงาน"], otherDept: null, promotedTo: null, avatar: "prof-f-1" },
  { id: "p08", name: "นายอนุชา พรหมวิเศษ", bornBe: 2527, startedAt: "2011-03-01", education: "วิทยาศาสตรบัณฑิต (วิทยาการคอมพิวเตอร์)", skills: ["ดูแลระบบ", "ความมั่นคงปลอดภัยสารสนเทศ"], otherDept: "ex", promotedTo: "ชำนาญการ", avatar: "it-m-2" },
  { id: "p09", name: "นางสาวชลธิชา เพชรรุ่งเรือง", bornBe: 2540, startedAt: "2023-01-16", education: "วิศวกรรมศาสตรบัณฑิต (คอมพิวเตอร์)", skills: ["พัฒนาโปรแกรม", "ฐานข้อมูล"], otherDept: null, promotedTo: null, avatar: "it-f-2" },
  { id: "p10", name: "นายกิตติพัฒน์ มั่นคงสกุล", bornBe: 2519, startedAt: "2002-05-03", education: "นิติศาสตรมหาบัณฑิต", skills: ["ร่างคำสั่ง", "กฎหมายปกครอง"], otherDept: null, promotedTo: "ชำนาญการพิเศษ", avatar: "dir-m-4" },
  { id: "p11", name: "นางรัตนาภรณ์ ทองสัมฤทธิ์", bornBe: 2536, startedAt: "2019-09-02", education: "นิติศาสตรบัณฑิต", skills: ["ตรวจร่างสัญญา", "วินัยข้าราชการ"], otherDept: null, promotedTo: null, avatar: "dir-f-1" },
  { id: "p12", name: "นายสุรเชษฐ์ วงศ์ไพบูลย์", bornBe: 2524, startedAt: "2008-06-02", education: "บริหารธุรกิจบัณฑิต", skills: ["จัดซื้อจัดจ้าง", "บริหารสัญญา"], otherDept: null, promotedTo: "ชำนาญการ", avatar: "prof-m-2" },
  { id: "p13", name: "นางสาวอรอุมา ศิริโชคชัย", bornBe: 2539, startedAt: "2022-03-01", education: "บัญชีบัณฑิต", skills: ["ทะเบียนพัสดุ", "ตรวจรับ"], otherDept: null, promotedTo: null, avatar: "it-f-1" },
  { id: "p14", name: "นายประเสริฐ ธรรมรักษ์วงศ์", bornBe: 2511, startedAt: "1994-10-03", education: "เศรษฐศาสตรมหาบัณฑิต", skills: ["วางแผนยุทธศาสตร์", "งบประมาณ", "บริหารโครงการ"], otherDept: null, promotedTo: "อำนวยการ", avatar: "exec-m-2" },
  { id: "p15", name: "นางดวงพร กิตติวัฒนากูล", bornBe: 2516, startedAt: "2000-04-03", education: "วิทยาศาสตรมหาบัณฑิต (เทคโนโลยีสารสนเทศ)", skills: ["บริหารโครงการไอที", "สถาปัตยกรรมระบบ"], otherDept: null, promotedTo: "อำนวยการ", avatar: "dir-f-3" },
  { id: "p16", name: "นายภาณุวัฒน์ สุวรรณเกษม", bornBe: 2528, startedAt: "2012-08-01", education: "วิศวกรรมศาสตรบัณฑิต (คอมพิวเตอร์)", skills: ["เครือข่าย", "ศูนย์ข้อมูล"], otherDept: null, promotedTo: "ชำนาญการ", avatar: "it-m-1" },
]
