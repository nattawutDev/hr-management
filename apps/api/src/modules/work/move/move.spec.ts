import { describe, expect, it } from "vitest"
import type { PositionDto } from "@mofhr/contracts"
import { type EndCtx, type Was, endOf, mayEnd, refusedOutcome } from "../effects"
import { act, graphOf, reach, start, who } from "../engine"
import type { PaperCtx } from "../papers"
import { papersOf, postTitle } from "../papers"
import { SYSTEMS } from "../systems"
import { fieldOf, plain } from "../work.service"
import { AGENCIES, AWAY, K, type MoveForm, OPEN, STRANGER, SWAP, WITHIN, approveProblem, chosen, fromTo, lineOf, moveFields, moveInput, moveSample, openPosts, postText, readPost, targets, titleAt } from "./move"

const DAY = "2026-12-24"
type Hold = { id: string; name: string } | null
const post = (no: string, title: string, level: string, unitId: string, holder: Hold = null, more: Partial<PositionDto> = {}): PositionDto => ({
  no, title, level, fullTitle: postTitle(title, level), roleTitle: null, unitId, unitName: `หน่วย ${unitId}`,
  occupant: holder && { ...holder, avatarUrl: null, status: "รับราชการ" },
  caseNo: null, blockNote: null, changeNo: null, vacancy: holder ? null : "ready", blockKind: null, abolishedBy: null, heldFor: null, ...more,
})
const CLERK = "เจ้าพนักงานธุรการ"
const ME = { id: "p05", name: "นางสุภาวดี แก้วมณีโชติ" }
const OTHER = { id: "s01", name: "นายทดสอบ คนที่หนึ่ง" }
const mine = post("211", CLERK, "ชำนาญงาน", "sbk4a", ME)
const POSTS: PositionDto[] = [
  mine,
  post("212", CLERK, "ปฏิบัติงาน", "sbk4a"), // vacant, but in the unit they are in
  post("151", CLERK, "ชำนาญงาน", "kpr", OTHER), // held at their level: a swap
  post("152", CLERK, "ปฏิบัติงาน", "kpr", { id: "s02", name: "นายทดสอบ คนที่สอง" }), // held at another level: no swap
  post("300", CLERK, "ปฏิบัติงาน", "sts1"), // vacant in their line and range
  post("301", CLERK, "ชำนาญงาน", "sts1", null, { vacancy: "recruiting", caseNo: "R009" }),
  post("302", CLERK, "ชำนาญงาน", "sts1", null, { vacancy: "blocked", blockKind: "move", blockNote: "กันไว้", heldFor: "TR009" }),
  post("303", CLERK, "อาวุโส", "sts1"),
  post("400", "เจ้าพนักงานการเงินและบัญชี", "ปฏิบัติงาน", "sbk2b"), // vacant in another line
  post("500", "นักวิชาการเงินและบัญชี", "ปฏิบัติการ", "sbk2b"),
]
const g = graphOf(SYSTEMS.relocate)
const asksOf = (box: string) => (g.screens.get(box)?.fields ?? []).map((f) => fieldOf(plain(f)))
const form = (box: string, over: Partial<MoveForm> = {}): MoveForm => ({ kind: "request", box, line: "move", me: mine, posts: POSTS, values: {}, ...over })
const fields = (c: MoveForm) => moveFields(asksOf(c.box), c)
const text = (no: string) => { const p = POSTS.find((x) => x.no === no)!; return postText(p, p.occupant?.name) }

