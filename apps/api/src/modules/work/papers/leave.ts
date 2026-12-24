// The papers of การลา and ระบบบันทึกเวลา. A leave form is the form of its kind after the forms at the end of the
// Regulation of the Office of the Prime Minister on Leave of Civil Servants B.E. 2555 (ระเบียบสำนักนายกรัฐมนตรีว่าด้วย
// การลาของข้าราชการ พ.ศ. 2555): the person writes and signs it, the superior writes a comment under it, the one who may
// allow it writes the order. The same paper shows on the step that sends it and on each step that takes it in; the
// boxes under it are signed as those steps are passed. [mock] Dates, places and the year's count of leave are invented
// when the work recorded none.
import type { DocSampleDto } from "@mofhr/contracts"
import { ALLOWED_AT, askedFor, lengthOf, yearOf as leaveYear } from "../leave/leave"
import { HR, HR_HEAD, OFFICE, PERM_SEC, type PaperCtx, type SystemPapers, after, fiscalOf, headOf, letterNo, longDate, nameOf, on, ownPost, shift, val, whoIs } from "./paper"

/** Each kind of leave: the form's printed name, what it asks for, who allows it, the box where they do. */
interface LeaveKind {
  heading: string | ((c: PaperCtx) => string)
  /** "ลาป่วย", the words after "ขอ". */
  what: (c: PaperCtx) => string
  /** The lines of the body after "ข้าพเจ้า …". */
  body: (c: PaperCtx, from: string, to: string, days: number, length: string) => string[]
  /** The one who may allow it, as "เรียน" names them. */
  to: (c: PaperCtx) => string
  /** The box where a superior comments first (if any); where it is allowed is `ALLOWED_AT`. */
  comment?: string
  days: number
  /** The year's count of leave, as a table, on the forms that carry one. */
  stats?: boolean
}

const SICK_TYPES = ["ลาป่วย", "ลากิจส่วนตัว", "ลาพักผ่อน"]
const contact = (c: PaperCtx): string => val(c, "สถานที่ติดต่อ", "บ้านเลขที่ 89/12 ถนนพระรามที่ 6 แขวงสามเสนใน เขตพญาไท กรุงเทพมหานคร โทร. 08 1234 5678")

/** What someone goes away to do, read from the course they gave: the regulation has one form for study, training, research and a visit. */
function studyOf(c: PaperCtx): { act: string; course: string; abroad: boolean } {
  const course = val(c, "หลักสูตร", "ระดับปริญญาโท วิชาการบริหารการเงินสาธารณะ ณ มหาวิทยาลัยแห่งชาติออสเตรเลีย ประเทศออสเตรเลีย ด้วยทุนรัฐบาลออสเตรเลีย (Australia Awards)")
  const act = /^(ฝึกอบรม|ดูงาน|ปฏิบัติการวิจัย)/.exec(course)?.[1] ?? "ศึกษาต่อ"
  return { act, course: course.replace(new RegExp(`^${act}\\s*`), ""), abroad: val(c, "ศึกษา / ฝึกอบรม", "ต่างประเทศ") !== "ในประเทศ" }
}

