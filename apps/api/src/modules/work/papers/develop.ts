// The papers of พัฒนาบุคลากร, ทดลองปฏิบัติหน้าที่ราชการ, ระบบ HiPPS and บริหารวงเงินและค่าตอบแทน: a request to attend
// training and the order that sends the person, the report back; the probation's assignment form after the form of
// the OCSC's rules on probation, the committee's order, the chair's report and the order that follows; HiPPS's
// announcement, orders and letters to the OCSC; the salary order with its attached list. [mock] Courses, costs,
// salaries and other people's details are invented where the work recorded none; the attached lists name people of
// the chart.
import { type DocSampleDto, periodOf, planCost } from "@mofhr/contracts"
import { leftOut, salaryOf } from "../boards/pay"
import { HR, HR_HEAD, OFFICE, PERM_SEC, type PaperCtx, type SystemPapers, after, fiscalOf, headOf, issued, letterNo, longDate, nameOf, on, orderNo, ownPost, received, val, whoIs, yearOf } from "./paper"

const ACT = "พระราชบัญญัติระเบียบข้าราชการพลเรือน พ.ศ. 2551"
const COURSE = (c: PaperCtx): string => val(c, "หลักสูตร", "การวิเคราะห์ข้อมูลเพื่อการตัดสินใจเชิงนโยบาย (Data Analytics for Policy)")
const INSTITUTE = (c: PaperCtx): string => val(c, "สถาบัน", "สถาบันพัฒนาข้าราชการพลเรือน สำนักงาน ก.พ.")

/** A sum in baht, written with commas. The salary itself is `salaryOf` ([mock], shared with the board of the system). */
const baht = (n: number): string => n.toLocaleString("en-US")

// ── พัฒนาบุคลากร ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Whether the plan was made by choosing (box A10): its course, days, hours and cost are then the papers' own. */
const planned = (c: PaperCtx): boolean => !!c.values["หลักสูตร"]
/** The days of the course: those of the plan; [mock] a month after the request where the plan gives them in words. */
function trainingDays(c: PaperCtx): string {
  const d = periodOf(c.values["ระยะเวลา"])
  if (!d) return `ระหว่างวันที่ ${after(c, "A16", 30)} ถึงวันที่ ${after(c, "A16", 32)}`
  return d.from === d.to ? `ในวันที่ ${longDate(d.from)}` : `ระหว่างวันที่ ${longDate(d.from)} ถึงวันที่ ${longDate(d.to)}`
}
/** What it costs: as the request records it, else as the plan did. */
function trainingCost(c: PaperCtx): string {
  const fee = planCost(val(c, "ค่าลงทะเบียน", planned(c) ? String(planCost(c.values["ค่าใช้จ่าย"])) : "8,500"))
  const travel = planCost(val(c, "ค่าเดินทาง", planned(c) ? "0" : "600"))
  const sums = [fee ? `ค่าลงทะเบียน ${baht(fee)} บาท` : "", travel ? `ค่าเดินทาง ${baht(travel)} บาท` : ""].filter(Boolean)
  return sums.length ? `โดยมี${sums.join(" และ")} เบิกจ่ายจากงบประมาณพัฒนาบุคลากรรายบุคคล` : "โดยไม่มีค่าใช้จ่าย"
}

/** Box A16: the person asks to attend a course, with what it costs. */
function trainingRequest(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "บันทึกขออนุมัติเข้ารับการฝึกอบรม", no: letterNo(c, "A16", "กค 0205"), date: longDate(c.day("A16")), from: c.person?.unit ?? OFFICE, to: headOf(c),
    subject: `ขออนุมัติเข้ารับการฝึกอบรมหลักสูตร${COURSE(c)}`,
    body: [
      `ด้วย${INSTITUTE(c)} จัดฝึกอบรมหลักสูตร${COURSE(c)} ${trainingDays(c)} ซึ่งตรงกับสมรรถนะที่ต้องพัฒนาตามแผนพัฒนารายบุคคล (IDP) ของข้าพเจ้า`,
      `ข้าพเจ้า ${whoIs(c)} จึงขออนุมัติเข้ารับการฝึกอบรมดังกล่าว ${trainingCost(c)}`,
      "จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติ",
    ],
    signer: ownPost(c), stamp: null,
  }
  return [box === "A16" && !c.done ? d : received({ ...d, signed: true }, c, "สบค.", "A16")]
}

