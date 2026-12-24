import { PLAN, PLAN_MOST, PLAN_WAYS, type PlanPart, type PlanPickDto, planCost, planParts, planText, planValues } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { addDays, daysBetween } from "../../../shared/dates"
import { isWorkday } from "../boards/board.data"
import { type LogEntry, act, checksAfter, choicesOf, decidedWith, graphOf, isPerson, start, who } from "../engine"
import { coursesFor } from "../perf/courses"
import { DEFAULT_COMPETENCIES, DEFAULT_SCALE } from "../perf/perf.seed"
import { SYSTEMS } from "../systems"
import { plain, said } from "../work.service"
import { type PlanBase, planAhead, planChecks, planClear, planInput, planOptions, planSample, planShown, planStep, planYear } from "./develop"

const g = graphOf(SYSTEMS.develop)
const kind = SYSTEMS.develop.kinds[0]!
const DAY = "2026-12-24"
/** A person whose post asks one level of everything, at the levels given, in the library's order; null: never levelled. */
const base = (levels: (number | null)[], target = 2): PlanBase => ({ round: levels.includes(null) ? null : "รอบที่ 1/2570", scale: DEFAULT_SCALE, skills: DEFAULT_COMPETENCIES.map((c, i) => ({ name: c.name, behavior: c.behavior, level: levels[i] ?? null, target })) })
const LEVELS = [3, 2, 4, 1, 3, 2]
const SHORT = planOptions(base(LEVELS, 3), DAY)
/** The plan as the form opens on it: what is ticked, each with its first course and that course's first run. */
const opened = (p: PlanPickDto): PlanPart[] =>
  p.picked.map((name) => {
    const of = p.skills.find((s) => s.name === name)!
    const { runs, title, ...c } = of.courses[0]!
    return { skill: name, of, course: title, ...c, ...runs[0]! }
  })
/** What `scripts/e2e-flow.mjs` answers each field with: something its kind takes. */
const typed = (day = "2026-12-21/2026-12-22") => Object.fromEntries(planStep("A10", {}, [])!.fields!.map((f) => [f.key, f.kind === "period" ? day : f.kind === "number" ? "1" : f.kind === "select" ? f.value || f.options[0]! : "ทดสอบ"]))

describe("the plan stands on the flow's own fields", () => {
  const asked = g.screens.get("A10")!.fields.map(plain)
  const listed = new Set([...g.screens.values()].flatMap((s) => s.fields.map(plain)))

  it("every name a value is kept under is a field the flow's screens list, and box A10's are all there", () => {
    const names = [...Object.values(PLAN), ...Object.values(PLAN_WAYS)] as string[]
    expect(names.filter((k) => !listed.has(k))).toEqual([])
    expect(asked.filter((k) => !names.includes(k))).toEqual([])
    for (const k of Object.keys(planAhead("A16", planInput(planValues(opened(SHORT)), DAY)))) expect(g.screens.get("A16")!.fields.map(plain)).toContain(k)
  })

  it("records every value the box asks for: of the five ways, the field of each one chosen", () => {
    const values = planInput(planValues(opened(SHORT)), DAY)
    const ways = new Set(opened(SHORT).map((p) => PLAN_WAYS[p.way]!))
    for (const k of asked) expect(!!values[k], k).toBe(!Object.values(PLAN_WAYS).includes(k) || ways.has(k))
  })

  it("answers A20 with one of its own ways out, whatever the way, and leaves it asked where the way is in other words", () => {
    expect(checksAfter(g, "A18")).toEqual(["A20"])
    for (const way of Object.keys(PLAN_WAYS)) expect(choicesOf(g, "A20")).toContain(planChecks({ [PLAN.skill]: "ก", [PLAN.way]: way }).A20)
    expect(planChecks({ [PLAN.skill]: "ก", [PLAN.way]: "ทดสอบ" })).toEqual({})
    expect(planChecks({})).toEqual({})
  })

  it("every course recommended goes by a way the plan knows", () => {
    for (const c of [...DEFAULT_COMPETENCIES.map((x) => x.name), "สมรรถนะอื่น"].flatMap(coursesFor)) expect(Object.keys(PLAN_WAYS)).toContain(c.mode)
  })
})

