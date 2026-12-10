// The structure and the establishment of สป.กค., taken from the office's own chart:
// "แผนภูมิโครงสร้างและอัตรากำลัง สำนักงานปลัดกระทรวงการคลัง" (11 pages, ข้อมูล ณ วันที่ 14 พฤศจิกายน 2565), the file the
// SA team pointed at on 9 Dec 2569. Units, their order, the posts of civil servants by line and level, and the counts
// of พนักงานราชการ / ลูกจ้างประจำ / ลูกจ้างชั่วคราว per unit are the chart's.
//
// What is NOT the chart's, and stays demo data: position numbers (the chart names only two, 151 and 200), which post
// is vacant, who holds a post, and which level a post with a range (ปก./ชก.) stands at today.
//
// The chart's own figures do not add up in one place: page 9 heads สำนักตรวจสอบและประเมินผล with "ขรก. 22" while the
// posts drawn under it come to 21, so the office's total of 232 is 231 here. The posts drawn are what is seeded.

export interface UnitSeed {
  id: string
  parentId: string | null
  name: string
  kind: string
  headTitle: string
  headPosNo: string | null
  /** พนักงานราชการ · ลูกจ้างประจำ · ลูกจ้างชั่วคราว (เงินนอกงบประมาณ), where the chart gives them. */
  staff: { emp: number; perm: number; temp: number } | null
}
export interface PostSeed {
  no: string
  title: string
  level: string
  unitId: string
  roleTitle: string | null
  occupantId: string | null
  blockNote: string | null
}
/** A post held by a generated member of staff: the profile module invents the person from the post. */
export interface StaffSlot {
  id: string
  title: string
  level: string
  /** Heads the unit: a little older, a little longer in service. */
  head: boolean
}

export const CHART_SOURCE = { name: "แผนภูมิโครงสร้างและอัตรากำลัง สำนักงานปลัดกระทรวงการคลัง", asOf: "2022-11-14" }

// ── a small language for writing the chart down ────────────────────────────────────────────────
interface P {
  title: string
  level: string
  role?: string
  /** A fixed position number: the two the chart names, and the posts the demo's stories stand on. */
  no?: string
  /** A named person of the staff seed, null for a vacant post; left out, the holder is generated. */
  who?: string | null
  block?: string
  head?: boolean
  /** A name other seeds find this post by. */
  tag?: string
}
interface U {
  id: string
  kind: string
  name: string
  /** As the chart writes the head's box; left out, it is the head post's own title. */
  headTitle?: string
  staff?: [number, number, number]
  /** First position number of the block of a top-level unit. */
  base?: number
  headTag?: string
  posts?: P[]
  units?: U[]
}

const one = (title: string, level: string, more: Omit<P, "title" | "level"> = {}): P => ({ title, level, ...more })
const head = (title: string, level: string, more: Omit<P, "title" | "level"> = {}): P => ({ title, level, head: true, ...more })
/** n posts of a range (ปก./ชก. or ปง./ชง.): the upper level for the first half, the entry level for the rest. */
function range(n: number, title: string, upper: string, entry: string): P[] {
  return Array.from({ length: n }, (_, i) => ({ title, level: i < Math.ceil(n / 2) ? upper : entry }))
}
const ac = (n: number, title: string): P[] => range(n, title, "ชำนาญการ", "ปฏิบัติการ")
const gen = (n: number, title: string): P[] => range(n, title, "ชำนาญงาน", "ปฏิบัติงาน")

const PLAN = "นักวิเคราะห์นโยบายและแผน"
const COM = "นักวิชาการคอมพิวเตอร์"
const HRO = "นักทรัพยากรบุคคล"
const CLERK = "เจ้าพนักงานธุรการ"
const FIN = "นักวิชาการเงินและบัญชี"
const FINA = "เจ้าพนักงานการเงินและบัญชี"
const SUP = "นักวิชาการพัสดุ"
const SUPA = "เจ้าพนักงานพัสดุ"
const COMA = "เจ้าพนักงานเครื่องคอมพิวเตอร์"
const SP = "ชำนาญการพิเศษ"
const NO_BUDGET = "ตำแหน่งว่างไม่มีงบประมาณจ้าง"

