import { describe, expect, it } from "vitest"
import { fieldOf, tidy } from "./work.service"

// How a field of a screen's spec becomes an input on the form.
describe("fieldOf", () => {
  it("reads a choice in brackets", () => {
    const f = fieldOf("ประเภทสมรรถนะ (สมรรถนะหลักที่ ก.พ. กำหนด / สมรรถนะที่ สป.กค. กำหนด)")
    expect(f).toMatchObject({ label: "ประเภทสมรรถนะ", kind: "select", options: ["สมรรถนะหลักที่ ก.พ. กำหนด", "สมรรถนะที่ สป.กค. กำหนด"] })
  })

  it("reads a dropdown the spec lists after a colon", () => {
    const f = fieldOf("ประเภทการลา (Dropdown): ลาป่วย · ลากิจส่วนตัว · ลาพักผ่อน")
    expect(f).toMatchObject({ label: "ประเภทการลา", kind: "select", options: ["ลาป่วย", "ลากิจส่วนตัว", "ลาพักผ่อน"], value: "ลาป่วย" })
    expect(fieldOf("ประเภทการลา (Dropdown): ลาป่วย · ลากิจส่วนตัว", "ลากิจส่วนตัว").value).toBe("ลากิจส่วนตัว")
  })

  it("puts the rule after a colon under a short name", () => {
    expect(fieldOf("ลาคลอดบุตร: วันลาไม่เกิน 90 วัน (ไม่ต้องมีใบรับรองแพทย์)")).toMatchObject({
      label: "ลาคลอดบุตร",
      hint: "วันลาไม่เกิน 90 วัน (ไม่ต้องมีใบรับรองแพทย์)",
      kind: "text",
    })
    // a date in the rule does not make the field a date
    expect(fieldOf("การ์ดรอบการประเมิน: ผล วันแจ้ง วันรับทราบ คำมั่น").label).toBe("การ์ดรอบการประเมิน")
  })

  it("names a long field by its first part", () => {
    const f = fieldOf("เหตุผลและความจำเป็นเมื่อยื่นน้อยกว่า 30 วัน · ข้อ 7: ตำแหน่ง/การเลือกตั้ง และประกาศเลือกตั้ง · ลาออกเพราะป่วย: แนบใบตรวจโรค")
    expect(f).toMatchObject({ label: "เหตุผลและความจำเป็นเมื่อยื่นน้อยกว่า 30 วัน", kind: "long" })
    expect(f.hint).toContain("ลาออกเพราะป่วย")
  })

  it("shows what the system fills in, a card, a panel or a right, without an input", () => {
    expect(fieldOf("วันลาคงเหลือ (ระบบตรวจ)")).toMatchObject({ label: "วันลาคงเหลือ", kind: "auto", hint: "" })
    expect(fieldOf("จำนวนวันทำการ (ระบบนับ)")).toMatchObject({ label: "จำนวนวันทำการ", kind: "auto", hint: "" })
    expect(fieldOf("สิทธิ์ลาพักผ่อน: 10 วันทำการต่อปีงบประมาณ").kind).toBe("auto")
    expect(fieldOf("การ์ดเรื่อง: หน่วยงานปลายทาง ประเภท").kind).toBe("auto")
  })

  it("reads the name before a rule's number, and keeps the file's words as the key", () => {
    const f = fieldOf("กำหนดเวลา (R21): 120 วัน · ครั้งละไม่เกิน 60 วัน · 180 วัน")
    expect(f).toMatchObject({ key: "กำหนดเวลา (R21): 120 วัน · ครั้งละไม่เกิน 60 วัน · 180 วัน", label: "กำหนดเวลา", hint: "120 วัน · ครั้งละไม่เกิน 60 วัน · 180 วัน" })
    // four fields of one name stay apart
    expect(fieldOf("สาระสำคัญของคำสั่งใหม่ (R68): อ้างคำสั่งเดิม").label).toBe("สาระสำคัญของคำสั่งใหม่: อ้างคำสั่งเดิม")
  })

  it("names no box, rule or module of the drawing", () => {
    expect(fieldOf("ปฏิทินวันหยุดและตารางเวร (ระบบดึงจาก M4.2A และ M4.4)")).toMatchObject({ label: "ปฏิทินวันหยุดและตารางเวร", hint: "ระบบดึงจากระบบลงเวลา และตารางเวร", kind: "auto" })
    expect(fieldOf("นายทะเบียนตรวจครบ 5 รายการ (A18)")).toMatchObject({ label: "นายทะเบียนตรวจครบ 5 รายการ", hint: "" })
    expect(tidy("รับคำสั่งจาก Phase A (M8A)")).toBe("รับคำสั่ง")
    expect(tidy("จบ Module การโอนย้าย: อัปเดตประวัติการโอน/ย้ายครบทุก Module ที่เชื่อมโยง")).toBe("จบเรื่องการโอนย้าย: อัปเดตประวัติการโอน/ย้ายครบทุกระบบที่เชื่อมโยง")
    expect(tidy("กำหนดสังกัด & ล็อกรายชื่อ (10.2)")).toBe("กำหนดสังกัด & ล็อกรายชื่อ")
  })

  it("leaves the law's own numbers and the office's own names alone", () => {
    for (const t of ["เป็นผู้ประพฤติดี (ข้อ 12 (2))", "ตรวจข้อมูลการอบรมตามมาตรฐาน ก.พ. 7", "สั่งให้ออกตามมาตรา 110 (2)", "ผูกข้อมูลจาก DPIS6 และ SEIS", "แบบ ดว.8/1–8/14", "ค่าล่วงเวลา (OT)"]) expect(tidy(t)).toBe(t)
  })

  it("takes a paper or a picture as something attached, and what is said of one as words", () => {
    for (const t of ["สำเนาบัตรประจำตัวประชาชน", "ปริญญาบัตร / หนังสือรับรองคุณวุฒิ", "ภาพถ่ายขณะลงเวลา", "ภาพสแกนบัญชีลงเวลาทุกวัน", "หลักฐาน", "ใบเสร็จ / หลักฐานการจ่าย"]) expect(fieldOf(t).kind, t).toBe("file")
    // a complaint's evidence is told in words and quoted in its report; a letter's number is not the letter
    for (const t of ["พยานหลักฐานเท่าที่มี", "เลขรับหนังสือ", "ผลการสืบสวนและพยานหลักฐาน"]) expect(fieldOf(t).kind, t).toBe("text")
    expect(fieldOf("(Optional) ใบผลการรับรองคุณวุฒิ")).toMatchObject({ key: "(Optional) ใบผลการรับรองคุณวุฒิ", label: "ใบผลการรับรองคุณวุฒิ", hint: "ถ้ามี", kind: "file", optional: true })
    expect(fieldOf("หลักฐานการเปลี่ยนชื่อ-สกุล (ถ้ามี)")).toMatchObject({ kind: "file", optional: true })
    expect(fieldOf("สำเนาบัตรประจำตัวประชาชน").optional).toBeUndefined()
  })

  it("takes a file for an attachment or a doctor's certificate", () => {
    expect(fieldOf("แนบไฟล์").kind).toBe("file")
    expect(fieldOf("ใบรับรองแพทย์ (ลาป่วยตั้งแต่ 3 วัน)")).toMatchObject({ kind: "file", hint: "ลาป่วยตั้งแต่ 3 วัน" })
  })

  it("keeps the spec's whole text as the key the value is saved under", () => {
    const raw = "ลาคลอดบุตร: วันลาไม่เกิน 90 วัน (ไม่ต้องมีใบรับรองแพทย์)"
    expect(fieldOf(raw).key).toBe(raw)
  })
})