describe("which posts a move may go to", () => {
  it("offers the vacant posts of the person's line in other units first, then the holders of the same post to swap with", () => {
    expect(targets(mine, POSTS).map((t) => [t.no, t.group])).toEqual([["300", OPEN], ["151", SWAP]])
  })
  it("offers vacant posts of other lines in the person's range only where their own line has none", () => {
    const list = targets(mine, POSTS.filter((p) => !["300", "151"].includes(p.no)))
    expect(list.map((t) => t.no)).toEqual(["400"])
    expect(targets(mine, [mine])).toEqual([])
    expect(targets(undefined, POSTS)).toEqual([])
  })
  it("takes somebody of another agency into vacant posts only", () => {
    expect(openPosts(POSTS).map((t) => t.no)).toEqual(["212", "300", "303", "400", "500"])
  })
  it("reads a post back from the words it was picked by, and nothing from words typed before posts were picked", () => {
    expect(readPost(text("151"))).toEqual({ no: "151", title: "เจ้าพนักงานธุรการชำนาญงาน", unit: "หน่วย kpr", holder: OTHER.name })
    expect(readPost(text("300"))?.holder).toBeNull()
    for (const old of [undefined, "", "ทดสอบ", "206", "เลขที่ 206", "เจ้าพนักงานธุรการ → นิติกร"]) expect(readPost(old), old).toBeNull()
  })
  it("writes a post with the level of whoever takes it, inside one range only", () => {
    expect(titleAt("เจ้าพนักงานธุรการปฏิบัติงาน", "ชำนาญงาน")).toBe("เจ้าพนักงานธุรการชำนาญงาน")
    expect(titleAt("นิติกรปฏิบัติการ", "ชำนาญการ")).toBe("นิติกรชำนาญการ")
    expect(titleAt("นิติกรชำนาญการพิเศษ", "ชำนาญการพิเศษ")).toBe("นิติกรชำนาญการพิเศษ")
    expect(titleAt("เจ้าพนักงานธุรการอาวุโส", "ชำนาญงาน")).toBe("เจ้าพนักงานธุรการอาวุโส")
  })
})

describe("the forms of a move", () => {
  it("stand on the flow's own fields", () => {
    const listed = new Set([...g.screens.values()].flatMap((s) => s.fields.map(plain)))
    // the two that are ours: the post at another agency, and the post asked again where none was picked
    expect(Object.values(K).filter((k) => !listed.has(k))).toEqual([K.away, K.late])
  })
  it("ask a request for a post of the chart, or for an agency, by what it wishes", () => {
    const f = fields(form("T01A"))
    const goal = f.find((x) => x.key === K.goal)!
    expect([goal.kind, goal.required, goal.value, goal.options]).toEqual(["select", true, "", [text("300"), text("151")]])
    expect(goal.when).toEqual([{ key: K.wish, in: [WITHIN] }])
    expect(f.filter((x) => x.when?.[0]?.in?.includes(AWAY)).map((x) => x.key)).toEqual([K.dept, K.away])
    expect(new Set(f.map((x) => x.key)).size).toBe(f.length)
  })
  it("refuse a post that was not offered, and keep only what was asked", () => {
    const c = form("T01A")
    const send = (v: Record<string, string>) => moveInput(v, asksOf("T01A"), c)
    expect(() => send({ [K.wish]: WITHIN })).toThrow("เลือกตำแหน่งที่ต้องการย้ายไป")
    expect(() => send({ [K.wish]: WITHIN, [K.goal]: text("400") })).toThrow()
    expect(send({ [K.wish]: WITHIN, [K.goal]: text("300"), [K.dept]: AGENCIES[0]!, x: "y" })).toEqual({ [K.wish]: WITHIN, [K.goal]: text("300") })
    expect(send({ [K.wish]: AWAY, [K.dept]: AGENCIES[1]!, [K.away]: "นิติกร", [K.goal]: text("400") })).toEqual({ [K.wish]: AWAY, [K.dept]: AGENCIES[1]!, [K.away]: "นิติกร" })
  })
  it("open the check of posts on the one the person asked for, while it can still be had", () => {
    const at = (values: Record<string, string>, posts = POSTS) => fields(form("T09", { values, posts })).find((x) => x.key === K.swap)
    expect(at({ [K.goal]: text("151") })!.value).toBe(text("151"))
    expect(at({ [K.goal]: text("151") }, POSTS.filter((p) => p.no !== "151"))!.value).toBe("")
    // nothing to move to: the step says so and can still be sent
    expect(at({}, [mine])).toBeUndefined()
    expect(moveInput({}, asksOf("T09"), form("T09", { posts: [mine] }))).toEqual({})
  })
  it("ask which post again at the order when work from before this names none", () => {
    const late = (values: Record<string, string>, line: MoveForm["line"] = "move") => fields(form("T13", { values, line })).filter((x) => x.key === K.late).length
    expect([late({}), late({ [K.swap]: "206" }), late({ [K.swap]: text("300") }), late({}, "out")]).toEqual([1, 1, 0, 0])
  })
  it("say from which post to which on the draft of the order", () => {
    expect(fromTo({ line: "move", me: mine, values: { [K.swap]: text("300") } })).toBe("เลขที่ 211 · เจ้าพนักงานธุรการชำนาญงาน · หน่วย sbk4a → เลขที่ 300 · เจ้าพนักงานธุรการชำนาญงาน · หน่วย sts1")
    expect(fromTo({ line: "out", me: mine, values: { [K.dept]: "กรมศุลกากร" } })).toMatch(/→ กรมศุลกากร$/)
    expect(fromTo({ line: "in", values: { [K.dept]: "กรมศุลกากร", [K.seat]: text("500") } })).toBe("กรมศุลกากร → เลขที่ 500 · นักวิชาการเงินและบัญชีปฏิบัติการ · หน่วย sbk2b")
  })
  it("the seeded pieces of work name posts that are offered", () => {
    expect(moveSample("request", "T01A", mine, POSTS)[K.goal]).toBe(text("300"))
    expect(readPost(moveSample("incoming", "T04", undefined, POSTS)[K.seat])?.no).toBe("400")
  })
})

