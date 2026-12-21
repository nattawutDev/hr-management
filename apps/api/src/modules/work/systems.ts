import type { WorkSystemKey } from "@mofhr/contracts"
import type { SystemDef } from "./engine"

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
export const SYSTEMS: Record<WorkSystemKey, SystemDef> = {
  develop: {
    key: "develop",
    name: "พัฒนาบุคลากร",
    module: "พัฒนาและอบรม",
    hint: "แผนพัฒนารายบุคคล (IDP) คำขอไปอบรม ผลการพัฒนา และการรับรองประวัติการอบรม",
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
      { key: "idp", name: "แผนพัฒนารายบุคคล (IDP)", hint: "จัดทำ IDP ขอไปอบรม พัฒนา ส่งหลักฐาน จนรับรองประวัติการอบรม", entry: "A01", starts: ["emp", "hr"], subject: "person", title: "IDP ปีงบประมาณ {year} · {person}" },
    ],
    edges: {
      // "จบ Phase A / วนกลับ A07": the new IDP cycle is a new piece of work, so this one ends here
      A33: [{ to: null, label: "จบ Phase A", dashed: false }],
    },
    does: { emp: "ทำ IDP ขอไปอบรม ส่งหลักฐาน และยืนยันประวัติ", div: "เห็นชอบ IDP และประเมินผลการพัฒนา", hr: "ทำแผนและงบ ตรวจคำขอ และรับรองประวัติการอบรม", head: "อนุมัติแผน งบ และคำสั่งไปอบรม" },
  },

  perf: {
    key: "perf",
    name: "ประเมินการปฏิบัติราชการ",
    module: "ประเมินผลและผลงาน",
    hint: "ผลสัมฤทธิ์ของงาน (KPI) สมรรถนะ (Competency) การทดลองปฏิบัติหน้าที่ราชการ และการนำเข้าข้อมูลจาก DPIS",
    prefix: "PF",
    lanes: {
      คณะกรรมการกลั่นกรอง: "board",
      "คณะกรรมการประเมินผลฯ": "board",
      ประธานกรรมการ: "board",
      ปลัดกระทรวงการคลัง: "head",
      "ผู้ดูแลการทดลองฯ": "div",
      "ผู้ดูแลระบบ (User Admin)": "hr",
      "ผู้ทดลองฯ": "emp",
      ผู้บังคับบัญชา: "div",
      ผู้บังคับบัญชาเหนือขึ้นไป: "head",
      ผู้ประเมิน: "div",
      "ผู้ประเมิน ร่วมกับผู้รับการประเมิน": "div",
      ผู้มีอำนาจสั่งบรรจุ: "head",
      ผู้รับการประเมิน: "emp",
      "ระบบ DPIS 6": "out",
      "ระบบ PMS": "sys",
      ส่วนบริหารงานบุคคล: "hr",
    },
    kinds: [
      { key: "kpi", name: "ประเมินผลสัมฤทธิ์ของงาน (KPI)", hint: "ตั้งรอบ ทำข้อตกลง ติดตาม ประเมิน แจ้งผล กลั่นกรอง จนประกาศผล", entry: "KPI-01", starts: ["hr"], subject: "person", title: "KPI รอบ {year} · {person}" },
      { key: "cmp", name: "ประเมินสมรรถนะ (Competency)", hint: "ตั้งรอบ ตรวจแบบ ประเมินตนเอง ผู้ประเมินประเมิน และวางแผนพัฒนา", entry: "CMP-01", starts: ["hr"], subject: "person", title: "สมรรถนะ รอบ {year} · {person}" },
      { key: "prb", name: "ทดลองปฏิบัติหน้าที่ราชการ", hint: "ผู้บรรจุใหม่: มอบหมายงาน พัฒนา บันทึกผล ประเมิน จนมีคำสั่ง", entry: "PRB-01", starts: ["hr"], subject: "person", title: "ทดลองปฏิบัติหน้าที่ราชการ · {person}" },
      { key: "om01", name: "นำเข้าข้อมูลโครงสร้างและบุคลากรจาก DPIS", hint: "นำเข้า ตรวจข้อผิดพลาด แล้วยืนยันการนำเข้า", entry: "OM01-01", starts: ["hr"], subject: "none", title: "นำเข้าข้อมูลจาก DPIS 6 ปีงบประมาณ {year}" },
    ],
    edges: {
      // "ไม่เปลี่ยน → ไปส่วนที่ 2/2 เมื่อสิ้นรอบ": part 2/2 begins at KPI-09
      "KPI-08-D": [
        { to: "KPI-05", label: "เปลี่ยน", dashed: false },
        { to: "KPI-09", label: "ไม่เปลี่ยน", dashed: false },
      ],
      // "ไป Work Flow KPI ขั้น KPI-12 / CMP-10": the score joins the KPI round of the same person; this work goes on to CMP-10
      "CMP-09": [{ to: "CMP-10", label: "", dashed: false }],
      // "ไม่ต่ำกว่า → ดูว่าครบระยะเวลาทดลองฯ หรือยัง / ต่ำกว่า → พิจารณาว่าควรให้ทดลองต่อหรือขยายเวลาหรือไม่"
      "PRB-13-D1": [
        { to: "PRB-13-D2", label: "ไม่ต่ำกว่า", dashed: false },
        { to: "PRB-14-D", label: "ต่ำกว่า", dashed: false },
      ],
      // "จุดตัดสินใจ": the decision drawn right after it
      "OM01-04": [{ to: "OM01-04-D", label: "", dashed: false }],
    },
    usual: { "PRB-13-D1": "ไม่ต่ำกว่า", "OM01-04-D": "ไม่พบ", "PRB-14-D": "ควร" },
    does: { hr: "ตั้งรอบและเกณฑ์ ออกรายงาน และดูแลการทดลองงาน", div: "ผู้ประเมิน ผู้บังคับบัญชา และผู้ดูแลการทดลองฯ", emp: "ทำข้อตกลง รายงานผลงาน ประเมินตนเอง และรับทราบผล", head: "ให้ความเห็นชอบ และมีคำสั่งผลการทดลองงาน", board: "กลั่นกรองผล และคณะกรรมการประเมินผลการทดลองงาน" },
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
      { key: "join", name: "ผู้สมัคร HiPPS", hint: "ประกาศรับสมัคร สมัคร คัดเลือก 2 ขั้นตอน ขึ้นทะเบียน พัฒนาตามกรอบ จนแต่งตั้ง", entry: "A01", starts: ["board", "hr"], subject: "person", title: "HiPPS รุ่นปี {year} · {person}" },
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
    module: "เงินเดือน",
    hint: "รอบเลื่อนเงินเดือน การเบิกจ่าย ตกเบิก หักหนี้ และส่งกรมบัญชีกลาง",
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
      { key: "round", name: "รอบเลื่อนเงินเดือน", hint: "เปิดรอบ ตั้งสูตร ตรวจสิทธิ จัดสรรวงเงิน ลงนามคำสั่ง แล้วเบิกจ่ายจนส่งกรมบัญชีกลาง", entry: "A01", starts: ["hr"], subject: "none", title: "รอบเลื่อนเงินเดือน ปีงบประมาณ {year}" },
      { key: "claim", name: "เบิกเงินสำรองจ่าย", hint: "ข้าราชการยื่นเบิก การเงินตรวจใบเสร็จ แล้วจ่าย", entry: "B05", starts: ["emp"], subject: "person", title: "เบิกเงินสำรองจ่าย · {person}" },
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
    kinds: [{ key: "case", name: "เรื่องกล่าวหาทางวินัย", hint: "รับคำกล่าวหา รายงาน สืบสวน วินิจฉัยมูล แล้วดำเนินการตามความร้ายแรง", entry: "A01", starts: ["div", "hr"], subject: "person", title: "เรื่องวินัย · {person}" }],
    edges: {
      // "พิจารณาในเบื้องต้นเอง หรือสืบสวน หรือสั่งให้สืบสวน": the second way is the box's own words
      A06: [
        { to: "A07", label: "สั่งให้สืบสวน", dashed: false },
        { to: "A08", label: "พิจารณาในเบื้องต้นเอง", dashed: false },
      ],
      // "ก.พ.ค. วินิจฉัยให้เปลี่ยนแปลง → C09": an appeal is its own piece of work in อุทธรณ์; here the right is only told
      C11: [],
    },
    // signing the order, telling the accused and sending a copy to the committee are done together
    forks: ["B05"],
    usual: { A08: "มีมูล ไม่ร้ายแรง", A14: "ไม่ใช่", B02: "ไม่ใช่ ต้องสอบสวน", B14: "ครบถ้วน", B15: "ไม่มี", C08: "ไม่เปลี่ยนแปลง" },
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
    kinds: [{ key: "case", name: "คำร้องทุกข์", hint: "ปรึกษาหารือ ทำคำร้องทุกข์ ยื่นต่อผู้มีอำนาจวินิจฉัย จนปฏิบัติตามคำวินิจฉัย", entry: "G01", starts: ["emp"], subject: "person", title: "คำร้องทุกข์ · {person}" }],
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
    kinds: [{ key: "case", name: "อุทธรณ์คำสั่งลงโทษ", hint: "ทำหนังสืออุทธรณ์ ยื่นที่สำนักงาน ก.พ. คำแก้อุทธรณ์ นั่งพิจารณา จนปฏิบัติตามคำวินิจฉัย", entry: "U01", starts: ["emp"], subject: "person", title: "อุทธรณ์คำสั่งลงโทษ · {person}" }],
    // U14 is the party's further answer; whether the facts suffice is ก.พ.ค.'s to weigh, so both lines go on
    forks: ["U14"],
    usual: { U08: "รับ", U23: "ให้เปลี่ยนแปลง", U26: "ไม่ใช่" },
    does: { emp: "ผู้อุทธรณ์: ทำหนังสืออุทธรณ์ คัดค้าน แถลง และขอเยียวยา", head: "คู่กรณี (ผู้สั่งลงโทษ): ทำคำแก้อุทธรณ์ ออกคำสั่งใหม่ และเยียวยา", ocsc: "ก.พ.ค.: รับอุทธรณ์ และวินิจฉัย", hr: "กลุ่มงานวินัย: แจ้งคำสั่งใหม่ และรายงานผลต่อ ก.พ.ค." },
  },
}
