import { describe, expect, it } from "vitest"
import { POSTS_SEED, UNITS_SEED } from "../org.seed"
import { ChangeError, M2B, act, historyLine, newChange, stagesOf } from "./change"

const D = "2026-12-10"
const SHAPE = { title: "นักวิเคราะห์นโยบายและแผน", level: "ปฏิบัติการ", unitId: "stp3", unitName: "ส่วนแผนและประเมินผล" }
const fresh = () => newChange("C999", { reason: "ภารกิจเปลี่ยน", duty: "", from: SHAPE, to: { ...SHAPE, unitId: "sny1", unitName: "ส่วนยุทธศาสตร์ระดับกรม" } }, D)

describe("a request to change a post (M2B)", () => {
  it("heads every line of a request's history in its own words, never with the box of the flow", () => {
    // boxes 01–12 can each leave a line (13 is the half-yearly report, not a step of one request)
    for (let n = 1; n <= 12; n++) {
      const step = String(n).padStart(2, "0")
      expect(historyLine(step)).not.toBe(M2B.text(step))
      expect(historyLine(step)).not.toMatch(/\?$/)
    }
    expect(historyLine("07")).toBe("อ.ก.พ. กระทรวง มีมติ")
  })

  it("reads all thirteen boxes and five lanes from the SA's drawing", () => {
    expect(M2B.source).toContain("MOF-HR-BPF-M2B")
    expect(M2B.text("05")).toContain("ยุบเลิก")
    expect(M2B.laneOfBox("03")).toBe("ส่วนบริหารอัตรากำลัง")
    expect(M2B.laneOfBox("06")).toBe("อ.ก.พ.")
    expect(M2B.laneOfBox("11")).toBe("หน่วยงานกลาง")
  })

  it("goes from the request to the order, changes the post at box 09 and ends when the central agencies have the copy", () => {
    const k = fresh()
    act(k, "03", 0, { score: "อยู่ในเกณฑ์" }, D, [])
    act(k, "04", 1, {}, D, [])
    expect(k.step).toBe("06")
    act(k, "06", 0, { meeting: "6/2569", resolvedAt: "2026-12-08" }, D, [])
    act(k, "07", 0, {}, D, [])
    expect(act(k, "09", 0, { order: "812/2569", effectiveAt: "2026-12-10" }, D, [])).toEqual([{ type: "apply" }])
    expect(k.effectiveAt).toBe("2026-12-10")
    expect(k.step).toBe("11")
    act(k, "11", 0, {}, D, [])
    expect(k.status).toBe("done")
    expect(k.data.log.map((e) => e.step)).toEqual(["01", "02", "03", "04", "06", "07", "09", "12", "11"])
    expect(stagesOf(k).every((s) => s.state === "done")).toBe(true)
  })

  it("asks for a vacant post to give up when the cost goes up, and holds it", () => {
    const k = fresh()
    act(k, "03", 0, { score: "x" }, D, [])
    act(k, "04", 0, {}, D, [])
    expect(k.step).toBe("05")
    expect(() => act(k, "05", 0, { offset: "999" }, D, ["212"])).toThrow(ChangeError)
    expect(act(k, "05", 0, { offset: "212" }, D, ["212"])).toEqual([{ type: "hold", no: "212" }])
    expect(k.data.offsetNo).toBe("212")
  })

  it("does not let the change take effect before the day of the resolution", () => {
    const k = fresh()
    act(k, "03", 0, { score: "x" }, D, [])
    act(k, "04", 1, {}, D, [])
    act(k, "06", 0, { meeting: "6/2569", resolvedAt: "2026-12-08" }, D, [])
    act(k, "07", 0, {}, D, [])
    expect(() => act(k, "09", 0, { order: "812/2569", effectiveAt: "2026-12-07" }, D, [])).toThrow(/ไม่ก่อนวันที่/)
    expect(k.step).toBe("09")
  })

  it("ends a refused request with the unit's acknowledgement and gives the posts back", () => {
    const k = fresh()
    act(k, "03", 0, { score: "x" }, D, [])
    act(k, "04", 1, {}, D, [])
    act(k, "06", 0, { meeting: "6/2569", resolvedAt: D }, D, [])
    act(k, "07", 2, {}, D, [])
    expect(k.step).toBe("10")
    expect(act(k, "10", 0, {}, D, [])).toEqual([{ type: "release" }])
    expect(k.status).toBe("rejected")
  })

  it("sends a request that cannot follow the criteria to ก.พ., case by case", () => {
    const k = fresh()
    act(k, "03", 0, { score: "x" }, D, [])
    act(k, "04", 1, {}, D, [])
    act(k, "06", 0, { meeting: "6/2569", resolvedAt: D }, D, [])
    act(k, "07", 1, {}, D, [])
    expect(k.step).toBe("08")
    act(k, "08", 0, {}, D, [])
    expect(k.step).toBe("09")
  })
})