/** Box A18: the order that sends the person to the course. */
function trainingOrder(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งให้ไปฝึกอบรม", no: orderNo(c, "A18", 500), date: longDate(c.day("A18")), from: OFFICE, to: "",
    subject: `ให้ข้าราชการเข้ารับการฝึกอบรมหลักสูตร${COURSE(c)}`,
    body: [
      `ด้วย${INSTITUTE(c)} จัดฝึกอบรมหลักสูตร${COURSE(c)} ${trainingDays(c)}`,
      `เพื่อให้เป็นไปตามแผนพัฒนาบุคลากรประจำปีงบประมาณ พ.ศ. ${fiscalOf(c.day("A18"))} จึงให้ ${whoIs(c)} เข้ารับการฝึกอบรมหลักสูตรดังกล่าว โดยให้เบิกค่าใช้จ่ายจากงบประมาณพัฒนาบุคลากรของ${OFFICE} และเมื่อเสร็จสิ้นการฝึกอบรมแล้วให้รายงานผลภายใน 30 วัน`,
    ],
    signer: FOR_DEPUTY, stamp: null,
  }
  return [box === "A18" && !c.done ? d : { ...issued(d), dir: "in" }]
}
const FOR_DEPUTY = "รองปลัดกระทรวงการคลัง ปฏิบัติราชการแทนปลัดกระทรวงการคลัง"

/** Box A24: the report after the course. */
function trainingReport(c: PaperCtx, box: string): DocSampleDto[] {
  const learnt = planned(c) && c.values["สมรรถนะ"]
    ? `ได้พัฒนาด้าน ${c.values["สมรรถนะ"].split(" · ").map((s) => `“${s}”`).join(" และ ")} ตามแผนพัฒนารายบุคคล (IDP) ซึ่งจะนำมาใช้ในงานที่รับผิดชอบต่อไป`
    : "ได้รับความรู้ด้านการจัดเตรียมข้อมูล การวิเคราะห์เชิงสถิติ และการนำเสนอข้อมูลเพื่อประกอบการตัดสินใจ ซึ่งจะนำมาใช้ในการจัดทำรายงานวิเคราะห์ของหน่วยงาน"
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "รายงานผลการฝึกอบรม", no: letterNo(c, "A24", "กค 0205"), date: longDate(c.day("A24")), from: c.person?.unit ?? OFFICE, to: headOf(c),
    subject: `รายงานผลการฝึกอบรมหลักสูตร${COURSE(c)}`,
    body: [
      `ตามคำสั่ง${OFFICE} ให้ข้าพเจ้าเข้ารับการฝึกอบรมหลักสูตร${COURSE(c)} ณ ${INSTITUTE(c)} รวม ${c.values["ชั่วโมง"] || "18"} ชั่วโมง นั้น`,
      `ข้าพเจ้าได้เข้ารับการฝึกอบรมครบตามหลักสูตรและผ่านการทดสอบหลังเรียน ${learnt}`,
      "จึงเรียนมาเพื่อโปรดทราบ พร้อมนี้ได้แนบวุฒิบัตรและแบบประเมินความพึงพอใจมาด้วยแล้ว",
    ],
    signer: ownPost(c), stamp: null,
  }
  return [box === "A24" && !c.done ? d : received({ ...d, signed: true }, c, "สบค.", "A24")]
}

/** Box A31: the year's report to the OCSC. */
function developReport(c: PaperCtx): DocSampleDto[] {
  const fy = fiscalOf(c.day("A31"))
  return [{
    dir: "out", form: "letter", label: "หนังสือรายงานผลการพัฒนาบุคลากร", no: letterNo(c, "A31"), date: longDate(c.day("A31")), from: OFFICE, to: "เลขาธิการ ก.พ.",
    subject: `รายงานผลการพัฒนาข้าราชการพลเรือน ประจำปีงบประมาณ พ.ศ. ${fy}`, attach: ["แบบรายงานผลการพัฒนาข้าราชการพลเรือน จำนวน 1 ชุด"],
    body: [`ตามที่สำนักงาน ก.พ. ขอให้ส่วนราชการรายงานผลการพัฒนาข้าราชการพลเรือนประจำปีงบประมาณ ภายในวันที่ 30 กันยายน นั้น`, `${OFFICE}ขอรายงานผลการพัฒนาข้าราชการพลเรือน ประจำปีงบประมาณ พ.ศ. ${fy} รายละเอียดตามสิ่งที่ส่งมาด้วย`, "จึงเรียนมาเพื่อโปรดทราบ"],
    signer: FOR_DEPUTY, stamp: null,
  }]
}

