import { describe, expect, it } from "vitest"
import { bangkokNow, isWorkday, stampOf } from "./board.data"
import { OPEN, SWAP } from "../move/move"
import { BOARDS, type Ctx, type Staff, goneBoard } from "./boards"
import { leftOut } from "./pay"
import { roundStages } from "./pay-board"
import { personMonth, rosterOrder } from "./person-month"

const LEVELS = ["ปฏิบัติงาน", "ชำนาญงาน", "ปฏิบัติการ", "ชำนาญการ", "ชำนาญการพิเศษ", "เชี่ยวชาญ", "บริหาร ระดับสูง"]
const staff: Staff[] = Array.from({ length: 40 }, (_, i) => ({
  id: i === 0 ? "p05" : `p${i + 10}`,
  name: `${i % 2 ? "นาย" : "นาง"}ทดสอบ ${i}`,
  photo: null,
  post: "ตำแหน่งทดสอบ",
  level: LEVELS[i % LEVELS.length]!,
  unitId: i < 10 ? "sbk4a" : "sbc1",
  unit: i < 10 ? "ฝ่ายสารบรรณ" : "ส่วนบริหารงานบุคคล",
  startedAt: `${1990 + (i % 30)}-06-01`,
  retireAt: `${2027 + (i % 6)}-09-30`,
  bornAt: `${1967 + (i % 6)}-03-01`,
  education: "ปริญญาตรี",
}))
const ctx = (role: Ctx["role"], minute: number): Ctx => ({
  role,
  now: { day: "2026-12-21", minute },
  self: staff[0]!,
  scope: staff,
  scopeName: "หน่วยทดสอบ",
  posts: [
    ...staff.map((s, i) => ({ no: String(100 + i), title: "ตำแหน่งทดสอบ", fullTitle: s.post, level: s.level, unitId: s.unitId, unit: s.unit, holder: s.id, vacancy: null, blockKind: null, caseNo: null, note: null })),
    { no: "900", title: "ตำแหน่งทดสอบ", fullTitle: "ตำแหน่งทดสอบ", level: "ปฏิบัติการ", unitId: "sbc1", unit: "ส่วนบริหารงานบุคคล", holder: null, vacancy: "ready", blockKind: null, caseNo: null, note: null },
    { no: "901", title: "ตำแหน่งทดสอบ", fullTitle: "ตำแหน่งทดสอบ", level: "ชำนาญการ", unitId: "sbk4a", unit: "ฝ่ายสารบรรณ", holder: null, vacancy: "blocked", blockKind: "budget", caseNo: null, note: "ยังไม่มีงบประมาณจ้าง" },
  ],
  work: [{ no: "X001", kind: "fix", personId: "p05", open: true, active: ["C06"], passed: ["C01"], startedAt: "2026-12-21" }],
  kindName: { fix: "คำขอแก้ไขเวลา" },
  related: [{ no: "EX002", kind: "sick", personId: "p11", open: true, active: ["B09"], passed: [], startedAt: "2026-12-21" }],
})

