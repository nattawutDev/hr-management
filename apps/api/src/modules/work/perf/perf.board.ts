import type { PerfBoardCardDto, PerfBoardDto, PerfBoardKpiDto, PerfKpiDetailDto } from "@mofhr/contracts"
import { daysBetween } from "../../../shared/dates"
import { type FormState, type Kpi, type RoundState, type Row, SITTINGS, formStage, waiting } from "./perf.machine"

/**
 * The round at a glance, worked out from its forms (pure). Asked for at the lead's meeting of 21 Dec 2026: how many people
 * each unit has evaluated, the master indicators and how many met them, drawn like a Gantt chart (the lead's picture).
 *
 * Whether a line of an agreement "met" its indicator: once scored (KPI-11), a score of 3 or more [mock: the SA leaves the
 * method to สป.กค., its Q1]; before that, a share of the target reached at or ahead of the share of the indicator's period
 * gone (on plan, behind plan). A line with no report yet is pending.
 */

/** A form of the round with whom it is for. */
export interface BoardForm {
  no: string
  personId: string
  f: FormState
  name: string
  title: string
  photo: string | null
  unitName: string
}

export const COLUMNS = [
  { key: "agree", name: "จัดทำข้อตกลง" },
  { key: "during", name: "ระหว่างรอบ" },
  { key: "end", name: "ประเมินและแจ้งผล" },
  { key: "done", name: "เสร็จสิ้น" },
] as const
/** The column of a form: its stage, 0 ข้อตกลง · 1 ระหว่างรอบ · 2–4 ประเมิน แจ้งผล เห็นชอบ · 5 through. */
export const columnOf = (f: FormState) => [0, 1, 2, 2, 2, 3][formStage(f)]!

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, x) => a + x, 0) / xs.length) : null)

/** Share of an indicator's period gone on a day, percent. */
export function plannedOf(k: Pick<Kpi, "from" | "to">, day: string): number {
  return Math.round(Math.max(0, Math.min(1, daysBetween(k.from, day) / Math.max(1, daysBetween(k.from, k.to)))) * 100)
}

/** The day a form last reported its work (KPI-07 or KPI-10): a line is on plan if it was on plan that day. */
export function reportDayOf(f: FormState, day: string): string {
  return [...f.log].reverse().find((l) => l.box === "KPI-07" || l.box === "KPI-10")?.at ?? day
}

/** Whether a line met its indicator; null while it has no report. */
export function metOf(x: Row, planned: number): boolean | null {
  if (x.score !== null && x.score > 0) return x.score >= 3
  if (x.pct === null) return null
  return x.pct >= planned
}

function kpiOf(k: Kpi, i: number, forms: BoardForm[], day: string): PerfBoardKpiDto {
  const pairs = forms.flatMap((x) => x.f.rows.filter((r) => r.kpiId === k.id).map((row) => ({ row, at: reportDayOf(x.f, day) })))
  const lines = pairs.map((p) => p.row)
  const planned = plannedOf(k, day)
  const met = pairs.map((p) => metOf(p.row, plannedOf(k, p.at)))
  return {
    id: k.id,
    letter: LETTERS[i] ?? String(i + 1),
    name: k.name,
    group: k.group,
    target: k.target,
    from: k.from,
    to: k.to,
    unit: k.unit,
    people: lines.length,
    pct: avg(lines.filter((x) => x.pct !== null).map((x) => x.pct!)),
    planned,
    reached: met.filter((m) => m === true).length,
    missed: met.filter((m) => m === false).length,
    pending: met.filter((m) => m === null).length,
  }
}

