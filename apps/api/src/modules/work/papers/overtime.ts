// The papers of ค่าล่วงเวลา (M4.3, 22 Dec 2026): the request for approval to work outside office hours (ระเบียบ
// กระทรวงการคลังว่าด้วยการเบิกจ่ายเงินตอบแทนการปฏิบัติงานนอกเวลาราชการ พ.ศ. 2550 ข้อ 5), the sheet the workers sign in
// and out on, certified by one of them (ข้อ 9.1), the report to the approver (ข้อ 9.2), the month's evidence for
// payment after the Comptroller General's form (box C12), and the order that delegates the approval (box A06). The hours
// and the money are counted by the same rules as the board (`boards/ot.ts`). Pure.
// [mock] Co-workers, stamps and the month's lines are invented where the work recorded none.
import type { DocSampleDto } from "@mofhr/contracts"
import { addDays } from "../../../shared/dates"
import { isWorkday } from "../boards/board.data"
import { OT_KINDS, type OtType, countDay, hhmm, otPlanOf, otTotals, spanOf } from "../boards/ot"
import { HR, HR_HEAD, OFFICE, PERM_SEC, type PaperCtx, type SystemPapers, headOf, letterNo, longDate, nameOf, on, orderNo, ownPost, received, val } from "./paper"

const REG = "ระเบียบกระทรวงการคลังว่าด้วยการเบิกจ่ายเงินตอบแทนการปฏิบัติงานนอกเวลาราชการ พ.ศ. 2550"
const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]

/** "สองพันสามร้อยห้าสิบบาทถ้วน" for a whole number of baht, as a paper writes a sum in words. */
export function bahtText(n: number): string {
  const digit = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"]
  const place = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"]
  const read = (x: number): string => {
    if (x >= 1_000_000) return `${read(Math.floor(x / 1_000_000))}ล้าน${x % 1_000_000 ? read(x % 1_000_000) : ""}`
    const s = String(x)
    return [...s]
      .map((ch, i) => {
        const d = Number(ch)
        const p = s.length - 1 - i
        if (!d) return ""
        if (p === 0 && d === 1 && s.length > 1) return "เอ็ด"
        if (p === 1 && d === 1) return "สิบ"
        if (p === 1 && d === 2) return "ยี่สิบ"
        return `${digit[d]}${place[p]}`
      })
      .join("")
  }
  return `${n ? read(n) : "ศูนย์"}บาทถ้วน`
}

