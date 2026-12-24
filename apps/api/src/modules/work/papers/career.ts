// The papers of เส้นทางความก้าวหน้า, รับรองคุณวุฒิ, เครื่องราชอิสริยาภรณ์, การออกจากราชการ, บริหารกำลังคน and
// การโอนย้าย: the check of qualifications and the order that promotes; the request for a degree to be recognised, the
// letter to the OCSC and the order that adjusts the salary; the list of those nominated for a decoration (after the
// Cabinet Secretariat's form), the letter that sends it, the receipt and the return; a letter of resignation after the
// sample at the end of the OCSC's regulation on resignation (2560), the other papers of leaving and the order; the
// order on the year's posts with its list; the letters between agencies and the order that transfers or moves.
// [mock] Degrees, decorations, hospitals and agencies are invented where the work recorded none.
import type { DocSampleDto } from "@mofhr/contracts"
import { span } from "../boards/board.data"
import { F, IDEA_SHEET, WORK_SHEET, criteriaOf, standingOf } from "../career/career"
import { salaryOf } from "../boards/pay"
import { X, askedDay, byLaw, exitDay, purposeOf } from "../exit/exit"
import { K, NOMINATED, STRANGER, WITHIN, chosen, lineOf as moveLine, readPost, titleAt } from "../move/move"
import { DEPUTY, HR, HR_HEAD, OFFICE, PERM_SEC, type PaperCtx, type SystemPapers, after, careerOrderNo, exitOrderNo, fiscalOf, headOf, issued, letterNo, longDate, moveOrderNo, nameOf, on, orderNo, ownPost, received, val, whoIs, yearOf } from "./paper"

const ACT = "พระราชบัญญัติระเบียบข้าราชการพลเรือน พ.ศ. 2551"
const FOR_DEPUTY = "รองปลัดกระทรวงการคลัง ปฏิบัติราชการแทนปลัดกระทรวงการคลัง"
const FOR_HR = `${HR_HEAD} ปฏิบัติราชการแทนปลัดกระทรวงการคลัง`
/** The level a post goes up to: ปฏิบัติการ → ชำนาญการ → ชำนาญการพิเศษ; ปฏิบัติงาน → ชำนาญงาน → อาวุโส. */
const NEXT: [string, string][] = [["ชำนาญการพิเศษ", "เชี่ยวชาญ"], ["ชำนาญการ", "ชำนาญการพิเศษ"], ["ปฏิบัติการ", "ชำนาญการ"], ["ชำนาญงาน", "อาวุโส"], ["ปฏิบัติงาน", "ชำนาญงาน"]]
const promoted = (title: string): string => {
  const hit = NEXT.find(([from]) => title.endsWith(from))
  return hit ? `${title.slice(0, -hit[0].length)}${hit[1]}` : `${title} (ระดับที่สูงขึ้น)`
}

// ── เส้นทางความก้าวหน้าทางอาชีพ ─────────────────────────────────────────────────────────────────────────────────

/** Boxes A04, A05: the check of the person against the OCSC's three conditions for the next level. */
function qualCheck(c: PaperCtx): DocSampleDto[] {
  const title = c.person?.title ?? "ตำแหน่ง"
  // the same figures as the overview the request is opened from, by the criteria set at A01
  const k = criteriaOf(c.values)
  const s = c.person?.id ? standingOf({ id: c.person.id, post: title, level: c.person.level, education: c.person.education ?? "" }, c.day("A04"), k, c.results) : null
  const up = s?.up ?? null
  return [{
    dir: "out", form: "form", label: "แบบตรวจสอบคุณสมบัติ", no: "แบบ คก. 1", date: longDate(c.day("A04")), from: HR, to: headOf(c),
    subject: `แบบตรวจสอบคุณสมบัติของบุคคลเพื่อเลื่อนขึ้นแต่งตั้งให้ดำรงตำแหน่ง${promoted(title)}`,
    body: [`ชื่อ ${nameOf(c)} ตำแหน่งปัจจุบัน ${title} ตำแหน่งเลขที่ ${c.person?.postNo || "........"} สังกัด${c.person?.unit ?? ""}`, "ผลการตรวจสอบคุณสมบัติตามมาตรฐานกำหนดตำแหน่งที่ ก.พ. กำหนด มีดังนี้"],
    table: {
      head: ["คุณสมบัติ", "เกณฑ์ที่กำหนด", "ของผู้นี้", "ผล"],
      rows: [
        ["คุณวุฒิการศึกษา", "ตามมาตรฐานกำหนดตำแหน่ง", c.person?.education || "ตามทะเบียนประวัติ", s && !s.sides[2]!.ok ? "ยังไม่ครบ" : "ครบ"],
        ["ระยะเวลาดำรงตำแหน่ง", up ? `ดำรงระดับ${c.person!.level}ไม่น้อยกว่า ${up.need} ปี` : "ตามที่ ก.พ. กำหนด", up ? span(up.held) : "ตามทะเบียนประวัติ", up && !up.ready ? "ยังไม่ครบ" : "ครบ"],
        ["ผลการประเมินการปฏิบัติราชการ", `ไม่ต่ำกว่าระดับ${k.result} ${k.rounds} รอบติดต่อกัน`, s?.sides[1]!.has ?? "ตามผลการประเมิน", s && !s.good ? "ยังไม่ครบ" : "ครบ"],
      ],
    },
    signer: HR_HEAD, stamp: null,
  }]
}

/** Box A07: the work a request attaches and the idea to develop the work, as the reader of A08 and A09 opens them. [mock] */
function requestSheets(c: PaperCtx): DocSampleDto[] {
  if (!c.passed("A07")) return []
  const v = (key: string, none: string) => c.values[key] || none
  const sheet = (label: string, heading: string, subject: string, body: string[]): DocSampleDto => ({
    dir: "in", form: "form", label, heading, no: "", date: longDate(c.day("A07")), from: c.person?.unit ?? OFFICE, to: "คณะกรรมการประเมินผลงาน", subject, body, signer: ownPost(c), stamp: null, signed: true,
  })
  return [
    sheet(WORK_SHEET, "ผลงานประกอบการประเมินเพื่อเลื่อนระดับ", v(F.title, "ผลงานที่ผ่านมา"), [
      `ผู้ขอรับการประเมิน ${whoIs(c)} ขอรับการประเมินเพื่อแต่งตั้งให้ดำรงตำแหน่ง${v(F.to, promoted(c.person?.title ?? "ตำแหน่ง"))}`,
      `ระยะเวลาดำเนินการ ${v(F.period, "ตามที่ปฏิบัติจริง")} สัดส่วนการมีส่วนร่วมของผู้ขอ ร้อยละ ${v(F.share, "100")}`,
      v(F.summary, "สรุปผลงานตามเอกสารที่แนบ"),
    ]),
    sheet(IDEA_SHEET, "ข้อเสนอแนวคิดเพื่อพัฒนางาน", "ข้อเสนอแนวคิดเพื่อพัฒนางาน", [v(F.idea, "ข้อเสนอแนวคิดตามเอกสารที่แนบ")]),
  ]
}