export const DEVELOP: SystemPapers = {
  ...on(["A16", "A17"], trainingRequest),
  ...on(["A18", "A20", "A21"], trainingOrder),
  ...on(["A24", "A25", "A26", "A27", "A28"], trainingReport),
  A31: developReport,
}

// ── ทดลองปฏิบัติหน้าที่ราชการ ──────────────────────────────────────────────────────────────────────────────────────

/** Box PRB-03: the order appointing the probation's committee of three. */
function probationCommittee(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งแต่งตั้งคณะกรรมการประเมินผล", no: orderNo(c, "PRB-03", 600), date: longDate(c.day("PRB-03")), from: OFFICE, to: "",
    subject: "แต่งตั้งคณะกรรมการประเมินผลการทดลองปฏิบัติหน้าที่ราชการ",
    body: [
      `ตามที่ ${whoIs(c)} ได้รับการบรรจุและแต่งตั้งเข้ารับราชการ และต้องทดลองปฏิบัติหน้าที่ราชการเป็นเวลา 6 เดือน ตามมาตรา 59 แห่ง${ACT}`,
      "จึงแต่งตั้งคณะกรรมการประเมินผลการทดลองปฏิบัติหน้าที่ราชการ ประกอบด้วย",
      `1. ${headOf(c)} ประธานกรรมการ`,
      "2. นางสาวกนกวรรณ ศรีสวัสดิ์ นักทรัพยากรบุคคลชำนาญการพิเศษ กรรมการ",
      "3. นายปิยะพงษ์ ทองดี เจ้าพนักงานธุรการชำนาญงาน ผู้ดูแลการทดลองปฏิบัติหน้าที่ราชการ กรรมการ",
      "ให้คณะกรรมการมีหน้าที่ประเมินผลการทดลองปฏิบัติหน้าที่ราชการตามหลักเกณฑ์และวิธีการที่ ก.พ. กำหนด",
    ],
    signer: FOR_DEPUTY, stamp: null,
  }
  return [box === "PRB-03" && !c.done ? d : { ...issued(d), dir: "in" }]
}

/** Box PRB-04: the assignment form, signed by the superior who assigns and by the person (PRB-05). */
function assignment(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "form", label: "แบบมอบหมายงาน", no: "แบบ ทป. 1", date: longDate(c.day("PRB-04")), from: c.person?.unit ?? OFFICE, to: nameOf(c),
    subject: "แบบมอบหมายงานในระหว่างทดลองปฏิบัติหน้าที่ราชการ",
    body: [
      `ชื่อผู้ทดลองปฏิบัติหน้าที่ราชการ ${nameOf(c)} ตำแหน่ง${c.person?.title ?? ""} สังกัด${c.person?.unit ?? ""}`,
      `ระยะเวลาทดลองปฏิบัติหน้าที่ราชการ 6 เดือน ตั้งแต่วันที่ ${after(c, "PRB-04", -3)} ถึงวันที่ ${after(c, "PRB-04", 178)} ผู้ดูแลการทดลองปฏิบัติหน้าที่ราชการ ${val(c, "ผู้ดูแล", "นายปิยะพงษ์ ทองดี")}`,
    ],
    table: {
      head: ["งานที่มอบหมาย", "เป้าหมาย", "ผลผลิตที่คาดหวัง", "ตัวชี้วัด"],
      rows: [
        [val(c, "งานหรือกิจกรรม", "รับ ลงทะเบียน และเสนอหนังสือราชการ"), "หนังสือทุกฉบับเข้าระบบในวันที่รับ", "ทะเบียนรับหนังสือครบถ้วน", "ร้อยละ 100 ภายในวันทำการ"],
        ["จัดเก็บและค้นหาเอกสาร", "ค้นหาได้ภายใน 10 นาที", "แฟ้มเรื่องตามหมวด", "ไม่มีเอกสารสูญหาย"],
        ["เตรียมการประชุมของฝ่าย", "เอกสารพร้อมก่อนประชุม 1 วัน", "วาระและรายงานการประชุม", "รายงานเสร็จใน 3 วันทำการ"],
      ],
    },
    signer: headOf(c), stamp: null,
    boxes: [
      { title: "ผู้รับมอบหมายงาน", lines: ["ได้รับทราบงานที่มอบหมายและเกณฑ์การประเมินแล้ว"], signer: c.person?.title ?? "ผู้ทดลองปฏิบัติหน้าที่ราชการ", signerName: nameOf(c), signed: c.passed("PRB-05") },
    ],
  }
  return [box === "PRB-04" && !c.done ? d : { ...d, signed: c.passed("PRB-04"), dir: "in" }]
}

