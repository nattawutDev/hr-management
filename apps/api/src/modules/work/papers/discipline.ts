// The papers of การดำเนินการทางวินัย, ร้องทุกข์ and อุทธรณ์: the superior's report, the notice of the charge, the orders
// after the forms of the OCSC Rule on Disciplinary Proceedings B.E. 2556 (แบบ ดว.1 appointing an inquiry committee,
// ดว.7 imposing a penalty, ดว.8 a new order after a decision), a grievance and an appeal as the person writes them, and
// the letters to the Merit System Protection Commission (ก.พ.ค.). An order that punishes ends with the right to appeal
// and its time limit, as the rule requires. What the papers of a case say was done, by which section and on what evidence
// follows the subject picked when it started (`accusations.ts`), where the steps recorded nothing of their own.
// [mock] The witnesses and the committee are invented.
import type { DocSampleDto } from "@mofhr/contracts"
import { accusationOf } from "../accusations"
import { OFFICE, PERM_SEC, type PaperCtx, type SystemPapers, after, headOf, issued, letterNo, longDate, nameOf, on, orderNo, ownPost, received, val, whoIs } from "./paper"

const ACT = "พระราชบัญญัติระเบียบข้าราชการพลเรือน พ.ศ. 2551"
const DISCIPLINE = "กลุ่มงานวินัย สำนักบริหารทรัพยากรบุคคล"
const OCSC_MSPC = "ประธานกรรมการพิทักษ์ระบบคุณธรรม"
/** What the person is said to have done: the facts the case recorded, else [mock] those of its subject. */
const deed = (c: PaperCtx): string => val(c, "ข้อเท็จจริงหรือพฤติการณ์", accusationOf(c.values).deed((n) => after(c, "A01", n)))

/** Box A05: the superior's report up the line, with the four things it must say. */
function report(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "รายงานกรณีถูกกล่าวหา", no: letterNo(c, "A05", "กค 0205"), date: longDate(c.day("A05")), from: c.person?.unit ?? OFFICE, to: PERM_SEC,
    subject: `รายงานกรณี${nameOf(c)} ถูกกล่าวหาว่ากระทำผิดวินัย`,
    body: [
      `ด้วยได้รับแจ้งจาก${val(c, "ชื่อผู้กล่าวหา", "หัวหน้ากลุ่มงานในสังกัด")} ว่า ${whoIs(c)} ${deed(c)}`,
      `ข้าพเจ้าได้ตรวจสอบ${accusationOf(c.values).checked}และสอบถามผู้เกี่ยวข้องในเบื้องต้นแล้ว พยานหลักฐานเท่าที่มี ได้แก่ ${val(c, "พยานหลักฐานเท่าที่มี", accusationOf(c.values).proof)}`,
      "จึงเรียนมาเพื่อโปรดพิจารณาดำเนินการตามมาตรา 90 แห่งพระราชบัญญัติระเบียบข้าราชการพลเรือน พ.ศ. 2551 ต่อไป",
    ],
    signer: headOf(c), stamp: null,
  }
  return [box === "A05" && !c.done ? d : received(d, c, "สป.กค.", "A05")]
}