/** Box A11: the order that raises the person to the next level, made once the committee approves. */
function promoteOrder(c: PaperCtx, box: string): DocSampleDto[] {
  const title = c.person?.title ?? "ตำแหน่ง"
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งเลื่อนระดับ", no: careerOrderNo(c), date: longDate(c.day("A11")), from: OFFICE, to: "",
    subject: "เลื่อนข้าราชการขึ้นแต่งตั้งให้ดำรงตำแหน่งในระดับที่สูงขึ้น",
    body: [
      `ตามที่คณะกรรมการประเมินผลงานได้พิจารณาแล้วเห็นว่า ${whoIs(c)} มีคุณสมบัติตรงตามคุณสมบัติเฉพาะสำหรับตำแหน่ง และมีผลงานผ่านการประเมิน`,
      `อาศัยอำนาจตามความในมาตรา 57 แห่ง${ACT} จึงเลื่อนและแต่งตั้ง ${nameOf(c)} ให้ดำรงตำแหน่ง${c.values[F.to] || promoted(title)} ตำแหน่งเลขที่ ${c.person?.postNo || "........"} ${c.person?.unit ?? ""} ทั้งนี้ ตั้งแต่วันที่ ${after(c, "A11", 1)} เป็นต้นไป`,
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [box === "A11" && !c.done ? d : issued(d)]
}

export const CAREER: SystemPapers = {
  ...on(["A04", "A05", "A06"], qualCheck),
  ...on(["A07", "A08", "A09"], (c) => [...qualCheck(c), ...requestSheets(c)]),
  ...on(["A11", "A12", "A13"], promoteOrder),
}

// ── รับรองคุณวุฒิ ──────────────────────────────────────────────────────────────────────────────────────────────────

const DEGREE = (c: PaperCtx): string => val(c, "ชื่อคุณวุฒิ", "บริหารธุรกิจมหาบัณฑิต (การเงิน)")
const SCHOOL = (c: PaperCtx): string => val(c, "สถานศึกษา", "มหาวิทยาลัยธรรมศาสตร์")

/** Box A01: the request, as the person writes it, with what is attached. */
function qualRequest(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "form", label: "คำขอรับรองคุณวุฒิ", heading: "แบบคำขอรับรองคุณวุฒิการศึกษา", place: OFFICE, no: "", date: longDate(c.day("A01")), from: c.person?.unit ?? OFFICE, to: HR_HEAD,
    subject: "ขอให้รับรองคุณวุฒิการศึกษาและปรับอัตราเงินเดือน",
    body: [
      `ข้าพเจ้า ${whoIs(c)} ได้สำเร็จการศึกษาหลักสูตร${DEGREE(c)} สาขาวิชา${val(c, "สาขาวิชา", "การเงิน")} จาก${SCHOOL(c)} เมื่อวันที่ ${val(c, "วันสำเร็จการศึกษา", after(c, "A01", -60))}`,
      "จึงขอให้ตรวจสอบและรับรองคุณวุฒิดังกล่าว เพื่อบันทึกในทะเบียนประวัติและปรับอัตราเงินเดือนตามคุณวุฒิที่ได้รับเพิ่มขึ้น พร้อมนี้ได้แนบปริญญาบัตร ระเบียนแสดงผลการเรียน (Transcript) และสำเนาบัตรประจำตัวประชาชน",
    ],
    signer: ownPost(c), stamp: null, close: "ขอแสดงความนับถือ",
    boxes: [{ title: "ความเห็นต้นสังกัด", lines: [c.passed("A02") ? "ได้ตรวจสอบแล้ว เห็นควรส่งให้พิจารณา" : "........................................"], signer: headOf(c), signed: c.passed("A02") }],
  }
  return [box === "A01" && !c.done ? d : received({ ...d, signed: true }, c, "กบค.", "A01")]
}

/** Boxes A10, A11: the letter asking the OCSC to recognise a degree it has not listed. */
function qualToOcsc(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "letter", label: "หนังสือหารือสำนักงาน ก.พ.", no: letterNo(c, "A10"), date: longDate(c.day("A11")), from: OFFICE, to: "เลขาธิการ ก.พ.",
    subject: "ขอให้พิจารณารับรองคุณวุฒิและกำหนดอัตราเงินเดือน", attach: ["สำเนาปริญญาบัตรและระเบียนแสดงผลการเรียน จำนวน 1 ชุด", "โครงสร้างหลักสูตรและคำอธิบายรายวิชา จำนวน 1 ชุด"],
    body: [
      `ด้วย ${whoIs(c)} ได้สำเร็จการศึกษาหลักสูตร${DEGREE(c)} จาก${SCHOOL(c)} ซึ่งยังไม่ปรากฏผลการรับรองคุณวุฒิในระบบของสำนักงาน ก.พ.`,
      `${OFFICE}จึงขอให้สำนักงาน ก.พ. พิจารณารับรองคุณวุฒิดังกล่าว และกำหนดอัตราเงินเดือนที่ควรได้รับ รายละเอียดตามสิ่งที่ส่งมาด้วย`,
      "จึงเรียนมาเพื่อโปรดพิจารณา",
    ],
    signer: FOR_DEPUTY, stamp: null,
  }
  return [box === "A10" || (box === "A11" && !c.done) ? d : issued(d)]
}