const CHART: U = {
  id: "sp", kind: "สำนักงาน", name: "สำนักงานปลัดกระทรวงการคลัง", headTitle: "ปลัดกระทรวง", staff: [72, 11, 182], base: 1,
  posts: [
    head("ปลัดกระทรวงการคลัง", "บริหาร ระดับสูง", { who: "p17" }),
    one("รองปลัดกระทรวงการคลัง", "บริหาร ระดับสูง", { role: "รองปลัดกระทรวงการคลัง ด้านบริหาร", tag: "deputy-admin" }),
    ...Array.from({ length: 3 }, () => one("รองปลัดกระทรวงการคลัง", "บริหาร ระดับสูง")),
    ...Array.from({ length: 6 }, () => one("ผู้ตรวจราชการกระทรวงการคลัง", "บริหาร ระดับสูง")),
    one("ผู้ช่วยปลัดกระทรวงการคลัง", "บริหาร ระดับต้น"),
    one("นักวิชาการคลัง", "ทรงคุณวุฒิ", { role: "ที่ปรึกษาการคลัง" }),
    one("นิติกร", "ทรงคุณวุฒิ", { role: "ที่ปรึกษากฎหมาย" }),
    one(COM, "ทรงคุณวุฒิ", { role: "ที่ปรึกษาด้านเทคโนโลยีสารสนเทศและการสื่อสาร" }),
    one(PLAN, "ทรงคุณวุฒิ", { role: "ที่ปรึกษาด้านนโยบายและยุทธศาสตร์" }),
  ],
  units: [
    {
      id: "kpr", kind: "กลุ่ม", name: "กลุ่มพัฒนาระบบบริหาร", staff: [2, 0, 6], base: 144,
      posts: [head(PLAN, "เชี่ยวชาญ"), one(PLAN, SP), ...ac(5, PLAN), one(CLERK, "ชำนาญงาน", { no: "151", tag: "h2" })],
    },
    {
      id: "kkm", kind: "กลุ่ม", name: "กลุ่มกฎหมาย", staff: [2, 0, 11], base: 501,
      posts: [
        head("นิติกร", "เชี่ยวชาญ"),
        one("นิติกร", SP, { no: "501", who: "p10" }),
        one("นิติกร", "ปฏิบัติการ", { no: "502", who: null }),
        one("นิติกร", "ปฏิบัติการ", { no: "503", who: "p11" }),
        ...ac(4, "นิติกร"),
        one(CLERK, "ปฏิบัติงาน"),
      ],
    },
    {
      id: "kts", kind: "กลุ่ม", name: "กลุ่มตรวจสอบภายใน", staff: [4, 0, 2], base: 701,
      posts: [
        head("นักวิชาการตรวจสอบภายใน", "เชี่ยวชาญ", { role: "ผู้ตรวจสอบภายในกระทรวง" }),
        one("นักวิชาการตรวจสอบภายใน", SP),
        one("นักวิชาการตรวจสอบภายใน", SP),
        ...ac(5, "นักวิชาการตรวจสอบภายใน"),
        one("นักวิชาการตรวจสอบภายใน", "ปฏิบัติการ", { who: null }),
        one(CLERK, "ชำนาญงาน"),
      ],
    },
    {
      id: "spt", kind: "ศูนย์", name: "ศูนย์ปฏิบัติการต่อต้านการทุจริต", headTitle: "รองปลัดกระทรวงการคลัง ด้านบริหาร (ปฏิบัติหน้าที่หัวหน้าศูนย์ฯ)", headTag: "deputy-admin", staff: [0, 0, 10], base: 901,
      units: [
        { id: "spt1", kind: "กลุ่มงาน", name: "กลุ่มงานป้องกันและปราบปรามการทุจริตและประพฤติมิชอบ", headTitle: "", posts: [one(PLAN, SP), ...ac(2, PLAN)] },
        { id: "spt2", kind: "กลุ่มงาน", name: "กลุ่มงานจริยธรรม", headTitle: "", posts: [one(PLAN, SP), one(PLAN, "ชำนาญการ")] },
      ],
    },
    {
      id: "ksn", kind: "กลุ่ม", name: "กลุ่มสารนิเทศการคลัง", staff: [8, 1, 7], base: 801,
      posts: [
        head(PLAN, "เชี่ยวชาญ"),
        one("นักประชาสัมพันธ์", SP),
        ...ac(5, "นักประชาสัมพันธ์"),
        one("นักประชาสัมพันธ์", "ปฏิบัติการ", { who: null, block: NO_BUDGET }),
        one("เจ้าพนักงานโสตทัศนศึกษา", "ชำนาญงาน"),
        one("เจ้าพนักงานเผยแพร่ประชาสัมพันธ์", "ปฏิบัติงาน"),
      ],
    },
    {
      id: "sbk", kind: "สำนัก", name: "สำนักบริหารกลาง", headTitle: "ผู้อำนวยการ สูง", staff: [27, 6, 57], base: 201,
      posts: [head("ผู้อำนวยการสำนักบริหารกลาง", "อำนวยการ ระดับสูง", { no: "201", who: "p04" })],
      units: [
        {
          id: "sbk1", kind: "ส่วน", name: "ส่วนอำนวยการ", posts: [head("นักจัดการงานทั่วไป", SP)],
          units: [
            {
              id: "sbk1a", kind: "ฝ่าย", name: "ฝ่ายกิจกรรมพิเศษ", headTitle: "",
              posts: [one(PLAN, "ชำนาญการ"), one("นักจัดการงานทั่วไป", "ชำนาญการ"), one("นักจัดการงานทั่วไป", "ปฏิบัติการ", { no: "202", who: null }), ...gen(2, CLERK)],
            },
            { id: "sbk1b", kind: "ฝ่าย", name: "ฝ่ายช่วยอำนวยการ", headTitle: "", posts: [one("นักจัดการงานทั่วไป", "ชำนาญการ"), ...gen(3, CLERK)] },
          ],
        },
        {
          id: "sbk2", kind: "ส่วน", name: "ส่วนบริหารการคลัง", posts: [head(FIN, SP)],
          units: [
            { id: "sbk2a", kind: "ฝ่าย", name: "ฝ่ายการเงิน", headTitle: "", posts: [...ac(2, FIN), ...gen(5, FINA)] },
            { id: "sbk2b", kind: "ฝ่าย", name: "ฝ่ายบัญชี", headTitle: "", posts: [one(FIN, "ชำนาญการ"), one(FIN, "ปฏิบัติการ", { who: null }), ...gen(3, FINA)] },
            // 232 is the post of the seeded case that has already appointed someone (recruitment seed), so an e-record is under way from the start
            { id: "sbk2c", kind: "ฝ่าย", name: "ฝ่ายงบประมาณ", headTitle: "", posts: [one(FIN, "ชำนาญการ"), one(FIN, "ปฏิบัติการ", { no: "232", who: null }), ...gen(2, FINA)] },
          ],
        },
        {
          id: "sbk3", kind: "ส่วน", name: "ส่วนบริหารการพัสดุ", posts: [head(SUP, SP)],
          units: [
            {
              id: "sbk3a", kind: "ฝ่าย", name: "ฝ่ายการพัสดุ", headTitle: "",
              posts: [one(SUP, "ชำนาญการ", { no: "221", who: "p12" }), one(SUP, "ปฏิบัติการ", { no: "222", who: "p13" }), ...ac(2, SUP), ...gen(3, SUPA)],
            },
            { id: "sbk3b", kind: "ฝ่าย", name: "ฝ่ายอาคารสถานที่และยานพาหนะ", headTitle: "", posts: [one(SUP, "ชำนาญการ"), ...gen(2, SUPA)] },
          ],
        },
        {
          id: "sbk4", kind: "ส่วน", name: "ส่วนบริหารทั่วไป", posts: [head(CLERK, "อาวุโส")],
          units: [
            {
              id: "sbk4a", kind: "ฝ่าย", name: "ฝ่ายสารบรรณ", headTitle: "",
              posts: [one(CLERK, "ชำนาญงาน", { no: "211", who: "p05" }), one(CLERK, "ปฏิบัติงาน", { no: "212", who: null }), ...gen(3, CLERK)],
            },
            { id: "sbk4b", kind: "ฝ่าย", name: "ฝ่ายธุรการ", headTitle: "", posts: [...gen(5, CLERK), one(CLERK, "ปฏิบัติงาน", { who: null, block: NO_BUDGET })] },
          ],
        },
      ],
    },
    {
      id: "stt", kind: "ศูนย์", name: "ศูนย์เทคโนโลยีสารสนเทศและการสื่อสาร", headTitle: "ผู้อำนวยการ (เฉพาะด้าน) สูง", staff: [4, 1, 33], base: 401,
      posts: [
        head("ผู้อำนวยการศูนย์เทคโนโลยีสารสนเทศและการสื่อสาร", "อำนวยการ ระดับสูง", { no: "401", who: "p15" }),
        one(COM, "เชี่ยวชาญ", { no: "402", who: null, role: "ผู้เชี่ยวชาญด้านพัฒนาระบบสารสนเทศการเงินการคลัง" }),
        one(COM, "เชี่ยวชาญ", { role: "ผู้เชี่ยวชาญด้านระบบเทคโนโลยีสารสนเทศคอมพิวเตอร์และเครือข่าย" }),
      ],
      units: [
        {
          id: "stt1", kind: "ส่วน", name: "ส่วนนโยบายและสนับสนุนด้านเทคโนโลยีสารสนเทศและการสื่อสาร", posts: [head(COM, SP)],
          units: [
            { id: "stt1a", kind: "ฝ่าย", name: "ฝ่ายวิเคราะห์นโยบายและแผน", headTitle: "", posts: ac(2, COM) },
            { id: "stt1b", kind: "ฝ่าย", name: "ฝ่ายพัฒนาบุคลากรด้านเทคโนโลยีสารสนเทศและการสื่อสาร", headTitle: "", posts: ac(2, COM) },
          ],
        },
        {
          id: "stt2", kind: "ส่วน", name: "ส่วนพัฒนาระบบงานประมวลผลข้อมูลและสารสนเทศ", posts: [head(COM, SP)],
          units: [
            { id: "stt2a", kind: "ฝ่าย", name: "ฝ่ายพัฒนาระบบบริหารงานสำนักงาน", headTitle: "", posts: [one(COM, "ชำนาญการ", { no: "411", who: "p08" }), one(COM, "ปฏิบัติการ", { no: "412", who: null })] },
            { id: "stt2b", kind: "ฝ่าย", name: "ฝ่ายพัฒนาระบบให้หน่วยงานในสังกัด", headTitle: "", posts: [one(COM, "ปฏิบัติการ", { no: "413", who: "p09" }), ...ac(2, COM)] },
          ],
        },
        {
          id: "stt3", kind: "ส่วน", name: "ส่วนบริหารจัดการข้อมูลสารสนเทศกระทรวงการคลัง", posts: [head(COM, SP)],
          units: [
            { id: "stt3a", kind: "ฝ่าย", name: "ฝ่ายพัฒนาระบบและบริหารคลังข้อมูล", headTitle: "", posts: ac(3, COM) },
            { id: "stt3b", kind: "ฝ่าย", name: "ฝ่ายพัฒนาระบบข้อมูลและสารสนเทศ", headTitle: "", posts: ac(2, COM) },
          ],
        },
        {
          id: "stt4", kind: "ส่วน", name: "ส่วนบริหารและพัฒนาระบบเครื่องคอมพิวเตอร์", posts: [head(COM, SP)],
          units: [
            { id: "stt4a", kind: "ฝ่าย", name: "ฝ่ายระบบเครื่องคอมพิวเตอร์แม่ข่ายและฐานข้อมูล", headTitle: "", posts: [one(COM, "ชำนาญการ", { no: "200", tag: "h3" }), one(CLERK, "ชำนาญงาน")] },
            { id: "stt4b", kind: "ฝ่าย", name: "ฝ่ายระบบเครื่องคอมพิวเตอร์และบำรุงรักษา", headTitle: "", posts: [one(COMA, "อาวุโส"), one(COMA, "ชำนาญงาน")] },
          ],
        },
        {
          id: "stt5", kind: "ส่วน", name: "ส่วนพัฒนาระบบสารสนเทศ", posts: [head(COM, SP)],
          units: [
            { id: "stt5a", kind: "ฝ่าย", name: "ฝ่ายบริการอินเทอร์เน็ต", headTitle: "", posts: ac(2, COM) },
            { id: "stt5b", kind: "ฝ่าย", name: "ฝ่ายบริหารอินทราเน็ต", headTitle: "", posts: [one(COM, "ชำนาญการ")] },
          ],
        },
        {
          id: "stt6", kind: "ส่วน", name: "ส่วนบริหารระบบเครือข่ายและความมั่นคงปลอดภัย",
          posts: [head(COMA, "อาวุโส"), one(COMA, "ชำนาญงาน"), one(COM, "ชำนาญการ", { no: "421", who: "p16" }), one(COM, "ปฏิบัติการ", { no: "422", who: null }), one(COM, "ชำนาญการ")],
        },
        {
          id: "stt7", kind: "ส่วน", name: "ส่วนระบบการเงินการคลังภาครัฐแบบอิเล็กทรอนิกส์",
          posts: [head(COMA, "อาวุโส"), one(COM, "ชำนาญการ", { tag: "h5" }), ...ac(3, COM)],
        },
        { id: "stt8", kind: "ฝ่าย", name: "ฝ่ายบริหารงานทั่วไป", posts: [head(CLERK, "ชำนาญงาน"), ...gen(3, CLERK)] },
      ],
    },
    {
      id: "stp", kind: "สำนัก", name: "สำนักตรวจสอบและประเมินผล", headTitle: "ผู้อำนวยการ สูง", staff: [13, 2, 32], base: 601,
      posts: [
        head("ผู้อำนวยการสำนักตรวจสอบและประเมินผล", "อำนวยการ ระดับสูง"),
        one(PLAN, "เชี่ยวชาญ", { role: "ผู้เชี่ยวชาญเฉพาะด้านกิจการพิเศษระบบการเงินการคลัง" }),
      ],
      units: [
        { id: "stp1", kind: "ส่วน", name: "ส่วนตรวจราชการ", posts: [head(PLAN, SP), ...ac(2, PLAN), one(CLERK, "ชำนาญงาน")] },
        { id: "stp2", kind: "ส่วน", name: "ส่วนพัฒนาระบบตรวจสอบ", posts: [head(PLAN, SP), ...ac(2, PLAN), one(CLERK, "ปฏิบัติงาน")] },
        { id: "stp3", kind: "ส่วน", name: "ส่วนแผนและประเมินผล", posts: [head(PLAN, SP), ...ac(3, PLAN), one(PLAN, "ปฏิบัติการ", { who: null }), one(CLERK, "ชำนาญงาน")] },
        { id: "stp4", kind: "ส่วน", name: "ส่วนรับเรื่องราวร้องทุกข์", posts: [head(PLAN, SP), ...ac(2, PLAN)] },
        { id: "stp5", kind: "ฝ่าย", name: "ฝ่ายบริหารงานทั่วไป", posts: [head(CLERK, "ชำนาญงาน"), one(CLERK, "ปฏิบัติงาน")] },
      ],
    },
    {
      id: "sny", kind: "สำนัก", name: "สำนักนโยบายและยุทธศาสตร์", headTitle: "ผู้อำนวยการ สูง", staff: [0, 0, 9], base: 301,
      posts: [head("ผู้อำนวยการสำนักนโยบายและยุทธศาสตร์", "อำนวยการ ระดับสูง", { no: "301", who: "p14" })],
      units: [
        { id: "sny1", kind: "ส่วน", name: "ส่วนยุทธศาสตร์ระดับกรม", posts: [head(PLAN, SP), ...ac(4, PLAN)] },
        {
          id: "sny2", kind: "ส่วน", name: "ส่วนยุทธศาสตร์ระดับกระทรวง",
          posts: [head(PLAN, SP, { no: "302", who: "p06" }), one(PLAN, SP), one(PLAN, "ปฏิบัติการ", { no: "303", who: "p07" }), ...ac(2, PLAN)],
        },
        { id: "sny3", kind: "ส่วน", name: "ส่วนสร้างสรรค์นวัตกรรมและขับเคลื่อนการเปลี่ยนแปลง", posts: [head(PLAN, SP), ...ac(3, PLAN)] },
        { id: "sny4", kind: "ฝ่าย", name: "ฝ่ายบริหารงานทั่วไป", posts: [head(CLERK, "ชำนาญงาน"), one(CLERK, "ปฏิบัติงาน")] },
      ],
    },
    {
      id: "sbc", kind: "สำนัก", name: "สำนักบริหารทรัพยากรบุคคล", headTitle: "ผู้อำนวยการ สูง", staff: [12, 1, 15], base: 101,
      posts: [
        head("ผู้อำนวยการสำนักบริหารทรัพยากรบุคคล", "อำนวยการ ระดับสูง", { no: "101", who: "p01" }),
        one("นิติกร", "เชี่ยวชาญ", { role: "ผู้เชี่ยวชาญด้านวินัยและจริยธรรม" }),
        one(HRO, "เชี่ยวชาญ", { role: "ผู้เชี่ยวชาญด้านบริหารทรัพยากรบุคคล" }),
      ],
      units: [
        {
          id: "sbc1", kind: "ส่วน", name: "ส่วนบริหารงานบุคคล",
          posts: [head(HRO, SP, { no: "102", who: "p02" }), one(HRO, "ชำนาญการ", { no: "103", who: "p03" }), one(HRO, "ปฏิบัติการ", { no: "104", who: null }), ...ac(7, HRO)],
        },
        { id: "sbc2", kind: "ส่วน", name: "ส่วนบริหารอัตรากำลัง", posts: [head(HRO, SP), ...ac(6, HRO)] },
        { id: "sbc3", kind: "ส่วน", name: "ส่วนพัฒนาบุคคล", posts: [head(HRO, SP), ...ac(6, HRO)] },
        { id: "sbc4", kind: "ส่วน", name: "ส่วนวินัยและคุณธรรม", posts: [head("นิติกร", SP), ...ac(7, "นิติกร"), one("นิติกร", "ปฏิบัติการ", { who: null })] },
        { id: "sbc5", kind: "ฝ่าย", name: "ฝ่ายบริหารงานทั่วไป", posts: [head(CLERK, "ชำนาญงาน"), ...gen(3, CLERK), one("เจ้าพนักงานโสตทัศนศึกษา", "ชำนาญงาน")] },
      ],
    },
  ],
}