describe("what a plan is chosen from", () => {
  it("puts what is short first, the widest gap on top, and ticks two at the most", () => {
    expect(SHORT.skills.map((s) => s.target - (s.level ?? 0)).slice(0, 3)).toEqual([2, 1, 1])
    expect(SHORT.picked).toEqual(SHORT.skills.slice(0, PLAN_MOST).map((s) => s.name))
    expect(SHORT.skills[0]!.aim).toBe(3)
  })

  it("ticks nothing for a person who has every level, whose plan goes for the next one up", () => {
    const p = planOptions(base([2, 3, 5, 2, 2, 2]), DAY)
    expect(p.picked).toEqual([])
    expect(p.skills.map((s) => s.aim)).toEqual([3, 4, 5, 3, 3, 3])
  })

  it("with nothing short, ticks what the next level asks more of, the furthest off first, as their profile lists them", () => {
    const p = planOptions({ ...base([2, 3, 5, 1, 2, 2].map((n) => Math.max(2, n))), ahead: { level: "อาวุโส", expected: 3 } }, DAY)
    const due = p.skills.filter((s) => s.next)
    expect(due.map((s) => [s.level, s.next, s.aim])).toEqual([[2, 3, 3], [2, 3, 3], [2, 3, 3], [2, 3, 3]])
    expect(p.skills.slice(0, 4)).toEqual(due)
    expect([p.picked, p.ahead]).toEqual([due.slice(0, PLAN_MOST).map((s) => s.name), "อาวุโส"])
    expect(planText(opened(p)).goal).toContain("จากระดับ 2 เป็นระดับ 3 เพื่อเตรียมเลื่อนระดับ")
    // what the present post asks comes before what the next one does
    const both = planOptions({ ...base(LEVELS, 2), ahead: { level: "อาวุโส", expected: 3 } }, DAY)
    expect([both.skills[0]!.level, both.skills[0]!.next, both.picked]).toEqual([1, undefined, [both.skills[0]!.name]])
    // a level that asks no more than they have changes nothing
    const none = planOptions({ ...base([3, 3, 3, 3, 3, 3]), ahead: { level: "อาวุโส", expected: 3 } }, DAY)
    expect([none.picked, none.ahead, none.skills.some((s) => s.next)]).toEqual([[], undefined, false])
  })

  it("ticks nothing for a person never levelled, and offers the competencies all the same", () => {
    const p = planOptions(base([null, null, null, null, null, null]), DAY)
    expect([p.round, p.picked]).toEqual([null, []])
    expect(p.skills.every((s) => s.level === null && s.aim === 2 && s.courses.length)).toBe(true)
  })

  it("offers on every day of the year only runs still to begin, on working days of that fiscal year", () => {
    for (let day = "2026-10-01"; day <= "2027-09-30"; day = addDays(day, 1)) {
      const p = planOptions(base(LEVELS, 3), day)
      const y = planYear(day)
      expect(p.from > day && p.from <= p.to, day).toBe(true)
      for (const c of p.skills.flatMap((s) => s.courses)) {
        expect(c.runs.length, `${day} ${c.title}`).toBeGreaterThan(0)
        for (const r of c.runs) {
          expect(r.from > day && r.from <= r.to && r.from >= y.from && r.to <= y.to && isWorkday(r.from) && isWorkday(r.to), `${day} ${c.title} ${r.from}/${r.to}`).toBe(true)
          // a class keeps to one week, six hours a day
          if (c.way === "ห้องเรียน") expect(daysBetween(r.from, r.to) + 1).toBe(Math.ceil(c.hours / 6))
        }
      }
      // whatever is offered may be sent
      if (p.picked.every((n) => p.skills.find((s) => s.name === n)!.courses.length)) expect(() => planInput(planValues(opened(p)), day), day).not.toThrow()
      // up to the year's last days there is always something to offer
      if (daysBetween(day, y.to) > 14) expect(p.skills.every((s) => s.courses.length > 0), day).toBe(true)
    }
  })
})

