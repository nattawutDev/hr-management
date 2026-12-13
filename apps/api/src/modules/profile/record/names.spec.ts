import { type PersonalDto, EMPTY_NAME, familyProblem, nameParts, nameText, namesOf, namesText, personalDone, readPersonal } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"

const HOME = { line: "48 หมู่ 10", subdistrict: "หมากแข้ง", district: "เมืองอุดรธานี", province: "อุดรธานี", postcode: "41000" }
const name = (prefix: string, firstName: string, lastName: string, middleName = ""): PersonalDto["father"] => ({ prefix, firstName, middleName, lastName })
const ME: PersonalDto = {
  prefix: "นางสาว", firstName: "ศศิธร", middleName: "", lastName: "ใจงาม", nationalId: "1103701234567", bornAt: "1990-03-14", homeAddress: HOME, currentAddress: HOME,
  photo: { url: "/avatars/pool/prof-f-1.jpg", dpi: 300 }, father: name("นาย", "สมศักดิ์", "ใจงาม"), mother: name("นาง", "สมใจ", "ใจงาม"), spouse: { ...EMPTY_NAME }, children: [],
  disability: "ไม่มี", education: [{ level: "ปริญญาตรี", from: "2008-06", to: "2012-03", degree: "รัฐศาสตรบัณฑิต", major: "", school: "มหาวิทยาลัย ก (สมมติ)" }], licences: [],
}

describe("the family's names in four parts (the SA team's feedback of 11 Dec 2569)", () => {
  it("writes a name as the record prints it, and nothing for a name not given", () => {
    expect(nameText(name("นาย", "สมศักดิ์", "ใจงาม"))).toBe("นายสมศักดิ์ ใจงาม")
    expect(nameText(name("พันเอก", "วีระ", "ใจงาม", "ณ"))).toBe("พันเอกวีระ ณ ใจงาม")
    expect(nameText(EMPTY_NAME)).toBe("")
    expect(nameText(null)).toBe("")
  })

  it("reads a name kept as one string, as records saved before 13 Dec 2026 keep it", () => {
    expect(nameParts("นายสมศักดิ์ ใจงาม")).toEqual(name("นาย", "สมศักดิ์", "ใจงาม"))
    expect(nameParts("นางสาวพิมพ์ลดา ศรี ตัวอย่างดี")).toEqual(name("นางสาว", "พิมพ์ลดา", "ตัวอย่างดี", "ศรี"))
    expect(nameParts("เด็กหญิงใบข้าว มั่นคง")).toEqual(name("เด็กหญิง", "ใบข้าว", "มั่นคง"))
    expect(nameParts("สมชาย ใจดี")).toEqual(name("", "สมชาย", "ใจดี"))
    expect(nameParts("")).toEqual(EMPTY_NAME)
    expect(nameParts(undefined)).toEqual(EMPTY_NAME)
    expect(nameParts({ prefix: " นาย ", firstName: "ธีระ", lastName: "มั่นคง" })).toEqual(name("นาย", "ธีระ", "มั่นคง"))
  })

  it("reads stored personal data whichever way its family was kept", () => {
    const old = { ...ME, father: "นายสมศักดิ์ ใจงาม", mother: "นางสมใจ ใจงาม", spouse: "", children: ["เด็กชายภูมิ ใจงาม", ""] }
    const read = readPersonal(old)!
    expect(read.father).toEqual(ME.father)
    expect(read.spouse).toEqual(EMPTY_NAME)
    expect(read.children).toEqual([name("เด็กชาย", "ภูมิ", "ใจงาม")])
    expect(readPersonal(ME)).toEqual(ME)
    expect(readPersonal(null)).toBeNull()
  })

  it("carries a list of names in one field and reads it back", () => {
    const kids = [name("เด็กชาย", "ภูมิ", "มั่นคง"), name("เด็กหญิง", "ใบข้าว", "มั่นคง", "ศรี")]
    expect(namesText(kids)).toBe("เด็กชาย|ภูมิ||มั่นคง\nเด็กหญิง|ใบข้าว|ศรี|มั่นคง")
    expect(namesOf(namesText(kids))).toEqual(kids)
    // a row left empty is dropped; a line typed by hand is read as a name
    expect(namesOf("|||\nเด็กชายภูมิ มั่นคง")).toEqual([kids[0]])
    expect(namesOf("")).toEqual([])
  })

  it("counts item 6 as done only when every name asked for is whole", () => {
    expect(personalDone(ME).family).toBe(true)
    expect(familyProblem({ ...ME, father: name("", "สมศักดิ์", "ใจงาม") })).toContain("บิดา")
    expect(familyProblem({ ...ME, mother: { ...EMPTY_NAME } })).toContain("มารดา")
    expect(familyProblem({ ...ME, spouse: name("นาย", "ธีระ", "") })).toContain("คู่สมรส")
    expect(familyProblem({ ...ME, spouse: name("นาย", "ธีระ", "มั่นคง") })).toBeNull()
    expect(familyProblem({ ...ME, children: [name("เด็กชาย", "ภูมิ", "ใจงาม"), name("เด็กหญิง", "", "ใจงาม")] })).toContain("บุตรคนที่ 2")
    expect(personalDone({ ...ME, children: [name("เด็กหญิง", "", "ใจงาม")] }).family).toBe(false)
  })
})