// The boards of the six systems of 21 Dec 2026 night: every one draws for the owner and for the office, at any hour.
describe("boards", () => {
  for (const [key, build] of Object.entries(BOARDS))
    for (const role of ["emp", "div", "hr", "head"] as const)
      for (const minute of [6 * 60, 10 * 60, 23 * 60])
        it(`${key} for ${role} at ${minute / 60}h`, () => {
          const b = build(ctx(role, minute))
          expect(b.blocks.length).toBeGreaterThan(0)
          for (const { block } of b.blocks) expect(JSON.stringify(block)).not.toMatch(/undefined|NaN/)
        })

  it("a day is the same whenever it is read, and today is cut at the present minute", () => {
    expect(stampOf("p05", "2026-12-18")).toEqual(stampOf("p05", "2026-12-18"))
    expect(stampOf("p05", "2026-12-19").code).toBe("HD")
    expect(isWorkday("2026-12-10")).toBe(false)
    const early = stampOf("p05", "2026-12-21", { day: "2026-12-21", minute: 6 * 60 })
    expect([early.in, early.out]).toEqual([null, null])
  })

  it("reads the day in Thailand", () => {
    // 2026-12-20 23:30 UTC is 06:30 on the 21st in Bangkok
    expect(bangkokNow(Date.UTC(2026, 11, 20, 23, 30))).toEqual({ day: "2026-12-21", minute: 6 * 60 + 30 })
  })

  // บริหารกำลังคน and การโอนย้าย (22 Dec 2026)
  const work = (w: Partial<Ctx["work"][number]> & { no: string; kind: string; active: string[] }): Ctx["work"][number] => ({ personId: null, open: true, passed: [], startedAt: "2026-12-01", ...w })
  const blocksOf = (key: string, c: Ctx) => BOARDS[key]!(c).blocks.map((x) => x.block)

  it("overtime: the person's month adds up, the year adds its months, and the executive's alert opens the request at B06", () => {
    const mine = blocksOf("overtime", { ...ctx("emp", 600), work: [work({ no: "OT001", kind: "request", personId: "p05", active: ["B09"], passed: ["B02", "B03", "B05", "B06", "B08"] })], kindName: { request: "คำขออนุมัติปฏิบัติงานนอกเวลาราชการ" } })
    const of = <K extends string>(bs: typeof mine, kind: K) => bs.find((b) => b.kind === kind) as Extract<(typeof mine)[number], { kind: K }>
    const [stats, trend, alerts, list, steps] = [of(mine, "stats"), of(mine, "trend"), of(mine, "alerts"), of(mine, "list"), of(mine, "steps")]
    expect(mine.map((b) => b.kind).slice(0, 3)).toEqual(["stats", "trend", "alerts"])
    expect(alerts.rows[0]?.action?.href).toBe("/work/overtime/OT001")
    expect(steps.items.find((i) => i.state === "now")?.label).toBe("ปฏิบัติงานและลงเวลา")
    const money = (t: string) => Number(t.replace(/[^\d]/g, ""))
    const paid = list.rows.filter((r) => r.tag?.tone === "ok").reduce((a, r) => a + money(r.tag!.text), 0)
    expect(money(stats.items[0]!.value)).toBe(paid)
    // the fiscal year: October to September, this month lit, the months ahead empty, the sum on top the bars'
    expect(trend.months.map((m) => m.label)).toEqual(["ต.ค. 69", "พ.ย. 69", "ธ.ค. 69", "ม.ค. 70", "ก.พ. 70", "มี.ค. 70", "เม.ย. 70", "พ.ค. 70", "มิ.ย. 70", "ก.ค. 70", "ส.ค. 70", "ก.ย. 70"])
    expect(trend.months.findIndex((m) => m.now)).toBe(2)
    expect(trend.months.slice(3).every((m) => m.value === null)).toBe(true)
    expect(trend.months[2]!.value).toBe(paid)
    expect(money(trend.value)).toBe(trend.months.reduce((a, m) => a + (m.value ?? 0), 0))
    const head = { ...ctx("head", 600), work: [work({ no: "OT002", kind: "request", personId: "p11", active: ["B06"] }), work({ no: "OT003", kind: "request", personId: "p12", active: ["B11"] })], kindName: {} }
    const hb = blocksOf("overtime", head)
    expect(of(hb, "alerts").rows.find((r) => r.action?.label === "พิจารณา")?.action?.href).toBe("/work/overtime/OT002")
    expect(of(hb, "alerts").rows.some((r) => r.strong === "OT003")).toBe(false)
    const ht = of(hb, "trend")
    expect(ht.months.every((m) => m.limit === ht.months[0]!.limit)).toBe(true)
    expect(money(ht.limit!)).toBe(ht.months[0]!.limit! * 12)
  })

  it("exit: everyone who retires in the two years is on the list, eight at first, and opens for สบค. only", () => {
    const people = (role: Ctx["role"]) => blocksOf("exit", ctx(role, 600)).find((b) => b.kind === "people") as Extract<ReturnType<typeof blocksOf>[number], { kind: "people" }>
    const due = staff.filter((p) => ["2027-09-30", "2028-09-30"].includes(p.retireAt))
    expect(due.length).toBeGreaterThan(8)
    expect(people("hr").rows.map((r) => r.person.id).toSorted()).toEqual(due.map((p) => p.id).toSorted())
    expect(people("hr").first).toBe(8)
    expect(people("hr").rows.every((r) => r.href === `/people/${r.person.id}`)).toBe(true)
    expect(people("head").rows.some((r) => r.href)).toBe(false)
  })

  it("pay: a stage the round has reached says how many people it dealt with, one ahead says none", () => {
    const office = Array.from({ length: 218 }, (_, i) => ({ id: `s${String(i).padStart(3, "0")}` }))
    const out = office.filter((p) => leftOut(p.id)).length
    // a few of an office, never nobody and never many
    expect(out).toBeGreaterThan(0)
    expect(out).toBeLessThan(12)
    const at = (box: string, open = true) => roundStages({ open, active: open ? [box] : [] }, office)
    expect(at("A15").map((s) => s.people)).toEqual(["218 คน", `มีสิทธิ ${218 - out} คน · ไม่ได้เลื่อน ${out} คน`, `${218 - out} คน`, `${218 - out} คน`, `${218 - out} คน`, ""])
    expect(at("A15").map((s) => s.state)).toEqual(["done", "done", "done", "done", "now", "next"])
    expect(at("A01").map((s) => s.people)).toEqual(["218 คน", "", "", "", "", ""])
    expect(at("", false).every((s) => s.state === "done" && s.people)).toBe(true)
    expect(roundStages(undefined, office).every((s) => s.state === "next" && !s.people)).toBe(true)
  })

  it("pay: the rows are the overtime board's money plus the salary, the budget is 3% of the salaries, the round's stage is where it waits", () => {
    const c = { ...ctx("hr", 600), work: [work({ no: "PY001", kind: "round", personId: null, active: ["A09"], passed: ["A01", "A05", "A06", "A08"] }), work({ no: "PY002", kind: "claim", personId: "p11", active: ["B06"] })], kindName: { round: "รอบเลื่อนเงินเดือน", claim: "เบิกเงินสำรองจ่าย" } }
    const bs = blocksOf("pay", c)
    const of = <K extends string>(kind: K) => bs.find((b) => b.kind === kind) as Extract<(typeof bs)[number], { kind: K }>
    const money = (t: string) => Number(t.replace(/[^\d]/g, ""))
    const grid = of("payroll")
    expect(grid.people).toHaveLength(staff.length)
    expect(grid.units.reduce((a, u) => a + u.count, 0)).toBe(staff.length)
    // October to this month, none ahead
    expect(grid.months.map((m) => m.label)).toEqual(["ต.ค. 69", "พ.ย. 69", "ธ.ค. 69"])
    expect(grid.months.findIndex((m) => m.now)).toBe(2)
    for (const p of grid.people) expect(grid.pay[p.id]).toHaveLength(3)
    // the rest of the pay is the allowance of a level that has one, and says what it is
    for (const p of grid.people) expect(Boolean(p.other)).toBe(grid.pay[p.id]![0]!.other > 0)
    expect(grid.people.some((p) => p.other === "เงินประจำตำแหน่ง")).toBe(true)
    // whoever is owed pay comes first; what is owed is a month's times the months, and stays out of what was paid
    const owing = blocksOf("pay", { ...c, scope: [...staff, { ...staff[1]!, id: "s025" }, { ...staff[2]!, id: "s084" }] }).find((b) => b.kind === "payroll") as typeof grid
    expect(owing.people.slice(0, 3).map((p) => p.owed)).toEqual([
      { since: "เม.ย. 2569", months: 9, amount: 640, total: 5760 },
      { since: "ต.ค. 2569", months: 3, amount: 730, total: 2190 },
      undefined,
    ])
    // this month's overtime of everyone is the overtime board's figure of the month
    const ot = blocksOf("overtime", c).find((b) => b.kind === "stats") as Extract<(typeof bs)[number], { kind: "stats" }>
    const otNow = staff.reduce((a, p) => a + grid.pay[p.id]![2]!.ot, 0)
    expect(money(ot.items[0]!.value)).toBe(otNow)
    const stats = of("stats")
    const salaries = staff.reduce((a, p) => a + grid.pay[p.id]![2]!.salary, 0)
    expect(money(stats.items[0]!.value)).toBe(salaries)
    expect(money(stats.items[1]!.value)).toBe(Math.round((salaries * 0.03) / 10) * 10)
    expect(of("steps").items.find((i) => i.state === "now")?.label).toBe("จัดสรรและทดสอบวงเงิน")
    expect(of("alerts").rows.some((r) => r.action?.href === "/work/pay/PY002")).toBe(true)
    const mine = blocksOf("pay", { ...c, role: "emp" })
    const own = mine.find((b) => b.kind === "payroll") as typeof grid
    expect([own.pickable, own.year]).toEqual([false, "2570"])
    expect(own.people.map((p) => p.id)).toEqual(["p05"])
  })

  it("career: the owner's next post with the flow's three checks and one button; สบค. starts from a person's row; the committee has the request first", () => {
    const at = (active: string[], more: Partial<Ctx["work"][number]> = {}) => work({ no: "CP001", kind: "promote", personId: "p05", active, passed: ["A01", "A02", "A03", "A04"], ...more })
    const list = (c: Ctx) => {
      const b = blocksOf("career", c)[0]
      if (b?.kind !== "openings") throw new Error("layout")
      return b
    }
    // p05 is made qualified by the mock: ปฏิบัติงาน six years, so the levels ahead are three, the next one first
    const mine = list({ ...ctx("emp", 600), work: [at(["A07"], { passed: ["A01", "A02", "A03", "A04", "A05"] })] })
    expect(mine.rows.map((r) => r.id)).toEqual(["ชำนาญงาน", "อาวุโส", "ทักษะพิเศษ"])
    expect(mine.rows[0]!.asks.map((a) => a.ok)).toEqual([true, true, true])
    expect(mine.rows[0]!.action).toEqual({ label: "ยื่นคำขอรับการประเมิน", href: "/work/career/CP001", main: true })
    expect(mine.rows.slice(1).every((r) => !r.action && r.note)).toBe(true)
    expect(list({ ...ctx("emp", 600), work: [at(["A09"])] }).rows[0]!.action).toEqual({ label: "ติดตามคำขอ", href: "/work/career/CP001" })
    expect(list({ ...ctx("emp", 600), work: [] }).rows[0]).toMatchObject({ note: "รอ สบค. เปิดการตรวจคุณสมบัติ" })

    // by the criteria สบค. set on their own request, three rounds leave one side short, and the row says so
    const short = list({ ...ctx("emp", 600), work: [at(["A06"], { values: { จำนวนรอบติดต่อกัน: "3 รอบ" } })] }).rows[0]!
    expect(short.asks.map((a) => a.ok)).toEqual([true, false, true])
    expect([short.tag!.text, short.action!.label]).toEqual(["ยังขาดคุณสมบัติ", "ดูคุณสมบัติที่ยังขาด"])

    const hr = list({ ...ctx("hr", 600), work: [at(["A07"])] })
    expect(hr.rows[0]).toMatchObject({ id: "p05", action: { label: "ดูคำขอ" } })
    // everyone whose level has one after it by time served is in one tab and one level of the card
    expect(hr.rows).toHaveLength(staff.filter((s) => ["ปฏิบัติงาน", "ชำนาญงาน", "ปฏิบัติการ", "ชำนาญการ", "ชำนาญการพิเศษ"].includes(s.level)).length)
    expect(hr.rows.every((r) => hr.tabs!.some((t) => t.key === r.tab) && hr.about.groups!.some((g) => g.key === r.group))).toBe(true)
    const ready = hr.rows.filter((r) => r.tab === "ready" && r.id !== "p05")
    expect(ready.length).toBeGreaterThan(0)
    expect(ready.every((r) => r.action?.href === `/work/career/new/promote?person=${r.id}`)).toBe(true)
    expect(hr.rows.filter((r) => r.tab !== "ready").every((r) => !r.action)).toBe(true)
    // the time is served but a result falls short: a tab of its own, and no start
    expect(hr.rows.filter((r) => r.tab === "short").every((r) => r.asks[0]!.ok && !r.asks[1]!.ok && r.note)).toBe(true)
    // only สบค. starts the work
    expect(list({ ...ctx("div", 600), work: [] }).rows.every((r) => !r.action)).toBe(true)
    expect(list({ ...ctx("board", 600), work: [at(["A09"])] }).rows[0]!.action).toEqual({ label: "ดำเนินการคำขอ", href: "/work/career/CP001", main: true })
    // once the order is made, no new check is offered; a request not agreed to may begin again
    const over = (passed: string[]) => list({ ...ctx("hr", 600), work: [at([], { open: false, passed })] }).rows.find((r) => r.id === "p05")!
    expect(over(["A09", "A11", "A12", "A13"])).toMatchObject({ tag: { text: "มีคำสั่งเลื่อนระดับแล้ว" }, action: { label: "ดูคำขอ" } })
    expect(over(["A09", "A10"]).action?.label).toBe("เริ่มตรวจคุณสมบัติ")
  })

  it("workforce: the figures add up to the chart, and the plan furthest on stands at the box it waits at", () => {
    // M9A 1.2.0: one plan waits at the executive's approval (W07), a later one at สบค.'s plan (W04)
    const atApproval = work({ no: "WF001", kind: "plan", active: ["W07"], passed: ["W01", "W02", "W03", "W04", "W05", "W06"] })
    const atPlan = work({ no: "WF002", kind: "plan", active: ["W04"], passed: ["W01", "W02", "W03"] })
    const c = { ...ctx("hr", 600), work: [atPlan, atApproval], kindName: { plan: "แผนและคำขอใช้กรอบอัตรากำลัง" } }
    const blocks = blocksOf("workforce", c)
    const figures = blocks[0]
    const steps = blocks.at(-1)
    if (figures?.kind !== "figures" || steps?.kind !== "steps") throw new Error("layout")
    const v = (label: string) => Number(figures.items.find((i) => i.label === label)!.value)
    expect(v("ตำแหน่งตามกรอบ")).toBe(42)
    expect(v("มีผู้ครอง") + v("ตำแหน่งว่าง")).toBe(42)
    expect([v("ว่างพร้อมสรรหา"), v("ยังสรรหาไม่ได้")]).toEqual([1, 1])
    expect(steps.items.find((i) => i.state === "now")?.label).toBe("อนุมัติกรอบอัตรากำลัง")
    expect(steps.subtitle).toContain("WF001")
  })

  it("workforce: every vacant post is listed once with what can be done about it, and only who may start one is offered to", () => {
    const base = ctx("hr", 600)
    const posts: Ctx["posts"] = [...base.posts, { ...base.posts.at(-2)!, no: "902", vacancy: "recruiting", caseNo: "R007" }]
    const lists = (role: Ctx["role"]) => blocksOf("workforce", { ...base, role, posts }).filter((b) => b.kind === "list")
    const [ready, recruiting, blocked] = lists("hr")
    expect(ready!.rows.map((r) => r.action?.href)).toEqual(["/recruitment/cases/new?position=900"])
    expect(recruiting!.rows.map((r) => r.action)).toEqual([{ label: "งานสรรหา R007", href: "/recruitment/R007" }])
    expect(blocked!.rows.map((r) => [r.note, r.action?.href])).toEqual([["ยังไม่มีงบประมาณจ้าง", "/org?unit=sbk4a#org-unit-panel"]])
    // the figures on top lead to the lists they count
    const figures = blocksOf("workforce", { ...base, posts })[0]
    if (figures?.kind !== "figures") throw new Error("layout")
    expect(figures.items.slice(3).map((i) => [i.value, i.link?.href])).toEqual([["1", `#${ready!.anchor}`], ["1", `#${recruiting!.anchor}`], ["1", `#${blocked!.anchor}`]])
    // who cannot start one reads the names; the card's own title already says they are ready
    expect(lists("head")[0]!.rows.map((r) => [r.action, r.tag])).toEqual([[undefined, undefined]])
    // the bars count the same posts, and each opens the chart at its own unit
    const bars = blocksOf("workforce", { ...base, posts }).find((b) => b.kind === "bars")!
    expect(bars.items.reduce((a, i) => a + i.value, 0)).toBe(3)
    expect(bars.items.map((i) => i.href)).toEqual(["/org?unit=sbc&vacant=1#structure", "/org?unit=sbk&vacant=1#structure"])
  })

  it("relocate: the owner sees their request's step and the posts its form offers", () => {
    const t = (no: string, group: string) => ({ no, title: "ตำแหน่งทดสอบ", unit: "ส่วนบริหารงานบุคคล", text: "", group })
    const c = { ...ctx("emp", 600), work: [work({ no: "TR001", kind: "request", personId: "p05", active: ["T02"], passed: ["T01A"] })], targets: [t("900", OPEN), t("102", SWAP)] }
    const [spot, , list] = blocksOf("relocate", c)
    if (spot?.kind !== "spot" || list?.kind !== "list") throw new Error("layout")
    expect(spot.value).toBe("สบค. จำแนกประเภท")
    expect(list.rows.map((r) => [r.sub, r.tag?.text])).toEqual([["เลขที่ 900 · ส่วนบริหารงานบุคคล", "ว่าง"], ["เลขที่ 102 · ส่วนบริหารงานบุคคล", "ย้ายสับเปลี่ยน"]])
    expect(list.subtitle).toContain("ตำแหน่งว่าง 1 · ระดับเดียวกันสำหรับย้ายสับเปลี่ยน 1")
    // with nothing in their own line, the list says it is of another
    const [, , other] = blocksOf("relocate", { ...c, targets: [t("901", "ตำแหน่งว่างสายงานอื่น")] })
    expect(other).toMatchObject({ title: "ตำแหน่งว่างสายงานอื่นในระดับของคุณ", subtitle: "สายงานเดียวกันไม่มีตำแหน่งที่หน่วยงานอื่น" })
    // and once they have reported, that the chart and the record followed
    const done = work({ no: "TR001", kind: "request", personId: "p05", open: false, active: [], passed: ["T01A", "T02", "T09", "T10", "T11", "T12", "T13", "T14", "T15", "T16"] })
    expect(blocksOf("relocate", { ...c, work: [done] })[0]).toMatchObject({ value: "ย้ายแล้ว", caption: "ปรับผังองค์กรและทะเบียนประวัติแล้ว" })
  })

  it("a person who has gone reads that they have, on every system's page", () => {
    const [only] = goneBoard({ id: "p05", status: "โอนไปส่วนราชการอื่น" }).blocks
    expect(only!.block).toMatchObject({ kind: "spot", value: "โอนไปส่วนราชการอื่น", action: { href: "/people/p05" } })
  })

  it("relocate: a request's line is read from the boxes it reached, and one ended without an order was refused", () => {
    const moved = work({ no: "TR001", kind: "request", personId: "p05", active: ["T12"], passed: ["T01A", "T02", "T09", "T10", "T11"] })
    const refusedOne = work({ no: "TR001", kind: "request", personId: "p05", open: false, active: [], passed: ["T01A", "T02", "T03", "T07", "T08", "T06", "T12"] })
    const [, , , bars] = blocksOf("relocate", { ...ctx("hr", 600), work: [moved] })
    if (bars?.kind !== "bars") throw new Error("layout")
    expect(bars.items.find((i) => i.label === "ย้ายภายในกรม")!.value).toBeGreaterThanOrEqual(1)
    const [spot] = blocksOf("relocate", { ...ctx("emp", 600), work: [refusedOne] })
    if (spot?.kind !== "spot") throw new Error("layout")
    expect([spot.value, spot.facts.at(-1)?.value]).toEqual(["ไม่อนุมัติ", "ส่งโอน"])
  })

  // one person's month beside the time and leave pages (the lead's reference of 22 Dec 2026)
  it("person month: the role's own people only, the civil servant only themselves", () => {
    expect(personMonth(ctx("emp", 10 * 60), "p05")?.self).toBe(true)
    expect(personMonth(ctx("emp", 10 * 60), "p11")).toBeNull()
    expect(personMonth(ctx("hr", 10 * 60), "p11")?.self).toBe(false)
    expect(personMonth(ctx("hr", 10 * 60), "nobody")).toBeNull()
    expect(personMonth({ ...ctx("div", 10 * 60), scope: staff.slice(0, 10) }, "p30")).toBeNull()
  })

  it("person month: the whole month newest first, the days ahead unstamped; six figures against the month before; the arrows follow the roster", () => {
    const c = ctx("hr", 10 * 60)
    const m = personMonth(c, "p05")!
    expect(m.days.length).toBe(31)
    expect(m.days[0]!.date).toBe("2026-12-31")
    expect(m.days.at(-1)!.date).toBe("2026-12-01")
    // ahead of today: working days without a stamp, weekends, and the year's last day by name
    const ahead = m.days.filter((d) => d.date > "2026-12-21")
    expect(ahead.every((d) => d.in === null && d.out === null && ["FUT", "HD", "PH"].includes(d.code))).toBe(true)
    expect(m.days.find((d) => d.date === "2026-12-31")).toMatchObject({ code: "PH", name: "วันสิ้นปี" })
    expect(m.days.find((d) => d.date === "2026-12-10")).toMatchObject({ code: "PH", name: "วันรัฐธรรมนูญ" })
    // the open request to correct the time sits on the latest day with a stamp missing
    const missing = m.days.filter((d) => d.code === "MI" || d.code === "MO")
    expect(missing[0]!.mark).toEqual({ text: "ขอแก้ไขเวลาแล้ว · X001", tone: "warn", href: "/work/time/X001" })
    // and on that day only: not in another month
    expect(m.days.filter((d) => d.mark?.href === "/work/time/X001")).toHaveLength(1)
    expect(personMonth(c, "p05", "2026-11")!.days.some((d) => d.mark)).toBe(false)
    expect(m.figures).toHaveLength(6)
    for (const f of m.figures.slice(0, 5)) expect(f.delta?.text).toMatch(/จากเดือนก่อน|เท่ากับเดือนก่อน/)
    // the owner's seeded month: late on the 3rd and 12th working day, sick on the 6th, no stamp out on the 9th
    expect(m.figures[1]!.value).toBe(String(m.days.filter((d) => d.code === "PL").length))
    expect(m.days.find((d) => d.code === "PL")!.tag?.text).toMatch(/^สาย \d+ นาที$/)
    expect(m.days.find((d) => d.code === "LV")!.name).toBe("ลาป่วย")
    expect(m.fixes.map((f) => f.no)).toEqual(["X001"])
    expect(m.start?.href).toBe("/work/time/new/proxy?person=p05")
    const order = rosterOrder(c).map((x) => x.p.id)
    expect(m.at).toEqual({ index: order.indexOf("p05") + 1, total: 40, prev: order[order.indexOf("p05") - 1] ?? null, next: order[order.indexOf("p05") + 1] ?? null })
    expect(m.month).toMatchObject({ key: "2026-12", label: "ธันวาคม 2569", next: null, prev: "2026-11" })
  })

  it("person month: a past month is whole, a month ahead or too far back is this month", () => {
    const c = ctx("emp", 10 * 60)
    const nov = personMonth(c, "p05", "2026-11")!
    expect(nov.days).toHaveLength(30)
    expect(nov.days.some((d) => d.code === "FUT")).toBe(false)
    expect(nov.month.next).toBe("2026-12")
    expect(nov.now).toBeUndefined()
    expect(personMonth(c, "p05", "2027-01")!.month.key).toBe("2026-12")
    expect(personMonth(c, "p05", "2024-01")!.month.key).toBe("2026-12")
    expect(personMonth(c, "p05", "2025-12")!.month.prev).toBeNull()
    expect(personMonth(c, "p05")!.start?.href).toBe("/work/time/new/fix")
  })

  it("person month: a leave request still waiting sits on the working days ahead", () => {
    const c = { ...ctx("emp", 10 * 60), related: [{ no: "LV001", kind: "sick", personId: "p05", open: true, active: ["A06"], passed: [], startedAt: "2026-12-21" }, { no: "LV010", kind: "cancel", personId: "p05", open: true, active: ["L02"], passed: [], startedAt: "2026-12-21" }] }
    const marked = personMonth(c, "p05")!.days.filter((d) => d.mark)
    expect(marked.map((d) => [d.date, d.mark!.href])).toContainEqual(["2026-12-22", "/work/leave/LV001"])
    expect(marked.some((d) => d.mark!.href.endsWith("LV010"))).toBe(false)
  })

  it("person month and the owner's list: a leave that recorded its days sits on them, by its own name", () => {
    const leave = { name: "ลาพักผ่อน", from: "2026-12-28", to: "2026-12-29", days: "2 วันทำการ", allowed: false }
    const asked = { no: "LV001", kind: "sick", personId: "p05", open: true, active: ["A06"], passed: ["A02"], startedAt: "2026-12-21", leave }
    const plainOne = { no: "LV007", kind: "study", personId: "p05", open: true, active: ["E11"], passed: ["E05", "E06"], startedAt: "2026-12-21", leave: { allowed: true } }
    const marked = personMonth({ ...ctx("emp", 10 * 60), related: [asked, plainOne] }, "p05")!.days.filter((d) => d.mark && d.mark.href.startsWith("/work/leave/"))
    expect(marked.map((d) => [d.date, d.mark!.text])).toEqual([
      ["2026-12-29", "ลาพักผ่อน · รออนุญาต"],
      ["2026-12-28", "ลาพักผ่อน · รออนุญาต"],
      ["2026-12-22", "ลาศึกษา ฝึกอบรม · อนุญาตแล้ว"],
    ])
    const list = blocksOf("leave", { ...ctx("emp", 10 * 60), work: [asked, plainOne] }).find((b) => b.kind === "list")!
    expect(list.rows.slice(0, 2).map((r) => [r.title, r.sub, r.tag?.text, r.href])).toEqual([
      ["ลาพักผ่อน", "28 ธ.ค. 2569 – 29 ธ.ค. 2569 · 2 วันทำการ · LV001", "ระหว่างพิจารณา", "/work/leave/LV001"],
      ["study", "ยื่นเมื่อ 21 ธ.ค. 2569 · LV007", "อนุญาตแล้ว", "/work/leave/LV007"],
    ])
  })

  it("time: สบค. sees everyone in the roster, each row opening the person", () => {
    const b = BOARDS.time!(ctx("hr", 10 * 60))
    const roster = b.blocks.map((x) => x.block).find((x) => x.kind === "roster")
    expect(roster?.kind === "roster" && roster.rows.length).toBe(40)
    expect(roster?.kind === "roster" && roster.rows[0]!.href).toMatch(/^\/work\/time\?person=p\d+$/)
  })
})