describe("approving a move", () => {
  const ask = (no: string, change: Partial<PositionDto> = {}, work = "TR001") => approveProblem({ line: "move", values: { [K.swap]: text(no) }, posts: POSTS.map((p) => (p.no === no ? { ...p, ...change } : p)) }, work)
  it("is refused once the post is taken, opened to recruitment or kept for another move, and says so", () => {
    expect(ask("300")).toBeNull()
    expect(ask("151")).toBeNull()
    expect(ask("300", { occupant: { id: "x", name: "ใคร", avatarUrl: null, status: "รับราชการ" } })).toContain("มีผู้ครองคนใหม่แล้ว")
    expect(ask("151", { occupant: { id: "x", name: "ใคร", avatarUrl: null, status: "รับราชการ" } })).toContain("มีผู้ครองคนใหม่แล้ว")
    expect(ask("300", { caseNo: "R010" })).toContain("เปิดสรรหาไปแล้ว")
    expect(ask("300", { changeNo: "C001" })).toContain("C001")
    expect(ask("300", { heldFor: "TR002", blockNote: "กันไว้" })).toContain("TR002")
    // its own keeping is no obstacle, and a transfer out names no post of the chart
    expect(ask("300", { heldFor: "TR001", blockNote: "กันไว้" })).toBeNull()
    expect(approveProblem({ line: "out", values: {}, posts: [] }, "TR001")).toBeNull()
  })
  it("which line a piece of work is on follows its kind and the two choices", () => {
    const log = (t2?: string, t3?: string) => [...(t2 ? [{ box: "T02", choice: t2 }] : []), ...(t3 ? [{ box: "T03", choice: t3 }] : [])]
    expect(lineOf("incoming", [])).toBe("in")
    expect(lineOf("request", log("การย้าย (ภายในกรม)"))).toBe("move")
    expect(lineOf("request", log("การโอน (ภายนอกกรม)", "ส่งโอนออกนอกกรม"))).toBe("out")
  })
})

// what the end of a piece of work does to the chart, the records and the accounts
const paper = (over: Partial<PaperCtx> = {}): PaperCtx => ({
  no: "TR001", kind: "request", kindName: "", roster: [], values: {}, today: DAY, done: true,
  person: { id: ME.id, name: ME.name, title: "เจ้าพนักงานธุรการชำนาญงาน", unit: "หน่วย sbk4a", level: "ชำนาญงาน", postNo: "211" },
  day: () => DAY, passed: () => true, choice: (b) => (b === "T12" ? "อนุมัติ" : undefined), ...over,
})
const end = (over: Partial<EndCtx> = {}): EndCtx => ({ no: "TR001", kind: "request", fresh: ["T14", "T15", "T16"], line: "move", paper: paper(), me: mine, posts: POSTS, ...over })
const was: Was = { title: CLERK, level: "ชำนาญงาน", unit: "หน่วย sbk4a", postNo: "211" }