/** Box PRB-13: the chair reports the result to the one who appointed the person. */
function chairReport(c: PaperCtx, box: string): DocSampleDto[] {
  const pass = !/ต่ำกว่า/.test(val(c, "ผลการประเมิน", "ไม่ต่ำกว่ามาตรฐาน"))
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "รายงานผลการประเมินการทดลองฯ", no: letterNo(c, "PRB-13", "กค 0201.3"), date: longDate(c.day("PRB-13")), from: HR, to: PERM_SEC,
    subject: `รายงานผลการประเมินการทดลองปฏิบัติหน้าที่ราชการของ ${nameOf(c)}`,
    body: [
      `ตามที่ได้แต่งตั้งคณะกรรมการประเมินผลการทดลองปฏิบัติหน้าที่ราชการของ ${whoIs(c)} นั้น`,
      `คณะกรรมการได้ประเมินผลครบตามหลักเกณฑ์แล้ว ทั้งด้านความรู้ ทักษะ สมรรถนะ และพฤติกรรม ผลการประเมิน${pass ? "ไม่ต่ำกว่ามาตรฐานที่กำหนด" : "ต่ำกว่ามาตรฐานที่กำหนด"}`,
      pass ? "จึงเรียนมาเพื่อโปรดพิจารณาสั่งให้ผู้นี้รับราชการต่อไป" : "จึงเรียนมาเพื่อโปรดพิจารณาสั่งให้ผู้นี้ออกจากราชการ ตามมาตรา 59 แห่งพระราชบัญญัติระเบียบข้าราชการพลเรือน พ.ศ. 2551",
    ],
    signer: "ประธานกรรมการประเมินผลการทดลองปฏิบัติหน้าที่ราชการ", stamp: null,
  }
  return [box === "PRB-13" && !c.done ? d : received({ ...d, signed: true }, c, "สป.กค.", "PRB-13")]
}

/** Box PRB-14 or PRB-16: the order that follows the report. */
function probationOrder(stay: boolean): (c: PaperCtx, box: string) => DocSampleDto[] {
  return (c, box) => {
    const at = stay ? "PRB-14" : "PRB-16"
    const d: DocSampleDto = {
      dir: "out", form: "order", label: stay ? "คำสั่งให้รับราชการต่อไป" : "คำสั่งให้ออกจากราชการ", no: orderNo(c, at, 600), date: longDate(c.day(at)), from: OFFICE, to: "",
      subject: stay ? `ให้ข้าราชการรับราชการต่อไป` : `ให้ข้าราชการออกจากราชการ`,
      body: stay
        ? [`ตามที่คณะกรรมการประเมินผลการทดลองปฏิบัติหน้าที่ราชการได้รายงานว่า ${whoIs(c)} มีผลการทดลองปฏิบัติหน้าที่ราชการไม่ต่ำกว่ามาตรฐานที่กำหนด`, `อาศัยอำนาจตามความในมาตรา 59 แห่ง${ACT} จึงให้ ${nameOf(c)} รับราชการต่อไป`]
        : [
            `ตามที่คณะกรรมการประเมินผลการทดลองปฏิบัติหน้าที่ราชการได้รายงานว่า ${whoIs(c)} มีผลการทดลองปฏิบัติหน้าที่ราชการต่ำกว่ามาตรฐานที่กำหนด`,
            `อาศัยอำนาจตามความในมาตรา 59 แห่ง${ACT} จึงให้ ${nameOf(c)} ออกจากราชการ ทั้งนี้ ตั้งแต่วันที่ ${after(c, at, 1)} เป็นต้นไป`,
            "ผู้ใดประสงค์จะอุทธรณ์คำสั่งนี้ ให้ยื่นอุทธรณ์ต่อคณะกรรมการพิทักษ์ระบบคุณธรรม (ก.พ.ค.) ภายใน 30 วันนับแต่วันที่ได้รับแจ้งคำสั่ง",
          ],
      signer: PERM_SEC, stamp: null,
    }
    return [box === at && !c.done ? d : { ...issued(d), dir: "in" }]
  }
}

