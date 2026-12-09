// [mock] Staff of other departments of the Ministry of Finance, for the cross-department skill search.
// Every name is invented and every portrait is from the AI-generated pool; none is a real person.
// Skills overlap on purpose with those of สป.กค. staff (profile.seed.ts), so one search finds both.

export interface DeptInfo {
  key: string
  name: string
}

/** สป.กค. itself, then the departments the mock pool comes from. Keys rd / ex / cgd match OTHER_DEPTS. */
export const MOF_DEPTS: DeptInfo[] = [
  { key: "ops", name: "สำนักงานปลัดกระทรวงการคลัง" },
  { key: "rd", name: "กรมสรรพากร" },
  { key: "ex", name: "กรมสรรพสามิต" },
  { key: "cgd", name: "กรมบัญชีกลาง" },
  { key: "cd", name: "กรมศุลกากร" },
  { key: "td", name: "กรมธนารักษ์" },
]

export interface MockStaff {
  id: string
  name: string
  dept: string
  title: string
  unitName: string
  skills: string[]
  years: number
  /** Buddhist-era year of birth, for the age filter of the position matching. */
  bornBe: number
  /** Highest degree, read by the position matching. */
  education: string
  avatar: string
}

export const OTHER_DEPT_STAFF: MockStaff[] = [
  { id: "x01", name: "นางสาวปาริชาติ แสงอรุณ", dept: "rd", title: "นักทรัพยากรบุคคลชำนาญการ", unitName: "กองบริหารทรัพยากรบุคคล", skills: ["บริหารงานบุคคล", "สรรหาและบรรจุ", "วางแผนอัตรากำลัง"], years: 11, bornBe: 2533, education: "รัฐประศาสนศาสตรบัณฑิต", avatar: "prof-f-2" },
  { id: "x02", name: "นายธนกฤต วัฒนศิริ", dept: "rd", title: "นักวิชาการคอมพิวเตอร์ชำนาญการพิเศษ", unitName: "ศูนย์เทคโนโลยีสารสนเทศ", skills: ["วิเคราะห์ข้อมูล", "ฐานข้อมูล", "พัฒนาโปรแกรม"], years: 15, bornBe: 2529, education: "วิทยาศาสตรบัณฑิต (วิทยาการคอมพิวเตอร์)", avatar: "it-m-1" },
  { id: "x03", name: "นางวิไลวรรณ ศรีสมบูรณ์", dept: "rd", title: "นักวิชาการภาษีชำนาญการพิเศษ", unitName: "สำนักกฎหมาย", skills: ["ภาษีอากร", "กฎหมายปกครอง", "ร่างคำสั่ง"], years: 19, bornBe: 2524, education: "นิติศาสตรบัณฑิต", avatar: "dir-f-3" },
  { id: "x04", name: "นายชยพล รุ่งโรจน์", dept: "ex", title: "นักทรัพยากรบุคคลปฏิบัติการ", unitName: "กองบริหารทรัพยากรบุคคล", skills: ["ทะเบียนประวัติ", "สรรหาและบรรจุ"], years: 4, bornBe: 2542, education: "รัฐศาสตรบัณฑิต", avatar: "it-m-3" },
  { id: "x05", name: "นางสาวกมลชนก ทวีทรัพย์", dept: "ex", title: "นักวิเคราะห์นโยบายและแผนชำนาญการ", unitName: "กองยุทธศาสตร์และแผนงาน", skills: ["วิเคราะห์นโยบาย", "ติดตามประเมินผล", "วิเคราะห์ข้อมูล"], years: 9, bornBe: 2536, education: "เศรษฐศาสตรมหาบัณฑิต", avatar: "prof-f-1" },
  { id: "x06", name: "นายณัฐวุฒิ เจริญกิจ", dept: "ex", title: "นักวิชาการคอมพิวเตอร์ชำนาญการ", unitName: "ศูนย์เทคโนโลยีสารสนเทศและการสื่อสาร", skills: ["ความมั่นคงปลอดภัยสารสนเทศ", "เครือข่าย", "ศูนย์ข้อมูล"], years: 10, bornBe: 2534, education: "วิศวกรรมศาสตรบัณฑิต (คอมพิวเตอร์)", avatar: "it-m-2" },
  { id: "x07", name: "นางพรรณี อุดมสุข", dept: "cgd", title: "นักวิชาการเงินและบัญชีชำนาญการพิเศษ", unitName: "กองบัญชีภาครัฐ", skills: ["บัญชีภาครัฐ", "งบประมาณ", "ตรวจสอบภายใน"], years: 21, bornBe: 2522, education: "บัญชีมหาบัณฑิต", avatar: "exec-f-3" },
  { id: "x08", name: "นายศุภชัย ทองประเสริฐ", dept: "cgd", title: "นักวิชาการพัสดุชำนาญการ", unitName: "กองการพัสดุภาครัฐ", skills: ["จัดซื้อจัดจ้าง", "บริหารสัญญา", "กฎหมายปกครอง"], years: 12, bornBe: 2532, education: "บริหารธุรกิจบัณฑิต", avatar: "prof-m-1" },
  { id: "x09", name: "นางสาวสุนิสา บุญมา", dept: "cgd", title: "นักทรัพยากรบุคคลชำนาญการ", unitName: "กองบริหารทรัพยากรบุคคล", skills: ["บริหารงานบุคคล", "ประเมินผลการปฏิบัติราชการ", "วินัยข้าราชการ"], years: 8, bornBe: 2538, education: "ศิลปศาสตรบัณฑิต (จิตวิทยา)", avatar: "it-f-3" },
  { id: "x10", name: "นายอภิสิทธิ์ แก้วประเสริฐ", dept: "cd", title: "นักวิชาการศุลกากรชำนาญการ", unitName: "สำนักพิกัดอัตราศุลกากร", skills: ["พิกัดศุลกากร", "วิเคราะห์ข้อมูล", "จัดทำรายงาน"], years: 7, bornBe: 2539, education: "เศรษฐศาสตรบัณฑิต", avatar: "dir-m-1" },
  { id: "x11", name: "นางสาวรัชนีกร พึ่งทอง", dept: "cd", title: "นักวิชาการคอมพิวเตอร์ปฏิบัติการ", unitName: "ศูนย์เทคโนโลยีสารสนเทศและการสื่อสาร", skills: ["พัฒนาโปรแกรม", "ฐานข้อมูล", "บริหารโครงการไอที"], years: 3, bornBe: 2543, education: "วิทยาศาสตรบัณฑิต (เทคโนโลยีสารสนเทศ)", avatar: "it-f-2" },
  { id: "x12", name: "นายวีระพงษ์ สายบุญ", dept: "td", title: "นักวิเคราะห์นโยบายและแผนชำนาญการพิเศษ", unitName: "กองแผนงาน", skills: ["วางแผนยุทธศาสตร์", "บริหารโครงการ", "งบประมาณ"], years: 18, bornBe: 2525, education: "รัฐประศาสนศาสตรมหาบัณฑิต", avatar: "exec-m-3" },
  { id: "x13", name: "นางจันทร์เพ็ญ ศรีวงศ์", dept: "td", title: "นิติกรชำนาญการพิเศษ", unitName: "กองกฎหมาย", skills: ["กฎหมายปกครอง", "ตรวจร่างสัญญา", "วินัยข้าราชการ"], years: 16, bornBe: 2528, education: "นิติศาสตรมหาบัณฑิต", avatar: "dir-f-4" },
  { id: "x14", name: "นายกฤษดา มณีวงศ์", dept: "td", title: "นักทรัพยากรบุคคลชำนาญการพิเศษ", unitName: "กองบริหารทรัพยากรบุคคล", skills: ["วางแผนอัตรากำลัง", "บริหารงานบุคคล", "กฎหมายข้าราชการพลเรือน"], years: 17, bornBe: 2526, education: "รัฐประศาสนศาสตรมหาบัณฑิต", avatar: "dir-m-3" },
  { id: "x15", name: "นางสาวศศิธร ใจงาม", dept: "td", title: "นิติกรปฏิบัติการ", unitName: "กองกฎหมาย", skills: ["กฎหมายปกครอง", "วินัยข้าราชการ"], years: 3, bornBe: 2542, education: "นิติศาสตรบัณฑิต", avatar: "it-f-3" },
  { id: "x16", name: "นายพงศกร มีชัย", dept: "cgd", title: "เจ้าพนักงานธุรการปฏิบัติงาน", unitName: "สำนักงานเลขานุการกรม", skills: ["งานสารบรรณ", "จัดประชุม"], years: 5, bornBe: 2543, education: "ประกาศนียบัตรวิชาชีพชั้นสูง", avatar: "prof-m-2" },
]
