import type { SystemDef } from "./engine"

/**
 * ค่าล่วงเวลา, the SA's Module 4.3 (V1.2.0 of 18 Dec 2569), brought by the lead on 22 Dec 2026 in
 * `SA/Flow-SA-20261222_2` ("SA อัพเดท flow มาใหม่ เอามาทำในเว็บเราได้เลย เน้นใช้งานง่าย design สวย ไม่รก และทำงานได้ตาม
 * flow"): three phases, M4.3A the settings, M4.3B a request to work outside office hours to its report, M4.3C the
 * month's calculation and the Comptroller General's evidence of payment. Read by `scripts/read-ot-flows.py` into
 * `docs/flow-specs/ot.json`, then `work-flows.json`; the boxes are never retyped. What is written here is which demo
 * role acts in each lane, where each kind of work begins, and the few links the files do not give plainly, each beside
 * its reason. Scope as the SA set it (D41): civil servants only, the work ends in the HR system. `SYSTEMS` takes it in.
 */
export const OT_SYSTEMS = {
  overtime: {
    key: "overtime",
    name: "ค่าล่วงเวลา",
    module: "ค่าตอบแทนและสิทธิประโยชน์",
    hint: "ขออนุมัติปฏิบัติงานนอกเวลาราชการ ลงเวลา รับรอง รายงานผล แล้วคำนวณเงินตอบแทนและทำหลักฐานเบิกจ่ายประจำเดือน",
    prefix: "OT",
    lanes: {
      // the HR system's administrator: สบค. in the demo
      "ผู้ดูแลระบบ (Admin)": "hr",
      "MOF-HR": "sys",
      "หัวหน้างาน / ผู้ขอ": "div",
      "ผู้มีอำนาจอนุมัติ (หัวหน้าส่วนราชการ / ผู้มีอำนาจ)": "head",
      "ข้าราชการผู้ปฏิบัติงาน": "emp",
      // one of those who worked (the regulation's ข้อ 9.1; who worked alone certifies themselves): a civil servant
      "ผู้รับรองการปฏิบัติงาน": "emp",
      "เจ้าหน้าที่บุคคล (สบค.)": "hr",
    },
    who: {
      // drawn as starts, but each is a person recording what starts the work on its own screen: the order to travel
      // the civil servant received, and the month's evidence สบค. begins at its end
      B15: "emp",
      C01: "hr",
    },
    kinds: [
      // B01 is the need arising; the request itself is B02, done on starting
      { key: "request", name: "ขออนุมัติปฏิบัติงานนอกเวลาราชการ", hint: "หัวหน้างานขออนุมัติก่อนปฏิบัติงาน ผู้มีอำนาจอนุมัติ ปฏิบัติงานและลงเวลา รับรอง แล้วรายงานผลภายใน 15 วัน", entry: "B02", starts: ["div"], subject: "person", title: "ขออนุมัติปฏิบัติงานนอกเวลาราชการ · {person}" },
      { key: "claim", name: "หลักฐานเบิกจ่ายประจำเดือน", verb: "จัดทำหลักฐานเบิกจ่ายประจำเดือน", hint: "สิ้นเดือน ระบบนับชั่วโมงจากช่วงที่อนุมัติกับเวลาจริง คิดเงินตามอัตราและเพดาน ตรวจรายการซ้ำ แล้วทำหลักฐานตามแบบกรมบัญชีกลาง", entry: "C01", starts: ["hr"], subject: "none", title: "หลักฐานเบิกจ่ายเงินตอบแทนนอกเวลาราชการ ประจำเดือน{month}" },
      { key: "travel", name: "ตรวจสิทธิเมื่อเดินทางไปราชการ", hint: "ผู้ได้รับคำสั่งเดินทางไปราชการ: เบิกได้เมื่ออนุมัติไว้ก่อนเดินทาง หรือกลับถึงสำนักงานแล้วต้องทำต่อในวันนั้น", entry: "B15", starts: ["emp"], subject: "person", title: "เดินทางไปราชการ · ตรวจสิทธิเบิก · {person}" },
      // A01 is the system coming into use or a new fiscal year; the settings begin with the rates (A02)
      { key: "setup", name: "ตั้งค่ากลางค่าตอบแทน", hint: "อัตราและเพดานชั่วโมง เวลาราชการกับปฏิทินวันหยุด ผลัดหรือกะ ผู้มีอำนาจอนุมัติ และช่วงพักเที่ยง", entry: "A02", starts: ["hr"], subject: "none", title: "ค่ากลางค่าตอบแทนนอกเวลาราชการ ปีงบประมาณ {year}" },
    ],
    // "สั่งตามข้อ 7.3?" and "วันหยุดราชการ?" sort each entry of the month by its kind of day; a month holds all three
    // kinds, so the system walks every way at once and meets again at the check of duplicates (C10)
    forks: ["C05", "C06"],
    // the decisions whose rule picks the wrong way by default: a report sent in time, a person back at the office who
    // goes on working (and may claim), and a month in which the check finds an entry to cut (it usually does: a night of
    // guard duty or a day away on duty)
    usual: { B12: "ใช่", B18: "ใช่", C10: "ใช่" },
    does: { div: "หัวหน้างานขออนุมัติและรายงานผล", head: "ผู้มีอำนาจอนุมัติเฉพาะช่วงที่จำเป็น", emp: "ปฏิบัติงาน ลงเวลา และรับรองการปฏิบัติงาน", hr: "ตั้งค่ากลาง คำนวณเงินตอบแทน และทำหลักฐานเบิกจ่าย" },
  },
} satisfies Record<string, SystemDef>
