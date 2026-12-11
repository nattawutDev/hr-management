import { MOVEMENT_ITEMS, type PersonalDto, RECORD_CATEGORIES } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { EDIT_ITEMS, M1B, STEP_ROLE, UPKEEP_TASKS, UpkeepError, act, applyEdit, fiscalBeOf, logLine, movementCategory, newEdit, newMovement, newRetire, retireDayOf, sendByOf, stagesOf } from "./upkeep"

const D = "2026-12-11"
const HOME = { line: "48 หมู่ 10", subdistrict: "หมากแข้ง", district: "เมืองอุดรธานี", province: "อุดรธานี", postcode: "41000" }
const ME: PersonalDto = {
  prefix: "นางสาว", firstName: "ศศิธร", middleName: "", lastName: "ใจงาม", nationalId: "1103701234567", bornAt: "1990-03-14", homeAddress: HOME,
  currentAddress: { line: "88/12 ถนนพระรามที่ 6", subdistrict: "พญาไท", district: "พญาไท", province: "กรุงเทพมหานคร", postcode: "10400" },
  photo: null, father: "นายสมศักดิ์ ใจงาม", mother: "นางสมใจ ใจงาม", spouse: "", children: [], disability: "ไม่มี", education: [], licences: [],
}
const ORDER = { item: "3", orderNo: "812/2569", orderDate: "2026-12-08", receivedAt: "2026-12-09" }
const NEW_ADDRESS = { line: "9/41 ซอยอารีย์ 4", subdistrict: "สามเสนใน", district: "พญาไท", province: "กรุงเทพมหานคร", postcode: "10400", reason: "ย้ายที่อยู่", evidence: "สำเนาทะเบียนบ้าน.pdf" }
const refused = (work: () => unknown): string => {
  try {
    work()
  } catch (e) {
    if (e instanceof UpkeepError) return e.code
    throw e
  }
  return "accepted"
}