const KINDS: Record<string, LeaveKind> = {
  sick: {
    // the regulation has a form of its own for vacation
    heading: (c) => (KINDS.sick!.what(c) === "ลาพักผ่อน" ? "แบบใบลาพักผ่อน" : "แบบใบลาป่วย ลาคลอดบุตร ลากิจส่วนตัว"),
    what: (c) => SICK_TYPES.find((t) => val(c, "ประเภทการลา", "").startsWith(t)) ?? "ลาป่วย",
    body: (c, from, to, days) => {
      const what = KINDS.sick!.what(c)
      if (what === "ลาพักผ่อน")
        return [
          `มีวันลาพักผ่อนสะสม ${leaveYear(c.person ?? {}, c.day("A02")).carry} วันทำการ มีสิทธิลาพักผ่อนประจำปีนี้อีก 10 วันทำการ รวมเป็น ${leaveYear(c.person ?? {}, c.day("A02")).total} วันทำการ ขอลาพักผ่อนตั้งแต่วันที่ ${from} ถึงวันที่ ${to} มีกำหนด ${days} วัน`,
          `ในระหว่างลาจะติดต่อข้าพเจ้าได้ที่ ${contact(c)}`,
        ]
      const why = val(c, "รายละเอียด", what === "ลาป่วย" ? "ป่วยเป็นไข้หวัดใหญ่ แพทย์ให้พักรักษาตัว" : "ต้องไปดำเนินการเรื่องทะเบียนบ้านของบิดาที่ต่างจังหวัด")
      return [
        `ขอ${what} เนื่องจาก${why} ตั้งแต่วันที่ ${from} ถึงวันที่ ${to} มีกำหนด ${days} วัน`,
        `ข้าพเจ้าได้${what}ครั้งสุดท้ายตั้งแต่วันที่ ${after(c, "A02", -64)} ถึงวันที่ ${after(c, "A02", -63)} มีกำหนด 2 วัน ในระหว่างลาจะติดต่อข้าพเจ้าได้ที่ ${contact(c)}`,
      ]
    },
    to: headOf,
    comment: "A06",
    days: 2,
    stats: true,
  },
  maternity: {
    heading: "แบบใบลาป่วย ลาคลอดบุตร ลากิจส่วนตัว",
    what: () => "ลาคลอดบุตร",
    body: (c, from, to, days) => [
      `ขอลาคลอดบุตร ตั้งแต่วันที่ ${from} ถึงวันที่ ${to} มีกำหนด ${days} วัน`,
      `ข้าพเจ้ายังไม่เคยลาคลอดบุตรในปีงบประมาณนี้ ในระหว่างลาจะติดต่อข้าพเจ้าได้ที่ ${contact(c)}`,
    ],
    to: headOf,
    days: 90,
    stats: true,
  },
  paternity: {
    heading: "แบบใบลาไปช่วยเหลือภริยาที่คลอดบุตร",
    what: () => "ลาไปช่วยเหลือภริยาที่คลอดบุตร",
    body: (c, from, to, days) => [
      `มีความประสงค์ขอลาไปช่วยเหลือนางสาวพิมพ์ชนก ใจงาม ซึ่งเป็นภริยาโดยชอบด้วยกฎหมาย ที่คลอดบุตรเมื่อวันที่ ${val(c, "วันที่ภริยาคลอด", after(c, "B12", -2))}`,
      `จึงขอลาตั้งแต่วันที่ ${from} ถึงวันที่ ${to} มีกำหนด ${days} วันทำการ ในระหว่างลาจะติดต่อข้าพเจ้าได้ที่ ${contact(c)}`,
    ],
    to: headOf,
    days: 10,
  },
  spouse: {
    heading: "แบบใบลาติดตามคู่สมรส",
    what: () => "ลาติดตามคู่สมรส",
    body: (c, from, to, _days, length) => [
      `มีความประสงค์ขอลาติดตามคู่สมรส คือ ${val(c, "ข้อมูลคู่สมรส", "นายวีรยุทธ ศรีประเสริฐ ตำแหน่งที่ปรึกษาการพาณิชย์ ซึ่งไปปฏิบัติราชการ ณ ประเทศญี่ปุ่น มีกำหนด 2 ปี")}`,
      `จึงขอลาติดตามคู่สมรสตั้งแต่วันที่ ${from} ถึงวันที่ ${to} มีกำหนด ${length} ในระหว่างลาจะติดต่อข้าพเจ้าได้ที่ สถานเอกอัครราชทูต ณ กรุงโตเกียว`,
    ],
    to: () => PERM_SEC,
    days: 730,
  },
  ordain: {
    heading: "แบบใบลาอุปสมบทหรือการลาไปประกอบพิธีฮัจย์",
    what: () => "ลาอุปสมบท",
    body: (c, from, to, days) => [
      `เข้ารับราชการเมื่อวันที่ ${after(c, "C05", -2930)} ข้าพเจ้ายังไม่เคยอุปสมบท บัดนี้มีศรัทธาจะอุปสมบทในพระพุทธศาสนา ณ วัดบวรนิเวศวิหาร ตั้งอยู่ ณ แขวงวัดบวรนิเวศ เขตพระนคร กรุงเทพมหานคร`,
      `กำหนดอุปสมบทวันที่ ${from} และจะจำพรรษาอยู่ ณ วัดบวรนิเวศวิหาร จึงขอลาตั้งแต่วันที่ ${from} ถึงวันที่ ${to} มีกำหนด ${days} วัน`,
    ],
    to: () => PERM_SEC,
    days: 120,
  },
  military: {
    heading: "แบบรายงานลาเข้ารับการตรวจเลือกหรือเข้ารับการเตรียมพล",
    what: () => "รายงานลาเข้ารับการตรวจเลือก",
    body: (c, from, to, days) => [
      `ได้รับหมายเรียกของนายอำเภอเมืองนนทบุรี ที่ 112/${fiscalOf(c.day("D05"))} ลงวันที่ ${after(c, "D05", -10)} ให้เข้ารับการตรวจเลือกเพื่อรับราชการทหาร ณ ศาลาว่าการอำเภอเมืองนนทบุรี`,
      `ตั้งแต่วันที่ ${from} ถึงวันที่ ${to} มีกำหนด ${days} วัน จึงรายงานลาเพื่อไปเข้ารับการตรวจเลือกตามหมายเรียกดังกล่าว`,
    ],
    to: headOf,
    days: 1,
  },
  study: {
    heading: "แบบใบลาไปศึกษา ฝึกอบรม ปฏิบัติการวิจัย หรือดูงาน",
    what: (c) => `ลาไป${studyOf(c).act}`,
    body: (c, from, to, _days, length) => [
      `ขอลาไป${studyOf(c).act} ${studyOf(c).course}`,
      `มีกำหนด ${length} ตั้งแต่วันที่ ${from} ถึงวันที่ ${to} ในระหว่างลาจะติดต่อข้าพเจ้าได้ที่ ${studyOf(c).abroad ? "สถานเอกอัครราชทูตไทยในประเทศที่ไป" : contact(c)}`,
    ],
    to: () => PERM_SEC,
    days: 730,
  },
  intl: {
    heading: "แบบใบลาไปปฏิบัติงานในองค์การระหว่างประเทศ",
    what: () => "ลาไปปฏิบัติงานในองค์การระหว่างประเทศ",
    body: (c, from, to, _days, length) => [
      `ได้รับการคัดเลือกให้ไปปฏิบัติงานในตำแหน่งเจ้าหน้าที่วิเคราะห์นโยบายการคลัง ณ ${val(c, "องค์การ", "ธนาคารพัฒนาเอเชีย (ADB) กรุงมะนิลา สาธารณรัฐฟิลิปปินส์")}`,
      `จึงขอลาไปปฏิบัติงานดังกล่าว ตั้งแต่วันที่ ${from} ถึงวันที่ ${to} มีกำหนด ${length}`,
    ],
    to: () => "รัฐมนตรีว่าการกระทรวงการคลัง",
    days: 365,
  },
  rehab: {
    heading: "แบบใบลาไปฟื้นฟูสมรรถภาพด้านอาชีพ",
    what: () => "ลาไปฟื้นฟูสมรรถภาพด้านอาชีพ",
    body: (c, from, to, days) => [
      `ได้รับอันตรายจากการปฏิบัติราชการตามหน้าที่ ${val(c, "เหตุ", "จากอุบัติเหตุรถยนต์ราชการระหว่างเดินทางไปราชการ")} จนเป็นเหตุให้ทุพพลภาพ`,
      `ขอลาไปเข้ารับการฝึกอบรมหลักสูตรฟื้นฟูสมรรถภาพด้านอาชีพ ณ ศูนย์ฟื้นฟูสมรรถภาพคนพิการ กรมส่งเสริมและพัฒนาคุณภาพชีวิตคนพิการ ตั้งแต่วันที่ ${from} ถึงวันที่ ${to} มีกำหนด ${days} วัน`,
    ],
    to: () => PERM_SEC,
    days: 180,
  },
  cancel: {
    heading: "แบบใบขอยกเลิกวันลา",
    what: () => "ขอยกเลิกวันลา",
    body: (c, from, to) => [
      `ตามที่ข้าพเจ้าได้รับอนุญาตให้ลาพักผ่อน ตั้งแต่วันที่ ${from} ถึงวันที่ ${to} มีกำหนด 3 วัน นั้น`,
      `เนื่องจาก${val(c, "เหตุผล", "มีราชการจำเป็นต้องเข้าร่วมการประชุมจัดทำงบประมาณ")} จึงขอยกเลิกวันลาพักผ่อนดังกล่าว จำนวน 3 วัน`,
    ],
    to: headOf,
    days: 3,
  },
}