/** The kind of day the request names, read from its choice. */
function typeOf(c: PaperCtx): OtType {
  const t = val(c, "ประเภท", "")
  return /7\.3|เร่งด่วน/.test(t) ? "urgent" : /วันหยุด/.test(t) ? "holiday" : "workday"
}
/** The day the request asks for: what was recorded, or the next working day after the request. */
function workDay(c: PaperCtx): string {
  const v = Object.entries(c.values).find(([k]) => k.includes("วันที่ปฏิบัติงาน"))?.[1]?.trim()
  if (v && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v
  let d = addDays(c.day("B02"), 1)
  const wanted = typeOf(c) === "holiday" ? (x: string) => !isWorkday(x) : isWorkday
  while (!wanted(d)) d = addDays(d, 1)
  return d
}
/** The span asked for, and as approved (B06 may shorten it): minutes after midnight. */
function spans(c: PaperCtx): { asked: { from: number; to: number }; approved: { from: number; to: number } } {
  const fallback = typeOf(c) === "holiday" ? { from: 8 * 60 + 30, to: 16 * 60 + 30 } : { from: 16 * 60 + 30, to: 19 * 60 + 30 }
  const asked = spanOf(val(c, "ช่วงเวลา:", "")) ?? spanOf(val(c, /^ช่วงเวลา/, "")) ?? fallback
  return { asked, approved: spanOf(val(c, "ช่วงเวลาที่อนุมัติ", "")) ?? asked }
}
const spanText = (s: { from: number; to: number }) => `${hhmm(s.from).replace(" น.", "")}–${hhmm(s.to)}`
/** The workers named: the person, then who was recorded as working with them, else one of the chart's people. */
function workers(c: PaperCtx): { name: string; title: string }[] {
  const own = c.person ? [{ name: c.person.name, title: c.person.title }] : []
  const named = val(c, "ผู้ร่วมปฏิบัติงาน", "")
  const more = named ? named.split(/[,、·]|และ/).map((s) => s.trim()).filter(Boolean).map((name) => ({ name, title: "" })) : c.roster.slice(0, own.length ? 1 : 2).map((p) => ({ name: p.name, title: p.title }))
  return [...own, ...more]
}
/** Who certifies the work: as recorded, else the first co-worker (ข้อ 9.1). */
const certifier = (c: PaperCtx) => val(c, "ผู้รับรองการปฏิบัติงาน", workers(c)[1]?.name ?? nameOf(c))
const unitOf = (c: PaperCtx) => c.person?.unit || "ฝ่ายสารบรรณ"
const approver = (c: PaperCtx) => val(c, "ผู้มีอำนาจอนุมัติ", PERM_SEC)
const urgent = (c: PaperCtx) => /ไม่/.test(c.choice("B03") ?? "") || !!val(c, "เหตุผลที่ขออนุมัติก่อน", "")

/** Boxes B02, B04, B06, B09: the request for approval, sent up by the head of the unit and ruled on by the approver. */
function requestMemo(c: PaperCtx, box: string): DocSampleDto[] {
  const t = typeOf(c)
  const day = workDay(c)
  const { asked, approved } = spans(c)
  const place = val(c, "สถานที่ปฏิบัติงาน", "ในที่ตั้งสำนักงาน")
  const ruled = c.passed("B06")
  const no = /ไม่อนุมัติ/.test(c.choice("B06") ?? "")
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "บันทึกขออนุมัติปฏิบัติงานนอกเวลาราชการ", no: letterNo(c, "B02", "กค 0201.1"), date: longDate(c.day("B02")),
    from: `${unitOf(c)} ${OFFICE}`, to: approver(c),
    ...(urgent(c) ? { urgency: "ด่วน" } : {}),
    subject: "ขออนุมัติให้ข้าราชการปฏิบัติงานนอกเวลาราชการ",
    body: [
      `ด้วย${unitOf(c)} ${val(c, "เหตุผลความจำเป็น", "มีงานเร่งด่วนต้องจัดทำและตรวจสอบเอกสารให้แล้วเสร็จทันกำหนด ซึ่งไม่อาจดำเนินการให้เสร็จได้ภายในเวลาราชการ")}`,
      `จึงขออนุมัติให้ข้าราชการตามรายชื่อข้างล่างนี้ปฏิบัติงานนอกเวลาราชการใน${OT_KINDS[t].name} วันที่ ${longDate(day)} เวลา ${spanText(asked)} ณ ${place} เฉพาะช่วงเวลาที่จำเป็นตามข้อ 5 แห่ง${REG} โดยให้ ${certifier(c)} เป็นผู้รับรองการปฏิบัติงาน`,
      ...(urgent(c) ? [`ทั้งนี้ ไม่อาจขออนุมัติไว้ก่อนได้ เนื่องจาก${val(c, "เหตุผลที่ขออนุมัติก่อน", "ได้รับมอบหมายงานเร่งด่วนหลังเวลาราชการในวันเดียวกัน")}`] : []),
      "จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติ",
    ],
    table: { head: ["ลำดับ", "ชื่อ - สกุล", "ตำแหน่ง", "วันที่", "ช่วงเวลา"], rows: workers(c).map((w, i) => [String(i + 1), w.name, w.title || "–", longDate(day), spanText(asked)]) },
    signer: headOf(c), stamp: null,
    boxes: [{
      title: "คำสั่งผู้มีอำนาจอนุมัติ",
      lines: [
        ruled ? (no ? "☐ อนุมัติ   ☑ ไม่อนุมัติ" : "☑ อนุมัติ   ☐ ไม่อนุมัติ") : "☐ อนุมัติ   ☐ ไม่อนุมัติ",
        ruled && no ? `เหตุผล ${val(c, "เหตุผล (กรณีไม่อนุมัติ)", "ไม่มีความจำเป็นต้องปฏิบัติงานนอกเวลาราชการ")}` : `ช่วงเวลาที่อนุมัติ ${ruled ? spanText(approved) : "................................"}`,
      ],
      signer: approver(c), signed: ruled,
    }],
  }
  if (box === "B02" || box === "B04") return [c.done ? { ...d, signed: true } : d]
  return [received({ ...d, signed: true }, c, "สป.กค.", "B02")]
}

