import { describe, expect, it } from "vitest"
import { type Findable, findPeople, skillCounts } from "./insight.talent"
import { OTHER_DEPT_STAFF } from "./talent.mock"

const who = (name: string, skills: string[], more: Partial<Findable> = {}): Findable => ({ personId: name, name, avatarUrl: null, title: "นิติกรชำนาญการ", unitName: "กลุ่มงานวินัย", deptKey: "ops", deptName: "สำนักงานปลัดกระทรวงการคลัง", inOrg: true, skills, years: 5, ...more })

describe("the skills that stand as buttons", () => {
  it("are at most ten: the ones the team named, then the most common, in the order of how many hold them", () => {
    // twelve common skills held by 20, 19, … people; two of the named ones by a single person
    const many = Array.from({ length: 12 }, (_, i) => Array.from({ length: 20 - i }, (_, n) => who(`${i}-${n}`, [`ทักษะ ${String(i).padStart(2, "0")}`]))).flat()
    const all = skillCounts([...many, who("a", ["ภาษาจีนกลาง", "บริหารโครงการ"])])
    const buttons = all.filter((k) => k.button).map((k) => k.name)
    expect(all).toHaveLength(14)
    expect(buttons).toHaveLength(10)
    expect(buttons.slice(0, 8)).toEqual(Array.from({ length: 8 }, (_, i) => `ทักษะ ${String(i).padStart(2, "0")}`))
    expect(buttons.slice(8).toSorted()).toEqual(["บริหารโครงการ", "ภาษาจีนกลาง"].toSorted())
    // a skill nobody here holds has no button, and few skills are all shown
    expect(skillCounts([who("a", ["ภาษาจีนกลาง", "ถ่ายภาพ"])]).map((k) => [k.name, k.count, k.button])).toEqual([["ถ่ายภาพ", 1, true], ["ภาษาจีนกลาง", 1, true]])
  })

  it("counts a skill of another department's staff with the rest", () => {
    const pool = OTHER_DEPT_STAFF.map((m) => who(m.id, m.skills, { inOrg: false }))
    for (const k of skillCounts(pool)) expect(k.count).toBe(OTHER_DEPT_STAFF.filter((m) => m.skills.includes(k.name)).length)
  })
})

describe("the search by skill", () => {
  const pool = [who("นายก", ["งบประมาณ"], { years: 30 }), who("นายข", ["งบประมาณ", "ภาษาจีนกลาง"]), who("นายค", ["ภาษาจีนกลาง"], { inOrg: false, unitName: "กองงบประมาณ", years: 40 })]
  const names = (q: string, skills: string[] = []) => findPeople(pool, { q, skills }).map((h) => h.name)
  it("asks for every skill picked, and finds what is typed in a skill, a name, a title or a unit", () => {
    expect(names("", ["งบประมาณ", "ภาษาจีนกลาง"])).toEqual(["นายข"])
    expect(names("งบ")).toEqual(["นายก", "นายข", "นายค"])
    expect(names("นายค")).toEqual(["นายค"])
    expect(names("นิติกร")).toHaveLength(3)
    expect(names("ไม่มีใคร")).toEqual([])
  })
  it("puts who matches in more skills first, then the office's own, then the longest in service", () => {
    expect(names("ภาษา", ["งบประมาณ"])).toEqual(["นายข"])
    expect(names("")).toEqual(["นายก", "นายข", "นายค"])
    expect(findPeople(pool, { q: "จีน", skills: ["งบประมาณ"] })[0]!.matched).toEqual(["งบประมาณ", "ภาษาจีนกลาง"])
  })
})
