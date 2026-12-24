import { MATCH_MIN } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { PEOPLE_SEED, POSITIONS_SEED, UNITS_SEED } from "./rules.fixture"
import { OTHER_DEPT_STAFF } from "../talent.mock"
import { type Person, type Seat, channels, genderOf, kindOf, rank, splitTitle, tierOf } from "./rules"

const NOW_BE = 2569
const FLOW_CHANNELS = [
  { name: "(ก) คัดเลือกจากบัญชีผู้สอบแข่งขันได้", rule: "ว 27/2566", inScope: true },
  { name: "(ง) รับโอน / บรรจุกลับ", rule: "ว 36/2553", inScope: false },
]

/** The demo's starting state, built from the seeds the way the service builds it from the database. */
function seedPool(crossDept = true): { pool: Person[]; seats: Map<string, Seat> } {
  const unitName = new Map(UNITS_SEED.map((u) => [u.id, u.name]))
  const vacant = new Map<string, number>()
  for (const [, , , unitId, occ] of POSITIONS_SEED) if (!occ) vacant.set(unitId, (vacant.get(unitId) ?? 0) + 1)
  const seats = new Map<string, Seat>()
  const pool: Person[] = []
  for (const [no, title, level, unitId, occ] of POSITIONS_SEED) {
    const fullTitle = /^(ปฏิบัติ|ชำนาญ)/.test(level) ? `${title}${level}` : title
    if (!occ) {
      seats.set(no, { no, title, level, fullTitle, unitId })
      continue
    }
    const p = PEOPLE_SEED.find((x) => x.id === occ)!
    pool.push({
      key: p.id, personId: p.id, name: p.name, avatarUrl: null, title, level, fullTitle, unitId, unitName: unitName.get(unitId)!,
      deptKey: "ops", deptName: "สำนักงานปลัดกระทรวงการคลัง", inOrg: true, skills: p.skills, education: p.education,
      years: NOW_BE - (Number(p.startedAt.slice(0, 4)) + 543), bornBe: p.bornBe, retireBe: p.bornBe + 60, onProbation: false, vacantInUnit: vacant.get(unitId) ?? 0,
    })
  }
  if (crossDept)
    for (const m of OTHER_DEPT_STAFF) {
      const t = splitTitle(m.title)
      pool.push({ key: m.id, personId: null, name: m.name, avatarUrl: null, title: t.title, level: t.level, fullTitle: m.title, unitId: null, unitName: m.unitName, deptKey: m.dept, deptName: m.dept, inOrg: false, skills: m.skills, education: m.education, years: m.years, bornBe: m.bornBe, retireBe: null, onProbation: false, vacantInUnit: 0 })
    }
  return { pool, seats }
}

describe("the lowest score offered", () => {
  it("is half: just under it a person is weak, at it they are listed", () => {
    expect(MATCH_MIN).toBe(50)
    expect([tierOf(MATCH_MIN - 1), tierOf(MATCH_MIN)]).toEqual(["weak", "fair"])
  })
})

describe("levels", () => {
  it("splits a written title into line and level, longest level first", () => {
    expect(splitTitle("นิติกรชำนาญการพิเศษ")).toEqual({ title: "นิติกร", level: "ชำนาญการพิเศษ" })
    expect(splitTitle("นักวิชาการคอมพิวเตอร์ชำนาญการ")).toEqual({ title: "นักวิชาการคอมพิวเตอร์", level: "ชำนาญการ" })
    expect(splitTitle("เจ้าพนักงานธุรการปฏิบัติงาน")).toEqual({ title: "เจ้าพนักงานธุรการ", level: "ปฏิบัติงาน" })
  })
  it("knows the kind and step of a level", () => {
    expect(kindOf("ชำนาญการพิเศษ")).toEqual({ kind: "วิชาการ", rank: 2 })
    expect(kindOf("ชำนาญงาน")).toEqual({ kind: "ทั่วไป", rank: 1 })
    expect(kindOf("อำนวยการ ระดับต้น")).toEqual({ kind: "อำนวยการ", rank: 0 })
  })
})