// ── the chart, flattened ───────────────────────────────────────────────────────────────────────
const OPERATIONAL = /^(ปฏิบัติ|ชำนาญ|เชี่ยวชาญ|ทรงคุณวุฒิ|อาวุโส|ทักษะพิเศษ)/
const written = (p: P): string => (OPERATIONAL.test(p.level) ? `${p.title}${p.level}` : p.title)

function flatten(): { units: UnitSeed[]; posts: PostSeed[]; slots: StaffSlot[]; tags: Map<string, string> } {
  const units: UnitSeed[] = []
  const posts: PostSeed[] = []
  const slots: StaffSlot[] = []
  const tags = new Map<string, string>()
  const fixed = new Set<string>()
  const collect = (u: U): void => {
    for (const p of u.posts ?? []) if (p.no) fixed.add(p.no)
    u.units?.forEach(collect)
  }
  collect(CHART)

  /** Number every post of a block in the order the chart draws them, stepping over the fixed numbers. */
  const walk = (u: U, parentId: string | null, next: { n: number }): void => {
    const at = u.base ? { n: u.base } : next
    const unit: UnitSeed = { id: u.id, parentId, name: u.name, kind: u.kind, headTitle: u.headTitle ?? "", headPosNo: null, staff: u.staff ? { emp: u.staff[0], perm: u.staff[1], temp: u.staff[2] } : null }
    units.push(unit)
    for (const p of u.posts ?? []) {
      let no = p.no
      if (!no) {
        while (fixed.has(String(at.n))) at.n += 1
        no = String(at.n)
        at.n += 1
      }
      let occupantId: string | null = null
      if (p.who === undefined) {
        occupantId = `s${String(slots.length + 1).padStart(3, "0")}`
        slots.push({ id: occupantId, title: p.title, level: p.level, head: !!p.head })
      } else occupantId = p.who
      posts.push({ no, title: p.title, level: p.level, unitId: u.id, roleTitle: p.role ?? null, occupantId, blockNote: p.block ?? null })
      if (p.tag) tags.set(p.tag, no)
      if (p.head) {
        unit.headPosNo = no
        if (u.headTitle === undefined) unit.headTitle = written(p)
      }
    }
    u.units?.forEach((k) => walk(k, u.id, at))
  }
  walk(CHART, null, { n: 1 })
  // a head the chart borrows from another unit (the anti-corruption centre is headed by a deputy permanent secretary)
  const borrow = (u: U): void => {
    if (u.headTag) units.find((x) => x.id === u.id)!.headPosNo = tags.get(u.headTag) ?? null
    u.units?.forEach(borrow)
  }
  borrow(CHART)
  return { units, posts, slots, tags }
}

