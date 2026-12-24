import type { SystemDef } from "./engine"

/**
 * The two flows the SA sent on 22 Dec 2026 (`SA/Flow-SA-20261222`; the lead: "มี update มาล่าสุดอีก 2 ลองดูหน่อย"),
 * redrawn the same afternoon (`SA/Flow-SA-20261222_3`; the lead: "บริหารกำลังคน, การโอนย้าย มี SA ทำ flow มาเพิ่ม ...
 * update web ของเราด้วย"): บริหารกำลังคน (M9A 1.2.0, the file's own code WFM) and การโอนย้าย (M10A 1.2.0-DRAFT-v5, TRN).
 * Read by `scripts/read-bpf-flows.py` into `docs/flow-specs/wfm.json` and `trn.json`, then `work-flows.json`; the boxes
 * are never retyped. What is written here is which demo role acts in each lane, where each kind of work begins, and the
 * few links the files do not give plainly, each beside its reason. `SYSTEMS` takes them in.
 */
export const MOVE_SYSTEMS = {
  // ── บริหารกำลังคน ──────────────────────────────────────────────────────────────────────────────────────
  // The sheet "Side Bar" puts it under ภาพรวมผู้บริหาร (บริหารภาพรวม until 22 Dec 2026) for HR Exec and HR Admin, as the overview of vacant and filled
  // posts; the SA's flow is the work behind it. Since 1.2.0 the structure itself is the chart's (the SA cut its lane and
  // its boxes "เพื่อโฟกัสเฉพาะ Module บริหารกำลังคน"): the work starts from looking at the structure, then the analysis,
  // the plan, the orders of the year's posts, the approval of the frame, and recruitment until the post is filled.
  workforce: {
    key: "workforce",
    name: "บริหารกำลังคน",
    module: "ภาพรวมผู้บริหาร",
    hint: "ดูโครงสร้างและตำแหน่ง วิเคราะห์อัตรากำลัง จัดทำแผนและคำสั่ง ขออนุมัติกรอบ และส่งต่อสรรหาจนตำแหน่งมีผู้ครอง",
    prefix: "WF",
    lanes: {
      กองบริหารทรัพยากรบุคคล: "hr",
      "ระบบ MOF-HR & DC": "sys",
      // the executive who approves; the file names the department's committee beside them
      "ผู้มีอำนาจ / อ.ก.พ.": "head",
      "กลุ่มงานสรรหาฯ": "hr",
    },
    // W01 is drawn as the start, but it is the personnel staff choosing the year, the unit and the type of staff to look
    // at, which is what tells the system to read the chart afresh (W02)
    who: { W01: "hr" },
    kinds: [
      { key: "plan", name: "แผนและคำขอใช้กรอบอัตรากำลัง", verb: "จัดทำแผนอัตรากำลัง", hint: "ดูโครงสร้างและตำแหน่ง วิเคราะห์อัตรากำลัง จัดทำแผนและคำสั่ง ขออนุมัติกรอบ แล้วส่งต่อสรรหาและบรรจุ", entry: "W01", starts: ["hr"], subject: "none", title: "แผนและคำขอใช้อัตรากำลัง {scope}" },
    ],
    edges: {
      // "W10 / Loop → W02": the line back is the post's state being updated in the central data, which W10 says it does;
      // the work ends there
      W09: [{ to: "W10", label: "", dashed: false }],
    },
    usual: { W07: "อนุมัติ" },
    does: { hr: "ดูโครงสร้าง วิเคราะห์อัตรากำลัง จัดทำแผนและคำสั่ง และส่งต่อสรรหา", head: "ผู้มีอำนาจและ อ.ก.พ. อนุมัติหรือปรับลดกรอบอัตรากำลัง" },
  },

  // ── การโอนย้าย ────────────────────────────────────────────────────────────────────────────────────────
  relocate: {
    key: "relocate",
    name: "การโอนย้าย",
    module: "เลื่อนระดับและโยกย้าย",
    hint: "ยื่นคำขอหรือลงรับหนังสือ แยกการโอน (รับหรือส่งภายนอกกรม) กับการย้ายภายในกรม ตรวจตำแหน่งและคุณสมบัติ อนุมัติ ออกคำสั่ง และรายงานตัว",
    prefix: "TR",
    lanes: {
      "บุคลากร / ผู้ประสงค์โอนย้าย": "emp",
      "ผู้บังคับบัญชา / ผอ.กอง": "div",
      "ส่วนบริหารงานบุคคล (สบค.)": "hr",
      "ผู้บริหาร / อ.ก.พ. กรม": "head",
      "Module ข้อมูลบุคลากร": "sys",
    },
    who: {
      // drawn as the start: the civil servant's own request on the page "ยื่นคำขอ", done on starting
      T01A: "emp",
      // marked "sys" in its detail, since reporting sends the post's new state back to the chart (M-ORG), but drawn in
      // the person's lane and worded as the person reporting and confirming with ThaiD
      T14: "emp",
    },
    kinds: [
      { key: "request", name: "คำขอโอนย้าย", verb: "ยื่นคำขอโอนย้าย", hint: "ข้าราชการยื่นคำขอเอง สบค. แยกเป็นการโอนหรือการย้ายภายในกรม จนมีคำสั่งและรายงานตัว", entry: "T01A", starts: ["emp"], subject: "person", title: "คำขอโอนย้าย · {person}", way: { T03: "ส่งโอนออกนอกกรม" } },
      // T01B, สบค. opening the matter, starts two kinds: about one of the office's own people (another agency's letter
      // asking for them, or a nomination by the executives), who can only be let go or moved, never taken in; or about
      // someone of another agency, who has no record here yet and can only be taken in
      { key: "named", name: "หนังสือขอตัวหรือการเสนอชื่อ", verb: "ลงรับหนังสือขอตัวหรือการเสนอชื่อ", hint: "ลงรับหนังสือขอตัวจากส่วนราชการอื่น หรือการเสนอชื่อของฝ่ายบริหาร แล้วส่งโอนหรือย้ายภายในกรม", entry: "T01B", starts: ["hr"], subject: "person", title: "โอนย้าย · {person}", way: { T03: "ส่งโอนออกนอกกรม" } },
      { key: "incoming", name: "รับโอนจากส่วนราชการอื่น", verb: "เปิดรายการรับโอน", hint: "เปิดรายการรับโอน ตรวจตำแหน่งว่างและคุณสมบัติ ขอความยินยอมหน่วยงานเดิม เสนอผู้มีอำนาจ แล้วออกคำสั่งรับโอน", entry: "T01B", starts: ["hr"], subject: "none", title: "รับโอนจากส่วนราชการอื่น ปีงบประมาณ {year}", way: { T02: "การโอน (ภายนอกกรม)", T03: "รับโอนเข้ากรม" } },
    ],
    edges: {
      // "T03 / T09" carries no labels: the box's text names the two lines, the transfer and the move within the department
      T02: [
        { to: "T03", label: "การโอน (ภายนอกกรม)", dashed: false },
        { to: "T09", label: "การย้าย (ภายในกรม)", dashed: false },
      ],
      // "T04 / T07": the box's text names them, taking a person in (T04) and letting a person go (T07)
      T03: [
        { to: "T04", label: "รับโอนเข้ากรม", dashed: false },
        { to: "T07", label: "ส่งโอนออกนอกกรม", dashed: false },
      ],
      // "T13 / ยุติ": the box's text names them, approved or not (the applicant is told why and the matter ends)
      T12: [
        { to: "T13", label: "อนุมัติ", dashed: false },
        { to: null, label: "ไม่อนุมัติ", dashed: false },
      ],
    },
    // Reporting is the person's own step. Whoever is taken in has no account here until it is done, and nobody signs in
    // as an officer other than the demo's own person: สบค., who receives them, records it, as in a disciplinary case
    // [to be confirmed by the lead]
    records: {
      T14: { by: "hr", title: "บันทึกการรายงานตัวและส่งมอบงาน", ways: [], own: true, words: { day: "วันเข้าปฏิบัติหน้าที่ในหน่วยงานใหม่", proof: "หนังสือรายงานตัวหรือบันทึกการส่งมอบงาน" } },
    },
    usual: { T02: "การย้าย (ภายในกรม)", T03: "ส่งโอนออกนอกกรม", T12: "อนุมัติ" },
    does: { emp: "ยื่นคำขอโอนย้าย รายงานตัว และส่งมอบงาน", div: "ผอ.กองเห็นชอบให้โอนออก", hr: "ลงรับหนังสือ จำแนกเรื่อง ตรวจตำแหน่งและคุณสมบัติ ขอความยินยอม ร่างคำสั่ง และออกคำสั่ง", head: "ผู้มีอำนาจและ อ.ก.พ. กรม อนุมัติการโอนหรือย้าย" },
  },
} satisfies Record<string, SystemDef>