export const PROBATION: SystemPapers = {
  "PRB-03": probationCommittee,
  ...on(["PRB-04", "PRB-05"], assignment),
  ...on(["PRB-13"], chairReport),
  ...on(["PRB-14", "PRB-15"], probationOrder(true)),
  ...on(["PRB-16", "PRB-17", "PRB-19"], (c, box) => (c.passed("PRB-16") || box === "PRB-16" ? probationOrder(false)(c, box) : probationOrder(true)(c, box))),
}

// ── HiPPS ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Box A05c: the office's announcement inviting applications. */
function hippsNotice(c: PaperCtx, box: string): DocSampleDto[] {
  const y = yearOf(c.day("A05c"))
  const d: DocSampleDto = {
    dir: "out", form: "notice", label: "ประกาศรับสมัครคัดเลือก", no: "", date: longDate(c.day("A05c")), from: OFFICE, to: "",
    subject: `รับสมัครคัดเลือกข้าราชการผู้มีผลสัมฤทธิ์สูง (HiPPS) ประจำปี พ.ศ. ${y}`,
    body: [
      `ด้วย${OFFICE}จะดำเนินการคัดเลือกข้าราชการผู้มีผลสัมฤทธิ์สูงในภาพรวม เพื่อเข้าสู่ระบบข้าราชการผู้มีผลสัมฤทธิ์สูง ตามหลักเกณฑ์และวิธีการที่ ก.พ. กำหนด`,
      "ผู้สมัครต้องเป็นข้าราชการตำแหน่งประเภทวิชาการ ระดับปฏิบัติการหรือชำนาญการ มีผลการประเมินการปฏิบัติราชการระดับดีเด่นติดต่อกันไม่น้อยกว่า 2 รอบ และผ่านการทดสอบสมรรถนะตามที่สำนักงาน ก.พ. กำหนด",
      `ผู้ประสงค์จะสมัครให้ยื่นใบสมัครผ่านระบบ ตั้งแต่วันที่ ${after(c, "A05c", 7)} ถึงวันที่ ${after(c, "A05c", 21)} การคัดเลือกพิจารณาจากผลงาน ศักยภาพ และการประเมินด้วยวิธีศูนย์ประเมิน รายละเอียดตามเอกสารแนบท้ายประกาศนี้`,
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [box === "A05c" && !c.done ? d : issued(d)]
}

/** Box C07: the order appointing the person to the senior professional level. */
function hippsAppoint(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งแต่งตั้ง", no: orderNo(c, "C07", 700), date: longDate(c.day("C07")), from: OFFICE, to: "",
    subject: "แต่งตั้งข้าราชการผู้มีผลสัมฤทธิ์สูงให้ดำรงตำแหน่งระดับชำนาญการพิเศษ",
    body: [
      `ตามที่ อ.ก.พ. กระทรวงการคลัง ได้มีมติให้ ${whoIs(c)} ซึ่งเป็นข้าราชการผู้มีผลสัมฤทธิ์สูง ได้รับการแต่งตั้งให้ดำรงตำแหน่งในระดับที่สูงขึ้น`,
      `อาศัยอำนาจตามความในมาตรา 57 แห่ง${ACT} จึงแต่งตั้ง ${nameOf(c)} ให้ดำรงตำแหน่ง${(c.person?.title ?? "").replace(/(ปฏิบัติการ|ชำนาญการ)$/, "")}ชำนาญการพิเศษ ตำแหน่งเลขที่ ${c.person?.postNo || "........"} ทั้งนี้ ตั้งแต่วันที่ ${after(c, "C07", 1)} เป็นต้นไป`,
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [box === "C07" && !c.done ? d : { ...issued(d), dir: "in" }]
}

/** Boxes B17, C08, C15: letters to the OCSC within a month of an order or of leaving the system. */
function hippsLetter(what: string, box: string): (c: PaperCtx) => DocSampleDto[] {
  return (c) => [{
    dir: "out", form: "letter", label: "หนังสือแจ้งสำนักงาน ก.พ.", no: letterNo(c, box), date: longDate(c.day(box)), from: OFFICE, to: "เลขาธิการ ก.พ.",
    subject: `แจ้ง${what}ของข้าราชการผู้มีผลสัมฤทธิ์สูง`,
    body: [`ด้วย${OFFICE}ได้${what} ${whoIs(c)} ซึ่งเป็นข้าราชการผู้มีผลสัมฤทธิ์สูง เมื่อวันที่ ${after(c, box, -3)}`, "จึงเรียนมาเพื่อโปรดทราบ และบันทึกในทะเบียนข้าราชการผู้มีผลสัมฤทธิ์สูงต่อไป"],
    signer: `${HR_HEAD} ปฏิบัติราชการแทนปลัดกระทรวงการคลัง`, stamp: null,
  }]
}

/** Box C11: the person asks to leave the HiPPS system. */
function hippsLeave(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "form", label: "หนังสือขอลาออกจากระบบ HiPPS", place: OFFICE, no: "", date: longDate(c.day("C11")), from: c.person?.unit ?? OFFICE, to: PERM_SEC,
    subject: "ขอลาออกจากระบบข้าราชการผู้มีผลสัมฤทธิ์สูง",
    body: [`ข้าพเจ้า ${whoIs(c)} ซึ่งเป็นข้าราชการผู้มีผลสัมฤทธิ์สูง รุ่นปี ${yearOf(c.day("C11")) - 2}`, `มีความประสงค์ขอลาออกจากระบบข้าราชการผู้มีผลสัมฤทธิ์สูง เนื่องจาก${val(c, "เหตุผล", "มีภาระครอบครัวที่ต้องดูแล ไม่สามารถหมุนเวียนงานตามกรอบการพัฒนาได้")} ตั้งแต่วันที่ ${after(c, "C11", 30)} เป็นต้นไป`],
    signer: ownPost(c), stamp: null, close: "ขอแสดงความนับถือ",
  }
  return [box === "C11" && !c.done ? d : received({ ...d, signed: true }, c, "สบค.", "C11")]
}

export const HIPPS: SystemPapers = {
  ...on(["A05c", "A06"], hippsNotice),
  C07: hippsAppoint,
  B17: hippsLetter("ออกคำสั่งเลื่อนเงินเดือนกรณีพิเศษ", "B17"),
  C08: (c, box) => [...hippsAppoint(c, box), ...hippsLetter("ออกคำสั่งแต่งตั้ง", "C08")(c)],
  ...on(["C11", "C12", "C13"], hippsLeave),
  C15: hippsLetter("การออกจากระบบ", "C15"),
}

// ── บริหารวงเงินและค่าตอบแทน ─────────────────────────────────────────────────────────────────────────────────────

/** How many lines of the attached list are drawn: an order of the whole office runs to nine sheets. */
const LISTED = 20

/** Box A15: the order raising salaries, with its attached list: everyone the round does not leave out. */
function salaryOrder(c: PaperCtx, box: string): DocSampleDto[] {
  const day = c.day("A15")
  const april = Number(day.slice(5, 7)) < 10 && Number(day.slice(5, 7)) >= 4
  const effective = april ? `1 ตุลาคม ${yearOf(day)}` : `1 เมษายน ${fiscalOf(day)}`
  // the executives at the head of the chart, the signer among them, come last
  const head = (level: string) => Number(level.startsWith("บริหาร"))
  const raised = (c.staff ?? c.roster)
    .filter((p) => !leftOut(p.id ?? p.name))
    .toSorted((a, b) => head(a.level) - head(b.level) || a.postNo.localeCompare(b.postNo, "th", { numeric: true }))
    .map((p, i) => {
      const base = salaryOf(p.postNo, p.level)
      const pct = [3, 2.5, 3.5, 2, 3, 2.5][i % 6]!
      return { p, base, pct, up: Math.round((base * pct) / 100 / 10) * 10 }
    })
  const sum = (f: (x: (typeof raised)[number]) => number) => baht(raised.reduce((a, x) => a + f(x), 0))
  const more = raised.length - LISTED
  const rows = [
    ...raised.slice(0, LISTED).map((x, i) => [String(i + 1), x.p.name, x.p.title, x.p.postNo, baht(x.base), `${x.pct}`, baht(x.up), baht(x.base + x.up)]),
    ...(more > 0 ? [["", `และอีก ${more} ราย ตามบัญชีฉบับเต็ม`, "", "", "", "", "", ""]] : []),
    ["", `รวม ${raised.length} ราย`, "", "", sum((x) => x.base), "", sum((x) => x.up), sum((x) => x.base + x.up)],
  ]
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งเลื่อนเงินเดือน", no: orderNo(c, "A15", 800), date: longDate(day), from: OFFICE, to: "",
    subject: "เลื่อนเงินเดือนข้าราชการพลเรือนสามัญ",
    body: [
      `อาศัยอำนาจตามความในมาตรา 57 และมาตรา 76 แห่ง${ACT} และกฎ ก.พ. ว่าด้วยการเลื่อนเงินเดือน พ.ศ. 2564 จึงเลื่อนเงินเดือนข้าราชการพลเรือนสามัญ จำนวน ${raised.length} ราย ตามบัญชีรายละเอียดแนบท้ายคำสั่งนี้`,
      `ทั้งนี้ ตั้งแต่วันที่ ${effective} เป็นต้นไป`,
    ],
    signer: PERM_SEC, stamp: null,
    annex: {
      title: `บัญชีรายละเอียดการเลื่อนเงินเดือนข้าราชการพลเรือนสามัญ แนบท้ายคำสั่ง${OFFICE} ${orderNo(c, "A15", 800)} ลงวันที่ ${longDate(day)}`,
      head: ["ลำดับ", "ชื่อ - สกุล", "ตำแหน่ง", "เลขที่ตำแหน่ง", "เงินเดือนเดิม", "ร้อยละ", "จำนวนเงินที่ได้เลื่อน", "เงินเดือนที่ได้รับ"],
      rows,
    },
  }
  return [box === "A15" && !c.done ? d : { ...issued(d), dir: "in" }]
}

/** Box B08A: the creditor agrees to stop deductions for a while; the person hands it in. */
function deferLetter(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "in", form: "letter", label: "หนังสือยินยอมพักชำระหนี้", no: `สอ.กค. ${300 + Number(c.no.replace(/\D/g, "").slice(-2) || 1)}/${yearOf(c.day("B08A"))}`, date: after(c, "B08A", -4),
    from: "สหกรณ์ออมทรัพย์กระทรวงการคลัง จำกัด", address: ["ถนนพระรามที่ 6 กรุงเทพมหานคร 10400"], to: HR_HEAD, signed: true,
    subject: `ยินยอมให้พักชำระหนี้ของ ${nameOf(c)}`,
    body: [
      `ด้วย ${whoIs(c)} สมาชิกเลขที่ 04512 ได้ขอพักชำระหนี้เงินกู้สามัญ สัญญาเลขที่ ${val(c, "เลขที่สัญญา", "สส. 2568/0931")} เนื่องจากมีภาระค่ารักษาพยาบาลของบิดา`,
      `สหกรณ์ฯ พิจารณาแล้วยินยอมให้พักชำระหนี้ตั้งแต่งวดเดือน${after(c, "B08A", 10).replace(/^\d+ /, "")} เป็นเวลา 3 งวด จึงขอให้งดหักเงินเดือนเพื่อชำระหนี้ของสมาชิกรายนี้ในงวดดังกล่าว`,
    ],
    signer: "ผู้จัดการสหกรณ์ออมทรัพย์กระทรวงการคลัง จำกัด", stamp: `สบค. รับที่ ${120 + Number(c.no.replace(/\D/g, "").slice(-2) || 1)}/${yearOf(c.day("B08A"))} วันที่ ${longDate(c.day("B08A"))}`,
  }]
}

export const PAY: SystemPapers = {
  ...on(["A14", "A15", "A15B"], salaryOrder),
  ...on(["B08A", "B08B"], deferLetter),
}