describe("matching on the demo data", () => {
  const { pool, seats } = seedPool()

  it("never ranks someone from another line of work above a same-line, same-level person with the core skills", () => {
    const r = rank(seats.get("104")!, pool, NOW_BE)
    // The HR officer post: the HR officer of กรมสรรพสามิต (same line, same level, two core skills) comes first.
    expect(r.candidates[0]).toMatchObject({ key: "x04", inOrg: false, move: "transfer" })
    expect(r.candidates[0]!.score).toBeGreaterThanOrEqual(80)
    // The procurement officer the old page put first (invented 92%) is now far down, with the gap said out loud.
    const p13 = r.candidates.find((c) => c.key === "p13")!
    expect(p13.score).toBeLessThan(40)
    expect(p13.cautions.join(" ")).toContain("ต่างสายงาน")
  })

  it("leaves out people above the post's level, in the same unit, or in management, and says why", () => {
    const r = rank(seats.get("104")!, pool, NOW_BE)
    const keys = r.candidates.map((c) => c.key)
    expect(keys).not.toContain("p02") // HR, ชำนาญการพิเศษ, same unit
    expect(keys).not.toContain("p01") // director
    expect(keys).not.toContain("x14") // HR, ชำนาญการพิเศษ
    const reasons = r.excluded.map((e) => e.reason)
    expect(reasons).toContain("ระดับสูงกว่าตำแหน่งนี้")
    expect(reasons).toContain("ดำรงตำแหน่งประเภทอำนวยการอยู่แล้ว")
    expect(reasons).toContain("อยู่หน่วยงานเดียวกับตำแหน่งนี้แล้ว")
  })

  it("reads the unit's own needs: the same title in two units ranks different people", () => {
    const dev = rank(seats.get("412")!, pool, NOW_BE)
    const infra = rank(seats.get("422")!, pool, NOW_BE)
    expect(dev.need.core).toContain("พัฒนาโปรแกรม")
    expect(infra.need.core).toContain("เครือข่าย")
    expect(dev.candidates[0]!.key).toBe("x11")
    // Moving the developer out of the development group is flagged: that group would lose a second post.
    const p09 = infra.candidates.find((c) => c.key === "p09")!
    expect(p09.cautions.some((c) => c.includes("กลุ่มงานพัฒนาระบบ จะมีตำแหน่งว่างเป็น 2 อัตรา"))).toBe(true)
  })

  it("keeps every score inside 0–100 and its factors adding up to it", () => {
    for (const seat of seats.values())
      for (const c of rank(seat, pool, NOW_BE).candidates) {
        expect(c.score).toBe(c.factors.reduce((s, f) => s + f.points, 0))
        expect(c.score).toBeGreaterThanOrEqual(0)
        expect(c.score).toBeLessThanOrEqual(100)
      }
  })

  it("recommends a transfer when only another department fits, and the eligible list when no one does", () => {
    const hr = rank(seats.get("104")!, pool, NOW_BE)
    expect(channels(hr.candidates, FLOW_CHANNELS, true).find((c) => c.recommended)!.key).toBe("transfer")
    const law = rank(seats.get("502")!, pool, NOW_BE)
    const ch = channels(law.candidates, FLOW_CHANNELS, true)
    expect(ch.find((c) => c.recommended)!.key).toBe("list")
    expect(ch.find((c) => c.key === "list")!.inFlow).toBe(true)
  })

  it("does not list other departments' staff for a role that may not see them", () => {
    const own = seedPool(false)
    const r = rank(own.seats.get("104")!, own.pool, NOW_BE)
    expect(r.candidates.every((c) => c.inOrg)).toBe(true)
    expect(channels(r.candidates, FLOW_CHANNELS, false).find((c) => c.key === "transfer")!.why).toContain("ไม่เห็น")
  })

  it("checks the ก.พ. criteria it can: a degree outside the line fails and blocks; what it cannot see is left to a person", () => {
    const r = rank(seats.get("104")!, pool, NOW_BE)
    const x04 = r.candidates.find((c) => c.key === "x04")!
    expect(x04.checks.find((c) => c.label.startsWith("คุณวุฒิ"))!.state).toBe("pass")
    expect(x04.checks.find((c) => c.label.startsWith("ผลการประเมิน"))!.state).toBe("check")
    const p13 = r.candidates.find((c) => c.key === "p13")! // accounting degree, HR post
    expect(p13.checks.find((c) => c.label.startsWith("คุณวุฒิ"))!.state).toBe("fail")
  })

  it("names what to develop, core skills first, with how many สป.กค. staff could teach each", () => {
    const x04 = rank(seats.get("104")!, pool, NOW_BE).candidates.find((c) => c.key === "x04")!
    expect(x04.develop.filter((d) => d.core).map((d) => d.skill)).toEqual(["บริหารงานบุคคล", "กฎหมายข้าราชการพลเรือน"])
    expect(x04.develop[0]!.mentors).toBeGreaterThanOrEqual(1) // the HR director holds it
    expect(x04.develop.findIndex((d) => !d.core)).toBeGreaterThan(x04.develop.findLastIndex((d) => d.core))
  })

  it("reads gender from the title in the name, and age from the year of birth", () => {
    expect(genderOf("นางสาวณิชาภา วงศ์ทองดี")).toBe("หญิง")
    expect(genderOf("นางรัตนาภรณ์ ทองสัมฤทธิ์")).toBe("หญิง")
    expect(genderOf("นายอนุชา พรหมวิเศษ")).toBe("ชาย")
    expect(genderOf("ดร.สมชาย")).toBeNull()
    const x04 = rank(seats.get("104")!, pool, NOW_BE).candidates.find((c) => c.key === "x04")!
    expect(x04.age).toBe(NOW_BE - 2542)
  })
})