/** The stamps of the day worked: what was recorded, else in at the office's hours and out a little before the approval ends. */
function stampsOf(c: PaperCtx, approved: { from: number; to: number }): { in: number; out: number } {
  const s = spanOf(val(c, "เวลาเข้า–ออกจริง", ""))
  if (s) return { in: s.from, out: s.to }
  return typeOf(c) === "holiday" ? { in: approved.from + 9, out: approved.to - 4 } : { in: 8 * 60 + 12, out: approved.to - 15 }
}

/** Boxes B09, B10: the sheet the workers sign in and out on, certified by one of them. */
function signSheet(c: PaperCtx, box: string): DocSampleDto[] {
  const { approved } = spans(c)
  const st = stampsOf(c, approved)
  const day = workDay(c)
  const out = c.passed("B09") || (box === "B10" && c.done) ? st.out : null
  const rows = workers(c).map((w, i) => {
    const late = i ? (i * 7) % 20 : 0
    const at = typeOf(c) === "holiday" ? hhmm(st.in + i * 3) : hhmm(Math.max(approved.from, st.in))
    return [String(i + 1), w.name, at, out === null ? "" : hhmm(out + late), out === null ? "" : i ? "ร่วมจัดทำและตรวจสอบเอกสาร" : val(c, "ผลงานที่ทำ", "จัดทำและตรวจสอบเอกสารแล้วเสร็จ")]
  })
  return [{
    dir: box === "B10" ? "in" : "out", form: "form", label: "บัญชีลงเวลาการปฏิบัติงานนอกเวลาราชการ", heading: "บัญชีลงเวลาการปฏิบัติงานนอกเวลาราชการ", no: "",
    date: longDate(day), from: `${unitOf(c)} ${OFFICE}`, to: approver(c),
    subject: `ปฏิบัติงานนอกเวลาราชการ${OT_KINDS[typeOf(c)].name} วันที่ ${longDate(day)}`,
    body: [`ตามที่ได้รับอนุมัติให้ปฏิบัติงานนอกเวลาราชการ เวลา ${spanText(approved)} ณ ${val(c, "สถานที่ปฏิบัติงาน", "ในที่ตั้งสำนักงาน")} ผู้ปฏิบัติงานได้ลงเวลามาและเวลากลับดังนี้`],
    table: { head: ["ลำดับ", "ชื่อ - สกุล", "เวลามา", "เวลากลับ", "งานที่ปฏิบัติ"], rows },
    signer: ownPost(c), stamp: null, ...(c.passed("B09") ? { signed: true } : {}),
    boxes: [{ title: "ผู้รับรองการปฏิบัติงาน", lines: ["ขอรับรองว่าผู้มีรายชื่อข้างต้นได้ปฏิบัติงานนอกเวลาราชการจริง"], signer: "ผู้รับรองการปฏิบัติงาน", signerName: certifier(c), signed: c.passed("B10") }],
  }]
}

/** Box B11: the report to the approver, within 15 days of the work (ข้อ 9.2), with the hours the system counted. */
function reportMemo(c: PaperCtx): DocSampleDto[] {
  const t = typeOf(c)
  const { approved } = spans(c)
  const st = stampsOf(c, approved)
  const k = countDay(t, [approved], st)
  const rest = k.minutes % 60
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "บันทึกรายงานผลการปฏิบัติงานนอกเวลาราชการ", no: letterNo(c, "B11", "กค 0201.1"), date: longDate(c.day("B11")),
    from: `${unitOf(c)} ${OFFICE}`, to: approver(c),
    subject: "รายงานผลการปฏิบัติงานนอกเวลาราชการ",
    body: [
      `ตามที่ได้รับอนุมัติให้ข้าราชการของ${unitOf(c)}ปฏิบัติงานนอกเวลาราชการใน${OT_KINDS[t].name} วันที่ ${longDate(workDay(c))} เวลา ${spanText(approved)} นั้น`,
      `บัดนี้ การปฏิบัติงานดังกล่าวแล้วเสร็จ ${val(c, "ผลการปฏิบัติงาน", "ได้จัดทำและตรวจสอบเอกสารครบถ้วนตามที่ได้รับมอบหมาย")} โดยมีผู้รับรองการปฏิบัติงานตามบัญชีลงเวลา นับเวลาได้ ${k.hours} ชั่วโมง${rest ? ` (ไม่นับเศษ ${rest} นาที ตามข้อ 8.2)` : ""}${k.hours > k.paid ? ` เบิกได้ไม่เกิน ${OT_KINDS[t].cap} ชั่วโมงต่อ${OT_KINDS[t].per}` : ""} รายละเอียดดังนี้`,
      "จึงเรียนมาเพื่อโปรดทราบ",
    ],
    table: {
      head: ["ชื่อ - สกุล", "เวลาที่อนุมัติ", "เวลามา–กลับจริง", "ชั่วโมงที่เบิกได้", "จำนวนเงิน (บาท)"],
      rows: [[nameOf(c), spanText(approved), `${hhmm(st.in).replace(" น.", "")}–${hhmm(st.out)}`, String(k.paid), k.pay.toLocaleString("th-TH")]],
    },
    signer: headOf(c), stamp: null,
  }
  return [c.done ? { ...d, signed: true } : d]
}