/** Boxes A15, A16: the order adjusting the salary to the recognised degree. */
function qualOrder(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งปรับอัตราเงินเดือนตามคุณวุฒิ", no: orderNo(c, "A16", 950), date: longDate(c.day("A16")), from: OFFICE, to: "",
    subject: "ปรับอัตราเงินเดือนข้าราชการตามคุณวุฒิที่ได้รับเพิ่มขึ้น",
    body: [
      `ด้วย ${whoIs(c)} ได้รับคุณวุฒิ${DEGREE(c)} ซึ่ง ก.พ. รับรองให้ได้รับอัตราเงินเดือน ${val(c, "อัตราเงินเดือนที่ได้รับ", "17,500")} บาท`,
      `อาศัยอำนาจตามความในมาตรา 57 แห่ง${ACT} และหลักเกณฑ์การปรับอัตราเงินเดือนตามคุณวุฒิที่ ก.พ. กำหนด จึงปรับอัตราเงินเดือนของ ${nameOf(c)} ตามคุณวุฒิดังกล่าว ทั้งนี้ ตั้งแต่วันที่ ${after(c, "A16", 1)} เป็นต้นไป`,
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [["A15", "A16"].includes(box) && !c.done ? d : issued(d)]
}

export const QUAL: SystemPapers = {
  ...on(["A01", "A02", "A03", "A04"], qualRequest),
  ...on(["A10", "A11"], qualToOcsc),
  ...on(["A15", "A16", "A17"], qualOrder),
}

// ── เครื่องราชอิสริยาภรณ์ ────────────────────────────────────────────────────────────────────────────────────────

/** [mock] The class the person last received and the one asked for now. */
const CLASS_NOW = "จัตุรถาภรณ์มงกุฎไทย (จ.ม.)"
const CLASS_ASK = "จัตุรถาภรณ์ช้างเผือก (จ.ช.)"

/** Boxes A6–A12: the list of qualifications of those nominated, after the Cabinet Secretariat's form. */
function decorList(c: PaperCtx): DocSampleDto[] {
  const y = yearOf(c.day("A6"))
  const rows = [c.person ? { name: c.person.name, title: c.person.title } : null, ...c.roster.slice(0, 3)].filter((x) => x !== null)
  return [{
    dir: "out", form: "form", label: "บัญชีแสดงคุณสมบัติ", no: "แบบ ขร 4", date: longDate(c.day("A6")), from: HR, to: "เลขาธิการคณะรัฐมนตรี",
    subject: `บัญชีแสดงคุณสมบัติของข้าราชการซึ่งเสนอขอพระราชทานเครื่องราชอิสริยาภรณ์ ประจำปี พ.ศ. ${y} ${OFFICE}`,
    body: ["ขอรับรองว่าผู้มีรายชื่อต่อไปนี้มีคุณสมบัติครบถ้วนตามระเบียบสำนักนายกรัฐมนตรีว่าด้วยการขอพระราชทานเครื่องราชอิสริยาภรณ์ พ.ศ. 2536"],
    table: {
      head: ["ลำดับ", "ชื่อ - สกุล", "ตำแหน่ง", "วันเริ่มรับราชการ", "เครื่องราชฯ ที่ได้รับ", "ขอครั้งนี้"],
      rows: rows.map((p, i) => [String(i + 1), p.name, p.title, longDate(`${2026 - 8 - i}-0${(i % 9) + 1}-01`), i === 0 ? CLASS_NOW : "ตริตาภรณ์มงกุฎไทย (ต.ม.)", i === 0 ? CLASS_ASK : "ตริตาภรณ์ช้างเผือก (ต.ช.)"]),
    },
    signer: HR_HEAD, stamp: null,
    boxes: [{ title: "รับรองคุณสมบัติตนเอง", lines: [`ข้าพเจ้า ${nameOf(c)} ขอรับรองว่าข้อมูลข้างต้นถูกต้อง`], signer: c.person?.title ?? "ข้าราชการ", signerName: nameOf(c), signed: c.passed("A6") }],
  }]
}

/** Box A12: the letter that sends the year's nominations to the Cabinet Secretariat. */
function decorLetter(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "out", form: "letter", label: "หนังสือเสนอขอพระราชทาน", no: letterNo(c, "A12"), date: longDate(c.day("A12")), from: OFFICE, to: "เลขาธิการคณะรัฐมนตรี",
    subject: `ขอพระราชทานเครื่องราชอิสริยาภรณ์ประจำปี พ.ศ. ${yearOf(c.day("A12"))}`, attach: ["บัญชีแสดงคุณสมบัติและบัญชีรายชื่อผู้ขอพระราชทาน จำนวน 4 ชุด"],
    body: [`${OFFICE}ขอเสนอรายชื่อข้าราชการเพื่อขอพระราชทานเครื่องราชอิสริยาภรณ์ประจำปี ซึ่งได้ตรวจสอบคุณสมบัติและผ่านความเห็นชอบของคณะกรรมการระดับกระทรวงแล้ว รายละเอียดตามสิ่งที่ส่งมาด้วย`, "จึงเรียนมาเพื่อโปรดพิจารณาดำเนินการต่อไป"],
    signer: PERM_SEC, stamp: null,
  }]
}

/** Boxes B8, B10: the receipt the person signs on receiving the insignia and its certificate. */
function decorReceipt(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "out", form: "form", label: "ใบรับเครื่องราชอิสริยาภรณ์", no: "", date: longDate(c.day("B10")), from: HR, to: HR_HEAD,
    subject: "ใบรับเครื่องราชอิสริยาภรณ์และประกาศนียบัตรกำกับ",
    body: [`ข้าพเจ้า ${whoIs(c)} ได้รับเครื่องราชอิสริยาภรณ์ชั้น${CLASS_ASK} พร้อมประกาศนียบัตรกำกับเครื่องราชอิสริยาภรณ์ ตามประกาศสำนักนายกรัฐมนตรี ลงวันที่ ${after(c, "B10", -40)} ครบถ้วนแล้ว`],
    signer: c.person?.title ?? "ผู้รับ", signerName: nameOf(c), signed: c.passed("B10"), stamp: null,
  }]
}

/** Boxes C5a, C7: the letter returning an insignia to the Cabinet Secretariat. */
function decorReturn(c: PaperCtx, box: string): DocSampleDto[] {
  const at = c.passed("C7") || box === "C7" ? "C7" : "C5a"
  return [{
    dir: "out", form: "letter", label: "หนังสือนำส่งคืนเครื่องราชฯ", no: letterNo(c, at), date: longDate(c.day(at)), from: OFFICE, to: "เลขาธิการคณะรัฐมนตรี",
    subject: "ส่งคืนเครื่องราชอิสริยาภรณ์", attach: ["เครื่องราชอิสริยาภรณ์และประกาศนียบัตรกำกับ จำนวน 1 ชุด"],
    body: [`ด้วย ${c.kind === "death" ? `${nameOf(c)} ซึ่งเคยดำรงตำแหน่ง${c.person?.title ?? ""} ได้ถึงแก่กรรม` : `${whoIs(c)} ต้องส่งคืนเครื่องราชอิสริยาภรณ์ตามที่ได้รับแจ้ง`} ทายาทได้ส่งมอบเครื่องราชอิสริยาภรณ์ชั้น${CLASS_NOW}คืนแล้ว`, `${OFFICE}จึงขอส่งคืนเครื่องราชอิสริยาภรณ์ดังกล่าว รายละเอียดตามสิ่งที่ส่งมาด้วย`, "จึงเรียนมาเพื่อโปรดทราบ"],
    signer: FOR_HR, stamp: null,
  }]
}

export const DECOR: SystemPapers = {
  ...on(["A6", "A7", "A8", "A9", "A10", "A11"], decorList),
  A12: decorLetter,
  ...on(["B8", "B9", "B10"], decorReceipt),
  ...on(["C5a", "C6", "C7"], decorReturn),
}

// ── การออกจากราชการ ─────────────────────────────────────────────────────────────────────────────────────────────