/** The box a kind is sent from: its first box. */
const ENTRY: Record<string, string> = { sick: "A02", maternity: "B05", paternity: "B12", spouse: "B18", ordain: "C05", military: "D05", study: "E05", intl: "E16", rehab: "E22", cancel: "A13" }

/** The person's own boxes, where the form is written; on the rest it is taken in. */
const OWN = new Set(["A02", "A13", "B02", "B03", "B05", "B12", "B18", "C02", "C03", "C05", "D02", "D03", "D05", "E02", "E03", "E05", "E16", "E22", "E26"])

/** A person's leave form, as its kind's form at the end of the regulation. */
function leaveForm(c: PaperCtx, box: string): DocSampleDto[] {
  const k = KINDS[c.kind]
  const entry = ENTRY[c.kind]
  const allow = ALLOWED_AT[c.kind] ?? ""
  if (!k || !entry) return []
  // the period the form recorded; [mock] one of the kind's usual length where the work recorded none (the seed)
  const asked = askedFor(c.kind, c.values, c.person ?? {}, c.day(entry))
  const start = asked?.from ?? shift(c.day(entry), c.kind === "cancel" ? 10 : c.kind === "sick" ? 0 : 14)
  const days = asked?.days ?? k.days
  const end = asked?.to ?? shift(start, Math.max(0, days - 1))
  const from = longDate(start)
  const p = c.person
  const year = leaveYear(p ?? {}, c.day(entry))
  const what = k.what(c)
  const heading = typeof k.heading === "string" ? k.heading : k.heading(c)
  const doc: DocSampleDto = {
    dir: "out",
    form: "form",
    label: heading.replace(/^แบบ/, ""),
    heading,
    place: OFFICE,
    no: "",
    date: longDate(c.day(entry)),
    from: p?.unit ?? OFFICE,
    to: k.to(c),
    subject: what === "รายงานลาเข้ารับการตรวจเลือก" ? "รายงานลาเข้ารับการตรวจเลือก" : `ขอ${what.replace(/^ขอ/, "")}`,
    body: [`ข้าพเจ้า ${nameOf(c)} ตำแหน่ง${p?.title ?? ""}${p?.unit ? ` สังกัด${p.unit} ${OFFICE}` : ""}`, ...k.body(c, from, longDate(end), days, asked ? lengthOf(start, end, days) : days === 730 ? "2 ปี" : days === 365 ? "1 ปี" : `${days} วัน`)],
    signer: ownPost(c),
    stamp: null,
    close: "ขอแสดงความนับถือ",
    ...(what === "ลาพักผ่อน"
      ? { table: { head: ["ประเภทลา", "ลามาแล้ว (วันทำการ)", "ลาครั้งนี้ (วันทำการ)", "รวมเป็น (วันทำการ)"], rows: [["พักผ่อน", String(year.used.ลาพักผ่อน), String(days), String(year.used.ลาพักผ่อน + days)]] } }
      : k.stats
      ? {
          table: {
            head: ["ประเภทลา", "ลามาแล้ว (วันทำการ)", "ลาครั้งนี้ (วันทำการ)", "รวมเป็น (วันทำการ)"],
            rows: [
              ...(["ลาป่วย", "ลากิจส่วนตัว"] as const).map((t) => [t.replace("ลา", ""), String(year.used[t]), what === t ? String(days) : "–", String(year.used[t] + (what === t ? days : 0))]),
              ["คลอดบุตร", "–", what === "ลาคลอดบุตร" ? String(days) : "–", what === "ลาคลอดบุตร" ? String(days) : "–"],
            ],
          },
        }
      : {}),
    boxes: [
      ...(k.comment
        ? [{ title: "ความเห็นผู้บังคับบัญชา", lines: [c.passed(k.comment) ? val(c, "ความเห็น", "เห็นควรอนุญาต") : "........................................"], signer: headOf(c), signed: c.passed(k.comment) }]
        : []),
      {
        title: c.kind === "military" ? "ผู้รับรายงาน" : "คำสั่ง",
        lines: c.kind === "military" ? ["ได้รับรายงานแล้ว"] : [c.passed(allow) ? `☑ อนุญาต   ☐ ไม่อนุญาต` : "☐ อนุญาต   ☐ ไม่อนุญาต"],
        signer: k.to(c),
        signed: c.passed(allow),
      },
    ],
  }
  // the person's own step writes it; every later step takes it in, signed
  return [OWN.has(box) && !c.done ? doc : { ...doc, dir: "in" }]
}

