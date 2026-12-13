import { MOVEMENT_ITEMS, type PersonalDto, RECORD_CATEGORIES } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { EDIT_ITEMS, M1B, STEP_ROLE, UPKEEP_TASKS, UpkeepError, act, applyEdit, fiscalBeOf, headingOf, logLine, movementCategory, newEdit, newMovement, newRetire, retireDayOf, sendByOf, stagesOf } from "./upkeep"

const D = "2026-12-11"
const HOME = { line: "48 หมู่ 10", subdistrict: "หมากแข้ง", district: "เมืองอุดรธานี", province: "อุดรธานี", postcode: "41000" }
const ME: PersonalDto = {
  prefix: "นางสาว", firstName: "ศศิธร", middleName: "", lastName: "ใจงาม", nationalId: "1103701234567", bornAt: "1990-03-14", homeAddress: HOME,
  currentAddress: { line: "88/12 ถนนพระรามที่ 6", subdistrict: "พญาไท", district: "พญาไท", province: "กรุงเทพมหานคร", postcode: "10400" },
  photo: null, father: { prefix: "นาย", firstName: "สมศักดิ์", middleName: "", lastName: "ใจงาม" }, mother: { prefix: "นาง", firstName: "สมใจ", middleName: "", lastName: "ใจงาม" },
  spouse: { prefix: "", firstName: "", middleName: "", lastName: "" }, children: [], disability: "ไม่มี", education: [], licences: [],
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
    // 01 and 09 are starts only; 03 is a start that waits again when a request is sent back
    const starts = ["01", "09"]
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
    expect(refused(() => act(k, "02", 0, { effectiveAt: "2026-12-15", detail: "" }, D))).toBe("field_required")
    expect(act(k, "02", 0, { effectiveAt: "2026-12-15", detail: "ย้ายไปกลุ่มงานบัญชี", evidence: "คำสั่ง-812-2569.pdf" }, D)).toEqual(["movement"])
    expect(k.status).toBe("done")
    expect(k.step).toBeNull()
    expect(k.data.log.map((e) => e.step)).toEqual(["01", "02", "07", "08"])
    expect(stagesOf(k).every((s) => s.state === "done")).toBe(true)
    expect(refused(() => act(k, "02", 0, {}, D))).toBe("step_not_waiting")
  })

  it("puts each movement under the heading the SEIS handbook gives, and a correction under the heading the registrar names", () => {
    expect([1, 3, 4, 5, 19].map(movementCategory)).toEqual([10, 10, 10, 10, 10])
    expect([9, 12].map(movementCategory)).toEqual([11, 11])
    expect([14, 15, 16, 17].map(movementCategory)).toEqual([12, 12, 13, 22])
    const k = newMovement("MV009", "p01", { ...ORDER, item: "20" }, D)
    act(k, "02", 0, { effectiveAt: D, detail: "ยกเลิกคำสั่งเลื่อนเงินเดือนเฉพาะราย", evidence: "คำสั่ง.pdf", category: "12 เงินเดือน/ค่าตอบแทนพิเศษ" }, D)
    expect(headingOf(k.data.movement!)).toBe(12)
    expect(k.data.log.find((e) => e.step === "07")!.note).toContain("หมวด 12")
    expect(refused(() => act(newMovement("MV010", "p01", { ...ORDER, item: "20" }, D), "02", 0, { effectiveAt: D, detail: "x", evidence: "x.pdf", category: "5 ครอบครัว" }, D))).toBe("option_invalid")
    // any other movement keeps its own heading, whatever is sent
    const move = newMovement("MV011", "p01", ORDER, D)
    act(move, "02", 0, { effectiveAt: D, detail: "ย้าย", evidence: "x.pdf", category: "12 เงินเดือน/ค่าตอบแทนพิเศษ" }, D)
    expect(headingOf(move.data.movement!)).toBe(10)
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
    expect(act(k, "05", 0, {}, D)).toEqual(["apply"])
    expect(k.data.log.map((e) => e.step)).toEqual(["03", "04", "05", "07", "08"])
    const after = applyEdit(ME, k.data.edit!)
    expect(after.currentAddress.line).toBe("9/41 ซอยอารีย์ 4")
    expect(after.homeAddress).toEqual(HOME)
    expect(ME.currentAddress.line).toBe("88/12 ถนนพระรามที่ 6")
  })

  it("sends a request back for a missing paper; put right, it passes box 04 again and is confirmed (the SA, 11 Dec 2569)", () => {
    const k = newEdit("ED010", "p01", "currentAddress", NEW_ADDRESS, ME, D)
    expect(refused(() => act(k, "05", 1, {}, D))).toBe("note_required")
    expect(refused(() => act(k, "05", 2, {}, D))).toBe("choice_required")
    expect(act(k, "05", 1, { note: "สำเนาทะเบียนบ้านไม่ชัด ขอแนบใหม่" }, D)).toEqual([])
    expect(k.step).toBe("03")
    expect(STEP_ROLE[k.step!]).toBe("cand")
    expect(k.data.edit!.returned).toBe("สำเนาทะเบียนบ้านไม่ชัด ขอแนบใหม่")
    expect(logLine(k.data.log.at(-1)!)).toEqual({ title: "ผู้จัดทำทะเบียนประวัติส่งคำขอกลับให้เจ้าของประวัติแก้ไข", note: "สำเนาทะเบียนบ้านไม่ชัด ขอแนบใหม่" })
    expect(stagesOf(k).map((s) => s.state)).toEqual(["now", "todo", "todo"])
    // the owner cannot send it again without a paper, nor without their data to check against
    expect(refused(() => act(k, "03", 0, { ...NEW_ADDRESS, evidence: "" }, D, ME))).toBe("field_required")
    expect(refused(() => act(k, "03", 0, NEW_ADDRESS, D))).toBe("no_personal")
    expect(act(k, "03", 0, { ...NEW_ADDRESS, line: "9/41 ซอยอารีย์ 4 ถนนพหลโยธิน", evidence: "สำเนาทะเบียนบ้าน-ฉบับชัด.pdf" }, D, ME)).toEqual([])
    expect(k.step).toBe("05")
    expect(k.data.edit!.returned).toBeNull()
    expect(k.data.edit!.evidence).toBe("สำเนาทะเบียนบ้าน-ฉบับชัด.pdf")
    expect(act(k, "05", 0, {}, D)).toEqual(["apply"])
    expect(k.data.log.map((e) => e.step)).toEqual(["03", "04", "05", "03", "04", "05", "07", "08"])
    expect(applyEdit(ME, k.data.edit!).currentAddress.line).toBe("9/41 ซอยอารีย์ 4 ถนนพหลโยธิน")
    // a request about the date of birth has no way back at box 06: the drawing and the SA name box 05 only
    const dob = newEdit("ED011", "p01", "bornAt", { value: "1990-03-04", reason: "ทะเบียนราษฎรแก้ไขแล้ว", evidence: "สูติบัตร.pdf" }, ME, D)
    expect(refused(() => act(dob, "06", 1, { approvalNo: "x", approvalDate: D }, D))).toBe("choice_required")
  })

  it("ends a retirement round at once when the committee does not agree with the list (the SA, 11 Dec 2569)", () => {
    const rows = [{ id: "p01", name: "นาง ก", nationalId: "1103701234567", bornAt: "1968-01-23", retireAt: "2028-09-30", note: "" }]
    const k = newRetire("RT2571", 2571, rows, D)
    act(k, "10", 0, {}, D)
    expect(refused(() => act(k, "11", 1, { meeting: "5/2570", resolvedAt: D }, D))).toBe("note_required")
    expect(act(k, "11", 1, { meeting: "5/2570", resolvedAt: D, note: "วันเกิดของลำดับที่ 1 ไม่ตรงกับหลักฐาน" }, D)).toEqual([])
    expect(k.status).toBe("rejected")
    expect(k.step).toBeNull()
    expect(k.data.retire!.refused).toContain("ไม่ตรงกับหลักฐาน")
    expect(k.data.log.map((e) => e.step)).toEqual(["09", "10", "11"])
    expect(logLine(k.data.log.at(-1)!).title).toBe("อ.ก.พ. กรม ไม่เห็นชอบบัญชี รอบนี้สิ้นสุด")
    expect(stagesOf(k).map((s) => s.state)).toEqual(["done", "now", "todo"])
    expect(refused(() => act(k, "12", 0, { sentNo: "x", sentAt: D }, D))).toBe("step_not_waiting")
  })

  it("refuses a request without a paper, without a reason, or that changes nothing", () => {
    expect(refused(() => newEdit("ED002", "p01", "currentAddress", { ...NEW_ADDRESS, evidence: "" }, ME, D))).toBe("field_required")
    expect(refused(() => newEdit("ED002", "p01", "currentAddress", { ...NEW_ADDRESS, reason: "" }, ME, D))).toBe("field_required")
    expect(refused(() => newEdit("ED002", "p01", "currentAddress", { ...NEW_ADDRESS, postcode: "104" }, ME, D))).toBe("postcode_invalid")
    expect(refused(() => newEdit("ED002", "p01", "father", { ...ME.father, reason: "แก้ไขคำสะกด", evidence: "สูติบัตร.pdf" }, ME, D))).toBe("nothing_changed")
    expect(refused(() => newEdit("ED002", "p01", "salary", { value: "1", reason: "แก้ไขคำสะกด", evidence: "x.pdf" }, ME, D))).toBe("option_invalid")
  })

  it("asks a family member's name in four parts, as the owner's own is (the SA, 11 Dec 2569)", () => {
    const paper = { reason: "แก้ไขตามทะเบียนบ้าน", evidence: "ทะเบียนบ้าน.pdf" }
    for (const key of ["father", "mother", "spouse"]) {
      expect(EDIT_ITEMS.find((i) => i.key === key)!.fields.map((f) => f.key)).toEqual(["prefix", "firstName", "middleName", "lastName"])
    }
    // the father's name gains a middle name: the record keeps the four parts, the request shows the name whole
    const k = newEdit("ED010", "p01", "father", { prefix: "นาย", firstName: "สมศักดิ์", middleName: "ทอง", lastName: "ใจงาม", ...paper }, ME, D)
    expect([k.data.edit!.before, k.data.edit!.after]).toEqual(["นายสมศักดิ์ ใจงาม", "นายสมศักดิ์ ทอง ใจงาม"])
    expect(applyEdit(ME, k.data.edit!).father).toEqual({ prefix: "นาย", firstName: "สมศักดิ์", middleName: "ทอง", lastName: "ใจงาม" })
    expect(refused(() => newEdit("ED011", "p01", "mother", { prefix: "นาง", firstName: "สมใจ", lastName: "", ...paper }, ME, D))).toBe("field_required")
    // the spouse is "ถ้ามี": none is four empty parts, a name begun must be whole
    expect(refused(() => newEdit("ED012", "p01", "spouse", { prefix: "นาย", firstName: "ธีระ", lastName: "", ...paper }, ME, D))).toBe("field_required")
    const wed = newEdit("ED013", "p01", "spouse", { prefix: "นาย", firstName: "ธีระ", middleName: "", lastName: "มั่นคง", ...paper }, ME, D)
    const married = applyEdit(ME, wed.data.edit!)
    expect(married.spouse).toEqual({ prefix: "นาย", firstName: "ธีระ", middleName: "", lastName: "มั่นคง" })
    const apart = newEdit("ED014", "p01", "spouse", { prefix: "", firstName: "", middleName: "", lastName: "", ...paper }, married, D)
    expect([apart.data.edit!.before, apart.data.edit!.after]).toEqual(["นายธีระ มั่นคง", "-"])
    // children: one field carries the list, each child in four parts
    const kids = newEdit("ED015", "p01", "children", { value: "เด็กชาย|ภูมิ||มั่นคง\nเด็กหญิง|ใบข้าว|ศรี|มั่นคง", ...paper }, married, D)
    expect(kids.data.edit!.after).toBe("เด็กชายภูมิ มั่นคง, เด็กหญิงใบข้าว ศรี มั่นคง")
    const family = applyEdit(married, kids.data.edit!)
    expect(family.children).toEqual([{ prefix: "เด็กชาย", firstName: "ภูมิ", middleName: "", lastName: "มั่นคง" }, { prefix: "เด็กหญิง", firstName: "ใบข้าว", middleName: "ศรี", lastName: "มั่นคง" }])
    expect(refused(() => newEdit("ED016", "p01", "children", { value: "เด็กชาย|ภูมิ||", ...paper }, married, D))).toBe("field_required")
    expect(refused(() => newEdit("ED017", "p01", "children", { value: "เด็กชาย|ภูมิ||มั่นคง\nเด็กหญิง|ใบข้าว|ศรี|มั่นคง", ...paper }, family, D))).toBe("nothing_changed")
  })

  it("adds a degree as a new row, leaving the rows that were there", () => {
    const k = newEdit("ED003", "p01", "education", { level: "ปริญญาโท", school: "มหาวิทยาลัย ข (สมมติ)", degree: "บริหารธุรกิจมหาบัณฑิต", major: "การเงิน", from: "2024-06", to: "2026-05", reason: "สำเร็จการศึกษาเพิ่ม", evidence: "ปริญญาบัตร.pdf" }, ME, D)
    expect(k.data.edit!.before).toBe("มีอยู่ 0 รายการ")
    act(k, "05", 0, {}, D)
    expect(applyEdit(ME, k.data.edit!).education).toHaveLength(1)
    expect(refused(() => newEdit("ED004", "p01", "education", { level: "ปริญญาโท", school: "ก", degree: "ข", from: "2026-05", to: "2024-06", reason: "สำเร็จการศึกษาเพิ่ม", evidence: "x.pdf" }, ME, D))).toBe("date_invalid")
  })

  it("sends a change of the date of birth to the OCSC (04 ใช่ → 06): the agency cannot make it itself", () => {
    const k = newEdit("ED005", "p01", "bornAt", { value: "1990-03-04", reason: "ทะเบียนราษฎรแก้ไขแล้ว", evidence: "สูติบัตร.pdf" }, ME, D)
    expect(k.step).toBe("06")
    expect(STEP_ROLE[k.step!]).toBe("ocsc")
    expect(k.data.log.at(-1)).toMatchObject({ step: "04", note: "ใช่" })
    expect(refused(() => act(k, "05", 0, {}, D))).toBe("step_not_waiting")
    expect(refused(() => act(k, "06", 0, { approvalNo: "นร 1006/1234" }, D))).toBe("field_required")
    expect(refused(() => act(k, "06", 0, { approvalNo: "นร 1006/1234", approvalDate: "2027-01-01" }, D))).toBe("date_invalid")
    expect(act(k, "06", 0, { approvalNo: "นร 1006/1234", approvalDate: D }, D)).toEqual(["apply"])
    expect(k.data.log.map((e) => e.step)).toEqual(["03", "04", "06", "07", "08"])
    expect(applyEdit(ME, k.data.edit!).bornAt).toBe("1990-03-04")
    expect(refused(() => newEdit("ED006", "p01", "bornAt", { value: "2027-03-04", reason: "ทะเบียนราษฎรแก้ไขแล้ว", evidence: "สูติบัตร.pdf" }, ME, D))).toBe("date_invalid")
  })

  it("runs the yearly retirement round: 09 → 10 → 11 → 12 → 13 · 14", () => {
    const rows = [{ id: "p01", name: "นาง ก", nationalId: "1103701234567", bornAt: "1968-01-23", retireAt: "2028-09-30", note: "" }, { id: "p02", name: "นาย ข", nationalId: "1103701234568", bornAt: "1968-04-09", retireAt: "2028-09-30", note: "" }]
    const k = newRetire("RT2571", 2571, rows, D)
    expect(k.step).toBe("10")
    expect(act(k, "10", 0, { "note.p02": "ให้รับราชการต่อไป 4 ปี" }, D)).toEqual([])
    expect(k.data.retire!.rows.map((r) => r.note)).toEqual(["", "ให้รับราชการต่อไป 4 ปี"])
    expect(k.step).toBe("11")
    expect(STEP_ROLE[k.step!]).toBe("head")
    expect(refused(() => act(k, "11", 0, { meeting: "5/2570", resolvedAt: "2027-01-01" }, D))).toBe("date_invalid")
    act(k, "11", 0, { meeting: "5/2570", resolvedAt: D }, D)
    expect(k.step).toBe("12")
    expect(refused(() => act(k, "12", 0, { sentNo: "กค 0201.3/1245", sentAt: "2026-12-01" }, D))).toBe("date_invalid")
    act(k, "12", 0, { sentNo: "กค 0201.3/1245", sentAt: D }, D)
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
