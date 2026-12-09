import { examProblems } from "@mofhr/contracts"
import { describe, expect, it } from "vitest"
import { type ExamData, applicantPool, examAct, examNext, examView, passMark } from "./exam"

const TITLE = "นักจัดการงานทั่วไป"
const TODAY = "2026-12-09"
const data = (over: Partial<ExamData> = {}): ExamData => ({
  degree: "ปริญญาตรีทุกสาขาวิชา", quals: "", seats: 1,
  schedule: { applyFrom: "2026-11-25", applyTo: "2026-12-16", eligibleAt: "2026-12-23", writtenAt: "2027-01-03", interviewAt: "2027-01-24", resultAt: "2027-02-07" },
  fullB: 200, fullC: 100, checked: 0, closedAt: null, events: [], ...over,
})

describe("exam applicants (generated)", () => {
  it("the same exam always yields the same people, each name once, in order of application", () => {
    const a = applicantPool("E001", TITLE, data())
    const b = applicantPool("E001", TITLE, data())
    expect(a).toEqual(b)
    expect(new Set(a.map((x) => x.name)).size).toBe(a.length)
    expect(a.every((x, i) => i === 0 || a[i - 1]!.day <= x.day)).toBe(true)
    expect(applicantPool("E002", TITLE, data()).map((x) => x.name)).not.toEqual(a.map((x) => x.name))
  })

  it("counts applications up to today, and none before the window opens", () => {
    const all = applicantPool("E001", TITLE, data()).length
    const now = examView("E001", TITLE, "open", 0, data(), TODAY).counts.all
    expect(now).toBeGreaterThan(0)
    expect(now).toBeLessThan(all)
    expect(examView("E001", TITLE, "open", 0, data(), "2026-11-20").counts.all).toBe(0)
    expect(examView("E001", TITLE, "open", 0, data(), "2027-01-01").counts.all).toBe(all)
  })

  it("closing early freezes the list at that day", () => {
    const closed = data({ closedAt: TODAY })
    expect(examView("E001", TITLE, "open", 1, closed, "2027-01-01").counts.all).toBe(examView("E001", TITLE, "open", 0, data(), TODAY).counts.all)
  })
})

describe("exam steps", () => {
  it("checks qualifications in order of application: no ภาค ก or a wrong degree fails", () => {
    const before = examView("E001", TITLE, "open", 0, data({ checked: 10 }), TODAY)
    expect(before.list.slice(0, 10).every((a) => a.qual !== "wait")).toBe(true)
    expect(before.list.slice(10).every((a) => a.qual === "wait")).toBe(true)
    const move = examAct("E001", TITLE, "open", 0, data({ checked: 10 }), "check", TODAY)
    if (!move.ok) throw new Error(move.reason)
    const after = examView("E001", TITLE, "open", 0, move.data, TODAY)
    expect(after.counts.wait).toBe(0)
    expect(after.counts.pass + after.counts.fail).toBe(after.counts.all)
    expect(after.list.filter((a) => !a.partA).every((a) => a.qual === "fail" && a.qualNote === "ไม่มีผลภาค ก")).toBe(true)
  })

  it("does not announce the eligible list while anyone waits to be checked", () => {
    const d = data({ closedAt: TODAY })
    const v = examView("E001", TITLE, "open", 1, d, TODAY)
    expect(examNext(TITLE, "open", 1, d, v, TODAY).find((n) => n.action === "announce")?.blocked).toContain("รอตรวจ")
    expect(examAct("E001", TITLE, "open", 1, d, "announce", TODAY).ok).toBe(false)
  })

  it("refuses an action that does not belong to the step", () => {
    expect(examAct("E001", TITLE, "open", 0, data(), "appoint", TODAY).ok).toBe(false)
    expect(examAct("E001", TITLE, "done", 5, data(), "check", TODAY).ok).toBe(false)
  })

  it("walks the five steps to an appointment: the best total of those who pass both parts", () => {
    let stage = 0
    let status: "open" | "done" = "open"
    let d = data()
    let winner = ""
    for (const action of ["check", "close", "announce", "written", "interview", "appoint"] as const) {
      const move = examAct("E001", TITLE, status, stage, d, action, TODAY)
      if (!move.ok) throw new Error(`${action}: ${move.reason}`)
      stage = move.stage
      status = move.status as "open" | "done"
      d = move.data
      if (move.appoint) winner = move.appoint.name
    }
    expect(status).toBe("done")
    const v = examView("E001", TITLE, "done", stage, d, TODAY)
    expect(v.ranked.length).toBeGreaterThan(1)
    expect(v.ranked[0]!.name).toBe(winner)
    expect(v.ranked.every((a) => a.written! >= passMark(200) && a.interview! >= passMark(100) && a.qual === "pass")).toBe(true)
    expect(v.ranked.every((a, i) => i === 0 || v.ranked[i - 1]!.total! >= a.total!)).toBe(true)
    expect(v.list.filter((a) => a.result === "appointed").length).toBe(1)
    expect(v.list.filter((a) => a.result === "listed").length).toBe(v.ranked.length - 1)
    expect(d.events.length).toBe(6)
  })
})

describe("exam form rules", () => {
  const ok = { positionNo: "212", degree: "ปริญญาตรี", quals: "", applyFrom: "2026-12-10", applyTo: "2026-12-31", eligibleAt: "", writtenAt: "2027-01-10", interviewAt: "", resultAt: "2027-02-01", fullB: 200, fullC: 100 }

  it("accepts a complete form; optional dates may be left out", () => {
    expect(examProblems(ok, TODAY)).toEqual({})
  })
  it("asks for the post, the degree and the four required dates", () => {
    expect(Object.keys(examProblems({ ...ok, positionNo: "", degree: " ", applyFrom: "", resultAt: "" }, TODAY)).sort()).toEqual(["applyFrom", "degree", "positionNo", "resultAt"])
  })
  it("wants each date after the one before it, skipping the ones left out", () => {
    expect(examProblems({ ...ok, writtenAt: "2026-12-20" }, TODAY).writtenAt).toContain("ปิดรับสมัคร")
    expect(examProblems({ ...ok, interviewAt: "2027-01-05" }, TODAY).interviewAt).toContain("สอบข้อเขียน")
    expect(examProblems({ ...ok, applyFrom: "2026-11-01", applyTo: "2026-11-20" }, TODAY).applyTo).toContain("ผ่านมาแล้ว")
  })
})
