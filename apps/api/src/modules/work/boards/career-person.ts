import type { CareerAheadDto } from "@mofhr/contracts"
import { thDate } from "../../../shared/dates"
import { STAGES, criteriaOf, standingOf } from "../career/career"
import { trackOf } from "./board.data"
import type { Ctx } from "./boards"
import { NO_NEXT, climber, levelsAhead, orderFor, promoted, stageOf, stepFor } from "./career-board"

/**
 * What is ahead of one person, for the part "ก้าวต่อไป" of their profile: the post one level up, what it asks and what
 * is still wanting, and the skills to build for it (the meeting of 16 Dec 2026: "ถ้าจะเลื่อนตำแหน่งในอนาคตขาด skill
 * อะไรบ้าง มันต้อง list ขึ้น"). The post, the sides, the request and its button come from the functions the career page is
 * drawn with (`career-board.ts`), so the two say the same of the same person to the same role. Pure.
 *
 * The skills are the competencies of the evaluation, held against what the level ahead asks. The page where a plan is
 * made (`GET /perf/gap/:person`, `develop/develop.ts`) looks at the present post first; with nothing short there, it
 * lists and ticks what is short here. [mock] What each level of post is expected to show is the round's own table, one
 * figure a level.
 */

/** A person's competencies as the evaluator last levelled them, and what that round expects of each level of post. */
export interface Levelled {
  round: string
  rows: { name: string; level: number; target: number }[]
  expected: Record<string, number>
}

/** Null when the role does not look after the person, or they hold no post: the owner sees their own, a director their division, the rest everyone. */
export function careerPerson(c: Ctx, id: string, levelled: Levelled | null, onTrial = false): CareerAheadDto | null {
  const mine = c.role === "emp"
  const p = mine ? (id === c.self.id && !c.gone ? c.self : undefined) : c.scope.find((x) => x.id === id)
  if (!p) return null

  const about = c.work.filter((w) => w.personId === id)
  const open = about.find((w) => w.open)
  // the owner's page goes on showing the last request that ended; to the others only one that raised them counts
  const raised = orderFor(about, p)
  const req = open ?? (mine && about[0] && !promoted(about[0]) ? about[0] : raised)
  const s = standingOf(climber(p), c.now.day, criteriaOf((mine ? req : open)?.values), c.results?.get(id), c.self.id)
  const track = trackOf(p.level)
  const at = track ? track.levels.indexOf(p.level) : -1
  const row = levelsAhead(c, p, s, req)[0]
  const next = row ? { level: row.id, post: row.title, posts: row.meta.slice(1) } : null
  const base = {
    ladder: (track?.levels ?? []).map((level, i) => ({ level, at: i < at ? ("done" as const) : i === at ? ("now" as const) : i === at + 1 ? ("next" as const) : ("later" as const) })),
    next,
    skills: skillsFor(p.level, next?.level, levelled),
  }

  // nobody on trial may ask for a level: the first thing ahead of them is to come through it
  if (onTrial)
    return { ...base, tag: { text: "ต้องพ้นทดลองงานก่อน", tone: "info" }, sides: [{ text: "พ้นการทดลองปฏิบัติหน้าที่ราชการ", has: "อยู่ระหว่างทดลอง", ok: false, lacks: `เริ่มทดลอง ${thDate(p.startedAt)}` }], note: null, action: null }

  const { up } = s
  const lacks = [
    up ? `ครบเกณฑ์ ${thDate(up.due)}` : "",
    // once the time is served, the next round is all they wait for; until then other rounds will have come
    `${s.rounds.filter((r) => r.counted && !r.ok).map((r) => `${r.label} ได้${r.result}`).join(" · ")}${up?.ready ? " รอผลการประเมินรอบถัดไป" : ""}`,
    "ยังไม่มีคุณวุฒิที่รับรองแล้วในทะเบียนประวัติ",
  ]
  const step = mine ? { action: row?.action, note: row?.note } : stepFor(c, p, s, open, raised)
  return {
    ...base,
    tag: row?.tag ?? null,
    // a level with no years to serve before the next is said in one line, as the career page says it
    sides: up
      ? s.sides.map((x, i) => ({ text: x.text, has: i === 0 ? `ดำรงมา ${x.has}` : x.has, ok: x.ok, ...(x.ok ? {} : { lacks: lacks[i] }) }))
      : (row?.asks ?? []).map((x) => ({ text: x.text, has: "", ok: x.ok })),
    note: !row
      ? NO_NEXT
      : req && !(mine && step.action?.main)
        ? req.open
          ? `คำขอ ${req.no} อยู่ขั้น${STAGES[stageOf(req)]?.label ?? ""}`
          : promoted(req)
            ? null
            : `คำขอ ${req.no} สิ้นสุดแล้ว`
        : s.ok
          ? (step.note ?? null)
          : null,
    action: step.action ?? null,
  }
}

/** What the level ahead asks of each competency, or their own level when none is ahead; the furthest short come first. */
function skillsFor(level: string, next: string | undefined, l: Levelled | null): CareerAheadDto["skills"] {
  if (!l) return null
  const asked = next ? l.expected[next] : undefined
  return {
    level: next && asked ? next : level,
    round: l.round,
    // a competency asked more of already in the present post is not asked less of in the next
    rows: l.rows.map((r) => ({ name: r.name, has: r.level, need: Math.max(asked ?? 0, r.target) })).toSorted((a, b) => b.need - b.has - (a.need - a.has)),
  }
}