/** Box A10: the charge and the evidence that supports it, given to the person in writing. */
function charge(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "แจ้งข้อกล่าวหา", no: letterNo(c, "A10", "กค 0201.3"), date: longDate(c.day("A10")), from: DISCIPLINE, to: nameOf(c),
    subject: "แจ้งข้อกล่าวหาและสรุปพยานหลักฐานที่สนับสนุนข้อกล่าวหา",
    body: [
      `ด้วยปรากฏว่าท่าน ${val(c, "ข้อกล่าวหา", deed(c))} กรณีมีมูลที่ควรกล่าวหาว่ากระทำผิดวินัยอย่างไม่ร้ายแรง ตาม${accusationOf(c.values).law} แห่ง${ACT}`,
      `สรุปพยานหลักฐานที่สนับสนุนข้อกล่าวหา ${val(c, "สรุปพยานหลักฐาน", accusationOf(c.values).sum)}`,
      `จึงแจ้งให้ท่านทราบ และหากประสงค์จะชี้แจงหรือนำสืบแก้ข้อกล่าวหา ให้ทำคำชี้แจงเป็นหนังสือยื่นภายใน ${val(c, "กำหนดวันให้ชี้แจง", `วันที่ ${after(c, "A10", 15)}`)} หากพ้นกำหนดจะถือว่าท่านไม่ประสงค์จะชี้แจง`,
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [box === "A10" && !c.done ? d : { ...issued(d), dir: "in" }]
}

/** Whether the inquiry found the breach a serious one (box B15), which the sub-committee then rules on (B16). */
const serious = (c: PaperCtx): boolean => c.choice("B15")?.startsWith("มี") === true
/**
 * The penalty the order imposes, from the work's record: a serious breach is punished by discharge or dismissal and by
 * nothing less (section 97), any other by one of the three of section 96, whose reprimand is for a slight breach only.
 * [mock] Which of them, where the record does not say.
 */
const penalty = (c: PaperCtx): string => {
  const v = val(c, "โทษ", "")
  const of = serious(c) ? ["ปลดออก", "ไล่ออก"] : ["ภาคทัณฑ์", "ตัดเงินเดือน", "ลดเงินเดือน"]
  return of.find((p) => v.includes(p)) ?? (serious(c) ? "ปลดออก" : accusationOf(c.values).slight ? "ภาคทัณฑ์" : "ตัดเงินเดือน")
}

/** Whether the case was closed for want of a ground (box A09), so no penalty was ever ordered. */
const closed = (c: PaperCtx): boolean => c.passed("A09") && !c.passed("A15") && !c.passed("B17")

/** ดว.7/1: the order that closes the case for want of a ground (box A09), told and reported as a penalty would be. */
function close(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งยุติเรื่อง (ดว.7/1)", no: orderNo(c, "A09", 300), date: longDate(c.day("A09")), from: OFFICE, to: "",
    subject: `ยุติเรื่อง ${nameOf(c)}`,
    body: [
      `ด้วย ${whoIs(c)} มีกรณีถูกกล่าวหาว่า ${deed(c)}`,
      "ได้พิจารณาในเบื้องต้นแล้ว เห็นว่าพยานหลักฐานไม่เพียงพอที่จะฟังได้ว่ามีการกระทำผิดวินัย กรณีไม่มีมูลที่ควรกล่าวหา",
      `ฉะนั้น อาศัยอำนาจตามความในมาตรา 91 แห่ง${ACT} จึงให้ยุติเรื่อง`,
      "ทั้งนี้ ตั้งแต่บัดนี้เป็นต้นไป",
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [box === "A09" && !c.done ? d : { ...issued(d), dir: "in" }]
}

/** ดว.7: the order that imposes a penalty (boxes A15 and B17), with the right to appeal at its foot. */
function punish(c: PaperCtx, box: string): DocSampleDto[] {
  if (closed(c)) return close(c, box)
  const p = penalty(c)
  const what = `ลงโทษ${p}`
  const about = accusationOf(c.values)
  const issueBox = box === "B17" || c.passed("B17") ? "B17" : "A15"
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งลงโทษ (ดว.7)", no: orderNo(c, issueBox, 300), date: longDate(c.day(issueBox)), from: OFFICE, to: "",
    subject: `${what}${serious(c) ? "จากราชการ" : ""} ${nameOf(c)}`,
    body: [
      `ด้วย ${whoIs(c)} ${deed(c)} การกระทำของ ${nameOf(c)} ${about.breach} อันเป็นความผิดวินัยอย่าง${serious(c) ? `ร้ายแรง ตาม${about.grave}` : `ไม่ร้ายแรง ตาม${about.law}`} แห่ง${ACT}`,
      serious(c)
        ? `คณะกรรมการสอบสวนได้สอบสวนแล้ว และ อ.ก.พ. สามัญมีมติให้${what} ฉะนั้น อาศัยอำนาจตามความในมาตรา 97 แห่ง${ACT} จึงให้ลงโทษ${p.replace("ออก", "")} ${nameOf(c)} ออกจากราชการ`
        : p === "ภาคทัณฑ์"
          ? `โดยเป็นกรณีกระทำผิดวินัยเล็กน้อยและเป็นการกระทำผิดครั้งแรก ฉะนั้น อาศัยอำนาจตามความในมาตรา 96 แห่ง${ACT} จึงให้ลงโทษภาคทัณฑ์ ${nameOf(c)}`
          : `ฉะนั้น อาศัยอำนาจตามความในมาตรา 96 แห่ง${ACT} จึงให้${what} ${nameOf(c)} ในอัตราร้อยละ 2 ของเงินเดือน${p === "ตัดเงินเดือน" ? " เป็นเวลา 1 เดือน" : ""}`,
      "ทั้งนี้ ตั้งแต่วันที่มีคำสั่งเป็นต้นไป",
      "ผู้ใดประสงค์จะอุทธรณ์คำสั่งนี้ ให้ยื่นอุทธรณ์ต่อคณะกรรมการพิทักษ์ระบบคุณธรรม (ก.พ.ค.) ภายใน 30 วันนับแต่วันที่ได้รับแจ้งคำสั่ง",
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [box === issueBox && !c.done ? d : { ...issued(d), dir: "in" }]
}

/** ดว.1: the order that appoints an inquiry committee (boxes B03, B05), sent to the person (B07). */
function committee(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งแต่งตั้งคณะกรรมการสอบสวน (ดว.1)", no: orderNo(c, "B05", 300), date: longDate(c.day("B05")), from: OFFICE, to: "",
    subject: "แต่งตั้งคณะกรรมการสอบสวนวินัยอย่างร้ายแรง",
    body: [
      `ด้วย ${whoIs(c)} มีกรณีถูกกล่าวหาว่า ${deed(c)} กรณีมีมูลที่ควรกล่าวหาว่ากระทำผิดวินัยอย่างร้ายแรง`,
      `ฉะนั้น อาศัยอำนาจตามความในมาตรา 93 แห่ง${ACT} จึงแต่งตั้งคณะกรรมการสอบสวน ประกอบด้วย`,
      "1. นายวิชัย ปัญญาดี ผู้อำนวยการกองกฎหมาย ประธานกรรมการ",
      "2. นางสาวศิริพร แก้วประเสริฐ นิติกรชำนาญการพิเศษ กรรมการ",
      "3. นายกิตติพงษ์ สุขเจริญ นิติกรชำนาญการ กรรมการและเลขานุการ",
      "ทั้งนี้ ให้คณะกรรมการสอบสวนดำเนินการสอบสวนให้แล้วเสร็จภายใน 120 วันนับแต่วันประชุมครั้งแรก",
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [["B03", "B05"].includes(box) && !c.done ? d : { ...issued(d), dir: "in" }]
}

/** Box C07: the report to the ministry's sub-committee, with two copies of the order and the file. */
function toSubCommittee(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "out", form: "memo", label: "รายงานการดำเนินการทางวินัย", no: letterNo(c, "C07"), date: longDate(c.day("C07")), from: DISCIPLINE, to: "ประธาน อ.ก.พ. กระทรวงการคลัง",
    subject: `รายงานการดำเนินการทางวินัย ${nameOf(c)}`,
    body: [
      `ด้วย${OFFICE}ได้มีคำสั่ง${closed(c) ? "ยุติเรื่อง" : penalty(c) === "ภาคทัณฑ์" ? "ลงโทษภาคทัณฑ์" : `ลงโทษ${penalty(c)}`} ${whoIs(c)} กรณี${deed(c)}`,
      "จึงขอรายงานการดำเนินการทางวินัยพร้อมสำเนาคำสั่ง 2 ฉบับ ต้นฉบับสำนวนการสอบสวน และบันทึกสรุปประวัติและข้อเท็จจริง มาเพื่อโปรดพิจารณา",
    ],
    signer: PERM_SEC, stamp: null,
  }]
}

export const DISCIPLINE_PAPERS: SystemPapers = {
  ...on(["A05", "A06", "A07", "A08"], report),
  A09: (c) => [...report(c, "A09"), ...close(c, "A09")],
  ...on(["A10", "A11", "A14"], charge),
  ...on(["A15", "B17", "C01", "C02", "C03", "C04"], punish),
  ...on(["B03", "B05", "B07"], committee),
  C07: toSubCommittee,
}

// ── ร้องทุกข์ ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** What the person was told and grieves about: a salary step not given. [mock] */
function notice(c: PaperCtx): DocSampleDto[] {
  return [issued({
    dir: "in", form: "memo", label: "หนังสือแจ้งผลการเลื่อนเงินเดือน", no: letterNo(c, "G01", "กค 0201.3"), date: after(c, "G01", -5), from: "สำนักบริหารทรัพยากรบุคคล ส่วนบริหารงานบุคคล", to: nameOf(c),
    subject: "แจ้งผลการเลื่อนเงินเดือน",
    body: [
      `ตามที่${OFFICE}ได้พิจารณาเลื่อนเงินเดือนข้าราชการ ครั้งที่ 1 (1 เมษายน) แล้ว ปรากฏว่าท่านไม่ได้รับการเลื่อนเงินเดือนในครั้งนี้ เนื่องจากผลการประเมินการปฏิบัติราชการอยู่ในระดับต่ำกว่าร้อยละ 60`,
      "หากท่านไม่พอใจผลการพิจารณา มีสิทธิร้องทุกข์ภายใน 30 วันนับแต่วันที่ได้รับแจ้ง",
    ],
    signer: "ผู้อำนวยการสำนักบริหารทรัพยากรบุคคล", stamp: null,
  })]
}

/** Box G06: the grievance, as the person writes it, with the five things it must hold. */
function grievance(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "form", label: "คำร้องทุกข์", place: val(c, "ที่อยู่ติดต่อ", "บ้านเลขที่ 89/12 ถนนพระรามที่ 6 เขตพญาไท กรุงเทพมหานคร"), no: "", date: longDate(c.day("G06")),
    from: c.person?.unit ?? OFFICE, to: OCSC_MSPC, subject: "ร้องทุกข์กรณีไม่ได้รับการเลื่อนเงินเดือน",
    body: [
      `ข้าพเจ้า ${whoIs(c)} ${OFFICE}`,
      `ได้รับแจ้งผลการเลื่อนเงินเดือนเมื่อวันที่ ${after(c, "G01", -3)} ว่าไม่ได้รับการเลื่อนเงินเดือน ครั้งที่ 1 เนื่องจากผลการประเมินต่ำกว่าร้อยละ 60`,
      `ข้าพเจ้าเห็นว่า${val(c, "ข้อเท็จจริงหรือข้อกฎหมาย", "การประเมินไม่ได้นำผลงานตามตัวชี้วัดที่ข้าพเจ้ารายงานพร้อมหลักฐานครบถ้วนมาพิจารณา และไม่ได้แจ้งผลการประเมินให้ทราบก่อนตามหลักเกณฑ์")}`,
      `จึงขอให้${val(c, "คำขอ", "พิจารณาทบทวนผลการประเมินและการเลื่อนเงินเดือนของข้าพเจ้าใหม่ให้ถูกต้อง")} พร้อมนี้ได้แนบสำเนาหนังสือแจ้งผล แบบประเมิน และหลักฐานผลงาน รวมทั้งสำเนาคำร้องทุกข์ 1 ชุด`,
    ],
    signer: ownPost(c), stamp: null, close: "ขอแสดงความนับถือ",
  }
  return [box === "G06" && !c.done ? d : received({ ...d, signed: true }, c, "สำนักงาน ก.พ.", "G06")]
}

/** Box G36: the letter to the person on what was done after the ruling. */
function grievanceResult(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "หนังสือแจ้งผลตามคำวินิจฉัย", no: letterNo(c, "G36"), date: longDate(c.day("G36")), from: DISCIPLINE, to: nameOf(c),
    subject: "แจ้งผลการดำเนินการตามคำวินิจฉัยร้องทุกข์",
    body: [
      `ตามที่ท่านได้ร้องทุกข์กรณีไม่ได้รับการเลื่อนเงินเดือน และคณะกรรมการวินิจฉัยร้องทุกข์ได้มีคำวินิจฉัยให้${OFFICE}พิจารณาผลการประเมินของท่านใหม่ นั้น`,
      `${OFFICE}ได้ดำเนินการตามคำวินิจฉัยแล้ว รายละเอียดตามสำเนาคำสั่งที่แนบ หากท่านไม่พอใจ มีสิทธิฟ้องคดีต่อศาลปกครองชั้นต้นภายใน 90 วันนับแต่วันที่ได้รับแจ้ง`,
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [box === "G36" && !c.done ? d : { ...issued(d), dir: "in" }]
}

/** Box G40: the report and the copy of the ruling sent to the commission. */
function grievanceReport(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "out", form: "letter", label: "หนังสือรายงาน ก.พ.ค.", no: letterNo(c, "G40"), date: longDate(c.day("G40")), from: OFFICE, to: OCSC_MSPC,
    subject: `รายงานผลการดำเนินการตามคำวินิจฉัยร้องทุกข์ของ ${nameOf(c)}`, attach: ["สำเนาคำสั่งตามคำวินิจฉัย จำนวน 1 ฉบับ", "สำเนาหนังสือแจ้งผู้ร้องทุกข์ จำนวน 1 ฉบับ"],
    body: [`ตามที่คณะกรรมการวินิจฉัยร้องทุกข์ได้มีคำวินิจฉัยเรื่องร้องทุกข์ของ ${whoIs(c)} นั้น`, `${OFFICE}ได้ดำเนินการตามคำวินิจฉัยและแจ้งผู้ร้องทุกข์ทราบแล้ว รายละเอียดตามสิ่งที่ส่งมาด้วย`, "จึงเรียนมาเพื่อโปรดทราบ"],
    signer: PERM_SEC, stamp: null,
  }]
}

