// What the system works out by itself for a step, so that the person confirms it instead of answering from nowhere (the
// review of 16 Dec 2569): whether a usable list was found (A08), which one it would take (A09), whether another is left
// (A15), whether someone still has the right to the appointment (B09, B10, B15, B16) and who is next in line (B11). At a
// decision it also proposes the answer. The person may answer otherwise; the reason is then kept with the step. Pure.
import type { Flow } from "./flow"
import { type Line, best, judge, listProblem } from "./lists"
import { type CaseState, choiceBlocked, current } from "./machine"
import { marksProblem, rulesProblem } from "./marks"
import { rightsOf } from "./rights"

export interface Finding {
  title: string
  note: string | null
  lines: Line[]
  /** The answer proposed at a decision (a choice's index); null where the step only shows what was found. */
  propose: number | null
}

/** "กรม ก และ กรม ข" */
const and = (names: string[]): string => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(" ")} และ ${names.at(-1)}`)

export function findingOf(flow: Flow, k: CaseState, box: string, day: string): Finding | null {
  switch (box) {
    case "A08": {
      const all = judge(k, day)
      const good = all.filter((j) => j.usable)
      return good.length
        ? { title: `พบบัญชีที่ใช้ได้ ${good.length} จาก ${all.length} บัญชี`, note: `${and(good.map((j) => j.list.agency))} ผ่านเกณฑ์ครบทั้ง 6 ข้อ`, lines: [], propose: 0 }
        : { title: "ไม่พบบัญชีที่ใช้ได้", note: `ค้นเจอ ${all.length} บัญชี แต่ใช้ไม่ได้ทั้งหมด เหตุผลอยู่ในตาราง`, lines: [], propose: 1 }
    }
    case "A09": {
      const all = judge(k, day)
      const take = best(all)
      if (!take) return null
      const others = all.filter((j) => j.usable && j !== take)
      const why = !others.length ? "เป็นบัญชีเดียวที่ผ่านเกณฑ์ครบทั้ง 6 ข้อ"
        : others.some((j) => j.list.remain > take.list.remain) ? "ผ่านเกณฑ์ครบทั้ง 6 ข้อ และยังไม่เคยใช้ในงานสรรหานี้ เลือกบัญชีอื่นที่ใช้ได้แทนได้"
        : "ผ่านเกณฑ์ครบทั้ง 6 ข้อ และเหลือคนมากที่สุด เลือกบัญชีอื่นที่ใช้ได้แทนได้"
      return { title: `ระบบเสนอบัญชีของ ${take.list.agency}`, note: why, lines: [], propose: null }
    }
    case "A15": {
      const all = judge(k, day)
      const good = all.filter((j) => j.usable)
      return good.length
        ? { title: `ยังมีบัญชีที่ใช้ได้อีก ${good.length} บัญชี`, note: `${and(good.map((j) => j.list.agency))} ผ่านเกณฑ์ครบทั้ง 6 ข้อ`, lines: [], propose: 0 }
        : { title: "ไม่มีบัญชีอื่นที่ใช้ได้แล้ว", note: "เหตุผลของแต่ละบัญชีอยู่ในตาราง", lines: [], propose: 1 }
    }
    case "B08":
    case "B09":
    case "B10":
    case "B15":
    case "B16": {
      const who = current(k)
      const asks = box === "B10" || box === "B16"
      // nobody reached the pass mark: there is no one to ask about, and the drawing leads back to the choice of a
      // channel only through these boxes ("หมดสิทธิ" → B11 ไม่มี → B35 → A05)
      if (!who) return { title: "ไม่มีผู้ผ่านเกณฑ์ให้เรียก", note: "ไม่มีใครต้องตรวจในขั้นนี้ กดต่อไปจนกลับไปเลือกช่องทางสรรหาใหม่", lines: [], propose: asks ? 1 : null }
      if (box === "B08") return null
      const { lines, cause } = rightsOf(k, box === "B09" || box === "B10" ? 1 : 2, day)
      const fails = lines.filter((l) => !l.ok).length
      // the step's title already names the person
      return { title: cause ? "ผลที่เทียบได้: หมดสิทธิ" : "ผลที่เทียบได้: ยังมีสิทธิ", note: cause ? `ไม่ผ่าน ${fails} จาก ${lines.length} ข้อ` : `ผ่านครบทั้ง ${lines.length} ข้อ`, lines, propose: asks ? (cause ? 1 : 0) : null }
    }
    case "B11": {
      const next = k.cands.find((c) => c.rank === (k.ptr ?? 0) + 2)
      return next
        ? { title: `ลำดับถัดไปคือ ลำดับที่ ${next.rank} ${next.name}`, note: null, lines: [], propose: 0 }
        : { title: choiceBlocked(flow, k, box, 0, day) ?? "ไม่มีลำดับถัดไป", note: null, lines: [], propose: 1 }
    }
    default:
      return null
  }
}

/**
 * Why what a person recorded at one of these steps cannot stand, with a stable code; null when it can. Only what was
 * given is looked at: a step recorded without it falls back to the system's own choice or to the samples.
 */
export function valueProblem(k: CaseState, box: string, given: Record<string, string>, day: string): { code: string; title: string } | null {
  if (box === "A09") return listProblem(k, day, given.list)
  const title = box === "A22" ? rulesProblem(given) : box === "B05" ? marksProblem(k, given) : null
  return title ? { code: box === "A22" ? "criteria_rule" : "marks_rule", title } : null
}

/** Why a case that has been through channel (ก) is back at the choice of a channel; null on its first time there. */
export function backOf(k: CaseState): string | null {
  for (const e of [...k.log].reverse()) {
    if (e.box === "A08" && e.choice?.startsWith("ไม่")) return "คัดเลือกจากบัญชี: ไม่พบบัญชีที่ใช้ได้"
    if (e.box === "A15" && e.choice?.startsWith("ไม่")) return "คัดเลือกจากบัญชี: เจ้าของบัญชีไม่ให้ใช้ และไม่มีบัญชีอื่น"
    if (e.box === "B35") return k.cands.some((c) => c.rank !== null) ? "คัดเลือกจากบัญชี: เรียกครบทุกลำดับแล้ว ไม่มีผู้มารับการบรรจุ" : "คัดเลือกจากบัญชี: ไม่มีผู้ผ่านเกณฑ์"
  }
  return null
}