/** Box A01: the letter of resignation, after the sample at the end of the regulation, with the superior's comment. */
function resignation(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "form", label: "หนังสือขอลาออกจากราชการ", place: OFFICE, no: "", date: longDate(c.day("A01")), from: c.person?.unit ?? OFFICE, to: PERM_SEC,
    subject: "ขอลาออกจากราชการ",
    body: [
      `ข้าพเจ้า ${nameOf(c)} ตำแหน่ง${c.person?.title ?? ""} สังกัด${c.person?.unit ?? ""} ${OFFICE} ได้รับเงินเดือน ${salaryOf(c.person?.postNo ?? "", c.person?.level ?? "").toLocaleString("en-US")} บาท`,
      // a letter that names no day says so by leaving it out, which is what box A05 looks for
      `มีความประสงค์ขอลาออกจากราชการ${purposeOf(c.values)} เนื่องจาก${c.values[X.why]?.trim() || "จะไปประกอบอาชีพส่วนตัว"} จึงขอลาออกจากราชการ${c.values[X.day] ? `ตั้งแต่วันที่ ${longDate(askedDay(c.values, c.day("A01")))} เป็นต้นไป` : ""}`,
      ...(c.values[X.soon]?.trim() ? [`เหตุผลและความจำเป็นที่ยื่นล่วงหน้าน้อยกว่า 30 วัน คือ ${c.values[X.soon]!.trim()}`] : []),
      "ข้าพเจ้าไม่มีภาระผูกพันกับทางราชการ ทั้งในเรื่องทุนการศึกษาและการชดใช้เงิน และได้ส่งมอบงานและทรัพย์สินของทางราชการในความครอบครองเรียบร้อยแล้ว",
    ],
    signer: ownPost(c), stamp: null, close: "ขอแสดงความนับถือ",
    boxes: [
      {
        title: "ความเห็นผู้บังคับบัญชา",
        lines: c.passed("A04") ? [`ได้รับหนังสือเมื่อวันที่ ${val(c, "วันที่รับหนังสือ", longDate(c.day("A04")))}`, c.passed("A07") ? c.values[X.opinion]?.trim() || "เห็นควรอนุญาต" : "........................................"] : ["........................................"],
        signer: headOf(c), signed: c.passed("A07"),
      },
      byLaw(c)
        ? { title: "คำสั่ง", lines: ["☐ อนุญาต   ☑ ยับยั้ง", `ถึงวันที่ ${longDate(c.values[X.until] || askedDay(c.values, c.day("A01")))}`], signer: PERM_SEC, signed: true }
        : { title: "คำสั่ง", lines: [c.passed("A11") ? "☑ อนุญาต   ☐ ยับยั้ง" : "☐ อนุญาต   ☐ ยับยั้ง"], signer: PERM_SEC, signed: c.passed("A11") },
    ],
  }
  return [box === "A01" && !c.done ? d : received({ ...d, signed: true }, c, "สบค.", "A01")]
}

/** The order that ends service, worded by how the work began (box A13 or F01). */
function exitOrder(c: PaperCtx, box: string): DocSampleDto[] {
  const at = c.kind === "resign" ? "A13" : "F01"
  const asked = longDate(askedDay(c.values, c.day("A01")))
  const from = longDate(exitDay(c))
  // withheld to its last day, it takes effect by law: a memorandum tells the person the day (A12, A13)
  if (byLaw(c)) {
    const told: DocSampleDto = {
      dir: "out", form: "memo", label: "หนังสือแจ้งวันออกจากราชการ", no: letterNo(c, "A13"), date: longDate(c.day("A13")), from: HR, to: nameOf(c),
      subject: "แจ้งวันที่การลาออกจากราชการมีผล",
      body: [
        `ตามที่ท่านได้ยื่นหนังสือขอลาออกจากราชการ ตั้งแต่วันที่ ${asked} และได้มีคำสั่งยับยั้งการลาออกไว้ถึงวันที่ ${longDate(c.values[X.until] || askedDay(c.values, c.day("A01")))} เนื่องจาก${c.values[X.whyHold]?.trim() || "มีความจำเป็นเพื่อประโยชน์แก่ราชการ"} นั้น`,
        `เมื่อครบกำหนดเวลาที่ยับยั้งแล้ว การลาออกของท่านจะมีผลตั้งแต่วันที่ ${from} เป็นต้นไป ตามมาตรา 109 แห่ง${ACT}`,
        "จึงเรียนมาเพื่อทราบ",
      ],
      signer: PERM_SEC, stamp: null,
    }
    return [box === at && !c.done ? told : { ...issued(told), dir: "in" }]
  }
  const why: Record<string, [string, string]> = {
    resign: ["อนุญาตให้ข้าราชการลาออกจากราชการ", `ด้วย ${whoIs(c)} ได้ยื่นหนังสือขอลาออกจากราชการ ตั้งแต่วันที่ ${asked} อาศัยอำนาจตามความในมาตรา 109 แห่ง${ACT} จึงอนุญาตให้ ${nameOf(c)} ลาออกจากราชการ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`],
    sick: ["ให้ข้าราชการออกจากราชการเพราะเจ็บป่วย", `ด้วย ${whoIs(c)} เจ็บป่วยไม่อาจปฏิบัติราชการได้โดยสม่ำเสมอ ตามความเห็นของแพทย์ที่ทางราชการรับรอง อาศัยอำนาจตามความในมาตรา 110 (1) แห่ง${ACT} จึงให้ ${nameOf(c)} ออกจากราชการเพื่อรับบำเหน็จบำนาญเหตุทดแทน ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`],
    perf: ["ให้ข้าราชการออกจากราชการกรณีไม่มีประสิทธิภาพ", `ด้วย ${whoIs(c)} มีผลการปฏิบัติราชการต่ำกว่าระดับที่ทางราชการกำหนด แม้ได้ให้โอกาสพัฒนาปรับปรุงตนเองตามคำมั่นแล้ว อาศัยอำนาจตามความในมาตรา 110 (6) แห่ง${ACT} และมติ อ.ก.พ. กระทรวงการคลัง จึงให้ ${nameOf(c)} ออกจากราชการ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`],
    second: ["ให้ข้าราชการออกจากราชการไปปฏิบัติงานตามความประสงค์ของทางราชการ", `ด้วย ${whoIs(c)} ได้แสดงความสมัครใจไปปฏิบัติงานตามความประสงค์ของทางราชการ อาศัยอำนาจตามความในมาตรา 57 และมาตรา 61 แห่ง${ACT} จึงให้ ${nameOf(c)} ออกจากราชการ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`],
    abolish: ["ให้ข้าราชการออกจากราชการเพราะเลิกหรือยุบตำแหน่ง", `ด้วยทางราชการได้ยุบเลิกตำแหน่งที่ ${whoIs(c)} ดำรงอยู่ และผู้นั้นแจ้งความประสงค์ไม่รับราชการต่อไป อาศัยอำนาจตามความในมาตรา 110 (2) แห่ง${ACT} จึงให้ ${nameOf(c)} ออกจากราชการ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`],
  }
  const [subject, line] = why[c.kind] ?? why.resign!
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งออกจากราชการ", no: exitOrderNo(c), date: longDate(c.day(at)), from: OFFICE, to: "", subject,
    body: [line, ...(c.kind === "resign" ? [] : ["ผู้ใดประสงค์จะอุทธรณ์คำสั่งนี้ ให้ยื่นอุทธรณ์ต่อคณะกรรมการพิทักษ์ระบบคุณธรรม (ก.พ.ค.) ภายใน 30 วันนับแต่วันที่ได้รับแจ้งคำสั่ง"])],
    signer: PERM_SEC, stamp: null,
  }
  return [box === at && !c.done ? d : { ...issued(d), dir: "in" }]
}