describe("keeping an e-record up to date (M1B)", () => {
  it("reads all fourteen boxes from the SA's drawing", () => {
    expect(M1B.source).toContain("MOF-HR-BPF-M1B")
    expect(M1B.boxes).toEqual(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14"])
    expect(M1B.text("02")).toContain("20 รายการ")
    expect(M1B.text("07")).toContain("29 หมวด")
    expect(M1B.laneOfBox("03")).toBe("เจ้าของประวัติ")
    expect(M1B.laneOfBox("11")).toBe("ผู้ควบคุมทะเบียนประวัติ")
  })

  it("has a task for every box that waits for a person, and a plain line of history for every box", () => {
    const starts = ["01", "03", "09"]
    const systems = ["04", "07", "08", "13", "14"]
    const waits = M1B.boxes.filter((b) => !starts.includes(b) && !systems.includes(b))
    expect(waits).toEqual(Object.keys(UPKEEP_TASKS).sort())
    expect(Object.keys(STEP_ROLE).sort()).toEqual(waits)
    for (const b of waits) expect(UPKEEP_TASKS[b as keyof typeof UPKEEP_TASKS].title.length).toBeGreaterThan(10)
    for (const b of M1B.boxes) {
      const line = logLine({ step: b, note: b === "04" ? "ใช่" : null })
      expect(line.title).not.toBe(M1B.text(b))
      expect(line.title.endsWith("?")).toBe(false)
    }
  })

  it("keeps the handbook's twenty movements and twenty-nine headings, and puts each movement under a heading", () => {
    expect(MOVEMENT_ITEMS).toHaveLength(20)
    expect(RECORD_CATEGORIES).toHaveLength(29)
    for (let item = 1; item <= 20; item++) expect(RECORD_CATEGORIES[movementCategory(item) - 1]).toBeTruthy()
    for (const i of EDIT_ITEMS) expect(RECORD_CATEGORIES[i.category - 1]).toBeTruthy()
  })

  it("records a movement: 01 → 02 → 07 · 08, with the limit counted from the day the order was learned of", () => {
    const k = newMovement("MV001", "p01", ORDER, D)
    expect(k.step).toBe("02")
    expect(k.data.since).toBe("2026-12-09")
    expect(refused(() => act(k, "02", { effectiveAt: "2026-12-15", detail: "" }, D))).toBe("field_required")
    expect(act(k, "02", { effectiveAt: "2026-12-15", detail: "ย้ายไปกลุ่มงานบัญชี", evidence: "คำสั่ง-812-2569.pdf" }, D)).toEqual(["movement"])
    expect(k.status).toBe("done")
    expect(k.step).toBeNull()
    expect(k.data.log.map((e) => e.step)).toEqual(["01", "02", "07", "08"])
    expect(stagesOf(k).every((s) => s.state === "done")).toBe(true)
    expect(refused(() => act(k, "02", {}, D))).toBe("step_not_waiting")
  })

  it("refuses a movement that is not one of the twenty, or whose dates cannot be", () => {
    expect(refused(() => newMovement("MV002", "p01", { ...ORDER, item: "21" }, D))).toBe("option_invalid")
    expect(refused(() => newMovement("MV002", "p01", { ...ORDER, orderDate: "2026-12-20" }, D))).toBe("date_invalid")
    expect(refused(() => newMovement("MV002", "p01", { ...ORDER, receivedAt: "2026-12-01" }, D))).toBe("date_invalid")
    expect(refused(() => newMovement("MV002", "p01", { ...ORDER, orderNo: "" }, D))).toBe("field_required")
  })

  it("takes a request to change an address to the registrar (04 ไม่ใช่ → 05), and the change into the nine items", () => {
    const k = newEdit("ED001", "p01", "currentAddress", NEW_ADDRESS, ME, D)
    expect(k.step).toBe("05")
    expect(k.data.log.map((e) => [e.step, e.note])).toEqual([["03", "ขอแก้ไข: ที่อยู่ปัจจุบัน"], ["04", "ไม่ใช่"]])
    expect(k.data.edit!.before).toContain("88/12")
    expect(k.data.edit!.after).toContain("9/41")
    expect(act(k, "05", {}, D)).toEqual(["apply"])
    expect(k.data.log.map((e) => e.step)).toEqual(["03", "04", "05", "07", "08"])
    const after = applyEdit(ME, k.data.edit!)
    expect(after.currentAddress.line).toBe("9/41 ซอยอารีย์ 4")
    expect(after.homeAddress).toEqual(HOME)
    expect(ME.currentAddress.line).toBe("88/12 ถนนพระรามที่ 6")
  })

  it("refuses a request without a paper, without a reason, or that changes nothing", () => {
    expect(refused(() => newEdit("ED002", "p01", "currentAddress", { ...NEW_ADDRESS, evidence: "" }, ME, D))).toBe("field_required")
    expect(refused(() => newEdit("ED002", "p01", "currentAddress", { ...NEW_ADDRESS, reason: "" }, ME, D))).toBe("field_required")
    expect(refused(() => newEdit("ED002", "p01", "currentAddress", { ...NEW_ADDRESS, postcode: "104" }, ME, D))).toBe("postcode_invalid")
    expect(refused(() => newEdit("ED002", "p01", "father", { value: ME.father, reason: "แก้ไขคำสะกด", evidence: "สูติบัตร.pdf" }, ME, D))).toBe("nothing_changed")
    expect(refused(() => newEdit("ED002", "p01", "salary", { value: "1", reason: "แก้ไขคำสะกด", evidence: "x.pdf" }, ME, D))).toBe("option_invalid")
  })

  it("adds a degree as a new row, leaving the rows that were there", () => {
    const k = newEdit("ED003", "p01", "education", { level: "ปริญญาโท", school: "มหาวิทยาลัย ข (สมมติ)", degree: "บริหารธุรกิจมหาบัณฑิต", major: "การเงิน", from: "2024-06", to: "2026-05", reason: "สำเร็จการศึกษาเพิ่ม", evidence: "ปริญญาบัตร.pdf" }, ME, D)
    expect(k.data.edit!.before).toBe("มีอยู่ 0 รายการ")
    act(k, "05", {}, D)
    expect(applyEdit(ME, k.data.edit!).education).toHaveLength(1)
    expect(refused(() => newEdit("ED004", "p01", "education", { level: "ปริญญาโท", school: "ก", degree: "ข", from: "2026-05", to: "2024-06", reason: "สำเร็จการศึกษาเพิ่ม", evidence: "x.pdf" }, ME, D))).toBe("date_invalid")
  })

  it("sends a change of the date of birth to the OCSC (04 ใช่ → 06): the agency cannot make it itself", () => {
    const k = newEdit("ED005", "p01", "bornAt", { value: "1990-03-04", reason: "ทะเบียนราษฎรแก้ไขแล้ว", evidence: "สูติบัตร.pdf" }, ME, D)
    expect(k.step).toBe("06")
    expect(STEP_ROLE[k.step!]).toBe("ocsc")
    expect(k.data.log.at(-1)).toMatchObject({ step: "04", note: "ใช่" })
    expect(refused(() => act(k, "05", {}, D))).toBe("step_not_waiting")
    expect(refused(() => act(k, "06", { approvalNo: "นร 1006/1234" }, D))).toBe("field_required")
    expect(refused(() => act(k, "06", { approvalNo: "นร 1006/1234", approvalDate: "2027-01-01" }, D))).toBe("date_invalid")
    expect(act(k, "06", { approvalNo: "นร 1006/1234", approvalDate: D }, D)).toEqual(["apply"])
    expect(k.data.log.map((e) => e.step)).toEqual(["03", "04", "06", "07", "08"])
    expect(applyEdit(ME, k.data.edit!).bornAt).toBe("1990-03-04")
    expect(refused(() => newEdit("ED006", "p01", "bornAt", { value: "2027-03-04", reason: "ทะเบียนราษฎรแก้ไขแล้ว", evidence: "สูติบัตร.pdf" }, ME, D))).toBe("date_invalid")
  })

  it("runs the yearly retirement round: 09 → 10 → 11 → 12 → 13 · 14", () => {
    const rows = [{ id: "p01", name: "นาง ก", nationalId: "1103701234567", bornAt: "1968-01-23", retireAt: "2028-09-30", note: "" }, { id: "p02", name: "นาย ข", nationalId: "1103701234568", bornAt: "1968-04-09", retireAt: "2028-09-30", note: "" }]
    const k = newRetire("RT2571", 2571, rows, D)
    expect(k.step).toBe("10")
    expect(act(k, "10", { "note.p02": "ให้รับราชการต่อไป 4 ปี" }, D)).toEqual([])
    expect(k.data.retire!.rows.map((r) => r.note)).toEqual(["", "ให้รับราชการต่อไป 4 ปี"])
    expect(k.step).toBe("11")
    expect(STEP_ROLE[k.step!]).toBe("head")
    expect(refused(() => act(k, "11", { meeting: "5/2570", resolvedAt: "2027-01-01" }, D))).toBe("date_invalid")
    act(k, "11", { meeting: "5/2570", resolvedAt: D }, D)
    expect(k.step).toBe("12")
    expect(refused(() => act(k, "12", { sentNo: "กค 0201.3/1245", sentAt: "2026-12-01" }, D))).toBe("date_invalid")
    act(k, "12", { sentNo: "กค 0201.3/1245", sentAt: D }, D)
    expect(k.status).toBe("done")
    expect(k.data.log.map((e) => e.step)).toEqual(["09", "10", "11", "12", "13", "14"])
    expect(refused(() => newRetire("RT2569", 2569, rows, D))).toBe("fiscal_invalid")
  })

  it("knows the fiscal year: it begins on 1 October, ends on 30 September, and its list goes out by the July before", () => {
    expect(fiscalBeOf("2026-09-30")).toBe(2569)
    expect(fiscalBeOf("2026-10-01")).toBe(2570)
    expect(fiscalBeOf(D)).toBe(2570)
    expect(retireDayOf(2571)).toBe("2028-09-30")
    expect(sendByOf(2571)).toBe("2027-07-31")
  })
})