describe("the plan written from the choice", () => {
  it("says the level held, the level the post needs and what that level looks like", () => {
    const [one, two] = opened(SHORT)
    expect(planText([one!]).goal).toBe("ยกระดับสมรรถนะ “การยึดมั่นในความถูกต้องชอบธรรม และจริยธรรม” จากระดับ 1 เป็นระดับ 3 ตามที่ตำแหน่งต้องมี")
    expect(planText([one!]).result).toContain("ในระดับที่ทำได้ดีและเป็นแบบอย่างในหน่วยงาน")
    expect(planText([one!, two!]).goal.split("\n")).toHaveLength(2)
    expect(planText([])).toEqual({ goal: "", result: "", doing: "" })
  })

  it("words a plan for the next level up, for a post alone, and for a subject typed in", () => {
    const at = (level: number | null) => planOptions(base([level, 2, 2, 2, 2, 2]), DAY).skills.find((s) => s.name === DEFAULT_COMPETENCIES[0]!.name)!
    const goal = (of?: ReturnType<typeof at>) => planText([{ ...opened(SHORT)[0]!, skill: of?.name ?? "ภาษาอังกฤษ", of }]).goal
    expect(goal(at(2))).toContain("ต่อยอดจากระดับ 2 เป็นระดับ 3")
    expect(goal(at(5))).toContain("ไว้ที่ระดับ 5")
    expect(goal(at(null))).toContain("ให้ถึงระดับ 2 ตามที่ตำแหน่งต้องมี")
    expect(goal()).toBe("พัฒนาเรื่อง “ภาษาอังกฤษ” ให้นำไปใช้กับงานที่รับผิดชอบได้")
  })

  it("reads back as it was chosen, for a form opened again", () => {
    const parts = opened(SHORT)
    expect(planParts(planInput(planValues(parts), DAY), SHORT)).toEqual(parts)
    // two courses of one way share its field
    const same = parts.map((p) => ({ ...p, way: "ห้องเรียน" }))
    expect(planParts(planValues(same), SHORT)).toEqual(same)
    // as a browser sends them, the lines parted by CR LF
    const crlf = Object.fromEntries(Object.entries(planValues(same)).map(([k, v]) => [k, v.replaceAll("\n", "\r\n")]))
    expect(planParts(planInput(crlf, DAY), SHORT)).toEqual(same)
    const own = { skill: "ภาษาอังกฤษ", course: "Business English · ระดับกลาง", by: "", way: "ออนไลน์", hours: 0, from: "2027-02-01", to: "2027-02-26", cost: 500 }
    expect(planParts(planInput(planValues([own]), DAY))).toEqual([{ ...own, course: "Business English ระดับกลาง" }])
  })

  it("names a course so that a paper may write หลักสูตร before it, once", () => {
    const [a, b] = opened(SHORT).map((p, i) => ({ ...p, course: i ? "หลักสูตรเฉพาะสายงาน" : p.course })) as [PlanPart, PlanPart]
    expect(planInput(planValues([b]), DAY)[PLAN.course]).toBe("เฉพาะสายงาน")
    expect(planInput(planValues([a, b]), DAY)[PLAN.course]).toBe(`${a.course} และหลักสูตรเฉพาะสายงาน`)
    expect(planInput({ ...typed(), [PLAN.course]: "หลักสูตรเฉพาะสายงาน" }, DAY)[PLAN.course]).toBe("เฉพาะสายงาน")
    // the way's own field keeps the title whole, which a form opened again looks up
    expect(planParts(planInput(planValues([b]), DAY))[0]!.course).toBe("หลักสูตรเฉพาะสายงาน")
  })

  it("keeps the person's own words, and their sum as it reads", () => {
    const v = planInput(planValues(opened(SHORT), { goal: "เป้าหมายของฉัน", cost: "1200" }), DAY)
    expect([v[PLAN.goal], v[PLAN.cost], planCost(v[PLAN.cost])]).toEqual(["เป้าหมายของฉัน", "1,200 บาท", 1200])
    expect(planInput(planValues(opened(SHORT), { cost: "0" }), DAY)[PLAN.cost]).toBe("ไม่มีค่าใช้จ่าย")
    expect(planCost("ไม่มีค่าใช้จ่าย")).toBe(0)
  })
})

