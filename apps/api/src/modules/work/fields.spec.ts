import { describe, expect, it } from "vitest"
import { fieldOf } from "./work.service"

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
    expect(fieldOf("สิทธิ์ลาพักผ่อน: 10 วันทำการต่อปีงบประมาณ").kind).toBe("auto")
    expect(fieldOf("การ์ดเรื่อง: หน่วยงานปลายทาง ประเภท").kind).toBe("auto")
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
