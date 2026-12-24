"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { ApiError, api } from "@/shared/lib/api"
import type { ActionResult } from "@/shared/ui/action-form"
import type { SetupStep } from "./setup"

function refusal(e: unknown): ActionResult {
  if (e instanceof ApiError && [400, 403, 404, 409, 422].includes(e.problem.status)) return { error: e.problem.detail ?? e.problem.title }
  throw e
}
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim()

/** Inputs named "<list>.<n>.<field>" as one object per index, in order. */
function listOf(form: FormData, list: string): Record<string, string>[] {
  const out: Record<string, string>[] = []
  for (const [key, value] of form.entries()) {
    const m = new RegExp(`^${list}\\.(\\d+)\\.(\\w+)$`).exec(key)
    if (!m || typeof value !== "string") continue
    const i = Number(m[1])
    out[i] = { ...(out[i] ?? {}), [m[2]!]: value }
  }
  return Array.from(out, (x) => x ?? {})
}

function criteriaOf(form: FormData) {
  const dates = Object.fromEntries(["agreeFrom", "agreeTo", "evalFrom", "evalTo"].map((k) => [k, text(form, k) || undefined]))
  return { fiscalYear: text(form, "fiscalYear"), round: text(form, "round"), kpiShare: text(form, "kpiShare"), mins: ["m0", "m1", "m2", "m3"].map((k) => text(form, k)), ...dates }
}

/** KPI-01: a new round, its criteria announced; then its page, where the indicators and the competencies wait, either first. */
export async function createRound(form: FormData): Promise<ActionResult> {
  let made: { no: string }
  try {
    made = await api<{ no: string }>("/perf", { method: "POST", body: criteriaOf(form) })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  redirect(`/perf/${made.no}`)
}

export async function saveCriteria(no: string, form: FormData): Promise<ActionResult> {
  try {
    await api(`/perf/${no}/criteria`, { method: "POST", body: criteriaOf(form) })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  return { ok: "บันทึกหลักเกณฑ์แล้ว" }
}

/** KPI-02: the indicators and the units they are passed down to; then `next`, the competencies if they wait, else the forms. */
export async function saveKpis(no: string, next: SetupStep, form: FormData): Promise<ActionResult> {
  const kpis = listOf(form, "k").map((k) => ({ group: k.group ?? "", name: k.name ?? "", target: k.target ?? "", criteria: k.criteria ?? "", weight: k.weight || "0", unit: k.unit || null, from: k.from || undefined, to: k.to || undefined }))
  try {
    await api(`/perf/${no}/kpis`, { method: "POST", body: { units: form.getAll("units").map(String), kpis } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  redirect(`/perf/${no}/${next}`)
}

/** CMP-01 and CMP-02; then `next`, the indicators if they wait, else the import and the forms. */
export async function saveCompetencies(no: string, next: SetupStep, form: FormData): Promise<ActionResult> {
  const competencies = listOf(form, "c").map((c) => ({ kind: c.kind ?? "", name: c.name ?? "", behavior: c.behavior ?? "" }))
  const expected = Object.fromEntries([...form.entries()].filter(([k]) => k.startsWith("e.")).map(([k, v]) => [k.slice(2), String(v)]))
  try {
    await api(`/perf/${no}/competencies`, { method: "POST", body: { scale: [0, 1, 2, 3, 4].map((i) => text(form, `s${i}`)), competencies, expected } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  redirect(`/perf/${no}/${next}`)
}

/** OM01's import confirmed, KPI-03 and CMP-03: a form for every person of the round's units. */
export async function generateForms(no: string): Promise<ActionResult> {
  try {
    await api(`/perf/${no}/forms`, { method: "POST" })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  redirect(`/perf/${no}`)
}

/** A step of the round after its set-up (the button carries it). */
export async function roundAct(no: string, form: FormData): Promise<ActionResult> {
  try {
    await api(`/perf/${no}/act`, { method: "POST", body: { step: text(form, "step"), note: text(form, "note") } })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  return { ok: "บันทึกแล้ว" }
}

/** One sitting of a form: the tables' inputs, and the button pressed as the choice. */
export async function formAct(no: string, step: string, form: FormData): Promise<ActionResult> {
  const body = {
    step,
    choice: text(form, "choice") || undefined,
    note: text(form, "note"),
    kpiIds: form.getAll("kpiIds").map(String),
    // a share of the target left blank is not reported, not nought
    rows: listOf(form, "rows").map((x) => ({ ...x, pct: x.pct === undefined || x.pct.trim() === "" ? null : Number(x.pct) })),
    comps: listOf(form, "comps"),
    idp: text(form, "idp"),
    comment: text(form, "comment"),
    review: text(form, "review"),
    witness: text(form, "witness"),
  }
  try {
    await api(`/perf/forms/${no}/act`, { method: "POST", body })
  } catch (e) {
    return refusal(e)
  }
  revalidatePath("/", "layout")
  return { ok: "บันทึกแล้ว ใบประเมินส่งต่อไปยังขั้นถัดไป" }
}