export const GRIEVANCE: SystemPapers = {
  ...on(["G01", "G02", "G03", "G04"], notice),
  ...on(["G06", "G07", "G12", "G16"], grievance),
  ...on(["G36", "G37"], grievanceResult),
  G40: grievanceReport,
}

// ── อุทธรณ์ ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** The order the person appeals against: a salary cut, with the right to appeal at its foot. */
function appealed(c: PaperCtx): DocSampleDto[] {
  return [issued({
    dir: "in", form: "order", label: "คำสั่งลงโทษที่อุทธรณ์", no: `ที่ ${410 + Number(c.no.replace(/\D/g, "").slice(-2) || 1)}/${Number(c.day("U01").slice(0, 4)) + 543}`, date: after(c, "U01", -3), from: OFFICE, to: "",
    subject: `ลงโทษตัดเงินเดือน ${nameOf(c)}`,
    body: [
      `ด้วย ${whoIs(c)} ไม่มาปฏิบัติราชการโดยไม่ยื่นใบลาตามระเบียบ รวม 5 วันทำการ อันเป็นความผิดวินัยอย่างไม่ร้ายแรง ตามมาตรา 82 (2) และ (5) แห่ง${ACT}`,
      `ฉะนั้น อาศัยอำนาจตามความในมาตรา 96 แห่ง${ACT} จึงให้ลงโทษตัดเงินเดือน ${nameOf(c)} ร้อยละ 2 ของเงินเดือน เป็นเวลา 1 เดือน ทั้งนี้ ตั้งแต่วันที่ได้รับแจ้งคำสั่งเป็นต้นไป`,
      "ผู้ใดประสงค์จะอุทธรณ์คำสั่งนี้ ให้ยื่นอุทธรณ์ต่อคณะกรรมการพิทักษ์ระบบคุณธรรม (ก.พ.ค.) ภายใน 30 วันนับแต่วันที่ได้รับแจ้งคำสั่ง",
    ],
    signer: PERM_SEC, stamp: null,
  })]
}