/** Box B09: the letter sending the person to a state hospital to be examined. */
function toHospital(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "out", form: "letter", label: "หนังสือส่งตัวรับการตรวจ", no: letterNo(c, "B09"), date: longDate(c.day("B09")), from: OFFICE, to: `ผู้อำนวยการ${c.values[X.hospital] || "โรงพยาบาลราชวิถี"}`,
    subject: "ขอส่งตัวข้าราชการเข้ารับการตรวจร่างกายและจิตใจ",
    body: [
      `ด้วย ${whoIs(c)} ได้ลาป่วยบ่อยครั้งจนไม่อาจปฏิบัติราชการได้โดยสม่ำเสมอ ${OFFICE}จึงขอส่งตัวผู้นี้เข้ารับการตรวจจากคณะกรรมการแพทย์ของโรงพยาบาล`,
      "เพื่อขอทราบความเห็นว่าผู้นี้มีความเจ็บป่วยที่ไม่อาจปฏิบัติราชการได้โดยสม่ำเสมอหรือไม่ ทั้งนี้ ได้แนบสำเนาใบลาป่วยและใบรับรองแพทย์ย้อนหลัง 2 ปีมาด้วยแล้ว",
      "จึงเรียนมาเพื่อโปรดพิจารณา และขอได้โปรดแจ้งผลการตรวจให้ทราบด้วย จะขอบคุณยิ่ง",
    ],
    signer: FOR_DEPUTY, stamp: null,
  }]
}

/** Box C04: the person's pledge to improve, which the superior draws up with them. */
function pledge(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "out", form: "form", label: "คำมั่นในการพัฒนาปรับปรุงตนเอง", place: OFFICE, no: "", date: longDate(c.day("C04")), from: c.person?.unit ?? OFFICE, to: headOf(c),
    subject: "คำมั่นในการพัฒนาปรับปรุงตนเอง",
    body: [`ข้าพเจ้า ${whoIs(c)} ได้รับแจ้งว่าผลการปฏิบัติราชการของข้าพเจ้าต่ำกว่าระดับที่ทางราชการกำหนด`, "ข้าพเจ้าขอให้คำมั่นว่าจะพัฒนาปรับปรุงตนเองให้มีผลการปฏิบัติราชการในระดับอันเป็นที่พอใจของทางราชการ ภายในระยะเวลา 6 เดือน ตามเป้าหมายต่อไปนี้"],
    table: { head: ["เป้าหมาย", "ระดับที่ต้องการ", "วิธีวัด"], rows: [["ส่งงานตามกำหนด", "ร้อยละ 95 ของงานที่มอบหมาย", "ทะเบียนคุมงานของฝ่าย"], ["ความถูกต้องของงาน", "แก้ไขไม่เกิน 1 ครั้งต่อเรื่อง", "บันทึกการตรวจงาน"], ["ผลการประเมินรอบถัดไป", "ไม่ต่ำกว่าร้อยละ 70", "แบบประเมินผลการปฏิบัติราชการ"]] },
    signer: ownPost(c), stamp: null,
    boxes: [{ title: "ผู้บังคับบัญชา", lines: ["ได้ชี้แจงเป้าหมายและให้คำปรึกษาแล้ว"], signer: headOf(c), signed: c.passed("C04") }],
  }]
}

/** Box D03: the person states in writing that they volunteer to go. */
function volunteer(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "out", form: "form", label: "หนังสือแสดงความสมัครใจ", place: OFFICE, no: "", date: longDate(c.day("D03")), from: c.person?.unit ?? OFFICE, to: PERM_SEC,
    subject: "แสดงความสมัครใจไปปฏิบัติงานตามความประสงค์ของทางราชการ",
    body: [`ข้าพเจ้า ${whoIs(c)}`, `มีความสมัครใจออกจากราชการเพื่อไปปฏิบัติงาน ณ ${c.values[X.agency]?.trim() || "สำนักงานคณะกรรมการกำกับหลักทรัพย์และตลาดหลักทรัพย์"} ตามความประสงค์ของทางราชการ มีกำหนด 2 ปี และจะกลับเข้ารับราชการภายในกำหนดเวลาที่ ก.พ. กำหนด`],
    signer: ownPost(c), stamp: null, close: "ขอแสดงความนับถือ",
  }]
}

/** Box E04: the person is told that their post is abolished and asked whether they will stay. */
function abolishNotice(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "out", form: "memo", label: "หนังสือแจ้งการยุบเลิกตำแหน่ง", no: letterNo(c, "E04"), date: longDate(c.day("E04")), from: HR, to: nameOf(c),
    subject: "แจ้งการยุบเลิกตำแหน่งและขอให้แสดงความประสงค์",
    body: [
      `ด้วย${OFFICE}ได้ปรับปรุงโครงสร้างส่วนราชการ โดยยุบเลิก${c.person?.unit || "หน่วยงาน"} ส่งผลให้ตำแหน่ง${c.person?.title ?? ""} ตำแหน่งเลขที่ ${c.person?.postNo || "........"} ซึ่งท่านดำรงอยู่ถูกยุบเลิก ตั้งแต่วันที่ ${val(c, X.abolished, after(c, "E04", 60))}`,
      "จึงขอให้ท่านแสดงความประสงค์เป็นหนังสือภายใน 30 วันนับแต่วันที่ได้รับแจ้ง ว่าประสงค์จะรับราชการต่อไปโดยย้ายหรือโอนไปดำรงตำแหน่งอื่น หรือประสงค์จะออกจากราชการ",
    ],
    signer: FOR_DEPUTY, stamp: null,
  }]
}

export const EXIT: SystemPapers = {
  ...on(["A01", "A04", "A07", "A08"], resignation),
  ...on(["A13", "F01", "F02", "F03"], exitOrder),
  B09: toHospital,
  C04: pledge,
  D03: volunteer,
  E04: abolishNotice,
}

// ── บริหารกำลังคน ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The orders of box W05 (M9A 1.2.0, "เฉพาะหัวข้อที่ 2"): each kind with its subject, what it does and the columns of its
 * attached list. The sections are those the SA's box names (มาตรา 47–48 for defining and improving posts); placing
 * people in posts goes by มาตรา 57 and 63 as the order of the earlier draft did.
 */
