import { retireDate } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { addWorkingDays } from "../../../shared/dates"
import { M1A, RecordError, act, logLine, newRecord, stagesOf } from "./record"

const D = "2026-12-10"
/** What box 02 asks for: how the owner signs in and is told. */
const USER = { nationalId: "1-1037-01234-56-7", email: "new@mof.example", phone: "081-555-0142", notify: "อีเมล" }
/** What box 09 asks for: the order. */
const ORDER = { orderNo: "สป.กค. ที่ 318/2569", orderDate: D }

describe("the e-record (M1A)", () => {
  it("reads all twelve boxes from the SA's drawing", () => {
    expect(M1A.source).toContain("MOF-HR-BPF-M1A")
    expect(M1A.text("02")).toContain("สร้างผู้ใช้งานให้เจ้าของประวัติ")
    expect(M1A.text("05")).toContain("9 รายการ")
    expect(M1A.laneOfBox("02")).toBe("ผู้จัดทำทะเบียนประวัติ")
    expect(M1A.laneOfBox("10")).toBe("ผู้ควบคุมทะเบียนประวัติ")
  })

  it("walks from the order to a complete record, and says what each box asks of the service", () => {
    const k = newRecord(D)
    expect(k.step).toBe("02")
    expect(act(k, "02", 0, "", D, [], USER)).toEqual(["account"])
    expect(act(k, "03", 0, "", D, [])).toEqual(["activate", "prefill"])
    expect(k.step).toBe("05")
    act(k, "05", 0, "", D, [])
    act(k, "06", 0, "", D, [])
    act(k, "08", 0, "", D, [])
    act(k, "09", 0, "", D, [], ORDER)
    expect(act(k, "10", 0, "", D, [])).toEqual(["complete"])
    expect(k.step).toBeNull()
    // every box of the drawing is on the log once, the systems' own included
    expect(k.log.map((e) => e.step)).toEqual(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"])
    expect(stagesOf(k).every((s) => s.state === "done")).toBe(true)
    // the history has a plain headline for every box, never the box's own text
    for (const e of k.log) expect(logLine(e).title).not.toBe(M1A.text(e.step))
    expect(logLine(k.log.find((e) => e.step === "07")!)).toEqual({ title: "ผลการตรวจ: ข้อมูลถูกต้อง ครบถ้วน", note: null })
  })

  it("does not let the owner send the nine items while one is empty", () => {
    const k = newRecord(D)
    act(k, "02", 0, "", D, [], USER)
    act(k, "03", 0, "", D, [])
    expect(() => act(k, "05", 0, "", D, ["รูปถ่าย", "ครอบครัว"])).toThrow(RecordError)
    expect(k.step).toBe("05")
  })

  it("sends the data back to the owner with the registrar's note, and asks for the note", () => {
    const k = newRecord(D)
    act(k, "02", 0, "", D, [], USER)
    act(k, "03", 0, "", D, [])
    act(k, "05", 0, "", D, [])
    expect(() => act(k, "06", 1, " ", D, [])).toThrow(/ระบุสิ่งที่ต้องแก้ไข/)
    act(k, "06", 1, "ที่อยู่ปัจจุบันไม่ตรงกับหลักฐาน", D, [])
    expect(k.step).toBe("05")
    expect(k.returned).toBe("ที่อยู่ปัจจุบันไม่ตรงกับหลักฐาน")
    act(k, "05", 0, "", D, [])
    expect(k.returned).toBeNull()
  })

  it("refuses a box that is not the one waiting", () => {
    const k = newRecord(D)
    expect(() => act(k, "05", 0, "", D, [])).toThrow(/ไม่ได้รออยู่/)
  })
})

describe("dates", () => {
  it("retires a civil servant at the end of the fiscal year in which they complete 60 years", () => {
    // born 15 March 2510 (1967): 60 on 14 March 2570, leaves 30 September 2570 (2027)
    expect(retireDate("1967-03-15")).toBe("2027-09-30")
    // born 1 October: the 60th year is complete on 30 September, the last day of that fiscal year
    expect(retireDate("1967-10-01")).toBe("2027-09-30")
    // born 2 October: complete on 1 October, the first day of the next fiscal year
    expect(retireDate("1967-10-02")).toBe("2028-09-30")
    expect(retireDate("1967-12-31")).toBe("2028-09-30")
  })
  it("counts working days over a weekend", () => {
    // Thursday 10 Dec 2026 + 5 working days = Thursday 17 Dec
    expect(addWorkingDays("2026-12-10", 5)).toBe("2026-12-17")
    expect(addWorkingDays("2026-12-11", 1)).toBe("2026-12-14")
  })

  it("makes the account only with the owner's national id and a way to tell them", () => {
    const k = newRecord(D)
    expect(() => act(k, "02", 0, "", D, [])).toThrow(/เลขประจำตัวประชาชน/)
    expect(() => act(k, "02", 0, "", D, [], { ...USER, nationalId: "12345" })).toThrow(/13 หลัก/)
    expect(() => act(k, "02", 0, "", D, [], { ...USER, email: "not-an-address" })).toThrow(/อีเมล/)
    expect(() => act(k, "02", 0, "", D, [], { ...USER, notify: "โทรเลข" })).toThrow(RecordError)
    expect(k.step).toBe("02")
    expect(act(k, "02", 0, "", D, [], USER)).toEqual(["account"])
    // kept on the log as typed, the dashes of the id taken out; the telephone is optional
    expect(k.log.at(-1)?.data).toEqual({ nationalId: "1103701234567", email: "new@mof.example", phone: "081-555-0142", notify: "อีเมล" })
    const other = newRecord(D)
    act(other, "02", 0, "", D, [], { ...USER, phone: "" })
    expect(other.log.at(-1)?.data).not.toHaveProperty("phone")
  })

  it("records the order before the controller signs (box 09, P0203)", () => {
    const k = newRecord(D)
    act(k, "02", 0, "", D, [], USER)
    act(k, "03", 0, "", D, [])
    act(k, "05", 0, "", D, [])
    act(k, "06", 0, "", D, [])
    act(k, "08", 0, "", D, [])
    expect(() => act(k, "09", 0, "", D, [])).toThrow(/คำสั่งบรรจุเลขที่/)
    act(k, "09", 0, "", D, [], ORDER)
    expect(k.log.at(-1)?.data).toEqual(ORDER)
    expect(k.step).toBe("10")
  })
})