describe("what box A10 takes", () => {
  it("takes the plain fields typed one by one, and writes the way's own", () => {
    const v = planInput(typed(), DAY)
    expect([v[PLAN.skill], v[PLAN.goal], v[PLAN.span]]).toEqual(["ทดสอบ", "ทดสอบ", "2026-12-21/2026-12-22"])
    expect(v.Classroom).toBe("ทดสอบ · ทดสอบ · 1 ชั่วโมง · 2026-12-21/2026-12-22")
    // the twelve boxes of the spec, all in words
    const words = Object.fromEntries(g.screens.get("A10")!.fields.map((f) => [plain(f), "ทดสอบ"]))
    expect(planInput(words, DAY)).toEqual(words)
  })

  it("refuses a plan of nothing, of three, of days that are not real or not this fiscal year's, and a course that has begun", () => {
    const code = (f: () => unknown) => {
      try {
        f()
        return "taken"
      } catch (e) {
        return (e as { code: string }).code
      }
    }
    const at = (span: string, more = {}) => code(() => planInput({ ...typed(span), ...more }, DAY))
    expect(code(() => planInput({}, DAY))).toBe("plan_empty")
    expect(at("2027-01-04/2027-01-05", { [PLAN.skill]: "ก · ข · ค" })).toBe("plan_many")
    expect([at("2027-02-30/2027-03-02"), at("2027-03-05/2027-03-02"), at("2027-09-20/2027-10-01"), at("2026-09-28/2026-10-02")]).toEqual(Array(4).fill("plan_days"))
    const course = coursesFor("การคิดวิเคราะห์")[0]!.title
    expect([at(`${DAY}/2026-12-25`, { [PLAN.course]: course }), at("2027-01-04/2027-01-05", { [PLAN.course]: course })]).toEqual(["course_begun", "taken"])
  })
})