describe("the end of a move", () => {
  it("keeps the post from the approval, and does nothing to anybody until they report", () => {
    const values = { [K.swap]: text("300") }
    expect(endOf("relocate", end({ fresh: ["T12"], paper: paper({ values }) })).effects).toEqual([{ do: "keep", post: "300" }])
    expect(endOf("relocate", end({ fresh: ["T12"], paper: paper({ values, choice: () => "ไม่อนุมัติ" }) })).effects).toEqual([])
    expect(mayEnd("relocate", [{ box: "T09" }])).toBe(false)
  })
  it("to a vacant post: the old one is vacant, the new one is theirs with their own level, and the record says so", () => {
    const e = endOf("relocate", end({ paper: paper({ values: { [K.swap]: text("300") } }) }))
    expect(e.effects.slice(0, 3)).toEqual([{ do: "past", person: "p05", was }, { do: "vacate", post: "211" }, { do: "seat", post: "300", person: "p05", level: "ชำนาญงาน" }])
    expect(e.effects).toHaveLength(4)
    expect(e.effects[3]).toMatchObject({ do: "record", person: "p05", type: "ย้าย" })
    expect(JSON.stringify(e.effects[3])).toContain("ย้ายจากเจ้าพนักงานธุรการชำนาญงาน หน่วย sbk4a มาดำรงตำแหน่งเจ้าพนักงานธุรการชำนาญงาน หน่วย sts1 ตามคำสั่ง ที่ ")
    expect(e.outcome?.links?.map((l) => l.href)).toEqual(["/org?unit=sts1", "/people/p05"])
  })
  it("by a swap: both change places, each with a line of their own, and nobody is left without a post", () => {
    const e = endOf("relocate", end({ paper: paper({ values: { [K.swap]: text("151") } }) }))
    expect(e.effects.filter((x) => x.do === "seat")).toEqual([{ do: "seat", post: "151", person: "p05" }, { do: "seat", post: "211", person: "s01" }])
    expect(e.effects.filter((x) => x.do === "past").map((x) => x.person)).toEqual(["p05", "s01"])
    expect(e.effects.filter((x) => x.do === "record").map((x) => x.person)).toEqual(["p05", "s01"])
  })
  it("out to another agency: the post is vacant, the person is no longer in service here and cannot sign in", () => {
    const e = endOf("relocate", end({ line: "out", paper: paper({ values: { [K.to]: "กรมศุลกากร" } }) }))
    expect(e.effects.map((x) => x.do)).toEqual(["past", "vacate", "record", "close"])
    expect(e.effects[2]).toMatchObject({ type: "ให้โอน", status: "โอนไปส่วนราชการอื่น" })
    expect(e.outcome?.title).toContain("กรมศุลกากร")
  })
  it("in from another agency: a record begins for them and they take the post", () => {
    const e = endOf("relocate", end({ kind: "incoming", line: "in", me: undefined, paper: paper({ person: null, values: { [K.dept]: "กรมศุลกากร", [K.who]: "นางสาวใหม่ มาดี", [K.seat]: text("500") } }) }))
    expect(e.effects.map((x) => x.do)).toEqual(["join", "seat"])
    expect(e.effects[0]).toMatchObject({ person: { id: "tTR001", name: "นางสาวใหม่ มาดี", avatarUrl: "/avatars/pool/prof-f-2.jpg" }, fromDept: "กรมศุลกากร" })
    expect(e.effects[1]).toEqual({ do: "seat", post: "500", person: "tTR001" })
    // with no post named, nobody appears on the chart from nowhere
    expect(endOf("relocate", end({ kind: "incoming", line: "in", me: undefined, paper: paper({ person: null }) })).effects).toEqual([])
  })
  it("of someone who left in the meantime: the post kept for them is open again", () => {
    const e = endOf("relocate", end({ me: undefined, paper: paper({ values: { [K.swap]: text("300") } }) }))
    expect(e.effects).toEqual([{ do: "release", post: "300" }])
    expect(e.outcome?.tone).toBe("warn")
  })
  it("that names no post writes the record only, and says the chart did not change", () => {
    const e = endOf("relocate", end())
    expect(e.effects.map((x) => x.do)).toEqual(["record"])
    expect(e.outcome?.note).toContain("ผังองค์กรจึงไม่เปลี่ยน")
  })
  it("not approved says so with the reason", () => {
    const log = [{ box: "T12", by: "head" as const, at: DAY, choice: "ไม่อนุมัติ", note: "ภาระงานหน่วยเดิมมาก" }]
    expect(refusedOutcome("relocate", log, false)).toMatchObject({ tone: "warn", note: "เหตุผล: ภาระงานหน่วยเดิมมาก" })
    expect(refusedOutcome("relocate", log, true)).toBeUndefined()
  })
})

