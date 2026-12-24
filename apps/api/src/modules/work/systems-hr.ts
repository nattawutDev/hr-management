import { SEND_BACK, SEND_ON } from "./career/career"
import type { SystemDef } from "./engine"
import { A06_WAYS, EXIT_ASKS } from "./exit/exit"
import FLOWS from "./work-flows.json"

/**
 * The six systems that were still waiting in the menu on 21 Dec 2026, built that night from the same folder of the SA
 * (`SA/Flow-SA-20261221`; the lead: "ขึ้นเมนูที่ยังขาดในเว็บเรา โดยมี flow อ้างอิงจาก SA … เน้น UX ที่ดี เพื่อใช้งาน present"):
 * ระบบบันทึกเวลา (the timekeeping docx of 21 Dec 2569), การลา (M4.1A–E), เส้นทางความก้าวหน้าทางอาชีพ (M7A), รับรองคุณวุฒิ
 * (M6A), เครื่องราชอิสริยาภรณ์ (SANHA v2) and การออกจากราชการ (SANHA, 18 Dec 2569). Kept apart from `systems.ts` so the
 * two could be written side by side; `SYSTEMS` takes them in. The same rules hold: the boxes come from
 * `work-flows.json` and are never retyped; what is written here is which demo role acts in each lane, where each kind of
 * work begins, and the few links the files do not give plainly, each beside its reason.
 */

type Step = { id: string; lane: string; kind: string }
type FileOf = Record<string, { flows: { id: string; overview: boolean; steps: Step[] }[] }>

/** The boxes of a system's file drawn in one of the given lanes (the parts of the menu that follow who waits). */
function boxesIn(file: string, lanes: string[]): Set<string> {
  const f = (FLOWS as unknown as FileOf)[file]
  const out = new Set<string>()
  for (const fl of f?.flows ?? []) if (!fl.overview) for (const s of fl.steps) if (lanes.includes(s.lane)) out.add(s.id)
  return out
}

// ── ระบบบันทึกเวลา ──────────────────────────────────────────────────────────────────────────────────────
// The sheet "Side Bar" names two parts: บันทึกเวลา (the person's own) and รับรองเวลา (the superior's). A piece of work
// stands in the second while a superior or the personnel staff has it: the decision on a request (C06, C07), the paper
// batch (picture A) and the month's close (picture E, but for the owner's own acknowledgement E06).
const TIME_CERTIFY = (b: string) => b === "C06" || b === "C07" || (b.startsWith("A") && b !== "A01" && b !== "A03" && b !== "A04") || (b.startsWith("E") && b !== "E06")

// ── การลา ─────────────────────────────────────────────────────────────────────────────────────────────
// Two parts: ยื่นใบลา (the leaver's boxes, and the start of each kind) and สรุปและตรวจสอบวันลา (everything the superiors,
// the person with power to allow and the personnel staff do, and the system's boxes after them).
const LEAVER = boxesIn("leave", ["ผู้ลา"])
const LEAVE_OWN = (b: string) => LEAVER.has(b)

// ── เครื่องราชอิสริยาภรณ์ ────────────────────────────────────────────────────────────────────────────────
// Three parts, by the pictures and boxes of the file: the screening and the owner's own certification with the
// department's check (A3–A8n) is ตรวจสอบคุณสมบัติ; the round and the nomination up to the Cabinet Secretariat (A1, A2,
// A9–A14) is เสนอขอเครื่องราชฯ; the announcement, the handing out and every return or recall (B, C) is the third.
const DECOR_CHECK = new Set(["A3", "A3b", "A4", "A5", "A5n", "A6", "A7", "A8", "A8n"])

