import { describe, expect, it } from "vitest"
import { bangkokNow, isWorkday, stampOf } from "./board.data"
import { BOARDS, type Ctx, type Staff } from "./boards"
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
    ...staff.map((s, i) => ({ no: String(100 + i), title: "ตำแหน่งทดสอบ", fullTitle: s.post, level: s.level, unitId: s.unitId, unit: s.unit, holder: s.id, vacancy: null, blockKind: null })),
    { no: "900", title: "ตำแหน่งทดสอบ", fullTitle: "ตำแหน่งทดสอบ", level: "ปฏิบัติการ", unitId: "sbc1", unit: "ส่วนบริหารงานบุคคล", holder: null, vacancy: "ready", blockKind: null },
    { no: "901", title: "ตำแหน่งทดสอบ", fullTitle: "ตำแหน่งทดสอบ", level: "ชำนาญการ", unitId: "sbk4a", unit: "ฝ่ายสารบรรณ", holder: null, vacancy: "blocked", blockKind: "budget" },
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

  it("overtime: the person's month adds up, and the executive's figure counts the requests at B06", () => {
    const mine = blocksOf("overtime", { ...ctx("emp", 600), work: [work({ no: "OT001", kind: "request", personId: "p05", active: ["B09"], passed: ["B02", "B03", "B05", "B06", "B08"] })], kindName: { request: "คำขออนุมัติปฏิบัติงานนอกเวลาราชการ" } })
    const [spot, list, steps] = mine
    if (spot?.kind !== "spot" || list?.kind !== "list" || steps?.kind !== "steps") throw new Error("layout")
    expect(spot.action?.href).toBe("/work/overtime/OT001")
    expect(steps.items.find((i) => i.state === "now")?.label).toBe("ปฏิบัติงานและลงเวลา")
    const paid = list.rows.filter((r) => r.tag?.tone === "ok").reduce((a, r) => a + Number(r.tag!.text.replace(/[^\d]/g, "")), 0)
    expect(Number(spot.value.replace(/[^\d]/g, ""))).toBe(paid)
    const head = { ...ctx("head", 600), work: [work({ no: "OT002", kind: "request", personId: "p11", active: ["B06"] }), work({ no: "OT003", kind: "request", personId: "p12", active: ["B11"] })], kindName: {} }
    const [hs] = blocksOf("overtime", head)
    if (hs?.kind !== "spot") throw new Error("layout")
    expect(Number(hs.value)).toBeGreaterThanOrEqual(1)
    expect(hs.action?.href).toBe("/work/overtime/OT002")
  })

  it("workforce: the figures add up to the chart, and the plan stands at the box it waits at", () => {
    const c = { ...ctx("hr", 600), work: [work({ no: "WF002", kind: "plan", active: ["W10"], passed: ["W07", "W08", "W09"] })], kindName: { plan: "แผนและคำขอใช้กรอบอัตรากำลัง" } }
    const [figures, , steps] = blocksOf("workforce", c)
    if (figures?.kind !== "figures" || steps?.kind !== "steps") throw new Error("layout")
    const v = (label: string) => Number(figures.items.find((i) => i.label === label)!.value)
    expect(v("ตำแหน่งตามกรอบ")).toBe(42)
    expect(v("มีผู้ครอง") + v("ตำแหน่งว่าง")).toBe(42)
    expect([v("ว่างพร้อมสรรหา"), v("ยังสรรหาไม่ได้")]).toEqual([1, 1])
    expect(steps.items.find((i) => i.state === "now")?.label).toBe("อนุมัติกรอบอัตรากำลัง")
  })

  it("relocate: the owner sees their request's step and the vacant posts of their line elsewhere", () => {
    const c = { ...ctx("emp", 600), work: [work({ no: "TR001", kind: "request", personId: "p05", active: ["T02"], passed: ["T01"] })] }
    const [spot, , list] = blocksOf("relocate", c)
    if (spot?.kind !== "spot" || list?.kind !== "list") throw new Error("layout")
    expect(spot.value).toBe("สบค. จำแนกประเภท")
    // post 900 is ready in another unit and comes first; 901 is blocked; then posts of p05's level held in other units
    expect(list.rows[0]).toMatchObject({ sub: "เลขที่ 900 · ส่วนบริหารงานบุคคล", tag: { text: "ว่าง" } })
    expect(list.rows.some((r) => r.sub.startsWith("เลขที่ 901"))).toBe(false)
    const swaps = list.rows.slice(1)
    expect(swaps.length).toBeGreaterThan(0)
    expect(swaps.every((r) => r.tag?.text === "ย้ายสับเปลี่ยน" && r.sub.endsWith("ส่วนบริหารงานบุคคล"))).toBe(true)
  })

  it("relocate: a request's line is read from the boxes it reached, and one ended without an order was refused", () => {
    const moved = work({ no: "TR001", kind: "request", personId: "p05", active: ["T12"], passed: ["T01", "T02", "T09", "T10", "T11"] })
    const refusedOne = work({ no: "TR001", kind: "request", personId: "p05", open: false, active: [], passed: ["T01", "T02", "T03", "T07", "T08", "T06", "T12"] })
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

  it("time: สบค. sees everyone in the roster, each row opening the person", () => {
    const b = BOARDS.time!(ctx("hr", 10 * 60))
    const roster = b.blocks.map((x) => x.block).find((x) => x.kind === "roster")
    expect(roster?.kind === "roster" && roster.rows.length).toBe(40)
    expect(roster?.kind === "roster" && roster.rows[0]!.href).toMatch(/^\/work\/time\?person=p\d+$/)
  })
})