const ORDER_KINDS: { key: string; subject: string; does: (fy: number, from: string) => string; list: string; head: string[]; row: (p: PaperCtx["roster"][number], i: number) => string[] }[] = [
  {
    key: "กำหนดตำแหน่งใหม่", subject: "การกำหนดตำแหน่งข้าราชการพลเรือนสามัญ", list: "บัญชีรายละเอียดการกำหนดตำแหน่ง",
    does: (fy, from) => `อาศัยอำนาจตามความในมาตรา 47 และมาตรา 48 แห่ง${ACT} และมติ อ.ก.พ. กระทรวงการคลัง จึงกำหนดตำแหน่งข้าราชการพลเรือนสามัญ ประจำปีงบประมาณ พ.ศ. ${fy} ภายใต้กรอบมูลค่ารวมของตำแหน่ง ตามบัญชีรายละเอียดแนบท้ายคำสั่งนี้ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`,
    head: ["ลำดับ", "ส่วนราชการ", "ตำแหน่ง", "ระดับ", "เลขที่ตำแหน่ง", "หมายเหตุ"],
    row: (p, i) => [String(i + 1), p.unit, p.title.replace(/(ปฏิบัติการ|ชำนาญการพิเศษ|ชำนาญการ|ปฏิบัติงาน|ชำนาญงาน|อาวุโส)$/, ""), p.level, `${Number(p.postNo.replace(/\D/g, "") || 0) + 900}`, "กำหนดใหม่"],
  },
  {
    key: "ปรับปรุงตำแหน่ง", subject: "การปรับปรุงการกำหนดตำแหน่ง", list: "บัญชีรายละเอียดการปรับปรุงการกำหนดตำแหน่ง",
    does: (fy, from) => `อาศัยอำนาจตามความในมาตรา 47 และมาตรา 48 แห่ง${ACT} และมติ อ.ก.พ. กระทรวงการคลัง จึงปรับปรุงการกำหนดตำแหน่ง ประจำปีงบประมาณ พ.ศ. ${fy} ตามบัญชีเปรียบเทียบก่อนและหลังการปรับปรุงแนบท้ายคำสั่งนี้ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`,
    head: ["ลำดับ", "เลขที่ตำแหน่ง", "ส่วนราชการ", "ตำแหน่งและระดับเดิม", "ตำแหน่งและระดับที่ปรับปรุง"],
    row: (p, i) => [String(i + 1), p.postNo, p.unit, p.title, promoted(p.title)],
  },
  {
    key: "เกลี่ยอัตรากำลัง", subject: "การเกลี่ยอัตรากำลัง", list: "บัญชีรายละเอียดการเกลี่ยอัตรากำลังแนบท้ายคำสั่ง",
    does: (fy, from) => `เพื่อให้อัตรากำลังสอดคล้องกับภารกิจของหน่วยงาน ประจำปีงบประมาณ พ.ศ. ${fy} จึงเกลี่ยตำแหน่งระหว่างหน่วยงานในสังกัด ตามบัญชีรายละเอียดแนบท้ายคำสั่งนี้ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`,
    head: ["ลำดับ", "เลขที่ตำแหน่ง", "ตำแหน่ง", "หน่วยงานเดิม", "หน่วยงานใหม่"],
    row: (p, i) => [String(i + 1), p.postNo, p.title, p.unit, "สำนักบริหารการคลังท้องถิ่น"],
  },
  {
    key: "จัดคนลง", subject: "ให้ข้าราชการดำรงตำแหน่งตามการปรับปรุงโครงสร้าง", list: "บัญชีรายละเอียดการจัดคนลงตำแหน่ง",
    does: (fy, from) => `อาศัยอำนาจตามความในมาตรา 57 และมาตรา 63 แห่ง${ACT} จึงให้ข้าราชการดำรงตำแหน่งตามการปรับปรุงการกำหนดตำแหน่ง ประจำปีงบประมาณ พ.ศ. ${fy} ตามบัญชีรายละเอียดแนบท้ายคำสั่งนี้ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`,
    head: ["ลำดับ", "ชื่อ - สกุล", "ตำแหน่งและสังกัดเดิม", "เลขที่ตำแหน่งเดิม", "ตำแหน่งและสังกัดใหม่", "เลขที่ตำแหน่งใหม่"],
    row: (p, i) => [String(i + 1), p.name, `${p.title} ${p.unit}`, p.postNo, `${p.title} ${p.unit}`, `${Number(p.postNo.replace(/\D/g, "") || 0) + 100}`],
  },
  {
    key: "สงวนตำแหน่ง", subject: "การสงวนตำแหน่ง", list: "บัญชีรายละเอียดตำแหน่งที่สงวนไว้",
    does: (fy, from) => `เพื่อรองรับการบริหารอัตรากำลัง ประจำปีงบประมาณ พ.ศ. ${fy} จึงสงวนตำแหน่งว่างตามบัญชีรายละเอียดแนบท้ายคำสั่งนี้ไว้ ไม่นำไปสรรหาจนกว่าจะสิ้นเงื่อนไขที่ระบุ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`,
    head: ["ลำดับ", "เลขที่ตำแหน่ง", "ตำแหน่ง", "ส่วนราชการ", "ประเภทการสงวน", "เงื่อนไข"],
    row: (p, i) => [String(i + 1), p.postNo, p.title, p.unit, i % 2 ? "สงวนเพื่อเกลี่ย" : "สงวนเพื่อรองรับการรับโอน", "จนกว่าจะมีคำสั่งยกเลิกการสงวน"],
  },
  {
    key: "แก้ไขคำสั่ง", subject: "แก้ไขคำสั่งที่คลาดเคลื่อน", list: "บัญชีรายละเอียดการแก้ไขคำสั่ง",
    does: (fy, from) => `ตามคำสั่ง${OFFICE} ประจำปีงบประมาณ พ.ศ. ${fy} ปรากฏว่ารายละเอียดในบัญชีแนบท้ายคำสั่งคลาดเคลื่อน จึงแก้ไขให้เป็นไปตามบัญชีรายละเอียดแนบท้ายคำสั่งนี้ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`,
    head: ["ลำดับ", "ชื่อ - สกุล", "รายการเดิม", "แก้ไขเป็น"],
    row: (p, i) => [String(i + 1), p.name, `ตำแหน่งเลขที่ ${Number(p.postNo.replace(/\D/g, "") || 0) + 1}`, `ตำแหน่งเลขที่ ${p.postNo}`],
  },
  {
    key: "ยกเลิกคำสั่ง", subject: "ยกเลิกคำสั่ง", list: "บัญชีรายละเอียดรายการที่ยกเลิก",
    does: (fy, from) => `ตามคำสั่ง${OFFICE} ประจำปีงบประมาณ พ.ศ. ${fy} นั้น เนื่องจากมีการเปลี่ยนแปลงการกำหนดตำแหน่ง จึงยกเลิกคำสั่งดังกล่าวเฉพาะรายการตามบัญชีรายละเอียดแนบท้ายคำสั่งนี้ ทั้งนี้ ตั้งแต่วันที่ ${from} เป็นต้นไป`,
    head: ["ลำดับ", "ชื่อ - สกุล", "ตำแหน่งและสังกัด", "เลขที่ตำแหน่ง"],
    row: (p, i) => [String(i + 1), p.name, `${p.title} ${p.unit}`, p.postNo],
  },
]

/** Box W05 drafts the order of the year's posts; W06 sends it up with the plan; it is signed once W07 approves the frame. */
function postsOrder(c: PaperCtx, box: string): DocSampleDto[] {
  const fy = fiscalOf(c.day("W05"))
  const chosen = val(c, "ประเภทคำสั่ง", "จัดคนลง")
  const k = ORDER_KINDS.find((x) => chosen.startsWith(x.key)) ?? ORDER_KINDS.find((x) => x.key === "จัดคนลง")!
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งตามแผนอัตรากำลัง", no: orderNo(c, "W07", 1100), date: longDate(c.day(c.passed("W07") ? "W07" : "W05")), from: OFFICE, to: "",
    subject: k.subject,
    body: [
      `ตามที่${OFFICE}ได้วิเคราะห์อัตรากำลังและจัดทำแผนอัตรากำลัง ประจำปีงบประมาณ พ.ศ. ${fy}${val(c, "ผ่านมติ อ.ก.พ. กระทรวง", "ผ่าน") === "ผ่าน" ? " และ อ.ก.พ. กระทรวงการคลังได้มีมติเห็นชอบแล้ว" : ""} นั้น`,
      k.does(fy, after(c, c.passed("W07") ? "W07" : "W05", 7)),
    ],
    signer: PERM_SEC, stamp: null,
    annex: {
      title: `${k.list} แนบท้ายคำสั่ง${OFFICE}`,
      head: k.head,
      rows: c.roster.slice(0, 5).map(k.row),
    },
  }
  // a draft until the executive approves the frame (W07 อนุมัติ; a plan cut back goes round again unsigned)
  const signed = c.choice("W07") === "อนุมัติ"
  return [["W05", "W06", "W07"].includes(box) && !signed ? d : issued(d)]
}

