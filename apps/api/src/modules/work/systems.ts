import type { WorkSystemKey } from "@mofhr/contracts"
import { ACCUSATIONS, SUBJECT } from "./accusations"
import type { SystemDef } from "./engine"
import { HR_SYSTEMS } from "./systems-hr"
import { MOVE_SYSTEMS } from "./systems-move"
import { OT_SYSTEMS } from "./systems-ot"

/**
 * The seven systems the work engine runs (the lead, 21 Dec 2026: "SA มี update flow เข้ามาใหม่ … ให้ใส่หน้าจอตาม flow
 * และเน้นอ่านง่ายใช้ง่าย"). Each says which demo role acts in each lane of its flows, where a piece of work begins,
 * and the few links its files do not give plainly, each with its reason. The boxes themselves are never retyped:
 * they come from `work-flows.json`.
 *
 * Lanes to roles, the same in every system: the office's personnel staff (สบค., กลุ่มงานวินัย, เจ้าหน้าที่ HiPPS, the
 * finance staff of pay) → hr; a superior or an evaluator → div (กอง / สำนัก); the person with power to appoint, the
 * head of the agency, the permanent secretary → head; a committee or อ.ก.พ. → board; ก.พ.ค. (its decisions) → ocsc;
 * the person the work is about (เจ้าของประวัติ, ผู้รับการประเมิน, ผู้ร้องทุกข์, ผู้อุทธรณ์ …) → emp. [mock] The real
 * system takes each from the person's rights; the demo has one role per kind of actor.
 */
/** The number of a box of a picture (A07 → 7); a box of another picture counts as none. */
const boxNo = (box: string, picture: string) => (box.startsWith(picture) ? Number.parseInt(box.slice(picture.length), 10) || 0 : 0)
/** Boxes of parts A and B of the discipline file that give an order or decide one: they belong to its second part. */
const ORDERS = new Set(["A09", "A15", "A17", "A19", "B16", "B17", "B18"])