const FLAT = flatten()
export const UNITS_SEED: UnitSeed[] = FLAT.units
export const POSTS_SEED: PostSeed[] = FLAT.posts
export const STAFF_SLOTS: StaffSlot[] = FLAT.slots
const tagged = (tag: string): string => FLAT.tags.get(tag)!

// ── changes of the structure the chart itself notes ────────────────────────────────────────────
// The chart gives each change a resolution and an order with their dates, not the day it took effect; the day of the
// order is used as that day here, which is on or after the resolution, as ว 2/2558 ข้อ 11 asks.
export interface ChangeSeed {
  no: string
  kind: "move" | "retitle" | "restructure"
  unitId: string
  positionNo: string | null
  subject: string
  resolution: string
  order: string
  effectiveAt: string
  /** What the post was before the change, when the chart says it exactly: the chart can then be drawn as it was. */
  before: { unitId?: string; title?: string; level?: string } | null
  page: number
}
export const CHANGES_SEED: ChangeSeed[] = [
  {
    no: "H01", kind: "restructure", unitId: "sny", positionNo: null, page: 10,
    subject: "จัดโครงสร้างการแบ่งส่วนราชการภายใน และเกลี่ยอัตรากำลังพร้อมผู้ครองตำแหน่งของสำนักนโยบายและยุทธศาสตร์ จำนวน 6 ตำแหน่ง",
    resolution: "มติ อ.ก.พ. สำนักงานปลัดกระทรวงการคลัง ครั้งที่ 1/2561 เมื่อวันที่ 21 สิงหาคม 2561", order: "แผนภูมิไม่ได้ระบุเลขที่คำสั่ง", effectiveAt: "2018-08-21", before: null,
  },
  {
    no: "H02", kind: "move", unitId: "kpr", positionNo: tagged("h2"), page: 2,
    subject: "เกลี่ยอัตรากำลังเจ้าพนักงานธุรการ (ปง./ชง.) ตำแหน่งเลขที่ 151 จากสำนักตรวจสอบและประเมินผล ไปสังกัดกลุ่มพัฒนาระบบบริหาร",
    resolution: "มติ อ.ก.พ. สป.กค. ครั้งที่ 1/2562 เมื่อวันที่ 30 พฤษภาคม 2562", order: "คำสั่ง สป.กค. ที่ 699/2562 ลงวันที่ 28 มิถุนายน 2562 เรื่อง การเกลี่ยอัตรากำลังข้าราชการและแต่งตั้งข้าราชการให้ดำรงตำแหน่งของส่วนราชการที่กำหนดใหม่",
    effectiveAt: "2019-06-28", before: { unitId: "stp" },
  },
  {
    no: "H03", kind: "retitle", unitId: "stt4a", positionNo: tagged("h3"), page: 8,
    subject: "เปลี่ยนชื่อตำแหน่งในสายงาน โดยเปลี่ยนประเภทและระดับตำแหน่ง จากเจ้าพนักงานเครื่องคอมพิวเตอร์ (อว.) ตำแหน่งเลขที่ 200 เป็นนักวิชาการคอมพิวเตอร์ (ปก./ชก.)",
    resolution: "มติ อ.ก.พ. กระทรวงการคลัง ครั้งที่ 5/2564 เมื่อวันที่ 20 กันยายน 2564", order: "คำสั่ง สป.กค. ที่ 1073/2564 ลงวันที่ 30 กันยายน 2564 เรื่อง การเปลี่ยนชื่อตำแหน่งในสายงาน",
    effectiveAt: "2021-09-30", before: { title: COMA, level: "อาวุโส" },
  },
  {
    no: "H04", kind: "restructure", unitId: "kts", positionNo: null, page: 4,
    subject: "ปรับปรุงโครงสร้างการแบ่งงานภายใน และจัดบัญชีตำแหน่งของกลุ่มตรวจสอบภายใน ตามกฎกระทรวงแบ่งส่วนราชการสำนักงานปลัดกระทรวง กระทรวงการคลัง พ.ศ. 2551 จำนวน 10 ตำแหน่ง",
    resolution: "มติ อ.ก.พ. กระทรวงการคลัง ครั้งที่ 5/2564 เมื่อวันที่ 20 กันยายน 2564", order: "คำสั่ง สป.กค. ที่ 1074/2564 ลงวันที่ 30 กันยายน 2564 เรื่อง การจัดโครงสร้างแบ่งงานภายในและจัดบัญชีตำแหน่งของกลุ่มตรวจสอบภายใน",
    effectiveAt: "2021-09-30", before: null,
  },
  {
    no: "H05", kind: "move", unitId: "stt7", positionNo: tagged("h5"), page: 8,
    subject: "เกลี่ยอัตรากำลังตำแหน่งนักวิชาการคอมพิวเตอร์ (ปก./ชก.) จากส่วนบริหารจัดการข้อมูลสารสนเทศกระทรวงการคลัง ไปยังส่วนระบบการเงินการคลังภาครัฐแบบอิเล็กทรอนิกส์",
    resolution: "มติ อ.ก.พ. สป.กค. ครั้งที่ 1/2565 เมื่อวันที่ 31 มกราคม 2565", order: "คำสั่ง สป.กค. ที่ 447/2565 ลงวันที่ 26 เมษายน 2565",
    effectiveAt: "2022-04-26", before: { unitId: "stt3" },
  },
]