/** Box W06: the plan and the request for posts, with the draft order, sent up for approval. */
function planMemo(c: PaperCtx, box: string): DocSampleDto[] {
  const fy = fiscalOf(c.day("W06"))
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "บันทึกเสนอแผนอัตรากำลัง", no: letterNo(c, "W06", "กค 0201.2"), date: longDate(c.day("W06")), from: "สำนักบริหารทรัพยากรบุคคล กองบริหารทรัพยากรบุคคล", to: val(c, "เสนอต่อ", "ปลัดกระทรวง") === "อ.ก.พ. กรม" ? "ประธาน อ.ก.พ. สำนักงานปลัดกระทรวงการคลัง" : PERM_SEC,
    subject: `ขออนุมัติแผนอัตรากำลังและกรอบอัตรากำลัง ปีงบประมาณ พ.ศ. ${fy}`,
    body: [
      `ด้วยสำนักบริหารทรัพยากรบุคคลได้วิเคราะห์อัตรากำลังของ${OFFICE} เปรียบเทียบกรอบที่ได้รับอนุมัติกับบุคลากรที่มีอยู่จริง ปรากฏว่ามีตำแหน่งว่างที่ไม่ติดสงวนตำแหน่ง ตำแหน่งที่จะว่างจากการเกษียณอายุราชการ การโอน และการลาออก`,
      `จึงได้จัดทำแผนอัตรากำลังและคำขอใช้อัตรากำลัง ปีงบประมาณ พ.ศ. ${fy} ภายใต้วงเงินค่าตอบแทนเฉลี่ยของกรอบมูลค่ารวม พร้อมร่างคำสั่งและบัญชีแนบท้ายคำสั่ง${val(c, "ประเภทคำสั่ง", "จัดคนลง")} รายละเอียดตามที่แนบ`,
      "จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติกรอบอัตรากำลัง และลงนามในคำสั่งที่แนบ",
    ],
    signer: HR_HEAD, stamp: null,
  }
  return [box === "W06" && !c.done ? d : received({ ...d, signed: true }, c, "สป.กค.", "W06")]
}

export const WORKFORCE: SystemPapers = {
  W05: postsOrder,
  ...on(["W06", "W07", "W08", "W09"], (c, box) => [...planMemo(c, box), ...postsOrder(c, box)]),
}

// ── การโอนย้าย ────────────────────────────────────────────────────────────────────────────────────────────────

/** The other agency: the one T01B registered, or the one whose letter T07 took in. [mock] A department when none. */
const OTHER = (c: PaperCtx): string => val(c, /^(ส่วนราชการอื่น|หน่วยงานปลายทาง)$/, "กรมบัญชีกลาง")
/** A transfer in is about a civil servant of the other agency, who has no record here yet: of the line of the post they come to. */
const withPerson = (c: PaperCtx): PaperCtx =>
  c.person ? c : { ...c, person: { name: c.values[K.who]?.trim() || STRANGER.name, title: chosen(c.values)?.title ?? "นักวิชาการเงินและบัญชีปฏิบัติการ", unit: `${STRANGER.unit} ${OTHER(c)}`, level: "ปฏิบัติการ", postNo: STRANGER.postNo } }
const MOVE = "การย้าย (ภายในกรม)"
/** Which line a piece of work is on, from its kind and the choices taken at T02 and T03. */
const lineOf = (c: PaperCtx) => moveLine(c.kind, ["T02", "T03"].map((box) => ({ box, choice: c.choice(box) })))
/** A post as an order writes it: "เจ้าพนักงานธุรการชำนาญงาน ตำแหน่งเลขที่ 206 ฝ่ายกิจกรรมพิเศษ". */
const seatText = (p: { no: string; title: string; unit: string }) => `${p.title} ตำแหน่งเลขที่ ${p.no} ${p.unit}`

/** Box T01A: the person's request to move, to the head of HR. */
function moveRequest(c: PaperCtx, box: string): DocSampleDto[] {
  // a post of the office's chart when they ask to move, a post of the agency they name when they ask to transfer
  const verb = val(c, "ประเภทความประสงค์", WITHIN).includes("โอน") ? "โอน" : "ย้าย"
  const post = readPost(c.values[K.goal])
  const title = verb === "โอน" ? val(c, K.away, c.person?.title ?? "") : (post?.title ?? val(c, K.goal, c.person?.title ?? ""))
  const where = verb === "โอน" ? ` ${OTHER(c)}` : post ? ` ตำแหน่งเลขที่ ${post.no} ${post.unit}` : val(c, /^สังกัด$/, "") ? ` สังกัด${val(c, /^สังกัด$/, "")}` : ""
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "บันทึกขอโอนย้าย", no: letterNo(c, "T01A", "กค 0205"), date: longDate(c.day("T01A")), from: c.person?.unit ?? OFFICE, to: HR_HEAD,
    subject: `ขอ${verb}ไปดำรงตำแหน่ง${title}`,
    body: [
      `ข้าพเจ้า ${whoIs(c)} มีความประสงค์ขอ${verb}ไปดำรงตำแหน่ง${title}${where}${post?.holder ? ` โดยย้ายสับเปลี่ยนกับ ${post.holder}` : ""}`,
      `เนื่องจาก${val(c, "เหตุผลความจำเป็น", "ต้องการพัฒนาประสบการณ์ในงานที่ตรงกับคุณวุฒิ และเพื่อดูแลบิดามารดาซึ่งพักอาศัยใกล้หน่วยงานดังกล่าว")} พร้อมนี้ได้แนบสำเนา ก.พ. 7 และเอกสารประกอบมาด้วยแล้ว`,
      "จึงเรียนมาเพื่อโปรดพิจารณา",
    ],
    signer: ownPost(c), stamp: null,
  }
  return [box === "T01A" && !c.done ? d : received({ ...d, signed: true }, c, "สบค.", "T01A")]
}

/** Box T01B, a matter about one of the office's people: another agency's letter asking for them, as it reaches this office. */
function askedFor(c: PaperCtx): DocSampleDto[] {
  return [received({
    dir: "in", form: "letter", label: "หนังสือขอตัวจากส่วนราชการอื่น", no: `กค 0402/${1200 + Number(c.no.replace(/\D/g, "").slice(-2) || 1)}`, date: after(c, "T01B", -2), from: OTHER(c), address: ["ถนนพระรามที่ 6 กทม. 10400"], to: PERM_SEC, signed: true,
    subject: "ขอรับโอนข้าราชการ",
    body: [`ด้วย${OTHER(c)}มีความประสงค์จะรับโอน ${whoIs(c)} ไปแต่งตั้งให้ดำรงตำแหน่งในสังกัด${OTHER(c)} ตั้งแต่วันที่ ${val(c, "วันที่มีผลขอรับโอน", after(c, "T01B", 45))}`, "จึงเรียนมาเพื่อโปรดพิจารณาให้ความยินยอม จะขอบคุณยิ่ง"],
    signer: `อธิบดี${OTHER(c)}`, stamp: null,
  }, c, "สป.กค.", "T01B")]
}