/** The officer's letters for leave to study abroad: to the OCSC, and to the Ministry of Foreign Affairs for a passport. */
function studyLetters(c: PaperCtx): DocSampleDto[] {
  const start = longDate(shift(c.day("E05"), 14))
  return [
    {
      dir: "out", form: "letter", label: "หนังสือแจ้งสำนักงาน ก.พ.", no: letterNo(c, "E08"), date: longDate(c.day("E08")), from: OFFICE, to: "เลขาธิการ ก.พ.",
      subject: "แจ้งการอนุญาตให้ข้าราชการลาไปศึกษาต่อ ณ ต่างประเทศ",
      body: [`ด้วย${OFFICE}ได้อนุญาตให้ ${whoIs(c)} ลาไปศึกษาต่อระดับปริญญาโท ณ ประเทศออสเตรเลีย ด้วยทุนรัฐบาลออสเตรเลีย มีกำหนด 2 ปี โดยจะเริ่มหยุดราชการตั้งแต่วันที่ ${start} เป็นต้นไป`, "จึงเรียนมาเพื่อโปรดทราบ"],
      signer: `${HR_HEAD} ปฏิบัติราชการแทนปลัดกระทรวงการคลัง`, stamp: null,
    },
    {
      dir: "out", form: "letter", label: "หนังสือถึงกระทรวงการต่างประเทศ", no: letterNo(c, "E08", "กค 0201.3", true), date: longDate(c.day("E08")), from: OFFICE, to: "อธิบดีกรมการกงสุล",
      subject: "ขอให้ออกหนังสือเดินทางราชการ",
      body: [`ด้วย ${whoIs(c)} ได้รับอนุญาตให้ลาไปศึกษาต่อ ณ ประเทศออสเตรเลีย มีกำหนด 2 ปี ตั้งแต่วันที่ ${start}`, "จึงเรียนมาเพื่อโปรดพิจารณาออกหนังสือเดินทางราชการให้แก่ข้าราชการดังกล่าว พร้อมหนังสือรับรองเพื่อประกอบการขอรับการตรวจลงตรา จะขอบคุณมาก"],
      signer: `${HR_HEAD} ปฏิบัติราชการแทนปลัดกระทรวงการคลัง`, stamp: null,
    },
  ]
}

