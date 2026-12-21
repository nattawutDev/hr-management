import type { SystemDef } from "./engine"

/**
 * The two flows the SA sent on 22 Dec 2026 (`SA/Flow-SA-20261222`; the lead: "มี update มาล่าสุดอีก 2 ลองดูหน่อย"):
 * บริหารกำลังคน (M9A, the file's own code WFM) and การโอนย้าย (M10A, TRN). Read by `scripts/read-bpf-flows.py` into
 * `docs/flow-specs/wfm.json` and `trn.json`, then `work-flows.json`; the boxes are never retyped. What is written here is
 * which demo role acts in each lane, where each kind of work begins, and the few links the files do not give plainly,
 * each beside its reason. `SYSTEMS` takes them in.
 */
export const MOVE_SYSTEMS = {
  // ── บริหารกำลังคน ──────────────────────────────────────────────────────────────────────────────────────
  // The sheet "Side Bar" puts it under บริหารภาพรวม for HR Exec and HR Admin, as the overview of vacant and filled
  // posts; the SA's flow is the work behind it: structure (DPIS 5.x), the positions sent to the OCSC's DC, the analysis,
  // the plan, the approval of the frame, and recruitment until the post is filled.
  workforce: {
    key: "workforce",
    name: "บริหารกำลังคน",
    module: "บริหารภาพรวม",
    hint: "ปรับโครงสร้างและตำแหน่ง ส่งข้อมูลเข้า DC ของ ก.พ. วิเคราะห์อัตรากำลัง ขออนุมัติกรอบ และส่งต่อสรรหาจนตำแหน่งมีผู้ครอง",
    prefix: "WF",
    lanes: {
      งานโครงสร้างและอัตรากำลัง: "hr",
      "ระบบ MOF-HR & DC": "sys",
      กองบริหารทรัพยากรบุคคล: "hr",
      // the executive who approves; the file names the department's committee beside them
      "ผู้มีอำนาจ / อ.ก.พ.": "head",
      "กลุ่มงานสรรหาฯ": "hr",
    },
    // W01 is drawn as the start, but it is the structure staff recording the unit on its own screen (DPIS 5.1)
    who: { W01: "hr" },
    kinds: [
      { key: "structure", name: "ปรับโครงสร้างและตำแหน่ง", hint: "เริ่มจากโครงสร้างหน่วยงาน แบบจำลอง คำขอกำหนดตำแหน่ง และจัดคนลง แล้ววิเคราะห์อัตรากำลังต่อ", entry: "W01", starts: ["hr"], subject: "none", title: "ปรับโครงสร้างและตำแหน่ง ปีงบประมาณ {year}" },
      { key: "plan", name: "แผนและคำขอใช้กรอบอัตรากำลัง", hint: "วิเคราะห์ตำแหน่งว่าง จำแนกสาเหตุ จัดทำแผน ขออนุมัติกรอบ แล้วส่งต่อสรรหาและบรรจุ", entry: "W07", starts: ["hr"], subject: "none", title: "แผนอัตรากำลัง ปีงบประมาณ {year}" },
    ],
    edges: {
      // "W14 Loop → W05": the line back is the post's state being updated, which W14 says it does; the work ends there
      W13: [{ to: "W14", label: "", dashed: false }],
    },
    usual: { W10: "อนุมัติ" },
    does: { hr: "ปรับโครงสร้าง วิเคราะห์อัตรากำลัง จัดทำแผน และส่งต่อสรรหา", head: "ผู้มีอำนาจและ อ.ก.พ. อนุมัติหรือปรับลดกรอบอัตรากำลัง" },
  },

  // ── การโอนย้าย ────────────────────────────────────────────────────────────────────────────────────────
  relocate: {
    key: "relocate",
    name: "การโอนย้าย",
    module: "เลื่อนระดับและโยกย้าย",
    hint: "ยื่นคำขอ แยกการโอน (รับหรือส่งภายนอกกรม) กับการย้ายภายในกรม ตรวจตำแหน่งและคุณสมบัติ อนุมัติ ออกคำสั่ง และรายงานตัว",
    prefix: "TR",
    lanes: {
      "บุคลากร / ผู้ประสงค์โอนย้าย": "emp",
      "ผู้บังคับบัญชา / สังกัดอื่น": "div",
      "ส่วนบริหารงานบุคคล (สบค.)": "hr",
      // T04 checks the post and the applicant's qualifications: the personnel staff's, the applicant being from outside
      "บุคลากร / สบค.": "hr",
      "ส่วนบริหารงานบุคคล / อ.ก.พ.": "hr",
      "ผู้บริหาร / อ.ก.พ. กรม": "head",
      "Module ข้อมูลบุคลากร": "sys",
      // the screen of T08 (the director agrees to let the person go)
      "ผู้บังคับบัญชา / สบค.": "div",
    },
    who: {
      // drawn as the start: the civil servant's own request on the page "ยื่นคำขอ", done on starting
      T01: "emp",
      // the consent of the agency the person comes from: a letter from outside, not a step of this office
      T05: "out",
      // the table puts it in สบค.'s row, but its words and its detail are the director agreeing ("ผอ.กองเห็นชอบให้โอน")
      T08: "div",
    },
    kinds: [
      { key: "request", name: "คำขอโอนย้าย", hint: "ข้าราชการยื่นคำขอ สบค. แยกเป็นการโอนหรือการย้ายภายในกรม จนมีคำสั่งและรายงานตัว", entry: "T01", starts: ["emp"], subject: "person", title: "คำขอโอนย้าย · {person}" },
      { key: "outgoing", name: "ส่งโอนไปส่วนราชการอื่น", hint: "รับหนังสือขอตัวจากส่วนราชการอื่น ผอ.กองเห็นชอบ เสนอผู้มีอำนาจ แล้วออกคำสั่งให้โอน", entry: "T07", starts: ["hr"], subject: "person", title: "ส่งโอน · {person}" },
      { key: "incoming", name: "รับโอนจากส่วนราชการอื่น", hint: "ตรวจตำแหน่งว่างและคุณสมบัติ ขอความยินยอมหน่วยงานเดิม เสนอผู้มีอำนาจ แล้วออกคำสั่งรับโอน", entry: "T04", starts: ["hr"], subject: "none", title: "รับโอนจากส่วนราชการอื่น ปีงบประมาณ {year}" },
    ],
    edges: {
      // "T03 / T09" carries no labels: the box's detail names the two lines, the transfer and the move within the department
      T02: [
        { to: "T03", label: "การโอน (ภายนอกกรม)", dashed: false },
        { to: "T09", label: "การย้าย (ภายในกรม)", dashed: false },
      ],
      // "T04 / T07": the detail names them, taking a person in and letting a person go
      T03: [
        { to: "T04", label: "รับโอนเข้ากรม", dashed: false },
        { to: "T07", label: "ส่งโอนออกนอกกรม", dashed: false },
      ],
      // "T13 / ยุติ": the detail names them, approved or not (the applicant is told why and the matter ends)
      T12: [
        { to: "T13", label: "อนุมัติ", dashed: false },
        { to: null, label: "ไม่อนุมัติ", dashed: false },
      ],
    },
    usual: { T02: "การย้าย (ภายในกรม)", T03: "ส่งโอนออกนอกกรม", T12: "อนุมัติ" },
    does: { emp: "ยื่นคำขอโอนย้าย รายงานตัว และส่งมอบงาน", div: "ผู้บังคับบัญชาแยกการรับหรือส่งโอน และเห็นชอบให้โอนออก", hr: "จำแนกคำขอ ตรวจตำแหน่งและคุณสมบัติ ร่างคำสั่ง และออกคำสั่ง", head: "ผู้มีอำนาจและ อ.ก.พ. กรม อนุมัติการโอนหรือย้าย" },
  },
} satisfies Record<string, SystemDef>