/** Box U03: the appeal to the chair of the commission, as the person writes it. */
function appeal(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "form", label: "หนังสืออุทธรณ์", place: "บ้านเลขที่ 89/12 ถนนพระรามที่ 6 เขตพญาไท กรุงเทพมหานคร", no: "", date: longDate(c.day("U03")),
    from: c.person?.unit ?? OFFICE, to: OCSC_MSPC, subject: "อุทธรณ์คำสั่งลงโทษตัดเงินเดือน",
    body: [
      `ข้าพเจ้า ${whoIs(c)} ${OFFICE} ได้รับแจ้งคำสั่ง${OFFICE} ลงโทษตัดเงินเดือนร้อยละ 2 เป็นเวลา 1 เดือน เมื่อวันที่ ${after(c, "U01", -1)}`,
      "ข้าพเจ้าไม่เห็นด้วยกับคำสั่งดังกล่าว เนื่องจากในวันที่ถูกกล่าวหาว่าไม่มาปฏิบัติราชการ ข้าพเจ้าป่วยและได้แจ้งผู้บังคับบัญชาทางโทรศัพท์แล้ว แต่ระบบการลาขัดข้องจึงไม่อาจยื่นใบลาได้ทันกำหนด",
      "จึงขอให้คณะกรรมการพิทักษ์ระบบคุณธรรมพิจารณาเพิกถอนคำสั่งลงโทษดังกล่าว พร้อมนี้ได้แนบสำเนาคำสั่ง ใบรับรองแพทย์ และสำเนาหนังสืออุทธรณ์ 1 ชุด",
    ],
    signer: ownPost(c), stamp: null, close: "ขอแสดงความนับถือ",
  }
  return [box === "U03" && !c.done ? d : received({ ...d, signed: true }, c, "สำนักงาน ก.พ.", "U04")]
}

