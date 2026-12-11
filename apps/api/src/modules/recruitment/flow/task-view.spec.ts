import { describe, expect, it } from "vitest"
import { FLOW } from "./flow"
import { complete, newCase } from "./machine"
import { GUIDES } from "./task-guide"
import { type TaskContext, cleanFields, fill, labelled, nextText, taskOf } from "./task-view"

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
      const all = [t.title, ...t.todo, t.done, t.next, t.link?.href ?? "", ...t.fields.map((f) => f.sample), ...t.docs.flatMap((d) => [d.no, d.date, d.from, d.to, d.subject, ...d.body, d.signer, d.stamp ?? ""])].join(" ")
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
    expect(nextText(FLOW, "A03", 1, CTX)).toMatch(/^งานถัดไป: งานสิ้นสุด/)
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

  it("closes the post to recruitment when the case ends for want of budget (A03 ไม่มี → A04)", () => {
    const k = newCase("R999", "502", "2026-12-10", [])
    complete(FLOW, k, "A01", null, "2026-12-10")
    complete(FLOW, k, "A02", null, "2026-12-10", { cause: "ลาออก" })
    expect(k.log.find((e) => e.box === "A02")!.data).toEqual({ cause: "ลาออก" })
    const effects = complete(FLOW, k, "A03", 1, "2026-12-10")
    expect(effects).toEqual([{ type: "block", note: "ตำแหน่งว่างไม่มีงบประมาณจ้าง (งานสรรหา R999)" }])
    expect(k.status).toBe("closed")
  })
})