describe("the end of a leaving and of a promotion", () => {
  it("each way of leaving empties the post, ends the person's service here and closes their account", () => {
    for (const kind of SYSTEMS.exit.kinds.map((k) => k.key)) {
      const e = endOf("exit", end({ no: "EX001", kind, fresh: ["F07", "F09", "F10"], paper: paper({ no: "EX001", kind }) }))
      expect(e.effects.map((x) => x.do), kind).toEqual(["past", kind === "abolish" ? "abolish" : "vacate", "record", "close"])
      expect(e.effects[2], kind).toMatchObject({ type: "ออกจากราชการ", status: "ออกจากราชการ" })
      expect(JSON.stringify(e), kind).not.toMatch(/undefined|NaN/)
    }
    // an appeal goes on without reaching the box that ends it
    expect(endOf("exit", end({ kind: "perf", fresh: ["F07", "F08"] })).effects).toEqual([])
  })
  it("a promotion writes the post with the level the order appoints to, and the order on the record", () => {
    const e = endOf("career", end({ no: "CP001", kind: "promote", fresh: ["A11", "A12", "A13"], paper: paper({ no: "CP001", kind: "promote", values: { ตำแหน่งที่ขอ: "เจ้าพนักงานธุรการอาวุโส" } }) }))
    expect(e.effects[1]).toEqual({ do: "seat", post: "211", person: "p05", title: CLERK, level: "อาวุโส" })
    expect(e.effects[2]).toMatchObject({ do: "record", type: "เลื่อนระดับ" })
    expect(endOf("career", end({ kind: "promote", fresh: ["A13"], paper: paper({ values: {} }) })).effects).toEqual([])
  })
  it("the order's number is the same on its paper and in the record", () => {
    const signed = paper({ no: "EX001", kind: "resign", passed: (b) => b !== "A10" })
    const order = papersOf("exit", "F03", signed)[0]!
    const line = endOf("exit", end({ no: "EX001", kind: "resign", fresh: ["F09"], paper: signed })).effects.find((x) => x.do === "record")!
    expect("text" in line && line.text).toContain(order.no)
    const move = paper({ values: { [K.swap]: text("151"), เลขที่คำสั่ง: "77/2570" } })
    const moved = endOf("relocate", end({ paper: move })).effects.find((x) => x.do === "record")!
    expect(papersOf("relocate", "T14", move).some((d) => d.no === "ที่ 77/2570")).toBe(true)
    expect("text" in moved && moved.text).toContain("ที่ 77/2570")
  })
})

describe("nobody is left waiting for someone who cannot sign in", () => {
  // the role ข้าราชการ plays one person only, so a case about anyone else would stop at the person's own first step
  it("every step of the person that a leaving or a move comes to may be recorded by สบค.", () => {
    for (const key of ["exit", "relocate"] as const) {
      const sys = SYSTEMS[key]
      const graph = graphOf(sys)
      const records = sys.records as Record<string, { by: string }>
      for (const kind of sys.kinds)
        for (const id of reach(graph, kind.entry)) {
          if (who(graph, id) !== "emp" || id === kind.entry) continue
          expect(records[id]?.by, `${kind.key} ${id}`).toBe("hr")
        }
    }
  })
  it("the officer's record moves the work on as the person's own step would", () => {
    const kind = SYSTEMS.relocate.kinds.find((k) => k.key === "incoming")!
    const s = { active: ["T14"], status: "open" as const, log: [], values: {} }
    expect(act(g, s, "hr", DAY, { box: "T14" }, kind).status).toBe("done")
    expect(start(g, kind, "hr", DAY, { choice: "การโอน (ภายนอกกรม)" }).active).toEqual(["T03"])
  })
})

it("the newcomer of the sample is nobody of the chart", () => {
  expect(POSTS.some((p) => p.occupant?.name === STRANGER.name)).toBe(false)
  expect(chosen({ [K.goal]: text("300") })).toBeNull()
})
