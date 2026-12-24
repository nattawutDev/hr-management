import { describe, expect, it } from "vitest"
import { type WorkState, act, graphOf, start } from "../engine"
import { type PaperCtx, papersOf, postTitle } from "../papers"
import { SYSTEMS } from "../systems"
import { CHECKS, type Climber, F, SEND_BACK, SEND_ON, careerCheck, careerInput, careerOutcome, careerStages, careerStep, criteriaOf, pathsOf, standingOf } from "./career"

const DAY = "2026-12-24"
const me: Climber = { id: "p05", post: postTitle("เจ้าพนักงานธุรการ", "ชำนาญงาน"), level: "ชำนาญงาน", education: "ประกาศนียบัตรวิชาชีพชั้นสูง" }
const g = graphOf(SYSTEMS.career)
const kind = SYSTEMS.career.kinds[0]!
// the demo's person as the evaluation's seed leaves them: ดีมาก in the newest round
const results = { "2569-2": "ดีมาก" }

const ctxOf = (s: Pick<WorkState, "log" | "values">, done = false): PaperCtx => ({
  no: "CP009", kind: "promote", kindName: "เลื่อนระดับ", person: { id: me.id, name: "นางสุภาวดี แก้วมณีโชติ", title: me.post, unit: "ฝ่ายสารบรรณ", level: me.level, postNo: "211", education: me.education }, roster: [], values: s.values, results, today: DAY, done,
  day: (b) => s.log.findLast((e) => e.box === b)?.at ?? DAY, passed: (b) => s.log.some((e) => e.box === b), choice: (b) => s.log.findLast((e) => e.box === b)?.choice,
})
/** One press, by the same two steps the service takes: what was sent is checked, and A05 is worked out. */
const press = (s: WorkState, role: Parameters<typeof act>[2], box: string, input: { choice?: string; values?: Record<string, string> } = {}) => {
  const c = ctxOf(s)
  const values = careerInput(box, input.choice, input.values ?? {}, c)
  return act(g, s, role, DAY, { box, choice: input.choice, values, checks: { A05: careerCheck(c) } }, kind)
}
/** What a step's form sends when nothing is changed on it. */
const asGiven = (s: WorkState, box: string) => Object.fromEntries(careerStep(box, ctxOf(s), s.log)!.fields.filter((f) => f.kind !== "auto").map((f) => [f.key, f.value]))
const begin = (rounds = "2 รอบ") => press(start(g, kind, "hr", DAY, { values: { [F.result]: "ดีมาก", [F.rounds]: rounds } }), "hr", "A02", { values: { [F.round]: "1/2570" } })
const refused = (f: () => unknown) => {
  try {
    f()
  } catch (e) {
    return (e as { code: string }).code
  }
  return "taken"
}