/** A superior calls someone back from leave: a memorandum to them. */
function recallMemo(c: PaperCtx): DocSampleDto[] {
  return [{
    dir: "out", form: "memo", label: "บันทึกเรียกตัวกลับ", no: letterNo(c, "A17", "กค 0205"), date: longDate(c.day("A17")), from: c.person?.unit ?? OFFICE, to: nameOf(c),
    subject: "ให้กลับมาปฏิบัติราชการระหว่างลา",
    body: [`ตามที่ท่านได้รับอนุญาตให้ลาพักผ่อน ตั้งแต่วันที่ ${after(c, "A17", -1)} ถึงวันที่ ${after(c, "A17", 3)} นั้น`, `เนื่องจาก${val(c, "เหตุผลที่เรียกตัวกลับ", "มีราชการจำเป็นเร่งด่วนเกี่ยวกับการจัดทำคำของบประมาณ")} จึงให้ท่านกลับมาปฏิบัติราชการตั้งแต่วันที่ ${val(c, "วันที่ต้องกลับมาปฏิบัติราชการ", after(c, "A17", 1))} เป็นต้นไป และให้ยื่นขอยกเลิกวันลาที่เหลือ`],
    signer: headOf(c), stamp: null,
  }]
}

const FORM_BOXES = ["A02", "A06", "A08", "A13", "A15", "B02", "B03", "B05", "B06", "B12", "B13", "B18", "B19", "C02", "C03", "C05", "C06", "C08", "D02", "D03", "D05", "D06", "E02", "E03", "E05", "E06", "E16", "E17", "E22", "E23", "E26", "E27", "E11"]

export const LEAVE: SystemPapers = {
  ...on(FORM_BOXES, leaveForm),
  E08: studyLetters,
  A17: recallMemo,
  A18: recallMemo,
}