/** ดว.8: the new order after the commission's ruling (U27), sent to the person (U28, U29). */
function newOrder(c: PaperCtx, box: string): DocSampleDto[] {
  const d: DocSampleDto = {
    dir: "out", form: "order", label: "คำสั่งใหม่ตามคำวินิจฉัย (ดว.8)", no: orderNo(c, "U27", 300), date: longDate(c.day("U27")), from: OFFICE, to: "",
    subject: `ยกโทษตัดเงินเดือน ${nameOf(c)} ตามคำวินิจฉัยของ ก.พ.ค.`,
    body: [
      `ตามคำสั่ง${OFFICE} ได้ลงโทษตัดเงินเดือน ${whoIs(c)} ร้อยละ 2 เป็นเวลา 1 เดือน นั้น`,
      `บัดนี้ คณะกรรมการวินิจฉัยอุทธรณ์ได้มีคำวินิจฉัยว่า ${nameOf(c)} มีเหตุอันสมควรที่ไม่อาจยื่นใบลาได้ทันกำหนด จึงให้ยกโทษ`,
      `ฉะนั้น อาศัยอำนาจตามความในมาตรา 116 แห่ง${ACT} จึงให้ยกเลิกคำสั่งดังกล่าว และให้ยกโทษ ${nameOf(c)} กับให้คืนเงินเดือนที่ถูกตัดไปแล้ว`,
      "ผู้ใดประสงค์จะฟ้องคดีต่อศาลปกครองสูงสุด ให้ยื่นฟ้องภายใน 90 วันนับแต่วันที่ได้รับแจ้งคำสั่งนี้",
    ],
    signer: PERM_SEC, stamp: null,
  }
  return [box === "U27" && !c.done ? d : { ...issued(d), dir: "in" }]
}

function appealReport(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "out", form: "letter", label: "หนังสือรายงาน ก.พ.ค.", no: letterNo(c, "U33"), date: longDate(c.day("U33")), from: OFFICE, to: OCSC_MSPC,
    subject: `รายงานผลการปฏิบัติตามคำวินิจฉัยอุทธรณ์ของ ${nameOf(c)}`, attach: ["สำเนาคำสั่งใหม่ จำนวน 1 ฉบับ"],
    body: [`ตามที่คณะกรรมการวินิจฉัยอุทธรณ์ได้มีคำวินิจฉัยให้ยกโทษ ${whoIs(c)} นั้น`, `${OFFICE}ได้มีคำสั่งใหม่ตามคำวินิจฉัยและแจ้งผู้อุทธรณ์ทราบแล้ว รายละเอียดตามสิ่งที่ส่งมาด้วย`, "จึงเรียนมาเพื่อโปรดทราบ"],
    signer: PERM_SEC, stamp: null,
  }]
}

export const APPEAL: SystemPapers = {
  ...on(["U01", "U02"], appealed),
  ...on(["U03", "U04", "U05", "U06", "U07", "U08"], appeal),
  ...on(["U27", "U28", "U29"], newOrder),
  U33: appealReport,
}