describe("where a person stands", () => {
  it("counts the newest rounds the criteria ask for, by the evaluation's own result where it has one", () => {
    const two = standingOf(me, DAY, { result: "ดีมาก", rounds: 2 }, results)
    expect(two.rounds.map((r) => [r.label, r.result, r.counted])).toEqual([["รอบที่ 2/2569", "ดีมาก", true], ["รอบที่ 1/2569", "ดีเด่น", true], ["รอบที่ 2/2568", "ดี", false], ["รอบที่ 1/2568", "ดีมาก", false]])
    expect([two.ok, two.gaps]).toEqual([true, []])
    const three = standingOf(me, DAY, { result: "ดีมาก", rounds: 3 }, results)
    expect(three.ok).toBe(false)
    expect(three.gaps).toEqual(["ผลการประเมินต่ำกว่าระดับดีมาก: รอบที่ 2/2568 ได้ดี"])
    expect(standingOf(me, DAY, { result: "ดี", rounds: 3 }, results).ok).toBe(true)
    expect(standingOf(me, DAY, { result: "ดีมาก", rounds: 2 }, { "2569-2": "พอใช้" }).ok).toBe(false)
  })
  it("asks ปฏิบัติการ for the years of their degree: 6, 4, 2", () => {
    const need = (education: string) => standingOf({ id: "x", post: "นิติกรปฏิบัติการ", level: "ปฏิบัติการ", education }, DAY, criteriaOf()).up!.need
    expect([need("นิติศาสตรบัณฑิต"), need("นิติศาสตรมหาบัณฑิต"), need("นิติศาสตรดุษฎีบัณฑิต")]).toEqual([6, 4, 2])
  })
  it("opens the next level in the line and its kin, and keeps the level after closed", () => {
    const s = standingOf(me, DAY, criteriaOf(), results)
    expect(pathsOf(me, s).map((p) => [p.to, p.ok])).toEqual([["เจ้าพนักงานธุรการอาวุโส", true], ["เจ้าพนักงานพัสดุอาวุโส", true], ["เจ้าพนักงานธุรการทักษะพิเศษ", false]])
    expect(pathsOf(me, standingOf(me, DAY, criteriaOf({ [F.rounds]: "3 รอบ" }), results)).every((p) => !p.ok && p.why)).toBe(true)
  })
  it("says why someone at the top of their track has nowhere to go, and never fails on them", () => {
    const s = standingOf({ id: "x", post: "รองปลัดกระทรวงการคลัง", level: "บริหาร ระดับสูง", education: "" }, DAY, criteriaOf())
    expect([s.ok, s.up, s.gaps.length]).toEqual([false, null, 2])
  })
})