export const SYSTEMS: Record<WorkSystemKey, SystemDef> = {
  develop: {
    key: "develop",
    name: "พัฒนาบุคลากร",
    module: "ภาพรวมผู้บริหาร",
    hint: "แผนพัฒนารายบุคคล (IDP) คำขอไปอบรม ผลการพัฒนา และการรับรองประวัติการอบรม",
    // the sheet's three parts, by the boxes of M4A: making the IDP (A01–A10), its approval with the plan, the budget
    // and the order to attend (A11–A19), the training and its record (A20–A33)
    parts: [
      { key: "plan", name: "จัดทำแผนพัฒนาและอบรม (IDP/Course)", hint: "ดูช่องว่างสมรรถนะ แล้วจัดทำแผนพัฒนารายบุคคลและเลือกหลักสูตร", at: (b) => boxNo(b, "A") <= 10, starts: ["idp"] },
      { key: "approve", name: "อนุมัติแผนพัฒนาและอบรม", hint: "ผู้บังคับบัญชาเห็นชอบ IDP รวมเป็นแผนประจำปีและงบประมาณ แล้วอนุมัติให้ไปอบรม", at: (b) => boxNo(b, "A") >= 11 && boxNo(b, "A") <= 19, starts: [] },
      { key: "record", name: "บันทึกผลและประวัติการฝึกอบรม", hint: "อบรม ส่งหลักฐาน ประเมินผล แล้วรับรองประวัติการอบรมลงทะเบียนประวัติ", at: (b) => boxNo(b, "A") >= 20, starts: [] },
    ],
    prefix: "DV",
    lanes: {
      "4 ระบบ ก.พ.": "out",
      "บุคลากร / เจ้าของประวัติ": "emp",
      "ผู้บริหาร / ผู้มีอำนาจอนุมัติ": "head",
      "ผู้บริหาร / อ.ก.พ. กรม": "head",
      "ผู้บริหาร / อ.ก.พ. กรม / ผู้มีอำนาจอนุมัติ": "head",
      "ผู้บังคับบัญชา / ผอ.กอง": "div",
      "ระบบ HRM สป.กค. & SANHA Hub": "sys",
      "สบค. & SANHA Hub": "hr",
      "ส่วนบริหารงานบุคคล (สบค.)": "hr",
      // the provider's attendance (QR check-in) arrives from outside the office
      "หน่วยจัดอบรม / สถาบัน": "out",
      "หน่วยจัดอบรม / องค์กรต้นแบบ": "out",
    },
    kinds: [
      // A01–A09 are the owner opening their profile and the system working out the skill gap; the IDP starts there
      { key: "idp", name: "แผนพัฒนารายบุคคล (IDP)", verb: "จัดทำแผนพัฒนารายบุคคล (IDP)", hint: "จัดทำ IDP ขอไปอบรม พัฒนา ส่งหลักฐาน จนรับรองประวัติการอบรม", entry: "A01", starts: ["emp", "hr"], subject: "person", whom: "เจ้าของแผน", title: "IDP ปีงบประมาณ {year} · {person}" },
    ],
    edges: {
      // "จบ Phase A / วนกลับ A07": the new IDP cycle is a new piece of work, so this one ends here
      A33: [{ to: null, label: "จบรอบแผนพัฒนา เริ่มแผนรอบใหม่ได้", dashed: false }],
    },
    // two screens of the spec serve two boxes each, so a step read as the one before it come back; no screen heads A32
    titles: {
      A14: "อนุมัติแผนพัฒนาประจำปีและงบประมาณ",
      A18: "อนุมัติคำสั่งให้ไปฝึกอบรม",
      A28: "ตรวจข้อมูลการอบรมตามมาตรฐาน ก.พ. 7",
      A30: "รับรองและส่งออกประวัติการอบรม",
      A32: "ประเมินสมรรถนะในรอบประเมินถัดไป",
    },
    does: { emp: "ทำ IDP ขอไปอบรม ส่งหลักฐาน และยืนยันประวัติ", div: "เห็นชอบ IDP และประเมินผลการพัฒนา", hr: "ทำแผนและงบ ตรวจคำขอ และรับรองประวัติการอบรม", head: "อนุมัติแผน งบ และคำสั่งไปอบรม" },
  },

  // The SA's folder "ประเมินการปฏิบัติราชการ (KPI_Competency_Probation)" holds three flows. KPI and Competency, with the
  // import of OM01, are their own pages since 21 Dec 2026 (`perf/`: a round set up once, then one form per person); the
  // probation of a newly appointed civil servant is a piece of work about one person, walked here.
  probation: {
    key: "probation",
    name: "ทดลองปฏิบัติหน้าที่ราชการ",
    module: "ประเมินผลและผลงาน",
    hint: "ผู้บรรจุใหม่: มอบหมายงาน พัฒนา บันทึกผล ประเมิน จนมีคำสั่งให้รับราชการต่อหรือให้ออก",
    prefix: "PB",
    file: "perf",
    only: ["PRB"],
    lanes: {
      "คณะกรรมการประเมินผลฯ": "board",
      ประธานกรรมการ: "board",
      "ผู้ดูแลการทดลองฯ": "div",
      "ผู้ทดลองฯ": "emp",
      ผู้บังคับบัญชา: "div",
      ผู้มีอำนาจสั่งบรรจุ: "head",
      "ระบบ DPIS 6": "out",
      "ระบบ PMS": "sys",
      ส่วนบริหารงานบุคคล: "hr",
    },
    kinds: [{ key: "prb", name: "ทดลองปฏิบัติหน้าที่ราชการ", verb: "เริ่มทดลองปฏิบัติหน้าที่ราชการ", hint: "ผู้บรรจุใหม่: มอบหมายงาน พัฒนา บันทึกผล ประเมิน จนมีคำสั่ง", entry: "PRB-01", starts: ["hr"], subject: "person", title: "ทดลองปฏิบัติหน้าที่ราชการ · {person}" }],
    edges: {
      // "ไม่ต่ำกว่า → ดูว่าครบระยะเวลาทดลองฯ หรือยัง / ต่ำกว่า → พิจารณาว่าควรให้ทดลองต่อหรือขยายเวลาหรือไม่"
      "PRB-13-D1": [
        { to: "PRB-13-D2", label: "ไม่ต่ำกว่า", dashed: false },
        { to: "PRB-14-D", label: "ต่ำกว่า", dashed: false },
      ],
    },
    usual: { "PRB-13-D1": "ไม่ต่ำกว่า", "PRB-14-D": "ควร" },
    does: { hr: "เปิดทะเบียน กำหนดระยะเวลา ปฐมนิเทศ และแจ้งคำสั่ง", div: "ผู้บังคับบัญชาและผู้ดูแลการทดลองฯ", emp: "รับทราบงาน เข้ารับการพัฒนา และรับทราบผล", head: "ผู้มีอำนาจสั่งบรรจุ: มีคำสั่งผลการทดลองงาน", board: "คณะกรรมการประเมินผลการทดลองงาน" },
  },

  hipps: {
    key: "hipps",
    name: "ระบบ HiPPS",
    module: "ประเมินผลและผลงาน",
    hint: "ข้าราชการผู้มีผลสัมฤทธิ์สูง: รับสมัคร คัดเลือก พัฒนาตามกรอบ ประเมินรายรอบ แต่งตั้ง และออกจากระบบ",
    prefix: "HP",
    lanes: {
      "SANHA Module HiPPS": "sys",
      "SANHA Module อื่น": "sys",
      "คณะกรรมการ · หัวหน้าส่วนราชการ": "board",
      "ผู้บังคับบัญชา · พี่เลี้ยง": "div",
      "สำนักงาน ก.พ. และระบบของ ก.พ.": "out",
      เจ้าของประวัติ: "emp",
      "เจ้าหน้าที่ HiPPS": "hr",
    },
    kinds: [
      { key: "join", name: "ผู้สมัคร HiPPS", verb: "เปิดรับสมัคร HiPPS", hint: "ประกาศรับสมัคร สมัคร คัดเลือก 2 ขั้นตอน ขึ้นทะเบียน พัฒนาตามกรอบ จนแต่งตั้ง", entry: "A01", starts: ["board", "hr"], subject: "person", title: "HiPPS รุ่นปี {year} · {person}", whom: "ผู้ได้รับการเสนอชื่อ" },
      { key: "leave", name: "ขอลาออกจากระบบ HiPPS", hint: "เจ้าของประวัติขอลาออกจากระบบ ตรวจเหตุ แจ้งสำนักงาน ก.พ.", entry: "C11", starts: ["emp"], subject: "person", title: "ขอลาออกจากระบบ HiPPS · {person}" },
    ],
    edges: {
      // "ต่อ ภาพ B-1 ถึง B-3": not appointed this time, the person goes on developing by the framework (B-2)
      C06n: [{ to: "B10", label: "", dashed: false }],
      // "ไปภาพ C-2 ตรวจเหตุออกจากระบบ": that check runs on its own over the years; an appointment ends this piece of work
      C1x: [{ to: null, label: "แต่งตั้งระดับชำนาญการพิเศษแล้ว", dashed: false }],
    },
    does: { board: "คณะกรรมการ: วางแผน คัดเลือก พิจารณากรอบ และอนุมัติ", hr: "เจ้าหน้าที่ HiPPS: ประกาศ ตรวจ บันทึกผล และแจ้งสำนักงาน ก.พ.", emp: "สมัคร เลือกพี่เลี้ยง ส่งผลงาน และขอลาออก", div: "ผู้บังคับบัญชาและพี่เลี้ยง: ให้ความเห็น โค้ช และประเมิน" },
  },

  pay: {
    key: "pay",
    name: "บริหารวงเงินและค่าตอบแทน",
    module: "ค่าตอบแทนและสิทธิประโยชน์",
    hint: "รอบเลื่อนเงินเดือน การเบิกจ่าย ตกเบิก หักหนี้ และส่งกรมบัญชีกลาง",
    // the sheet's one part of this system that runs here; its other two (position allowances, the rules of the
    // calculation) are not built, and the claims and debts stay on the system's page
    parts: [{ key: "round", name: "จัดทำรอบการเลื่อนเงินเดือน", hint: "ปีละ 2 รอบ: เปิดรอบ ตรวจสิทธิ จัดสรรวงเงิน ลงนามคำสั่ง แล้วเบิกจ่ายจนส่งกรมบัญชีกลาง", kinds: ["round"], starts: ["round"] }],
    prefix: "PY",
    lanes: {
      // B13 is drawn in its lane, but the finance staff do it in this system
      "กรมบัญชีกลาง (จ่ายตรงเงินเดือน / บำนาญ)": "hr",
      "กองบริหารทรัพยากรบุคคล (HR)": "hr",
      "ข้าราชการ / เจ้าหนี้ (กยศ./สหกรณ์)": "emp",
      "ระบบ MOF-HR & 4 ระบบกลาง ก.พ.": "sys",
      "หัวหน้าส่วนราชการ / ผู้มีอำนาจลงนาม": "head",
      "เจ้าหน้าที่ HR / กองบริหารการเงิน": "hr",
    },
    kinds: [
      { key: "round", name: "รอบเลื่อนเงินเดือน", verb: "เปิดรอบเลื่อนเงินเดือน", hint: "เปิดรอบ ตั้งสูตร ตรวจสิทธิ จัดสรรวงเงิน ลงนามคำสั่ง แล้วเบิกจ่ายจนส่งกรมบัญชีกลาง", entry: "A01", starts: ["hr"], subject: "none", title: "รอบเลื่อนเงินเดือน ปีงบประมาณ {year}" },
      { key: "claim", name: "เบิกเงินสำรองจ่าย", verb: "ยื่นเบิกเงินสำรองจ่าย", hint: "ข้าราชการยื่นเบิก การเงินตรวจใบเสร็จ แล้วจ่าย", entry: "B05", starts: ["emp"], subject: "person", title: "เบิกเงินสำรองจ่าย · {person}" },
      { key: "defer", name: "ขอพักชำระหนี้", hint: "ยื่นหนังสือพักชำระหนี้ การเงินบันทึก แล้วประมวลผลหักหนี้ในรอบจ่าย", entry: "B08A", starts: ["emp"], subject: "person", title: "ขอพักชำระหนี้ · {person}" },
    ],
    edges: {
      // the OT total waits for the raise to be worked out and joins it at A13; drawn as its own line it would reach A14 first
      A04: [],
      // a person without the right is listed and told at A14 and A15B; the round itself goes on
      A08B: [],
      // "ปิดรอบ → รอรอบเงินเดือนถัดไป / รอบเลื่อนเงินเดือนถัดไป (M8A · A01)": the next round is a new piece of work
      B14: [{ to: null, label: "ปิดรอบ", dashed: false }],
      // "เจ้าตัวนำส่งคืนเอง → ปิดรายการเมื่อได้รับหลักฐานการนำส่ง" ends the item
      B13A: [
        { to: "B08", label: "ตั้งรายการแล้ว", dashed: false },
        { to: null, label: "เจ้าตัวนำส่งคืนเอง", dashed: false },
      ],
    },
    usual: { A03: "มีผลครบ", A08: "มีสิทธิ", B13: "ยอดตรง" },
    does: { hr: "เจ้าหน้าที่ HR และการเงิน: เปิดรอบ ตั้งสูตร ตรวจสิทธิ ตรวจเบิก และส่งกรมบัญชีกลาง", head: "ลงนามคำสั่งเลื่อนเงินเดือน", emp: "ยื่นเบิกเงินสำรองจ่าย และหนังสือพักชำระหนี้" },
  },

  discipline: {
    key: "discipline",
    name: "การดำเนินการทางวินัย",
    module: "วินัย",
    hint: "รับเรื่อง สืบสวน วินิจฉัยมูล สอบสวน ลงโทษ แจ้งคำสั่ง และรายงานตามมาตรา 103",
    // the sheet's two parts: inquiry and investigation (parts A and B of the file) until an order is given; the order,
    // the penalty and the report to the OCSC (the boxes that give an order, and part C)
    parts: [
      { key: "investigate", name: "สืบสวน/สอบสวนทางวินัย", hint: "รับเรื่อง สืบสวน วินิจฉัยมูล แจ้งข้อกล่าวหา และสอบสวน", at: (b) => /^[AB]/.test(b) && !ORDERS.has(b), starts: ["case"] },
      { key: "punish", name: "ผลการลงโทษ", hint: "ออกคำสั่ง แจ้งคำสั่ง บันทึกทะเบียนประวัติวินัย และรายงาน อ.ก.พ. หรือ ก.พ.", at: (b) => /^C/.test(b) || ORDERS.has(b), starts: [] },
    ],
    prefix: "DS",
    lanes: {
      "Module อื่นของ SANHA และระบบของ ก.พ.": "sys",
      "SANHA Module วินัย": "sys",
      "กลุ่มงานวินัย (เจ้าหน้าที่วินัย HR Admin)": "hr",
      คณะกรรมการสอบสวน: "board",
      "ผู้กล่าวหา ผู้ถูกกล่าวหา (เจ้าของประวัติ)": "emp",
      "ผู้บังคับบัญชา ผู้สืบสวน": "div",
      "ผู้มีอำนาจสั่งบรรจุตามมาตรา 57": "head",
      "อ.ก.พ. สามัญ · ก.พ. · ก.พ.ค.": "board",
    },
    // whom the complaint is about and what of, both searched as one types (the meeting of 22 Dec 2026: "ร้องเรียน ต้องค้นหา
    // ได้ว่าร้องใคร เรื่องอะไร"); the file has the system sort the case by kind at A03
    kinds: [{ key: "case", name: "เรื่องกล่าวหาทางวินัย", verb: "แจ้งเรื่องร้องเรียน", hint: "รับคำกล่าวหา รายงาน สืบสวน วินิจฉัยมูล แล้วดำเนินการตามความร้ายแรง", entry: "A01", starts: ["div", "hr"], subject: "person", title: "เรื่องวินัย · {person}", whom: "ร้องเรียนใคร", about: { key: SUBJECT, label: "เรื่องอะไร", empty: "เลือกเรื่อง", options: ACCUSATIONS } }],
    edges: {
      // "พิจารณาในเบื้องต้นเอง หรือสืบสวน หรือสั่งให้สืบสวน": the second way is the box's own words
      A06: [
        { to: "A07", label: "สั่งให้สืบสวน", dashed: false },
        { to: "A08", label: "พิจารณาในเบื้องต้นเอง", dashed: false },
      ],
      // "ก.พ.ค. วินิจฉัยให้เปลี่ยนแปลง → C09": an appeal is its own piece of work in อุทธรณ์; here the right is only told
      C11: [],
      // the dashed links of the file are work beside the main line, not a second best: signing the appointment also
      // brings up the measures during the inquiry (B06), and telling the order also writes the discipline register and
      // passes the result to the other systems (C04 → C05 → C06). Until 22 Dec 2026 both were passed over
      B05: [
        { to: "B07", label: "แจ้งคำสั่ง", dashed: false },
        { to: "B08", label: "ส่งสำเนาคำสั่ง", dashed: false },
        { to: "B06", label: "พิจารณามาตรการ", dashed: false },
      ],
      C02: [
        { to: "C03", label: "", dashed: false },
        { to: "C07", label: "", dashed: false },
        { to: "C04", label: "", dashed: false },
      ],
      // the box's own three measures, or none ("ถ้ามีเหตุ", box O06 of the overview); nothing follows it
      B06: ["ไม่มีเหตุต้องสั่ง", "พักราชการ", "ให้ออกจากราชการไว้ก่อน", "ประจำส่วนราชการ"].map((label) => ({ to: null, label, dashed: false })),
    },
    // signing the order, telling the accused and sending a copy to the committee are done together
    forks: ["B05"],
    aside: ["B06"],
    // one screen of the spec serves several boxes: each step says what it is, or pressing seems to have done nothing
    titles: {
      A02: "รับคำกล่าวหา",
      A05: "รายงานตามลำดับชั้นถึงผู้มีอำนาจสั่งบรรจุ",
      A06: "พิจารณาในเบื้องต้น หรือสั่งให้สืบสวน",
      A08: "วินิจฉัยว่ามีมูลที่ควรกล่าวหาหรือไม่",
      A09: "สั่งยุติเรื่อง",
      A14: "วินิจฉัยว่าผิดวินัยอย่างร้ายแรงหรือไม่",
      A15: "ลงนามคำสั่งลงโทษ งดโทษ หรือยุติเรื่อง",
      B02: "พิจารณาว่าต้องตั้งคณะกรรมการสอบสวนหรือไม่",
      B05: "ลงนามคำสั่งแต่งตั้งคณะกรรมการสอบสวน",
      B06: "พิจารณามาตรการระหว่างสอบสวน",
      B07: "รับทราบคำสั่งแต่งตั้งคณะกรรมการสอบสวน",
      B08: "ประชุมคณะกรรมการสอบสวนครั้งแรก",
      B09: "รวบรวมพยานหลักฐานและสอบปากคำพยาน",
      B10: "แจ้งข้อกล่าวหาและสรุปพยานหลักฐานต่อผู้ถูกกล่าวหา",
      B11: "ให้ถ้อยคำและยื่นคำชี้แจงต่อคณะกรรมการ",
      B12: "เสนอรายงานการสอบสวน",
      B14: "ตรวจว่าการสอบสวนถูกต้องครบถ้วน",
      B15: "พิจารณาว่ามีฝ่ายใดเห็นว่าผิดร้ายแรงหรือไม่",
      B17: "ออกคำสั่งตามผลการพิจารณา",
      C07: "รายงาน อ.ก.พ. กระทรวง หรือ ก.พ.",
      C08: "พิจารณารายงานและมีมติ",
      C10: "ส่งสำเนาคำสั่งและบันทึกสรุปให้ ก.พ.",
      C11: "ใช้สิทธิอุทธรณ์ต่อ ก.พ.ค.",
    },
    // The accused may sign on paper, be told by registered post, or let the time limit pass, and the case goes on: rules
    // R09 (A11), R16 and R17 (B07), R20 (B11), R31 (C03) and R29 (C11) of the file. Whoever told them records it; whether
    // they may do so on screen is still asked of the OCSC (Q07 of the file)
    records: {
      A11: { by: "hr", title: "บันทึกคำชี้แจงของผู้ถูกกล่าวหา", ways: ["ยื่นคำชี้แจงเป็นหนังสือแล้ว", "ไม่ชี้แจงภายในเวลา ถือว่าไม่ประสงค์จะชี้แจง"], says: true },
      B07: { by: "hr", title: "บันทึกการรับทราบคำสั่งแต่งตั้งคณะกรรมการ", ways: ["รับทราบและรับสำเนาคำสั่งแล้ว", "ส่งไปรษณีย์ลงทะเบียนตอบรับ ครบกำหนดถือว่าได้รับแจ้ง"] },
      B11: { by: "board", title: "บันทึกถ้อยคำและคำชี้แจงของผู้ถูกกล่าวหา", ways: ["ให้ถ้อยคำหรือยื่นคำชี้แจงแล้ว", "ไม่มาพบ ส่งไปรษณีย์ลงทะเบียนตอบรับ ครบ 15 วันถือว่ารับทราบ"], says: true },
      C03: { by: "hr", title: "บันทึกการรับทราบคำสั่ง", ways: ["ลงลายมือชื่อรับทราบแล้ว", "ส่งไปรษณีย์ลงทะเบียนตอบรับ ครบกำหนดถือว่าได้รับแจ้ง", "ไม่ยอมลงลายมือชื่อ บันทึกโดยมีพยาน"] },
      C11: { by: "hr", title: "บันทึกผลการใช้สิทธิอุทธรณ์", ways: ["พ้นกำหนด 30 วัน ไม่ได้อุทธรณ์", "ยื่นอุทธรณ์ต่อ ก.พ.ค. แล้ว"] },
    },
    usual: { B06: "ไม่มีเหตุต้องสั่ง", A08: "มีมูล ไม่ร้ายแรง", A14: "ไม่ใช่", B02: "ไม่ใช่ ต้องสอบสวน", B14: "ครบถ้วน", B15: "ไม่มี", C08: "ไม่เปลี่ยนแปลง" },
    does: { div: "ผู้บังคับบัญชา: รับคำกล่าวหา รายงาน และสืบสวน", head: "ผู้มีอำนาจตามมาตรา 57: สั่งสืบสวน วินิจฉัย และลงนามคำสั่ง", hr: "กลุ่มงานวินัย: แจ้งข้อกล่าวหา ร่างคำสั่ง แจ้งคำสั่ง และรายงาน", board: "คณะกรรมการสอบสวน และ อ.ก.พ.", emp: "ผู้ถูกกล่าวหา: ชี้แจง และรับทราบคำสั่ง" },
  },

  grievance: {
    key: "grievance",
    name: "ร้องทุกข์",
    module: "วินัย",
    hint: "ร้องทุกข์คำสั่งพักราชการ ให้ออกไว้ก่อน หรืองดโทษ ต่อผู้บังคับบัญชาชั้นเหนือหรือ ก.พ.ค. จนปฏิบัติตามคำวินิจฉัย",
    prefix: "GR",
    lanes: {
      "Module อื่นของ SANHA และระบบของ ก.พ.": "sys",
      "SANHA Module วินัย (งานร้องทุกข์)": "sys",
      "ก.พ.ค. (ประธาน ก.พ.ค. องค์คณะวินิจฉัย)": "ocsc",
      "กลุ่มงานวินัย (เจ้าหน้าที่วินัย HR Admin)": "hr",
      "ผู้บังคับบัญชาชั้นเหนือ (ผู้มีอำนาจวินิจฉัยร้องทุกข์)": "head",
      "ผู้บังคับบัญชาที่เป็นเหตุ (คู่กรณีในการร้องทุกข์)": "div",
      "ผู้บังคับบัญชาที่ได้รับคำร้องทุกข์ (ผู้ที่ผู้ร้องทุกข์ยื่นผ่าน)": "div",
      "ผู้ร้องทุกข์ (ข้าราชการพลเรือนสามัญ ผู้รับมอบหมาย)": "emp",
      "ผู้ร้องทุกข์ และคู่กรณีในการร้องทุกข์": "emp",
      "สำนักงาน ก.พ. (พนักงานผู้รับคำร้องทุกข์)": "out",
    },
    kinds: [{ key: "case", name: "คำร้องทุกข์", verb: "ยื่นคำร้องทุกข์", hint: "ปรึกษาหารือ ทำคำร้องทุกข์ ยื่นต่อผู้มีอำนาจวินิจฉัย จนปฏิบัติตามคำวินิจฉัย", entry: "G01", starts: ["emp"], subject: "person", title: "คำร้องทุกข์ · {person}" }],
    usual: { G03: "ประสงค์", G04: "ไม่ได้รับคำชี้แจง หรือไม่พอใจ", G07: "ข้อ 20", G22: "รับ", G28: "เพียงพอ", G32: "ใช่" },
    does: { emp: "ผู้ร้องทุกข์: ปรึกษา ทำคำร้องทุกข์ แถลง และรับแจ้งผล", div: "ผู้บังคับบัญชาที่เป็นเหตุ: รับฟัง ส่งคำร้อง ทำคำแก้ และปฏิบัติตามคำวินิจฉัย", head: "ผู้บังคับบัญชาชั้นเหนือ: รับคำร้องและวินิจฉัย", ocsc: "ก.พ.ค.: รับหรือไม่รับคำร้อง และวินิจฉัย", hr: "กลุ่มงานวินัย: ร่างคำสั่งตามคำวินิจฉัย และรายงานผล" },
  },

  appeal: {
    key: "appeal",
    name: "อุทธรณ์",
    module: "วินัย",
    hint: "อุทธรณ์คำสั่งลงโทษทางวินัยต่อ ก.พ.ค. คำแก้อุทธรณ์ นั่งพิจารณา คำวินิจฉัย จนเยียวยาและรายงานผล",
    prefix: "AP",
    lanes: {
      "Module อื่นของ SANHA และระบบของ ก.พ.": "sys",
      "SANHA Module วินัย (งานอุทธรณ์)": "sys",
      "ก.พ.ค. (ประธาน ก.พ.ค. องค์คณะวินิจฉัย)": "ocsc",
      "กลุ่มงานวินัย (เจ้าหน้าที่วินัย HR Admin)": "hr",
      "คู่กรณีในอุทธรณ์ (ผู้บังคับบัญชาผู้สั่งลงโทษ)": "head",
      "ผู้อุทธรณ์ (ผู้ถูกลงโทษ ทายาท ผู้รับมอบหมาย)": "emp",
      "สำนักงาน ก.พ. (พนักงานผู้รับอุทธรณ์ นิติกร)": "out",
    },
    kinds: [{ key: "case", name: "อุทธรณ์คำสั่งลงโทษ", verb: "ยื่นอุทธรณ์คำสั่งลงโทษ", hint: "ทำหนังสืออุทธรณ์ ยื่นที่สำนักงาน ก.พ. คำแก้อุทธรณ์ นั่งพิจารณา จนปฏิบัติตามคำวินิจฉัย", entry: "U01", starts: ["emp"], subject: "person", title: "อุทธรณ์คำสั่งลงโทษ · {person}" }],
    // U14 is the party's further answer; whether the facts suffice is ก.พ.ค.'s to weigh, so both lines go on
    forks: ["U14"],
    usual: { U08: "รับ", U23: "ให้เปลี่ยนแปลง", U26: "ไม่ใช่" },
    does: { emp: "ผู้อุทธรณ์: ทำหนังสืออุทธรณ์ คัดค้าน แถลง และขอเยียวยา", head: "คู่กรณี (ผู้สั่งลงโทษ): ทำคำแก้อุทธรณ์ ออกคำสั่งใหม่ และเยียวยา", ocsc: "ก.พ.ค.: รับอุทธรณ์ และวินิจฉัย", hr: "กลุ่มงานวินัย: แจ้งคำสั่งใหม่ และรายงานผลต่อ ก.พ.ค." },
  },
  // ระบบบันทึกเวลา, การลา, เส้นทางความก้าวหน้าทางอาชีพ, รับรองคุณวุฒิ, เครื่องราชอิสริยาภรณ์ and การออกจากราชการ
  ...HR_SYSTEMS,
  // บริหารกำลังคน and การโอนย้าย, from the SA's flows of 22 Dec 2026
  ...MOVE_SYSTEMS,
  ...OT_SYSTEMS,
}