/** A request to correct a day's time stamps: the system's form, as the approver reads it. */
function timeRequest(c: PaperCtx): DocSampleDto[] {
  const entry = c.passed("C03") && !c.passed("C02") ? "C03" : "C02"
  const day = val(c, "วันที่ขอแก้", after(c, entry, -2))
  return [{
    dir: "out", form: "form", label: "คำขอแก้ไขเวลาปฏิบัติราชการ", heading: "แบบคำขอแก้ไขเวลาปฏิบัติราชการ", place: OFFICE, no: "", date: longDate(c.day(entry)),
    from: c.person?.unit ?? OFFICE, to: headOf(c), subject: "ขอแก้ไขเวลาปฏิบัติราชการ",
    body: [
      `ข้าพเจ้า ${nameOf(c)} ตำแหน่ง${c.person?.title ?? ""} ขอแก้ไขเวลาปฏิบัติราชการของวันที่ ${day} ตามรายการดังนี้`,
      `เหตุผล ${val(c, "คำอธิบาย", "เครื่องบันทึกเวลาชั้น 3 ขัดข้องในช่วงเช้า ไม่สามารถบันทึกเวลาเข้าได้ ได้แจ้งผู้ดูแลระบบไว้แล้ว")}`,
    ],
    table: { head: ["รายการ", "เวลาที่ระบบบันทึก", "ขอแก้ไขเป็น", "หลักฐาน"], rows: [[val(c, "รายการที่ขอแก้", "เวลาเข้า"), "ไม่มีข้อมูล", val(c, "ค่าที่ขอ", "08.12 น."), "ภาพบันทึกการเข้าอาคาร"]] },
    signer: ownPost(c), stamp: null, close: "ขอแสดงความนับถือ",
    boxes: [{ title: "ผลการพิจารณา", lines: [c.passed("C07") ? `☑ อนุมัติ   ☐ ไม่อนุมัติ` : "☐ อนุมัติ   ☐ ไม่อนุมัติ"], signer: headOf(c), signed: c.passed("C07") }],
  }]
}

/** The month's summary a superior certifies (RPT-01): one line a person. [mock] The counts. */
function monthSummary(c: PaperCtx): DocSampleDto[] {
  const day = c.day("E05")
  const [y, m] = day.split("-").map(Number)
  const month = longDate(`${y}-${String(m).padStart(2, "0")}-01`).replace(/^1 /, "")
  return [{
    dir: "out", form: "form", label: "สรุปเวลาปฏิบัติราชการประจำเดือน", no: "แบบ RPT-01", date: longDate(c.day("E07")), from: HR, to: headOf(c),
    subject: `สรุปการมาปฏิบัติราชการ ประจำเดือน${month}`,
    body: [`${c.person?.unit ?? "หน่วยงาน"} ขอรับรองว่าข้อมูลการมาปฏิบัติราชการของบุคลากรในสังกัด ประจำเดือน${month} ถูกต้องตามความเป็นจริง ดังนี้`],
    table: {
      head: ["ชื่อ - สกุล", "มาปฏิบัติราชการ (วัน)", "สาย (ครั้ง)", "ลา (วัน)", "ขาด (วัน)"],
      rows: [nameOf(c), ...c.roster.slice(0, 4).map((p) => p.name)].map((name, i) => [name, String(21 - (i % 3)), String(i % 2), String(i % 3), "0"]),
    },
    signer: headOf(c), stamp: null,
  }]
}

/** Boxes A05, A06: a day's sign-in sheet of a unit, as the superior compares it with the system's record. [mock] Times. */
function signInSheet(c: PaperCtx): DocSampleDto[] {
  const people = c.person ? [{ name: c.person.name }, ...c.roster.slice(0, 5)] : c.roster
  return [{
    dir: "in", form: "form", label: "บัญชีลงเวลาปฏิบัติราชการ", no: "", date: longDate(c.day("A05")), from: c.person?.unit ?? OFFICE, to: headOf(c), signed: true,
    subject: `บัญชีลงเวลาการปฏิบัติราชการของข้าราชการ ${c.person?.unit || OFFICE}`,
    body: [`ประจำวันที่ ${longDate(c.day("A05"))}`],
    table: {
      head: ["ลำดับ", "ชื่อ - สกุล", "เวลามา", "เวลากลับ", "หมายเหตุ"],
      rows: people.map((p, i) => [String(i + 1), p.name, `08.${String(10 + ((i * 7) % 25)).padStart(2, "0")} น.`, `16.${String(31 + ((i * 5) % 25)).padStart(2, "0")} น.`, i === 2 ? "ไปราชการ" : ""]),
    },
    signer: headOf(c), stamp: null,
    boxes: [{ title: "ผู้รับรองบัญชี", lines: [c.passed("A06") ? "ตรวจสอบแล้ว ถูกต้องตรงกับภาพบัญชี" : "........................................"], signer: headOf(c), signed: c.passed("A06") }],
  }]
}

export const TIME: SystemPapers = {
  ...on(["A05", "A06"], signInSheet),
  ...on(["C02", "C03", "C06", "C07"], timeRequest),
  ...on(["E06", "E07"], monthSummary),
}