export const HR_SYSTEMS = {
  time: {
    key: "time",
    name: "ระบบบันทึกเวลา",
    module: "ข้อมูลบุคลากร",
    hint: "ลงเวลาปฏิบัติราชการ ประมวลผลรายวัน ขอแก้ไขเวลา รับรองและปิดงวดรายเดือน",
    parts: [
      { key: "record", name: "บันทึกเวลา", hint: "ลงเวลาเข้า–ออก ดูเวลาของตนเอง และขอแก้ไขเวลาเมื่อพบรายการผิดปกติ", at: (b) => !TIME_CERTIFY(b), starts: ["fix"] },
      { key: "certify", name: "รับรองเวลา", hint: "พิจารณาคำขอแก้ไขเวลา รับรองบัญชีลงเวลา และรับรองสรุปรายเดือนของหน่วย", at: TIME_CERTIFY, starts: ["proxy", "batch", "close"] },
    ],
    prefix: "TM",
    lanes: {
      "ข้าราชการ (เจ้าของเวลา)": "emp",
      "ผู้บังคับบัญชา (หัวหน้างาน)": "div",
      "HR Admin": "hr",
      "SANHA ระบบบันทึกเวลา": "sys",
      // the time clocks and the other modules send their data in by themselves
      "เครื่องบันทึกเวลาและ Module อื่น": "sys",
    },
    kinds: [
      // C01 is the owner finding the wrong entry; the request itself is C02, done on starting
      { key: "fix", name: "คำขอแก้ไขเวลา", verb: "ขอแก้ไขเวลา", hint: "ขอแก้เวลาเข้า เวลาออก หรือเหตุของวัน ผู้บังคับบัญชาพิจารณา ระบบปรับผลรายวัน", entry: "C02", starts: ["emp"], subject: "person", title: "ขอแก้ไขเวลา · {person}" },
      { key: "proxy", name: "คำขอแก้ไขเวลาแทน", verb: "ยื่นแก้ไขเวลาแทน", hint: "HR Admin ยื่นแทนเจ้าของเวลา หรือยื่นแบบกลุ่มเมื่อเครื่องขัดข้อง", entry: "C03", starts: ["hr"], subject: "person", title: "ยื่นแก้ไขเวลาแทน · {person}" },
      { key: "batch", name: "ชุดข้อมูลบัญชีลงเวลา", verb: "นำเข้าบัญชีลงเวลา", hint: "คีย์หรือนำเข้าบัญชีลงเวลากระดาษของงวด ผู้บังคับบัญชารับรอง ระบบตรวจรับเป็นเวลาดิบ", entry: "A05", starts: ["hr"], subject: "none", title: "บัญชีลงเวลาประจำงวด · ปีงบประมาณ {year}" },
      { key: "close", name: "ปิดงวดรายเดือน", verb: "ปิดงวดเวลารายเดือน", hint: "ตรวจความพร้อม สรุปรายเดือน เจ้าของเวลารับทราบ ผู้บังคับบัญชารับรอง แล้วปิดงวด", entry: "E01", starts: ["hr"], subject: "none", title: "ปิดงวดเวลารายเดือน · ปีงบประมาณ {year}" },
    ],
    edges: {
      // "→ C06 / ครบกำหนด → C12 (เส้นประ)": the reminder when the approver lets it lie is a timer, not a second branch
      C05: [{ to: "C06", label: "", dashed: false }],
      // "→ E09 / → E12 (เส้นประ)": reopening a closed period is its own later request (E12), not part of every close
      E08: [{ to: "E09", label: "", dashed: false }],
    },
    // the decisions whose rule picks the return: an approval approves, a check passes
    usual: { C07: "อนุมัติ", A08: "ผ่าน", C04: "ผ่าน" },
    does: { emp: "ลงเวลา ขอแก้ไขเวลา และรับทราบสรุปรายเดือน", div: "พิจารณาคำขอ รับรองบัญชีลงเวลาและสรุปรายเดือน", hr: "คีย์บัญชีกระดาษ ดูแลคิวข้อผิดพลาด และปิดงวด" },
  },

  leave: {
    key: "leave",
    name: "การลา",
    module: "ข้อมูลบุคลากร",
    hint: "ยื่นใบลา 11 ประเภทตามระเบียบการลา ผู้บังคับบัญชาเสนอความเห็น ผู้มีอำนาจอนุญาต และบันทึกวันลา",
    parts: [
      { key: "request", name: "ยื่นใบลา", hint: "ยื่นใบลา ติดตามผล ขอยกเลิกวันลา และรายงานตัวหลังลา", at: (b) => LEAVE_OWN(b), starts: ["sick", "maternity", "paternity", "spouse", "ordain", "military", "study", "intl", "rehab", "cancel"] },
      { key: "review", name: "สรุปและตรวจสอบวันลา", hint: "ใบลาที่รอความเห็นและการอนุญาต วันลาสะสม และผู้ลาป่วยเกินเกณฑ์", at: (b) => !LEAVE_OWN(b), starts: ["recall"] },
    ],
    prefix: "LV",
    lanes: {
      ผู้ลา: "emp",
      ผู้บังคับบัญชาตามลำดับ: "div",
      ผู้มีอำนาจอนุญาต: "head",
      เจ้าหน้าที่บุคคล: "hr",
      "MOF-HR": "sys",
      หน่วยงานภายนอก: "out",
    },
    // Each type's own start box (B05, B12 …) is the leaver filling in the one request page of M4.1A for that type,
    // so the leaver does it on starting, with that page's fields. The common boxes B01–B04 (and C, D, E 01–04) only
    // say that every type uses the page of M4.1A; nothing waits at them.
    who: { B05: "emp", B12: "emp", B18: "emp", C05: "emp", D05: "emp", E05: "emp", E16: "emp", E22: "emp", A13: "emp", A17: "div" },
    kinds: [
      { key: "sick", name: "ลาป่วย ลากิจส่วนตัว หรือลาพักผ่อน", hint: "ยื่นใบลา ผู้บังคับบัญชาเสนอความเห็น ผู้มีอำนาจอนุญาต", entry: "A02", starts: ["emp"], subject: "person", title: "{leave} · {person}" },
      { key: "maternity", name: "ลาคลอดบุตร", hint: "ไม่เกิน 90 วัน ไม่ต้องมีใบรับรองแพทย์ ลากิจเลี้ยงดูบุตรต่อได้", entry: "B05", starts: ["emp"], subject: "person", title: "ลาคลอดบุตร · {person}" },
      { key: "paternity", name: "ลาไปช่วยเหลือภริยาที่คลอดบุตร", hint: "ภายใน 90 วันนับแต่วันคลอด ไม่เกิน 15 วันทำการ", entry: "B12", starts: ["emp"], subject: "person", title: "ลาช่วยเหลือภริยาคลอดบุตร · {person}" },
      { key: "spouse", name: "ลาติดตามคู่สมรส", hint: "ครั้งละไม่เกิน 2 ปี รวมไม่เกิน 4 ปี", entry: "B18", starts: ["emp"], subject: "person", title: "ลาติดตามคู่สมรส · {person}" },
      { key: "ordain", name: "ลาอุปสมบทหรือลาไปประกอบพิธีฮัจย์", hint: "ยื่นล่วงหน้าอย่างน้อย 60 วัน", entry: "C05", starts: ["emp"], subject: "person", title: "{leave} · {person}" },
      { key: "military", name: "ลาเข้ารับการตรวจเลือกหรือเตรียมพล", hint: "รายงานลาแล้วไปได้โดยไม่ต้องรอคำสั่ง", entry: "D05", starts: ["emp"], subject: "person", title: "{leave} · {person}" },
      { key: "study", name: "ลาไปศึกษา ฝึกอบรม ดูงาน หรือปฏิบัติการวิจัย", hint: "หัวหน้าส่วนราชการอนุญาต รายงานตัวก่อนไปและหลังกลับ", entry: "E05", starts: ["emp"], subject: "person", title: "ลาศึกษา/ฝึกอบรม · {person}" },
      { key: "intl", name: "ลาไปปฏิบัติงานในองค์การระหว่างประเทศ", hint: "รัฐมนตรีเจ้าสังกัดอนุญาต", entry: "E16", starts: ["emp"], subject: "person", title: "ลาไปองค์การระหว่างประเทศ · {person}" },
      { key: "rehab", name: "ลาไปฟื้นฟูสมรรถภาพด้านอาชีพ", hint: "ได้รับอันตรายหรือป่วยเจ็บจนทุพพลภาพหรือพิการ", entry: "E22", starts: ["emp"], subject: "person", title: "ลาฟื้นฟูสมรรถภาพ · {person}" },
      { key: "cancel", name: "ขอยกเลิกวันลา", hint: "ยกเลิกวันลาที่ยังไม่ได้หยุด ผู้มีอำนาจอนุญาตแล้วระบบคืนวันลา", entry: "A13", starts: ["emp"], subject: "person", title: "ขอยกเลิกวันลา · {person}" },
      { key: "recall", name: "เรียกตัวกลับระหว่างลา", hint: "มีราชการจำเป็น ผู้บังคับบัญชาเรียกตัวกลับ แล้วเจ้าหน้าที่ปรับวันลา", entry: "A17", starts: ["div"], subject: "person", title: "เรียกตัวกลับระหว่างลา · {person}" },
    ],
    edges: {
      // "ทางเลือก → D08 (เส้นประ)": being called up as a conscript is a way out of the service handled elsewhere
      D07: [{ to: "D09", label: "", dashed: false }],
    },
    // the usual way: a sick leave of less than 3 days needs no certificate (the rule's furthest link goes the same way);
    // a request is allowed; the child is born on the due date; the person goes as allowed
    usual: { B06: "อนุญาต · แจ้งผู้ลา", B07: "ใช่", B14: "ใช่", B09: "ไม่", B13: "อนุญาต · แจ้งผู้ลา", B19: "อนุญาต · แจ้งผู้ลา", B20: "ไม่", C06: "ใช่", C08: "อนุญาต · แจ้งผู้ลา", C10: "ใช่", E06: "อนุญาต · แจ้งผู้ลา", E11: "ใช่", E17: "อนุญาต · แจ้งผู้ลา", E23: "ใช่", E27: "อนุญาต · แจ้งผู้ลา", A08: "อนุญาต", A15: "อนุญาต" },
    // one screen of the spec serves several boxes of one role: each step is headed by what it does
    titles: {
      A02: "ยื่นใบลาป่วย ลากิจส่วนตัว หรือลาพักผ่อน", A04: "แนบใบรับรองแพทย์", A06: "ให้ความเห็นต่อใบลา", A08: "พิจารณาอนุญาตการลา", A11: "บันทึกวันลาลงทะเบียนประวัติ",
      A13: "ขอยกเลิกวันลา", A15: "พิจารณาคำขอยกเลิกวันลา", A17: "เรียกตัวกลับระหว่างลา", A18: "ปรับวันลาในทะเบียนประวัติ",
      B05: "ยื่นใบลาคลอดบุตร", B06: "พิจารณาอนุญาตลาคลอดบุตร", B07: "แจ้งว่าคลอดตามกำหนดหรือไม่", B09: "แจ้งว่าจะลากิจเลี้ยงดูบุตรต่อหรือไม่", B10: "ลากิจเลี้ยงดูบุตรต่อเนื่อง",
      B12: "ยื่นใบลาไปช่วยเหลือภริยาที่คลอดบุตร", B13: "พิจารณาอนุญาตลาไปช่วยเหลือภริยาที่คลอดบุตร",
      B18: "ยื่นใบลาติดตามคู่สมรส", B19: "พิจารณาอนุญาตลาติดตามคู่สมรส", B20: "แจ้งว่าจะลาต่อหรือไม่", B21: "พิจารณาคำขอลาติดตามคู่สมรสต่อ", B23: "แจ้งกลับเข้าปฏิบัติราชการ",
      C05: "ยื่นใบลาอุปสมบทหรือลาไปประกอบพิธีฮัจย์", C06: "ตรวจว่ายื่นล่วงหน้าครบ 60 วันหรือไม่", C07: "ชี้แจงเหตุผลที่ยื่นไม่ถึง 60 วัน",
      D05: "แจ้งหมายเรียกตรวจเลือกหรือเตรียมพล", D06: "ส่งรายงานลา",
      E05: "ยื่นใบลาไปศึกษา ฝึกอบรม ปฏิบัติการวิจัย หรือดูงาน", E16: "ยื่นใบลาไปปฏิบัติงานในองค์การระหว่างประเทศ", E22: "แจ้งเหตุที่ได้รับอันตรายหรือป่วยเจ็บ", E26: "ยื่นใบลาไปฟื้นฟูสมรรถภาพด้านอาชีพ",
      E06: "พิจารณาอนุญาตลาไปศึกษาหรือฝึกอบรม", E17: "พิจารณาอนุญาตลาไปองค์การระหว่างประเทศ", E24: "พิจารณาว่ารับราชการต่อได้หรือไม่", E27: "พิจารณาอนุญาตลาไปฟื้นฟูสมรรถภาพ",
      E07: "ตรวจว่าไปต่างประเทศหรือไม่", E08: "แจ้งสำนักงาน ก.พ. และกระทรวงการต่างประเทศ", E10: "แจ้งวันเริ่มหยุดราชการ", E14: "แจ้งวันกลับเข้าปฏิบัติราชการ", E18: "ตรวจว่าอยู่ระหว่างชดใช้ทุนหรือไม่", E23: "ตรวจว่าเกิดจากการปฏิบัติหน้าที่หรือไม่",
      E09: "รายงานตัวก่อนไป", E11: "แจ้งว่ากลับตามกำหนดหรือไม่", E13: "รายงานตัวกลับเข้าปฏิบัติราชการ", E20: "รายงานตัวและรายงานผลการปฏิบัติงาน",
    },
    does: { emp: "ยื่นใบลา ขอยกเลิกวันลา และรายงานตัว", div: "เสนอความเห็นตามลำดับ และเรียกตัวกลับระหว่างลา", head: "อนุญาตหรือไม่อนุญาตการลา", hr: "บันทึกวันลาลงทะเบียนประวัติ และติดตามการลาไปต่างประเทศ" },
  },

  career: {
    key: "career",
    name: "เส้นทางความก้าวหน้าทางอาชีพ",
    module: "ข้อมูลบุคลากร",
    hint: "เกณฑ์เลื่อนระดับตาม ก.พ. ตรวจคุณสมบัติจากคุณวุฒิ ผลประเมิน และระยะเวลาดำรงตำแหน่ง จนออกคำสั่งเลื่อนระดับ",
    prefix: "CP",
    lanes: {
      "เจ้าหน้าที่บริหารงานบุคคล (HR Admin / กจ.)": "hr",
      "ข้าราชการ / ผู้ใช้งานทั่วไป": "emp",
      "ผู้บังคับบัญชา / คณะกรรมการประเมินฯ": "board",
      "ผู้บังคับบัญชา / ระบบ MOF-HR": "sys",
      "ระบบ MOF-HR (Career Path & Modules)": "sys",
    },
    // A01 is drawn as the start, but it is the personnel staff setting the criteria on its own screen (เมนู 22.1). A05 is
    // drawn in the owner's lane, but its text and the SA's prototype of 23 Dec 2026 have the system check the three sides
    // and open the request itself (`career/career.ts`); until then the owner chose the result of their own check
    who: { A01: "hr", A05: "sys" },
    kinds: [
      { key: "promote", name: "ตรวจคุณสมบัติและเลื่อนระดับ", hint: "ตั้งเกณฑ์ ตรวจคุณสมบัติ ข้าราชการยื่นคำขอ ตรวจหลักฐาน เห็นชอบ จนออกคำสั่ง", entry: "A01", starts: ["hr"], subject: "person", title: "เลื่อนระดับ · {person}" },
    ],
    edges: {
      // "→ A02 (รอบถัดไป)": not qualified yet, the person waits for the next round, which is a new piece of work
      A06: [{ to: null, label: "รอตรวจคุณสมบัติรอบถัดไป", dashed: false }],
      // the prototype lets สบค. send a request back to be corrected; the flow's table has only the way on
      A08: [
        { to: "A09", label: SEND_ON, dashed: false },
        { to: "A07", label: SEND_BACK, dashed: false },
      ],
    },
    usual: { A05: "ครบถ้วน", A08: SEND_ON, A09: "เห็นชอบ" },
    titles: {
      A03: "ดึงคุณวุฒิ ผลการประเมิน และระยะเวลาดำรงตำแหน่ง",
      A04: "เทียบกับเกณฑ์ และแจ้งผลให้เจ้าของประวัติ",
      A05: "ตรวจคุณสมบัติครบทั้ง 3 ด้าน",
      A06: "ดูคุณสมบัติที่ยังขาด",
      A07: "ยื่นคำขอรับการประเมินเพื่อเลื่อนระดับ",
      A10: "แจ้งผลไม่เห็นชอบพร้อมเหตุผล",
      A11: "จัดทำคำสั่งเลื่อนระดับ",
      A12: "บันทึกผลการพิจารณาและเลขที่คำสั่ง",
      A13: "ส่งข้อมูลตำแหน่งใหม่เข้าทะเบียนประวัติ",
      A14: "สิ้นสุดการพิจารณาเลื่อนระดับ",
    },
    does: { hr: "ตั้งเกณฑ์ สั่งตรวจคุณสมบัติ และตรวจคำขอ", emp: "ดูความก้าวหน้าของตน และยื่นคำขอรับการประเมิน", board: "ผู้บังคับบัญชาและคณะกรรมการประเมินฯ เห็นชอบการเลื่อนระดับ" },
  },

  qual: {
    key: "qual",
    name: "รับรองคุณวุฒิ",
    module: "ข้อมูลบุคลากร",
    hint: "ยื่นขอรับรองคุณวุฒิ ตรวจหลักฐาน สืบค้น e-Accreditation หรือหารือ ก.พ. ออกคำสั่ง และปรับเงินเดือนตามคุณวุฒิ",
    prefix: "QV",
    lanes: {
      "ผู้สมัคร / ข้าราชการ / เจ้าของประวัติ": "emp",
      "สำนัก / สนง.สรรพสามิต ภาค-พื้นที่": "div",
      "ระบบ HRM กรมสรรพสามิต & SANHA Hub": "sys",
      กองบริหารทรัพยากรบุคคล: "hr",
      "กองบริหารทรัพยากรบุคคล (ผอ.กบค.)": "hr",
      "กองบริหารทรัพยากรบุคคล & SANHA Hub": "hr",
      "อธิบดีกรมสรรพสามิต / ผู้มีอำนาจ ม.57": "head",
      "สำนักงาน ก.พ. & อ.ก.พ. วิสามัญฯ": "ocsc",
      // A14 tells the applicant that the OCSC did not certify: the system sends it
      "สำนักงาน ก.พ. / กองบริหารฯ": "sys",
    },
    // A01 is drawn as the start: it is the applicant's request on the page "ยื่นคำขอ", done on starting
    who: { A01: "emp" },
    kinds: [
      { key: "cert", name: "คำขอรับรองคุณวุฒิ", verb: "ยื่นคำขอรับรองคุณวุฒิ", hint: "ยื่นคำขอ ต้นสังกัดรับรอง ตรวจเอกสาร สืบค้นผลรับรอง จนออกคำสั่งและปรับเงินเดือน", entry: "A01", starts: ["emp", "hr"], subject: "person", title: "รับรองคุณวุฒิ · {person}" },
    ],
    // the usual way: the documents are complete, the OCSC's e-Accreditation answers and has the degree (case 1)
    usual: { A04: "ครบถ้วน", A05: "ปกติ", A07: "พบ", A13: "รับรอง", A16: "อนุมัติ" },
    // the spec lists the three purposes beside "วัตถุประสงค์" as if each were a field, and the note of a request sent
    // back as one more; the levels are the record's own (M1B), from a vocational certificate up
    asks: {
      A01: [
        { key: "ระดับการศึกษา", kind: "select", options: ["ปริญญาตรี", "ปริญญาโท", "ปริญญาเอก", "ประกาศนียบัตรวิชาชีพชั้นสูง", "ประกาศนียบัตรวิชาชีพ"] },
        "ประเทศที่สำเร็จการศึกษา",
        "ชื่อคุณวุฒิ",
        "สาขาวิชา",
        "สถานศึกษา",
        "วันเริ่มต้นศึกษา",
        "วันสำเร็จการศึกษา (วันอนุมัติ)",
        { key: "วัตถุประสงค์", kind: "select", options: ["บรรจุใหม่", "ปรับวุฒิเพิ่ม", "ปรับเงินเดือน"] },
        "ปริญญาบัตร / หนังสือรับรองคุณวุฒิ",
        "ระเบียนแสดงผลการเรียน (Transcript)",
        "สำเนาบัตรประจำตัวประชาชน",
        "คำอธิบายรายวิชา (Course Description)",
        "หลักฐานการเปลี่ยนชื่อ-สกุล (ถ้ามี)",
        "(Optional) ใบผลการรับรองคุณวุฒิ",
      ],
    },
    does: { emp: "ยื่นคำขอ และยืนยัน ก.พ.7 ผ่าน ThaiD", div: "ต้นสังกัดรับรองและส่งต่อคำขอ", hr: "ตรวจเอกสาร สืบค้น เทียบสาขา ร่างคำสั่ง และรับรองประวัติ", head: "ลงนามหนังสือหารือ ก.พ. และคำสั่ง", ocsc: "สำนักงาน ก.พ. พิจารณารับรองคุณวุฒิ (กรณีไม่พบในระบบ)" },
  },

  decor: {
    key: "decor",
    name: "เครื่องราชอิสริยาภรณ์",
    module: "ข้อมูลบุคลากร",
    hint: "รอบเสนอขอประจำปี ตรวจสิทธิ์ รับรองตนเอง คณะกรรมการ 2 ระดับ ประกาศราชกิจจานุเบกษา จ่ายและเรียกคืน",
    parts: [
      { key: "nominate", name: "เสนอขอเครื่องราชฯ", hint: "รอบปี คณะกรรมการระดับกระทรวง ปลัดกระทรวงรับรอง และส่ง สลค.", at: (b) => b.startsWith("A") && !DECOR_CHECK.has(b), starts: [] },
      { key: "check", name: "ตรวจสอบคุณสมบัติ", hint: "ระบบคัดกรองสิทธิ์ เจ้าของประวัติรับรองตนเอง เจ้าหน้าที่และคณะกรรมการระดับกรมตรวจ", at: (b) => DECOR_CHECK.has(b), starts: ["nominate"] },
      { key: "registry", name: "ประกาศรายชื่อ/คืนเครื่องราชฯ", hint: "นำเข้าประกาศราชกิจจานุเบกษา จ่ายดวงตรา ส่งคืนชั้นรอง กรณีวายชนม์ และเรียกคืน", at: (b) => !b.startsWith("A"), starts: ["result", "death", "recall"] },
    ],
    prefix: "DC",
    lanes: {
      เจ้าของประวัติ: "emp",
      "ระดับกรม เจ้าหน้าที่ · คณะกรรมการ": "hr",
      "ระดับกระทรวง HR Admin · คณะกรรมการ · ปลัดกระทรวง": "hr",
      "SANHA Module Profiling": "sys",
      "SANHA Module ย่อยเครื่องราชฯ": "sys",
      "ระบบของสำนักงาน ก.พ. DPIS · SEIS · GEIS · GMIS": "out",
      "ภายนอก สลค. · ราชกิจจานุเบกษา": "out",
    },
    // the committees and the permanent secretary share their lanes with the staff: the boxes say who decides
    who: { A8: "board", A9: "board", A10: "head" },
    kinds: [
      // A1–A2 are the year's round, opened once on its own page; a person's nomination begins where the system
      // takes their record in (A3)
      { key: "nominate", name: "เสนอขอพระราชทานเครื่องราชฯ", hint: "ระบบคัดกรองสิทธิ์ เจ้าของประวัติรับรองตนเอง ผ่านคณะกรรมการ 2 ระดับ จนส่ง สลค.", entry: "A3", starts: ["hr"], subject: "person", title: "เสนอขอเครื่องราชฯ ปี {year} · {person}" },
      { key: "result", name: "บันทึกผลการพระราชทาน", hint: "นำเข้าประกาศราชกิจจานุเบกษา บันทึกทะเบียน จ่ายดวงตรา และส่งคืนชั้นรอง", entry: "B2", starts: ["hr"], subject: "person", title: "ผลการพระราชทาน · {person}" },
      { key: "death", name: "ส่งคืนกรณีวายชนม์", verb: "บันทึกการส่งคืนกรณีวายชนม์", hint: "แจ้งผู้รับมรดกส่งคืนภายใน 30 วัน", entry: "C3", starts: ["hr"], subject: "person", title: "ส่งคืนกรณีวายชนม์ · {person}" },
      { key: "recall", name: "เรียกคืนเครื่องราชฯ", hint: "เหตุตามข้อ 7 รวบรวมหลักฐาน ส่ง สลค. แล้วเรียกคืน", entry: "C1", starts: ["hr"], subject: "person", title: "เรียกคืนเครื่องราชฯ · {person}" },
    ],
    edges: {
      // "B6 | B9 (เส้นประ)": recording the result and the Cabinet Secretariat's handing over of the insignia both follow
      B5: [
        { to: "B6", label: "", dashed: false },
        { to: "B9", label: "", dashed: false },
      ],
      // "A13 | มีผู้เลื่อนตำแหน่งภายหลัง → A12b": the extra sash list is sent only when someone was promoted afterwards
      A12: [{ to: "A13", label: "", dashed: false }],
    },
    usual: { A5: "ใช่", A8: "รับรอง", A9: "รับรอง", B4: "ใช่", B11: "ไม่", B13: "ได้", C2: "เหตุเรียกคืน", C4: "ได้", C12: "ได้" },
    does: { emp: "รับรองคุณสมบัติตนเอง ดูผล และส่งคืนชั้นรอง", hr: "เจ้าหน้าที่กรมและ HR Admin กระทรวง: ตรวจรายชื่อ ส่ง สลค. บันทึกผล และจ่ายดวงตรา", board: "คณะกรรมการระดับกรมและระดับกระทรวง", head: "ปลัดกระทรวงรับรองและลงนาม" },
  },

  exit: {
    key: "exit",
    name: "การออกจากราชการ",
    module: "เลื่อนระดับและโยกย้าย",
    hint: "ลาออก สั่งให้ออกกรณีเจ็บป่วย ไม่มีประสิทธิภาพ สมัครไปปฏิบัติงาน หรือเลิกยุบตำแหน่ง จนมีคำสั่งและพ้นจากราชการ",
    prefix: "EX",
    lanes: {
      เจ้าของประวัติ: "emp",
      ผู้บังคับบัญชา: "div",
      เจ้าหน้าที่งานออกจากราชการ: "hr",
      "ผู้มีอำนาจตามมาตรา 57": "head",
      "SANHA: Module ออกจากราชการ": "sys",
      "SANHA: Module อื่น": "sys",
      ภายนอก: "out",
    },
    kinds: [
      { key: "resign", name: "ยื่นหนังสือขอลาออก", hint: "ผู้บังคับบัญชารับหนังสือ ผู้มีอำนาจอนุญาตหรือยับยั้ง แล้วมีคำสั่ง", entry: "A01", starts: ["emp"], subject: "person", title: "ขอลาออก · {person}" },
      { key: "sick", name: "สั่งให้ออกกรณีเจ็บป่วย", hint: "ลาป่วยเกินเกณฑ์ ส่งตัวตรวจ ให้โอกาสพักรักษาตัว หรือสั่งให้ออก", entry: "B05", starts: ["hr"], subject: "person", title: "กรณีเจ็บป่วย · {person}" },
      { key: "perf", name: "สั่งให้ออกกรณีไม่มีประสิทธิภาพ", hint: "แจ้งผลประเมิน ทำคำมั่น ประเมินตามคำมั่น รายงาน อ.ก.พ. กระทรวง", entry: "C02", starts: ["div"], subject: "person", title: "กรณีประสิทธิภาพ · {person}" },
      { key: "second", name: "สมัครไปปฏิบัติงานตามความประสงค์ของทางราชการ", verb: "บันทึกการสมัครไปปฏิบัติงานตามความประสงค์ของทางราชการ", hint: "บันทึกหน่วยงานปลายทาง แสดงความสมัครใจ ตรวจคุณสมบัติ สั่งให้ออกตามมาตรา 110 (2)", entry: "D02", starts: ["hr"], subject: "person", title: "สมัครไปปฏิบัติงาน · {person}" },
      { key: "abolish", name: "เลิกหรือยุบหน่วยงานหรือตำแหน่ง", verb: "บันทึกการเลิกหรือยุบหน่วยงานหรือตำแหน่ง", hint: "แสดงความประสงค์ ขอย้ายหรือโอน หรือสั่งให้ออกพร้อมเงินชดเชย", entry: "E02", starts: ["hr"], subject: "person", title: "กรณีเลิกหรือยุบ · {person}" },
    ],
    edges: {
      // every way out ends "ไปช่วง F หลังมีคำสั่ง": the order is signed at F01
      A16: [{ to: "F01", label: "", dashed: false }],
      B18: [{ to: "F01", label: "", dashed: false }],
      C19: [{ to: "F01", label: "", dashed: false }],
      D12: [{ to: "F01", label: "", dashed: false }],
      E12: [{ to: "F01", label: "", dashed: false }],
      // "B14 / B13": the owner's wish to leave during the rest (B13) is theirs to raise at any time, not a step that
      // waits on every case; the count of the working days (B14) goes on
      B12: [{ to: "B14", label: "", dashed: false }],
    },
    // One screen of the spec serves several of these boxes; each says what is done at it
    titles: {
      A04: "บันทึกรับหนังสือขอลาออก",
      A05: "ตรวจว่าระบุวันขอลาออกหรือไม่",
      A06: "แก้ไขหนังสือให้ระบุวันขอลาออก",
      A07: "เสนอความเห็นต่อผู้มีอำนาจ",
      A08: "ตรวจเรื่องและร่างบันทึกเสนอ",
      A09: "พิจารณาว่ายับยั้งการลาออกหรือไม่",
      A10: "สั่งยับยั้งการลาออก",
      A11: "สั่งอนุญาตให้ลาออก",
      A13: "ลงนามคำสั่งหรือหนังสือแจ้งวันออก",
      A14: "แจ้งว่าจะขอถอนการลาออกหรือไม่",
      A15: "ดำเนินการตามคำขอถอน",
      B05: "เปิดเรื่องและรวบรวมใบลากับใบรับรองแพทย์",
      B06: "ระบุว่าป่วยเพราะปฏิบัติราชการหรือไม่",
      B07: "พิจารณาว่ารักษาหายได้หรือไม่",
      B08: "ให้ลาป่วยจนกลับมาปฏิบัติหน้าที่ได้",
      B09: "ส่งตัวไปตรวจที่สถานพยาบาลของรัฐ",
      B11: "พิจารณาผลตรวจ",
      B12: "ให้โอกาสลาป่วยพักรักษาตัวอีกครั้ง",
      B15: "พิจารณาผลตรวจครั้งที่สอง",
      B16: "บันทึกการกลับมาปฏิบัติราชการ",
      B17: "สั่งให้ออกจากราชการกรณีเจ็บป่วย",
      C02: "แจ้งผลการประเมิน",
      C03: "รับทราบผลการประเมิน",
      C04: "จัดทำคำมั่นในการพัฒนาปรับปรุงตนเอง",
      C05: "ลงนามในคำมั่น",
      C06: "ให้พยานลงลายมือชื่อรับรอง",
      C08: "ประเมินผลตามคำมั่น",
      C09: "สรุปว่าผ่านการประเมินหรือไม่",
      C11: "รายงานผลการประเมินต่อผู้มีอำนาจ",
      C12: "เลือกทางดำเนินการ",
      C13: "สั่งให้ออกจากราชการกรณีไม่มีประสิทธิภาพ",
      C14: "รายงาน อ.ก.พ. กระทรวง",
      C15: "บันทึกมติ อ.ก.พ. กระทรวง",
      C16: "ปฏิบัติตามมติ อ.ก.พ. กระทรวง",
      C17: "แจ้งคำสั่งให้ผู้นั้นทราบ",
      D02: "บันทึกหน่วยงานปลายทาง",
      D07: "ขอ ก.พ. ยกเว้นคุณสมบัติ",
      D11: "ยุติเรื่องและแจ้งผู้สมัคร",
      E04: "แจ้งให้แสดงความประสงค์",
      E05: "แจ้งว่าประสงค์รับราชการต่อหรือไม่",
      E06: "แสดงความจำนงขอย้ายหรือโอน",
      E10: "สั่งให้ออกกรณีเลิกหรือยุบตำแหน่ง",
      F07: "แจ้งว่าจะอุทธรณ์ต่อ ก.พ.ค. หรือไม่",
    },
    asks: EXIT_ASKS,
    // Every kind comes to steps of the person it is about, who may answer on paper or not at all: whoever told them
    // records it, as in a disciplinary case (F02 "บันทึกวันทราบหรือวันที่ถือว่าทราบ" is the file's own) [to be confirmed
    // by the lead]
    records: {
      A06: { by: "hr", title: "บันทึกวันขอลาออกที่แก้ไขแล้ว", ways: A06_WAYS, words: { day: "วันขอลาออก", proof: "หนังสือที่แก้ไขแล้ว (ถ้ามี)", blank: true } },
      A14: { by: "hr", title: "บันทึกว่าขอถอนการลาออกหรือไม่", ways: [], words: { day: "วันที่ยื่นหนังสือขอถอนหรือวันที่สอบถาม", proof: "หนังสือขอถอนการลาออก (ถ้ามี)" } },
      C03: { by: "hr", title: "บันทึกการรับทราบผลการประเมิน", ways: ["ลงลายมือชื่อรับทราบแล้ว", "ไม่ยอมลงลายมือชื่อ บันทึกโดยมีพยาน"], says: "คำคัดค้าน (ถ้ามี)" },
      C05: { by: "hr", title: "บันทึกการลงนามในคำมั่น", ways: [], words: { day: "วันที่ลงนามหรือวันที่ให้โอกาสลงนาม", proof: "คำมั่นที่ลงนามแล้ว หรือบันทึกของพยาน" } },
      D03: { by: "hr", title: "บันทึกหนังสือแสดงความสมัครใจ", ways: [], words: { day: "วันที่ในหนังสือ", proof: "หนังสือแสดงความสมัครใจ" } },
      E05: { by: "hr", title: "บันทึกว่าประสงค์รับราชการต่อหรือไม่", ways: [], words: { day: "วันที่แจ้งความประสงค์", proof: "หนังสือแสดงความประสงค์" } },
      E06: { by: "hr", title: "บันทึกความจำนงขอย้ายหรือโอน", ways: [], own: true, words: { day: "วันที่ในหนังสือ", proof: "หนังสือแสดงความจำนง" } },
      F03: { by: "hr", title: "บันทึกการรับทราบคำสั่ง", ways: ["ลงลายมือชื่อรับทราบแล้ว", "ส่งไปรษณีย์ลงทะเบียนตอบรับ ครบกำหนดถือว่าได้รับแจ้ง", "ไม่ยอมลงลายมือชื่อ บันทึกโดยมีพยาน"] },
      F05: { by: "hr", title: "บันทึกการส่งมอบสิ่งของของทางราชการ", ways: [], words: { day: "วันที่ส่งมอบ", proof: "บัญชีรายการสิ่งของที่ส่งมอบ" } },
      F07: { by: "hr", title: "บันทึกผลการใช้สิทธิอุทธรณ์", ways: [], words: { day: "วันที่ยื่นอุทธรณ์หรือวันที่ครบกำหนด", proof: "สำเนาหนังสืออุทธรณ์ (ถ้ามี)" } },
    },
    // the usual way of each picture, to its order: the resignation is allowed and not withdrawn; the illness was not
    // caused by the duty; the pledge is signed and not met; the person is not repaying a scholarship
    usual: { A05: "ระบุ", A09: "ไม่ยับยั้ง", A14: "ไม่ถอน", B06: "ไม่ใช่", B11: "ใช่", B15: "ยังต้องพัก", C05: "ลงนาม", C09: "ไม่ผ่าน", C12: "(1) หรือ (3)", C15: "ไม่ใช่", D06: "ผ่าน", E03: "ไม่ใช่", E05: "ไม่ประสงค์", F07: "ไม่อุทธรณ์" },
    does: { emp: "ยื่นหนังสือขอลาออก รับทราบคำสั่ง และส่งมอบงาน", div: "รับหนังสือ เสนอความเห็น และรับมอบงาน", hr: "ตรวจเรื่อง ร่างบันทึก แจ้งคำสั่ง และส่งข้อมูลถึงระบบ ก.พ.", head: "ผู้มีอำนาจตามมาตรา 57: อนุญาต ยับยั้ง หรือสั่งให้ออก" },
  },
} satisfies Record<string, SystemDef>