/** The month of the claim: as recorded ("พฤศจิกายน 2569", or a date), else the month the claim was begun (C01: สิ้นเดือน). */
function claimMonth(c: PaperCtx): string {
  const v = Object.entries(c.values).find(([k]) => k.includes("งวดเดือน"))?.[1]?.trim() ?? ""
  if (/^\d{4}-\d{2}/.test(v)) return v.slice(0, 7)
  const m = MONTHS.findIndex((x) => v.includes(x))
  const y = /\d{4}/.exec(v)?.[0]
  if (m >= 0 && y) return `${Number(y) - 543}-${String(m + 1).padStart(2, "0")}`
  return c.day("C01").slice(0, 7)
}
const monthName = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${Number(ym.slice(0, 4)) + 543}`

/** Boxes C11–C14: the request to pay, with the evidence after the Comptroller General's form attached. */
function claimMemo(c: PaperCtx, box: string): DocSampleDto[] {
  const ym = claimMonth(c)
  // everyone of the office, as the board counts them: the same people, hours and money as its figures of the month
  const people = (c.staff ?? c.roster).map((p) => ({ p, lines: otPlanOf(p.id ?? p.name, ym, c.today) }))
  const cutDone = c.passed("C11")
  const rows = people
    .map(({ p, lines }) => {
      const paid = lines.filter((l) => l.state === "paid")
      const sum = otTotals(lines)
      return { p, paid, sum, cut: lines.filter((l) => l.state === "cut").length }
    })
    .filter((x) => x.paid.length)
  const total = rows.reduce((a, x) => a + x.sum.pay, 0)
  // every line cut, also of those left with nothing to claim, as the board counts them
  const cuts = people.reduce((a, x) => a + x.lines.filter((l) => l.state === "cut").length, 0)
  const paidOn = longDate(addDays(`${ym}-01`, 40).slice(0, 7) + "-05")
  const d: DocSampleDto = {
    dir: "out", form: "memo", label: "บันทึกขอเบิกเงินตอบแทนนอกเวลาราชการประจำเดือน", no: letterNo(c, "C01", "กค 0201.3"), date: longDate(c.day(box === "C11" ? "C11" : "C12")),
    from: HR, to: approver(c),
    subject: `ขออนุมัติเบิกจ่ายเงินตอบแทนการปฏิบัติงานนอกเวลาราชการ ประจำเดือน${monthName(ym)}`,
    body: [
      `ด้วย${OFFICE} ได้อนุมัติให้ข้าราชการปฏิบัติงานนอกเวลาราชการในเดือน${monthName(ym)} และผู้ปฏิบัติงานได้ลงเวลาและรายงานผลแล้ว สำนักบริหารทรัพยากรบุคคลได้คำนวณจากช่วงเวลาที่อนุมัติซึ่งตรงกับเวลาเข้า–ออกจริงตาม${REG}`,
      cutDone
        ? `โดยได้ตัดรายการที่ไม่มีสิทธิเบิกออก ${cuts} รายการ (ช่วงที่ตรงกับตารางเวรรักษาการณ์ หรือเดินทางไปราชการโดยมิได้อนุมัติไว้ก่อน) คงเหลือผู้มีสิทธิ ${rows.length} ราย เป็นเงินทั้งสิ้น ${total.toLocaleString("th-TH")} บาท (${bahtText(total)}) รายละเอียดตามหลักฐานที่แนบ`
        : `ระบบพบรายการที่อาจซ้ำซ้อนหรือไม่มีสิทธิ ${cuts} รายการ ซึ่งรอเจ้าหน้าที่ตรวจและตัดออก ก่อนสรุปยอดเงินที่เบิก`,
      "จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติ",
    ],
    signer: HR_HEAD, stamp: null,
    ...(c.passed("C14") || (box === "C14" && c.done) ? { signed: true } : {}),
    boxes: [
      { title: "ผู้รับรองการปฏิบัติงาน", lines: ["ขอรับรองว่าผู้มีรายชื่อในหลักฐานที่แนบได้ปฏิบัติงานนอกเวลาราชการจริง"], signer: "ผู้รับรองการปฏิบัติงาน", signed: c.passed("C13") },
      { title: "ผู้จ่ายเงิน", lines: ["ได้ตรวจสอบความครบถ้วนของหลักฐานแล้ว"], signer: "เจ้าหน้าที่การเงิน สำนักบริหารการคลัง", signed: c.passed("C14") },
    ],
    annex: {
      title: `หลักฐานการเบิกจ่ายเงินตอบแทนการปฏิบัติงานนอกเวลาราชการ ส่วนราชการ ${OFFICE} ประจำเดือน${monthName(ym)}`,
      head: ["ลำดับที่", "ชื่อ - สกุล", "วันที่ปฏิบัติงาน", "ชม. วันทำการ", "ชม. วันหยุด", "จำนวนเงิน (บาท)", "วัน เดือน ปี ที่รับเงิน", "ลายมือชื่อผู้รับเงิน", "หมายเหตุ"],
      rows: [
        ...rows.map((x, i) => [
          String(i + 1),
          x.p.name,
          x.paid.map((l) => String(Number(l.date.slice(8)))).join(", "),
          String(x.sum.workday + x.sum.urgent),
          String(x.sum.holiday),
          x.sum.pay.toLocaleString("th-TH"),
          c.passed("C14") ? paidOn : "",
          "",
          x.sum.urgent ? "ภารกิจเร่งด่วน ข้อ 7.3" : x.cut && cutDone ? `ตัดออก ${x.cut} รายการ` : "",
        ]),
        ["", "รวมทั้งสิ้น", "", String(rows.reduce((a, x) => a + x.sum.workday + x.sum.urgent, 0)), String(rows.reduce((a, x) => a + x.sum.holiday, 0)), total.toLocaleString("th-TH"), "", "", `(${bahtText(total)})`],
      ],
    },
  }
  return [d]
}

/** Box A06: the order by which the permanent secretary delegates the approval, attached to the setting. */
function delegation(c: PaperCtx): DocSampleDto[] {
  const day = c.day("A06")
  return [{
    dir: "in", form: "order", label: "คำสั่งมอบอำนาจอนุมัติการปฏิบัติงานนอกเวลาราชการ", no: orderNo({ ...c, done: true }, "A06", 1200), date: longDate(day), from: OFFICE, to: "",
    subject: "มอบอำนาจการอนุมัติให้ข้าราชการปฏิบัติงานนอกเวลาราชการ",
    body: [
      `เพื่อให้การอนุมัติให้ข้าราชการปฏิบัติงานนอกเวลาราชการตาม${REG} เป็นไปด้วยความรวดเร็ว`,
      `อาศัยอำนาจตามความในมาตรา 38 แห่งพระราชบัญญัติระเบียบบริหารราชการแผ่นดิน พ.ศ. 2534 ปลัดกระทรวงการคลังจึงมอบอำนาจการอนุมัติให้ข้าราชการปฏิบัติงานนอกเวลาราชการ และการรับรายงานผลการปฏิบัติงาน ให้${val(c, "ผู้มีอำนาจอนุมัติ", "ผู้อำนวยการสำนักหรือกองที่ได้รับมอบหมาย")} เป็นผู้ปฏิบัติราชการแทน`,
      "ทั้งนี้ ตั้งแต่บัดนี้เป็นต้นไป",
    ],
    signer: PERM_SEC, stamp: null, signed: true,
  }]
}

export const OVERTIME: SystemPapers = {
  A06: delegation,
  ...on(["B02", "B04", "B06"], requestMemo),
  B09: (c, box) => [...requestMemo(c, box), ...signSheet(c, box)],
  B10: signSheet,
  B11: reportMemo,
  ...on(["C11", "C13", "C14"], claimMemo),
}
