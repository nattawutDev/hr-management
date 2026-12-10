import { retireDate } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { addWorkingDays } from "../../../shared/dates"
import { M1A, RecordError, act, newRecord, stagesOf } from "./record"

const D = "2026-12-10"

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
    expect(act(k, "02", 0, "", D, [])).toEqual(["account"])
    expect(act(k, "03", 0, "", D, [])).toEqual(["activate", "prefill"])
    expect(k.step).toBe("05")
    act(k, "05", 0, "", D, [])
    act(k, "06", 0, "", D, [])
    act(k, "08", 0, "", D, [])
    act(k, "09", 0, "", D, [])
    expect(act(k, "10", 0, "", D, [])).toEqual(["complete"])
    expect(k.step).toBeNull()
    // every box of the drawing is on the log once, the systems' own included
    expect(k.log.map((e) => e.step)).toEqual(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"])
    expect(stagesOf(k).every((s) => s.state === "done")).toBe(true)
  })

  it("does not let the owner send the nine items while one is empty", () => {
    const k = newRecord(D)
    act(k, "02", 0, "", D, [])
    act(k, "03", 0, "", D, [])
    expect(() => act(k, "05", 0, "", D, ["รูปถ่าย", "ครอบครัว"])).toThrow(RecordError)
    expect(k.step).toBe("05")
  })

  it("sends the data back to the owner with the registrar's note, and asks for the note", () => {
    const k = newRecord(D)
    act(k, "02", 0, "", D, [])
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
})