describe("a request, from the criteria to the order", () => {
  it("the system checks the three sides by itself and opens the request to its owner", () => {
    const s = begin()
    expect(s.active).toEqual(["A07"])
    expect(s.log.find((e) => e.box === "A05")).toMatchObject({ auto: true, by: "sys", choice: "ครบถ้วน" })
  })
  it("by three rounds the same person lacks one side: they are told what, and the request ends there", () => {
    let s = begin("3 รอบ")
    expect(s.active).toEqual(["A06"])
    expect(careerStep("A06", ctxOf(s), s.log)!.step!.gaps).toHaveLength(1)
    s = press(s, "emp", "A06")
    expect(s.status).toBe("done")
    expect(careerOutcome(ctxOf(s, true), false)).toMatchObject({ tone: "warn" })
    expect(careerStages(s.active, s.log, false).map((x) => x.state)).toEqual(["done", "next", "next", "next", "next"])
  })
  it("is refused until every part of it is there", () => {
    const s = begin()
    const v = asGiven(s, "A07")
    const send = (more: Record<string, string>) => refused(() => press(s, "emp", "A07", { values: { ...v, ...more } }))
    expect(send({ [F.to]: "เจ้าพนักงานธุรการทักษะพิเศษ" })).toBe("path_required")
    expect(send({ [F.own]: "" })).toBe("own_required")
    expect(send({ [F.own]: "มีข้อมูลที่ขอแก้ไข" })).toBe("wrong_required")
    expect(send({ [F.summary]: " " })).toBe("work_required")
    expect(send({ [F.share]: "0" })).toBe("share_rule")
    expect(send({ [F.share]: "101" })).toBe("share_rule")
    expect(send({ [F.ideaFile]: "" })).toBe("file_required")
    expect(send({})).toBe("taken")
  })
  it("goes back to its owner with what to correct, as often as it takes, and on once every point passes", () => {
    let s = begin()
    s = press(s, "emp", "A07", { values: { ...asGiven(s, "A07"), [F.to]: "เจ้าพนักงานพัสดุอาวุโส" } })
    expect(s.active).toEqual(["A08"])
    const all = asGiven(s, "A08")
    expect(refused(() => press(s, "hr", "A08", { choice: SEND_ON, values: { ...all, [CHECKS[2]!.key]: "ไม่ผ่าน" } }))).toBe("checks_rule")
    expect(refused(() => press(s, "hr", "A08", { choice: SEND_BACK, values: all }))).toBe("back_required")
    s = press(s, "hr", "A08", { choice: SEND_BACK, values: { ...all, [CHECKS[2]!.key]: "ไม่ผ่าน", [F.back]: "แนบหลักฐานสัดส่วน" } })
    expect(s.active).toEqual(["A07"])
    const again = careerStep("A07", ctxOf(s), s.log)!
    expect(again.step!.returned).toBe("แนบหลักฐานสัดส่วน")
    // the form opens as it was sent, the post asked for included
    expect(again.fields.find((f) => f.key === F.to)!.value).toBe("เจ้าพนักงานพัสดุอาวุโส")
    s = press(s, "emp", "A07", { values: { ...asGiven(s, "A07"), [F.share]: "80" } })
    s = press(s, "hr", "A08", { choice: SEND_ON, values: asGiven(s, "A08") })
    expect(s.active).toEqual(["A09"])
    const decide = careerStep("A09", ctxOf(s), s.log)!.step!
    expect([decide.request!.share, decide.request!.to, decide.review.every((r) => r.ok)]).toEqual(["80", "เจ้าพนักงานพัสดุอาวุโส", true])
    // what the owner wrote stays as written: no answer of a later step is kept under the same name
    const wrote = s.log.findLast((e) => e.box === "A07")!.values!
    expect([decide.request!.title, decide.request!.summary, decide.request!.idea]).toEqual([wrote[F.title], wrote[F.summary], wrote[F.idea]])
    const later = s.log.filter((e) => e.box !== "A07").flatMap((e) => Object.keys(e.values ?? {}))
    expect(later.filter((key) => key in wrote)).toEqual([])
    const paper = papersOf("career", "A09", ctxOf(s))
    expect(decide.request!.files.filter((f) => f.doc).every((f) => paper.some((d) => d.label === f.doc))).toBe(true)

    s = press(s, "board", "A09", { choice: "เห็นชอบ" })
    expect(s.status).toBe("done")
    const end = careerOutcome(ctxOf(s, true), false)!
    expect(end).toMatchObject({ tone: "ok", title: "เลื่อนและแต่งตั้งให้ดำรงตำแหน่งเจ้าพนักงานพัสดุอาวุโส" })
    const order = papersOf("career", "A11", ctxOf(s, true))[0]!
    expect(order.body.join(" ")).toContain("เจ้าพนักงานพัสดุอาวุโส")
    // the page and the order say the same number
    expect(end.note).toContain(order.no.replace(/^ที่\s*/, ""))
  })
  it("a refusal needs its reason, and the owner reads it", () => {
    let s = begin()
    s = press(s, "emp", "A07", { values: asGiven(s, "A07") })
    s = press(s, "hr", "A08", { choice: SEND_ON, values: asGiven(s, "A08") })
    expect(refused(() => press(s, "board", "A09", { choice: "ไม่เห็นชอบ" }))).toBe("reason_required")
    s = press(s, "board", "A09", { choice: "ไม่เห็นชอบ", values: { [F.reason]: "ผลงานยังไม่ถึงระดับ" } })
    expect([s.status, s.log.some((e) => e.box === "A10"), s.log.some((e) => e.box === "A13")]).toEqual(["done", true, false])
    expect(careerOutcome(ctxOf(s, true), false)).toMatchObject({ tone: "warn", note: "เหตุผล: ผลงานยังไม่ถึงระดับ" })
    expect(careerStages(s.active, s.log, false).at(-1)!.state).toBe("next")
  })
  it("work begun when the owner chose the result of their own check still opens its papers", () => {
    const old = ctxOf({ values: {}, log: [{ box: "A07", by: "emp", at: DAY }] })
    expect(papersOf("career", "A09", old).map((d) => d.label)).toEqual(["แบบตรวจสอบคุณสมบัติ", "ผลงาน", "ข้อเสนอแนวคิด"])
    expect(careerStep("A09", old, [])!.step!.request!.files).toEqual([])
  })
})