export function board(r: RoundState, forms: BoardForm[], unitNames: Map<string, string>, unit: string | null, day: string, mine: (x: BoardForm) => boolean): PerfBoardDto {
  const shown = unit ? forms.filter((x) => x.f.unit === unit) : forms
  const kpis = r.kpis.map((k, i) => ({ k, i })).filter(({ k }) => !unit || !k.unit || k.unit === unit)
  const unitsDto = r.units.map((id) => {
    const of = forms.filter((x) => x.f.unit === id)
    const lines = of.flatMap((x) => x.f.rows.map((row) => ({ row, planned: plannedOf(r.kpis.find((k) => k.id === row.kpiId) ?? r, reportDayOf(x.f, day)) })))
    const met = lines.map((l) => metOf(l.row, l.planned))
    return {
      id,
      name: unitNames.get(id) ?? id,
      forms: of.length,
      columns: COLUMNS.map((_, c) => of.filter((x) => columnOf(x.f) === c).length),
      followed: of.filter((x) => x.f.log.some((l) => l.box === "KPI-08")).length,
      evaluated: of.filter((x) => x.f.log.some((l) => l.box === "KPI-11")).length,
      pct: avg(lines.filter((l) => l.row.pct !== null).map((l) => l.row.pct!)),
      reached: met.filter((m) => m === true).length,
      missed: met.filter((m) => m === false).length,
    }
  })
  const formPct = (x: BoardForm) => avg(x.f.rows.filter((r) => r.pct !== null).map((r) => r.pct!))
  const columns = COLUMNS.map((c, ci) => {
    const of = shown.filter((x) => columnOf(x.f) === ci)
    const cards: PerfBoardCardDto[] = unit
      ? of.map((x) => {
          const w = waiting(x.f)[0]
          return {
            kind: "form",
            no: x.no,
            personId: x.personId,
            name: x.name,
            title: x.title,
            photo: x.photo,
            step: x.f.status === "done" ? "ผ่านความเห็นชอบแล้ว" : w ? SITTINGS[w.step].title : x.f.waitEnd ? "รอประเมินสิ้นรอบ" : "",
            mine: mine(x),
            pct: formPct(x),
            level: x.f.level,
          }
        })
      : r.units
          .map((id) => ({ id, of: of.filter((x) => x.f.unit === id) }))
          .filter((u) => u.of.length)
          .map((u) => ({ kind: "unit", id: u.id, name: unitNames.get(u.id) ?? u.id, count: u.of.length, photos: u.of.flatMap((x) => (x.photo ? [x.photo] : [])).slice(0, 3), pct: avg(u.of.flatMap((x) => (formPct(x) === null ? [] : [formPct(x)!]))) }))
    return { key: c.key, name: c.name, cards }
  })
  return {
    unit,
    today: day,
    scored: shown.some((x) => x.f.rows.some((row) => row.score !== null && row.score > 0)),
    kpis: kpis.map(({ k, i }) => kpiOf(k, i, shown, day)),
    units: unitsDto,
    columns,
  }
}

/** One indicator, unit by unit and person by person. */
export function kpiDetail(r: RoundState, forms: BoardForm[], unitNames: Map<string, string>, id: string, day: string): Omit<PerfKpiDetailDto, "round"> | null {
  const i = r.kpis.findIndex((k) => k.id === id)
  const k = r.kpis[i]
  if (!k) return null
  const has = forms.filter((x) => x.f.rows.some((row) => row.kpiId === id))
  return {
    kpi: { ...kpiOf(k, i, forms, day), criteria: k.criteria, weight: k.weight },
    scored: has.some((x) => x.f.rows.some((row) => row.kpiId === id && row.score !== null && row.score > 0)),
    units: r.units
      .filter((u) => !k.unit || k.unit === u)
      .map((u) => {
        const s = kpiOf(k, i, forms.filter((x) => x.f.unit === u), day)
        return { id: u, name: unitNames.get(u) ?? u, people: s.people, pct: s.pct, reached: s.reached, missed: s.missed, pending: s.pending }
      }),
    people: has
      .map((x) => {
        const row = x.f.rows.find((y) => y.kpiId === id)!
        return { personId: x.personId, no: x.no, name: x.name, title: x.title, unit: x.unitName, photo: x.photo, pct: row.pct, score: row.score && row.score > 0 ? row.score : null, progress: row.progress, result: row.result, reached: metOf(row, plannedOf(k, reportDayOf(x.f, day))) }
      })
      .sort((a, b) => a.unit.localeCompare(b.unit, "th") || (b.pct ?? -1) - (a.pct ?? -1)),
  }
}
