// After an e-record is complete: the person's Personal Profile on this platform is made ready for use. The SA's
// M1A-PF (12 boxes, 4 lanes), sent on 11 Dec 2569. Pure: no database, no clock.
//
// Box text and lanes are read from the SA's file (m1a-pf-flow.json, built by scripts/build-pf-flow.py). In this
// prototype one system stands for both the OCSC's SEIS and the HR Platform, so most of the flow has already happened
// by the time part 1 is certified: the record's data is here (P01, P02), the account was made at M1A box 02 (P07) and
// the owner proved who they are at M1A box 03 (P08). Those boxes are written into the history as passed, each saying
// where it happened. Two boxes wait for a person: the owner says the profile's data is right (P09), and the registrar
// opens the profile for use (P10).
//
// Our own reading, to be confirmed by the SA: when the owner says the data is not right (P09 → P12, a request under
// M1B box 03), the drawing ends there; here P09 waits again, so that the owner can confirm once the change is made.
import type { ProfileStep } from "@mofhr/contracts"
import raw from "./m1a-pf-flow.json"
import type { RecordLog } from "./record"

export interface SetupState {
  /** The box that waits for a person; null once the profile is open for use. */
  step: ProfileStep | null
  /** The profile was joined to one the person already had (P05), not made new (P04). */
  linked: boolean
  log: RecordLog[]
  activeAt?: string
}

export const PF = {
  source: raw.source,
  text: (id: string): string => raw.steps.find((s) => s.id === id)?.text ?? id,
  boxes: raw.steps.map((s) => s.id),
}

export const SETUP_LANE: Record<ProfileStep, "hr" | "cand"> = { P09: "cand", P10: "hr" }
export const SETUP_TASKS: Record<ProfileStep, { title: string; todo: string[]; choices: { label: string; tone: "primary" | "outline" }[] }> = {
  P09: {
    title: "ตรวจข้อมูลในโปรไฟล์ของคุณ แล้วยืนยันว่าถูกต้อง",
    todo: [
      "เปิดดูข้อมูลในโปรไฟล์: ข้อมูลส่วนบุคคล 9 รายการ วันบรรจุ วันครบเกษียณ ตำแหน่งและสังกัด",
      "ถูกต้อง: กดยืนยัน ผู้จัดทำทะเบียนประวัติจะตรวจและเปิดใช้งานโปรไฟล์",
      "ไม่ถูกต้อง: ยื่นคำขอแก้ไขข้อมูลพร้อมหลักฐาน แล้วกลับมายืนยันเมื่อแก้ไขเสร็จ",
    ],
    choices: [{ label: "ข้อมูลถูกต้อง", tone: "primary" }, { label: "ไม่ถูกต้อง ขอแก้ไขข้อมูล", tone: "outline" }],
  },
  P10: {
    title: "ตรวจโปรไฟล์ของเจ้าของประวัติ แล้วเปิดใช้งาน",
    todo: ["ตรวจว่าโปรไฟล์ผูกกับคำสั่งบรรจุ ตำแหน่ง และสังกัดถูกต้อง", "กดเปิดใช้งาน โปรไฟล์จะพร้อมใช้ในงานทดลองปฏิบัติหน้าที่ราชการ การปรับปรุงทะเบียนประวัติ และโครงสร้างอัตรากำลัง"],
    choices: [{ label: "เปิดใช้งานโปรไฟล์", tone: "primary" }],
  },
}

const HISTORY: Record<string, string> = {
  P01: "ทะเบียนประวัติ ส่วนที่ 1 สมบูรณ์ เริ่มเตรียมโปรไฟล์บุคลากร",
  P02: "รับข้อมูลทะเบียนประวัติ ส่วนที่ 1 จากระบบ SEIS",
  P04: "สร้างโปรไฟล์ใหม่ จากข้อมูลส่วนบุคคล 9 รายการ วันบรรจุ และวันครบเกษียณ",
  P05: "ผูกกับโปรไฟล์เดิมของบุคคลนี้ และปรับข้อมูล ประวัติเดิมยังอยู่ครบ",
  P06: "ผูกข้อมูลจากงานสรรหา: คำสั่งบรรจุ ตำแหน่งและสังกัด",
  P07: "บัญชีผู้ใช้ของเจ้าของประวัติพร้อมใช้ สร้างไว้ตั้งแต่ขั้นสร้างผู้ใช้งาน",
  P08: "เจ้าของประวัติเข้าระบบและยืนยันตัวตนแล้ว ตั้งแต่ขั้นยืนยันตัวตน",
  P10: "ผู้จัดทำทะเบียนประวัติตรวจและเปิดใช้งานโปรไฟล์",
  P11: "โปรไฟล์พร้อมใช้งาน",
  P12: "เจ้าของประวัติไปยื่นคำขอแก้ไขข้อมูล",
}
/** A line of the profile's history as it reads on screen, in this system's words. */
export function setupLine(e: Pick<RecordLog, "step" | "note">): { title: string; note: string | null } {
  if (e.step === "P03") return { title: e.note === "มี" ? "พบโปรไฟล์เดิมของเลขประจำตัวประชาชนนี้" : "ตรวจแล้ว ยังไม่มีโปรไฟล์ของเลขประจำตัวประชาชนนี้", note: null }
  if (e.step === "P09") return { title: e.note === "ไม่ถูกต้อง" ? "เจ้าของประวัติแจ้งว่าข้อมูลในโปรไฟล์ไม่ถูกต้อง" : "เจ้าของประวัติยืนยันว่าข้อมูลในโปรไฟล์ถูกต้อง", note: null }
  return { title: HISTORY[e.step] ?? PF.text(e.step), note: e.note }
}

/** Part 1 has just been certified (M1A box 11): the boxes that are already true are passed, and P09 waits. */
export function newSetup(at: string, linked: boolean): SetupState {
  const sys = (step: string, note: string | null = null): RecordLog => ({ step, by: "sys", at, note })
  return {
    step: "P09", linked,
    log: [sys("P01"), sys("P02"), sys("P03", linked ? "มี" : "ไม่มี"), sys(linked ? "P05" : "P04"), sys("P06"), { step: "P07", by: "hr", at, note: null }, { step: "P08", by: "cand", at, note: null }],
  }
}

/** Complete the waiting box. Returns "edit" when the owner is to go and ask for a change (P09 → P12). */
export function actSetup(s: SetupState, step: string, choice: number, at: string): "edit" | null {
  if (!s.step || s.step !== step) throw new Error("step_not_waiting")
  if (!SETUP_TASKS[s.step].choices[choice]) throw new Error("choice_required")
  if (s.step === "P09") {
    if (choice === 1) {
      s.log.push({ step: "P09", by: "cand", at, note: "ไม่ถูกต้อง" }, { step: "P12", by: "cand", at, note: null })
      return "edit"
    }
    s.log.push({ step: "P09", by: "cand", at, note: "ถูกต้อง" })
    s.step = "P10"
    return null
  }
  s.log.push({ step: "P10", by: "hr", at, note: null }, { step: "P11", by: "sys", at, note: null })
  s.step = null
  s.activeAt = at
  return null
}