describe("the steps around it", () => {
  const log = (...e: Partial<LogEntry>[]) => e.map((x) => ({ by: "emp" as const, at: DAY, box: "A01", ...x }))
  it("opens A10 on what was recorded and says why it is here again", () => {
    const v = planInput(planValues(opened(SHORT)), DAY)
    const f = planStep("A10", v, [])!.fields!
    expect(planParts(Object.fromEntries(f.map((x) => [x.key, x.value])), SHORT)).toEqual(opened(SHORT))
    expect(planStep("A10", v, log({ box: "A10" }, { box: "A11", note: "ขอหลักสูตรที่สั้นกว่านี้" }, { box: "A12", choice: "ไม่เห็นชอบ" }))!.purpose).toBe("ผู้บังคับบัญชาส่งแผนกลับให้ปรับ: ขอหลักสูตรที่สั้นกว่านี้")
    expect(planStep("A10", v, log({ box: "A10" }, { box: "A12" }, { box: "A26" }))!.purpose).toContain("ยังไม่ผ่านเกณฑ์")
    expect(planStep("A10", v, log({ by: "hr", values: v }))!.purpose).toContain("สบค. เลือกไว้ให้แล้ว")
    expect(planStep("A16", v, [])).toBeUndefined()
  })

  it("gives every step a headline of its own, and a sentence where the spec's screen speaks of two", () => {
    const mine = [...g.boxes.keys()].filter((b) => isPerson(who(g, b)))
    // a decision is answered on the form of the step before it and shares its headline
    const answered = mine.filter((b) => decidedWith(g, b) !== b).map((b) => decidedWith(g, b))
    const steps = mine.filter((b) => !answered.includes(b))
    const heads = steps.map((b) => g.sys.titles?.[b] ?? g.screens.get(b)?.title)
    expect(steps).toContain("A18")
    expect(heads).not.toContain(undefined)
    expect(new Set(heads).size).toBe(heads.length)
    // a screen that serves two steps speaks of both, and one step has no screen
    for (const b of steps) if (!g.screens.has(b) || steps.some((x) => x !== b && g.screens.get(x) === g.screens.get(b))) expect(planStep(b, {}, [])?.purpose, b).toBeTruthy()
  })

  it("leaves nothing of the plan before it when a plan is made anew", () => {
    const v = { ...planInput(planValues(opened(SHORT)), DAY), "แผน IDP": "ก", ค่าลงทะเบียน: "1", "งบกอง": "5,000" }
    expect(planClear(v)).toEqual({ "งบกอง": "5,000" })
  })

  it("is read without saying a thing twice, its days in words", () => {
    const v = planInput(planValues(opened(SHORT)), DAY)
    const shown = Object.fromEntries(planShown({ "งบกอง": "5,000", ...v }))
    expect(Object.keys(shown)[0]).toBe(PLAN.skill)
    expect(Object.keys(shown).at(-1)).toBe("งบกอง")
    for (const k of [PLAN.way, PLAN.course, PLAN.by, PLAN.hours]) expect(shown[k], k).toBeUndefined()
    for (const p of opened(SHORT)) expect(shown[PLAN_WAYS[p.way]!]).toContain(p.course)
    expect(JSON.stringify(Object.values(shown).map(said))).not.toMatch(/\d{4}-\d{2}-\d{2}/)
    // nor is a plan of two courses of one way
    const two = Object.fromEntries(planShown(planInput(planValues(opened(SHORT).map((p) => ({ ...p, way: "ห้องเรียน" }))), DAY)))
    expect(Object.keys(two)).toEqual([PLAN.skill, "Classroom", PLAN.span, PLAN.cost, PLAN.goal, PLAN.result, PLAN.doing])
    // typed in words, each field says its own
    expect(planShown({ [PLAN.skill]: "ก", [PLAN.way]: "ข", [PLAN.course]: "ค" }).map(([k]) => k)).toEqual([PLAN.skill, PLAN.way, PLAN.course])
    // the request to attend says the plan again: read on its own it is there, beside the plan it is not; its sums are in baht
    const asked = { ...planAhead("A16", v), ค่าลงทะเบียน: "3600", ค่าเดินทาง: "0", ประมาณการค่าใช้จ่าย: "ตามจริง" }
    const sums = { ค่าลงทะเบียน: "3,600 บาท", ค่าเดินทาง: "ไม่มี", ประมาณการค่าใช้จ่าย: "ตามจริง" }
    expect(Object.fromEntries(planShown(asked))).toEqual({ "แผน IDP": planAhead("A16", v)["แผน IDP"], ...sums })
    const later = Object.fromEntries(planShown({ ...v, ...asked }))
    expect(later["แผน IDP"]).toBeUndefined()
    expect(later).toMatchObject(sums)
    expect(Object.fromEntries(planShown({ ...v, "แผน IDP": "ขอเลื่อนวัน" }))["แผน IDP"]).toBe("ขอเลื่อนวัน")
  })

  it("the seed's plan passes its own rules and walks to the end by the channel it chose", () => {
    const plan = planSample({ postLevel: "ชำนาญงาน", level: 2 }, DAY)
    expect(plan[PLAN.goal]).toContain("ต่อยอดจากระดับ 2 เป็นระดับ 3")
    let s = start(g, kind, "emp", DAY)
    s = act(g, s, "emp", DAY, { box: "A10", values: plan }, kind)
    s = act(g, s, "div", DAY, { box: "A11", choice: "เห็นชอบ" }, kind)
    s = act(g, s, "hr", DAY, { box: "A13" }, kind)
    s = act(g, s, "head", DAY, { box: "A14" }, kind)
    s = act(g, s, "emp", DAY, { box: "A16" }, kind)
    s = act(g, s, "hr", DAY, { box: "A17", choice: "ผ่าน" }, kind)
    s = act(g, s, "head", DAY, { box: "A18", checks: planChecks(s.values) }, kind)
    expect(s.log.map((e) => e.box)).toContain("A21")
    expect(s.active).toEqual(["A24"])
    // on any day a seed is written
    for (let day = "2026-10-01"; day <= "2027-09-30"; day = addDays(day, 1)) expect(() => planSample({ postLevel: "", level: null }, day)).not.toThrow()
  })
})
