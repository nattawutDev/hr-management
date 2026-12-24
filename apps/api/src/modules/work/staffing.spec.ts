import { describe, expect, it } from "vitest"
import { fieldOf } from "./work.service"
import { WHOLE, divisionsOf, staffingFields, staffingSample, staffingTitle } from "./staffing"

const post = (unitId: string, unitName: string, held = true) => ({ unitId, unitName, occupant: held ? {} : null })
const POSTS = [
  post("sp", "สำนักงานปลัดกระทรวงการคลัง"),
  post("sbk4a", "ฝ่ายสารบรรณ", false),
  post("sbk", "สำนักบริหารกลาง"),
  post("spt1", "กลุ่มงานป้องกันการทุจริต"),
  post("stt", "ศูนย์เทคโนโลยีสารสนเทศ"),
  post("stt3", "ส่วนพัฒนาระบบ", false),
  post("stt3", "ส่วนพัฒนาระบบ", false),
]
const DAY = "2026-12-24"
const ASKS = ["ปีงบประมาณ", "สังกัด", "ประเภทบุคลากร (ข้าราชการ / พนักงานราชการ / ลูกจ้างประจำ / ลูกจ้างชั่วคราว)"].map((f) => fieldOf(f))

describe("what a plan of the workforce covers", () => {
  it("offers the divisions of the chart by their own names, and not the office as one of them", () => {
    expect(divisionsOf(POSTS)).toEqual([
      { name: "สำนักบริหารกลาง", vacant: 1 },
      { name: "กลุ่มงานป้องกันการทุจริต", vacant: 0 },
      { name: "ศูนย์เทคโนโลยีสารสนเทศ", vacant: 2 },
    ])
  })

  it("asks the year, the division and the kind of staff as lists, open on this year's civil servants of the whole office", () => {
    const fields = staffingFields(ASKS, POSTS, DAY)
    expect(fields.map((f) => f.kind)).toEqual(["select", "select", "select"])
    expect(fields.map((f) => f.value)).toEqual(["2570", WHOLE, "ข้าราชการ"])
    expect(fields[0]!.options).toEqual(["2570", "2571"])
    expect(fields[1]!.options).toHaveLength(4)
  })

  it("names a plan by its year, then by whatever is not the usual", () => {
    const [year, unit, type] = ASKS.map((f) => f.key) as [string, string, string]
    expect(staffingTitle({}, DAY)).toBe("ปีงบประมาณ 2570")
    expect(staffingTitle({ [year]: "2570", [unit]: WHOLE, [type]: "ข้าราชการ" }, DAY)).toBe("ปีงบประมาณ 2570")
    expect(staffingTitle({ [year]: "2571", [unit]: "สำนักบริหารกลาง", [type]: "พนักงานราชการ" }, DAY)).toBe("ปีงบประมาณ 2571 · สำนักบริหารกลาง · พนักงานราชการ")
  })

  it("gives the demo's two plans names of their own", () => {
    const names = [true, false].map((whole) => staffingTitle(staffingSample("W01", whole, POSTS, DAY), DAY))
    expect(names).toEqual(["ปีงบประมาณ 2570", "ปีงบประมาณ 2570 · ศูนย์เทคโนโลยีสารสนเทศ"])
  })
})
