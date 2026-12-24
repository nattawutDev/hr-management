import { describe, expect, it } from "vitest"
import { FLOW } from "./flow"
import { complete, newCase } from "./machine"
import { GUIDES } from "./task-guide"
import { LOST } from "./rights"
import { type TaskContext, askedWith, cleanFields, endNote, fill, labelled, nextText, noticePreview, reasonOwed, samplesOf, taskOf } from "./task-view"

const CTX: TaskContext = { caseNo: "R009", position: "นิติกรปฏิบัติการ", no: "502", unit: "กลุ่มกฎหมาย", agency: "กรม ก (สมมติ)", candidate: "นายทดสอบ ระบบ", rank: "1", count: "15", person: "", today: "2026-12-10" }
const step = (id: string) => FLOW.byId.get(id)!

describe("the flow's boxes as tasks", () => {
  it("has a task written for every box a person or the system is asked to complete", () => {
    // a box can wait when a route leads to it and it is not a start or an end (those are passed through)
    const reached = new Set(FLOW.steps.flatMap((s) => s.main.map((m) => m.to)))
    const waits = FLOW.steps.filter((s) => reached.has(s.id) && s.kind !== "start" && s.kind !== "end").map((s) => s.id)
    expect(waits.filter((id) => !GUIDES[id])).toEqual([])
    for (const id of waits) {
      expect(GUIDES[id]!.title.length).toBeGreaterThan(8)
      expect(GUIDES[id]!.todo.length).toBeGreaterThan(0)
    }
  })

  it("leaves no word in braces unfilled", () => {
    for (const s of FLOW.steps) {
      if (!GUIDES[s.id]) continue
      const t = taskOf(FLOW, s, { ...CTX, person: "nR009" }, s.kind === "dec")
      const ways = [0, 1].flatMap((i) => [null, 0, 1].flatMap((propose) => askedWith(s, { ...CTX, person: "nR009" }, i, propose).map((f) => f.sample)))
      const all = [t.title, ...t.todo, t.done, t.next, t.link?.href ?? "", ...ways, ...t.fields.map((f) => f.sample), ...t.docs.flatMap((d) => [d.no, d.date, d.from, d.to, d.subject, ...d.body, d.signer, d.stamp ?? ""])].join(" ")
      expect([s.id, all.match(/\{[a-z+\-0-9]+\}/g)]).toEqual([s.id, null])
    }
  })

  it("shows the paper that comes in at A02, one sample per cause the SA's box names", () => {
    const t = taskOf(FLOW, step("A02"), CTX, false)
    expect(t.docs.map((d) => d.label)).toEqual(["กรณีลาออก", "กรณีขอโอน", "กรณีอื่น ๆ"])
    expect(t.docs.every((d) => d.dir === "in" && d.stamp && d.subject.includes("ตำแหน่งว่าง"))).toBe(true)
    expect(t.docs[0]!.body.join(" ")).toContain("นิติกรปฏิบัติการ ตำแหน่งเลขที่ 502")
    expect(t.fields.find((f) => f.key === "cause")!.options).toEqual(["ลาออก", "ขอโอน", "อื่น ๆ"])
  })

  it("shows at A02 the notice the unit sent, when the case was opened from one: its memorandum and its report", () => {
    const t = taskOf(FLOW, step("A02"), { ...CTX, notice: { cause: "ขอโอน", memoNo: "กค 0205/77", memoDate: "9 ธันวาคม 2569" }, cause: "ขอโอน", memofile: "หนังสือ-77.pdf" }, false)
    expect(t.docs.map((d) => d.label)).toEqual(["หนังสือแจ้งตำแหน่งว่าง", "รายงานตำแหน่งว่าง"])
    expect(t.docs[0]).toMatchObject({ form: "memo", dir: "in", no: "กค 0205/77", date: "9 ธันวาคม 2569" })
    expect(t.docs[0]!.subject).toContain("โอนไปส่วนราชการอื่น")
    expect(t.docs[1]!.table!.rows[0]).toEqual(["1", "นิติกรปฏิบัติการ", "502", CTX.unit, "โอนไปส่วนราชการอื่น"])
    expect(t.fields.find((f) => f.key === "cause")!.sample).toBe("ขอโอน")
    expect(t.fields.find((f) => f.key === "scan")!.sample).toBe("หนังสือ-77.pdf")
  })

  it("says where the case goes next, in the words of the next task, reading the SA's routes", () => {
    expect(nextText(FLOW, "A02", null, CTX)).toContain("ตรวจว่ามีงบประมาณจ้าง")
    // A03 ไม่มี → A04, an end box with nowhere to go
    expect(nextText(FLOW, "A03", 1, CTX)).toMatch(/^งานสิ้นสุด: /)
    // A22 → A23 (end) → B01 (start) → B02: the connectors are passed through
    expect(nextText(FLOW, "A22", null, CTX)).toContain("ส่งหนังสือแจ้งผู้มีรายชื่อให้มาสมัคร")
    expect(nextText(FLOW, "B21", null, CTX)).toMatch(/^เริ่ม 3 งานพร้อมกัน/)
  })

  it("fills dates as a letter writes them, and as a form field needs them", () => {
    expect(fill("{today} · {today+7} · ปี {year}", CTX)).toBe("10 ธันวาคม 2569 · 17 ธันวาคม 2569 · ปี 2569")
    expect(fill("{today+7}", CTX, true)).toBe("2026-12-17")
  })

  it("keeps only what the step's form asks for, and labels it for the history", () => {
    const s = step("A02")
    const kept = cleanFields(s, CTX, { receiveNo: " สบค. 9/2569 ", cause: "ไม่มีในตัวเลือก", receivedAt: "10/12/2569", hack: "x" })
    expect(kept).toEqual({ receiveNo: "สบค. 9/2569" })
    expect(labelled(s, { receiveNo: "สบค. 9/2569", receivedAt: "2026-12-10" })).toEqual([{ label: "เลขรับหนังสือ", value: "สบค. 9/2569" }, { label: "วันที่รับ", value: "10 ธันวาคม 2569" }])
  })

  it("writes the unit's notice for each cause before it is sent, leaving only the number and the day to be typed", () => {
    const drafts = noticePreview(CTX)
    expect(drafts.map((d) => d.cause)).toEqual(GUIDES.A01!.fields!.find((f) => f.key === "cause")!.options)
    for (const { docs } of drafts) {
      // not sent yet: no ink signature and no stamp of the office that receives it
      expect(docs.map((d) => [d.label, d.dir, d.stamp])).toEqual([["หนังสือแจ้งตำแหน่งว่าง", "out", null], ["รายงานตำแหน่งว่าง", "out", null]])
      expect([...new Set(JSON.stringify(docs).match(/\{[A-Za-z+\-0-9]+\}/g))].sort()).toEqual(["{memoDate}", "{memoNo}"])
    }
    // the same words as the office reads at A02, once the number and the day are in
    const sent = taskOf(FLOW, step("A02"), { ...CTX, notice: { cause: "ขอโอน", memoNo: "กค 0205/77", memoDate: "9 ธันวาคม 2569" } }, false).docs[0]!
    const draft = drafts.find((d) => d.cause === "ขอโอน")!.docs[0]!
    expect([draft.subject, draft.body, draft.from, draft.to]).toEqual([sent.subject, sent.body, sent.from, sent.to])
  })

  it("asks for the budget's source only when there is a budget, and for a reason only when the answer is not the system's", () => {
    const keys = (id: string, index: number, propose: number | null) => askedWith(step(id), CTX, index, propose).map((f) => f.key)
    expect(taskOf(FLOW, step("A03"), CTX, true).fields).toEqual([])
    expect([keys("A03", 0, null), keys("A03", 1, null)]).toEqual([["budget"], []])
    expect([keys("A08", 0, 0), keys("A08", 1, 0)]).toEqual([[], ["reason"]])
    // a right that is gone needs its cause either way; one kept against the system's finding, the reason
    expect([keys("B10", 0, 0), keys("B10", 1, 0), keys("B10", 0, 1), keys("B10", 1, 1)]).toEqual([[], ["cause"], ["reason"], ["cause"]])
    // the cause opens with what the system found, and with nothing when it found nothing
    expect(askedWith(step("B10"), { ...CTX, lost: LOST[1] }, 1, 1)[0]!.sample).toBe(LOST[1])
    expect(askedWith(step("B10"), CTX, 1, 0)[0]!.sample).toBe("")
  })

  it("takes an answer other than the system's only with its reason or its cause", () => {
    const owed = (id: string, index: number, propose: number | null, given: Record<string, string> | null) => reasonOwed(step(id), CTX, index, propose, given)
    expect(owed("A08", 0, 0, null)).toBeNull()
    expect(owed("A08", 1, 0, null)).toContain("ใส่เหตุผล")
    expect(owed("A08", 1, 0, { reason: "บัญชีจะหมดอายุก่อนบรรจุ" })).toBeNull()
    expect(owed("B16", 1, 0, null)).toContain("เลือกเหตุที่หมดสิทธิ")
    expect(owed("B16", 1, 0, { cause: LOST[0] })).toBeNull()
    // agreeing with the system owes nothing, and nor does a decision it has no answer for
    expect(owed("B16", 1, 1, null)).toBeNull()
    expect(owed("A03", 0, null, null)).toBeNull()
  })

  it("samples what a person who takes the first way out would record", () => {
    expect(Object.keys(samplesOf(step("A03"), CTX))).toEqual(["budget"])
    expect(samplesOf(step("B10"), CTX)).toEqual({})
    expect(samplesOf(step("A08"), CTX)).toEqual({})
  })

  it("tells the criteria, the pass mark and the sheet of marks in words", () => {
    expect(labelled(step("A22"), { method: "สัมภาษณ์", criteria: "ความรู้: กฎหมาย:60|ผลงาน:40", pass: "60" })).toEqual([
      { label: "วิธีประเมิน", value: "สัมภาษณ์" }, { label: "เกณฑ์ประเมิน", value: "ความรู้: กฎหมาย 60 · ผลงาน 40" }, { label: "คะแนนที่ผ่าน", value: "60 จาก 100" },
    ])
    expect(labelled(step("A22"), { pass: "ได้คะแนนไม่ต่ำกว่าร้อยละ 60" })).toEqual([{ label: "คะแนนที่ผ่าน", value: "ได้คะแนนไม่ต่ำกว่าร้อยละ 60" }])
    expect(labelled(step("B05"), { m1: "30,20,20", m2: "31,20,20" })).toEqual([{ label: "ให้คะแนนแล้ว", value: "2 คน" }])
  })

  it("names whose right is checked, with their rank where they are first proposed", () => {
    expect(taskOf(FLOW, step("B08"), CTX, false).title).toContain("นายทดสอบ ระบบ (ลำดับที่ 1)")
    expect(taskOf(FLOW, step("B08"), { ...CTX, rank: "–", candidate: "ผู้ได้รับการคัดเลือก" }, false).title).toContain("ของ ผู้ได้รับการคัดเลือก ก่อน")
    for (const id of ["B09", "B10", "B15", "B16"]) expect(taskOf(FLOW, step(id), CTX, false).title).toContain("นายทดสอบ ระบบ")
  })

  it("closes the post to recruitment when the case ends for want of budget (A03 ไม่มี → A04)", () => {
    const k = newCase("R999", "502", "2026-12-10", [])
    complete(FLOW, k, "A01", null, "2026-12-10")
    complete(FLOW, k, "A02", null, "2026-12-10", { cause: "ลาออก" })
    expect(k.log.find((e) => e.box === "A02")!.data).toEqual({ cause: "ลาออก" })
    const effects = complete(FLOW, k, "A03", 1, "2026-12-10")
    expect(effects).toEqual([{ type: "block", note: "ตำแหน่งว่างไม่มีงบประมาณจ้าง (งานสรรหา R999)" }])
    expect(k.status).toBe("closed")
    expect(endNote(k)).toContain("ไม่มีงบประมาณจ้าง")
  })
  it("says in plain words what a case came to, an order to leave before the branch that closed last", () => {
    const ended = (outcome: string, ...boxes: string[]) => endNote({ outcome, log: [...boxes, outcome].map((box) => ({ box, by: "hr", at: "2026-12-10", choice: null, side: [] })) })
    // the three branches after the appointment may end in any order, and mean the same
    for (const last of ["B31", "B36", "B37"]) expect(ended(last, ...["B31", "B36", "B37"].filter((b) => b !== last))).toContain("ผ่านการทดลองปฏิบัติหน้าที่ราชการแล้ว")
    expect(ended("B37", "B36", "B33")).toContain("ไม่ผ่านการทดลองปฏิบัติหน้าที่ราชการ")
    expect(ended("B26")).toContain("ไม่ผ่านการตรวจผลสอบภาค ก")
    // whatever closes a case has its words, and none are the drawing's own
    for (const box of ["A04", "A31", "B26", "B33", "B41"]) expect(ended(box)).not.toMatch(/Phase|Module|→|undefined/)
  })
})