describe("the establishment seeded from the office's chart", () => {
  const under = (id: string): string[] => [id, ...UNITS_SEED.filter((u) => u.parentId === id).flatMap((u) => under(u.id))]
  const posts = (id: string): number => POSTS_SEED.filter((p) => under(id).includes(p.unitId)).length

  it("has the chart's count of civil servants in every unit that the chart counts", () => {
    // [unit, ขรก. on the chart]; page 9 heads สตป. with 22 but draws 21 posts: the posts drawn are what is seeded
    const chart: [string, number][] = [["kpr", 8], ["kkm", 9], ["kts", 10], ["spt", 5], ["ksn", 10], ["sbk", 51], ["stt", 43], ["stp", 21], ["sny", 17], ["sbc", 41]]
    for (const [id, n] of chart) expect([id, posts(id)]).toEqual([id, n])
    for (const [id, n] of [["sbk1", 10], ["sbk2", 17], ["sbk3", 11], ["sbk4", 12], ["stt1", 5], ["stt2", 6], ["stt3", 6], ["stt4", 5], ["stt5", 4], ["stt6", 5], ["stt7", 5], ["stt8", 4], ["sbc1", 10], ["sbc2", 7], ["sbc3", 7], ["sbc4", 9], ["sbc5", 5]] as [string, number][])
      expect([id, posts(id)]).toEqual([id, n])
    expect(POSTS_SEED.filter((p) => p.unitId === "sp")).toHaveLength(16)
    expect(POSTS_SEED).toHaveLength(231)
  })

  it("carries the chart's counts of the other three kinds of staff, which add up to the office's own", () => {
    const top = UNITS_SEED.filter((u) => u.parentId === "sp")
    const sum = (k: "emp" | "perm" | "temp") => top.reduce((s, u) => s + (u.staff?.[k] ?? 0), 0)
    expect(UNITS_SEED.find((u) => u.id === "sp")!.staff).toEqual({ emp: sum("emp"), perm: sum("perm"), temp: sum("temp") })
    expect([sum("emp"), sum("perm"), sum("temp")]).toEqual([72, 11, 182])
  })

  it("gives every post its own number, keeps the two numbers the chart names, and every unit a parent", () => {
    expect(new Set(POSTS_SEED.map((p) => p.no)).size).toBe(POSTS_SEED.length)
    expect(POSTS_SEED.find((p) => p.no === "151")).toMatchObject({ title: "เจ้าพนักงานธุรการ", unitId: "kpr" })
    expect(POSTS_SEED.find((p) => p.no === "200")).toMatchObject({ title: "นักวิชาการคอมพิวเตอร์", unitId: "stt4a" })
    for (const u of UNITS_SEED) if (u.parentId) expect(UNITS_SEED.some((x) => x.id === u.parentId)).toBe(true)
    for (const u of UNITS_SEED) if (u.headPosNo) expect(POSTS_SEED.some((p) => p.no === u.headPosNo)).toBe(true)
  })
})