/** Box T01B, the other way in: the executives naming one of the office's people to be moved within the department. */
function nominated(c: PaperCtx): DocSampleDto[] {
  return [received({
    dir: "in", form: "memo", label: "บันทึกเสนอชื่อย้ายภายในกรม", no: letterNo({ ...c, done: true }, "T01B", "กค 0201"), date: after(c, "T01B", -1), from: `${OFFICE} กลุ่มภารกิจด้านบริหาร`, to: HR_HEAD, signed: true,
    subject: "เสนอชื่อข้าราชการเพื่อย้ายภายในกรม",
    body: [
      `ด้วยฝ่ายบริหารได้พิจารณาภารกิจของหน่วยงานในสังกัดแล้ว เห็นสมควรย้าย ${whoIs(c)} ไปปฏิบัติงานในหน่วยงานที่มีภาระงานเพิ่มขึ้น เพื่อให้การบริหารอัตรากำลังเป็นไปอย่างมีประสิทธิภาพ`,
      "จึงเรียนมาเพื่อโปรดตรวจสอบตำแหน่งว่างและคุณสมบัติ และเสนอร่างคำสั่งย้ายต่อไป",
    ],
    signer: DEPUTY, stamp: null,
  }, c, "สบค.", "T01B")]
}

/** What a matter was opened by: the person's request, a letter asking for them or a nomination; a transfer in has none. */
function opening(c: PaperCtx, box: string): DocSampleDto[] {
  if (c.kind === "request") return moveRequest(c, box)
  if (c.kind === "incoming") return []
  // as สบค. registered it at T01B; by the way it was sent at T02 where nothing says
  const source = val(c, /^ที่มา/, "")
  return source === NOMINATED || (!source && c.choice("T02") === MOVE) ? nominated(c) : askedFor(c)
}

/** Box T05: asking the person's present agency to consent to the transfer in, within the 90 days it may hold it. */
function askConsent(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "letter", label: "หนังสือขอรับโอน", no: letterNo(c, "T05"), date: longDate(c.day("T05")), from: OFFICE, to: `อธิบดี${OTHER(c)}`,
    subject: "ขอรับโอนข้าราชการ",
    body: [
      `ด้วย${OFFICE}มีความประสงค์จะรับโอน ${whoIs(c)} สังกัด${OTHER(c)} มาแต่งตั้งให้ดำรงตำแหน่งในสังกัด${OFFICE} ตั้งแต่วันที่ ${val(c, "วันที่คาดว่าจะรับโอน", after(c, "T05", 60))}`,
      "จึงเรียนมาเพื่อโปรดพิจารณาให้ความยินยอม พร้อมทั้งส่งสำเนาทะเบียนประวัติ (ก.พ. 7) ประวัติการลา และผลการประเมินการปฏิบัติราชการย้อนหลัง 2 รอบ และแจ้งว่าผู้นี้มีภาระผูกพันการชดใช้ทุนหรืออยู่ระหว่างถูกดำเนินการทางวินัยหรือไม่ หากประสงค์จะยับยั้งการโอน ขอได้โปรดแจ้งภายในเก้าสิบวัน จะขอบคุณยิ่ง",
    ],
    signer: FOR_DEPUTY, stamp: null,
  }
  return [box === "T05" && !c.done ? d : issued(d)]
}

/** Boxes T06, T11 draft and T13 signs the order that transfers or moves the person. */
function moveOrder(c: PaperCtx, box: string): DocSampleDto[] {
  const line = lineOf(c)
  const kind = line === "out" ? "ให้โอน" : line === "in" ? "รับโอน" : "ย้าย"
  const draftBox = line === "move" ? "T11" : "T06"
  const from = `${c.person?.title ?? ""} ตำแหน่งเลขที่ ${c.person?.postNo || "........"} ${c.person?.unit ?? ""}`
  // the post สบค. chose from the chart; one typed into work begun before that is read as it was typed
  const seat = chosen(c.values)
  const typed = (key: string) => val(c, key, "").split("→")[1]?.trim()
  const to = seat ? seatText(line === "move" ? { ...seat, title: titleAt(seat.title, c.person?.level ?? "") } : seat) : typed(line === "move" ? K.fromToMove : K.fromTo) || `${c.person?.title ?? ""} ${line === "out" ? "" : "ตำแหน่งเลขที่ ........"}`.trim()
  const d: DocSampleDto = {
    dir: "out", form: "order", label: `คำสั่ง${kind}`, no: moveOrderNo(c), date: c.done && c.passed("T13") ? val(c, /^วันที่สั่ง$/, longDate(c.day("T13"))) : longDate(c.day(box === draftBox ? draftBox : "T13")), from: OFFICE, to: "",
    subject: `${kind}ข้าราชการ`,
    body: [
      line === "move"
        ? `อาศัยอำนาจตามความในมาตรา 57 และมาตรา 63 แห่ง${ACT} จึงย้าย ${nameOf(c)} ตำแหน่ง${from} ไปดำรงตำแหน่ง${to}${seat?.holder ? ` และย้าย ${seat.holder} ตำแหน่ง${to} ไปดำรงตำแหน่ง${from}` : ""}`
        : line === "out"
          ? `ด้วย${OTHER(c)}ขอรับโอน ${nameOf(c)} และ${OFFICE}ได้ให้ความยินยอมแล้ว อาศัยอำนาจตามความในมาตรา 57 และมาตรา 63 แห่ง${ACT} จึงให้ ${nameOf(c)} ตำแหน่ง${from} โอนไปดำรงตำแหน่ง${typed(K.fromTo) || val(c, K.away, c.person?.title ?? "")} ${OTHER(c)}`
          : `ด้วย${OTHER(c)}ได้ให้ความยินยอมให้โอน ${whoIs(c)} แล้ว อาศัยอำนาจตามความในมาตรา 57 และมาตรา 63 แห่ง${ACT} จึงรับโอน ${nameOf(c)} มาแต่งตั้งให้ดำรงตำแหน่ง${to} ${OFFICE}`,
      `ทั้งนี้ ตั้งแต่วันที่ ${val(c, "วันที่มีผลบังคับใช้", after(c, "T13", 15))} เป็นต้นไป`,
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [(box === draftBox || box === "T12" || box === "T13") && !c.done ? d : { ...issued(d), dir: "in" }]
}

export const RELOCATE: SystemPapers = {
  ...on(["T01A", "T01B", "T02", "T03", "T07", "T08", "T09", "T10"], opening),
  T05: (c, box) => askConsent(withPerson(c), box),
  ...on(["T06", "T11", "T12", "T13", "T14"], (c, box) => moveOrder(c.kind === "incoming" ? withPerson(c) : c, box)),
}
