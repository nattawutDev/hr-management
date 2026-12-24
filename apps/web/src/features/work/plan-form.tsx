"use client"

import { PLAN, PLAN_MOST, PLAN_WAYS, type PlanCourseDto, type PlanOwn, type PlanPart, type PlanPickDto, type PlanSkillDto, planCost, planParts, planText, planValues } from "@mofhr/contracts"
import { ChevronDown, CircleCheck, Info, PencilLine } from "lucide-react"
import { type ReactNode, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { num, thRange } from "@/shared/lib/format"
import { DateField } from "@/shared/ui/date-field"
import { Select } from "@/shared/ui/select"
import { SubmitButton } from "@/shared/ui/submit-button"
import { INPUT } from "./input"
import { SkillLevel } from "./skill-level"

/** A subject ticked: a competency by its name, or one typed in (`null`); a course by its place in the list, or -1 for one's own. */
interface Pick {
  name: string | null
  course: number
  run: number
  typed: Typed
}
interface Typed {
  skill: string
  course: string
  by: string
  way: string
  hours: string
  from: string
  to: string
}
const WAYS = Object.keys(PLAN_WAYS)
const BLANK: Typed = { skill: "", course: "", by: "", way: WAYS[0]!, hours: "", from: "", to: "" }
const TEXTS = [
  ["goal", "เป้าหมาย", 2],
  ["result", "ผลที่คาดว่าจะได้รับ", 3],
  ["doing", "กิจกรรมที่จะทำ", 3],
] as const
const cost = (n: number) => (n ? `${num(n)} บาท` : "ไม่มีค่าใช้จ่าย")

/** A tick on a competency as it first is: its first course on its first run, or one to be typed where none is left this year. */
const ticked = (name: string | null, of?: PlanSkillDto): Pick => ({ name, course: of?.courses.length ? 0 : -1, run: 0, typed: BLANK })

/** A part recorded before, as a tick again: a run no longer offered gives way to the next one. */
function again(p: PlanPart, plan: PlanPickDto): Pick {
  const course = p.of?.courses.findIndex((c) => c.title === p.course) ?? -1
  const run = p.of?.courses[course]?.runs.findIndex((r) => r.from === p.from && r.to === p.to) ?? 0
  const inYear = (d: string) => (d >= plan.from && d <= plan.to ? d : "")
  return { name: p.of ? p.skill : null, course, run: Math.max(0, run), typed: { skill: p.skill, course: p.course, by: p.by, way: WAYS.includes(p.way) ? p.way : WAYS[0]!, hours: p.hours ? String(p.hours) : "", from: inYear(p.from), to: inYear(p.to) } }
}

function partOf(p: Pick, plan: PlanPickDto): PlanPart {
  const of = p.name === null ? undefined : plan.skills.find((s) => s.name === p.name)
  const c = of?.courses[p.course]
  const at = { skill: of?.name ?? p.typed.skill, ...(of ? { of } : {}) }
  if (!c) return { ...at, course: p.typed.course, by: p.typed.by, way: p.typed.way, hours: Number(p.typed.hours) || 0, from: p.typed.from, to: p.typed.to, cost: 0 }
  return { ...at, course: c.title, by: c.by, way: c.way, hours: c.hours, cost: c.cost, ...c.runs[p.run]! }
}

/**
 * Making a development plan (IDP, M4A A10) by choosing, where there were twelve boxes to type: tick what to develop, those
 * the person is short of already ticked, pick a course, and the plan is written beside it as they choose, every word of
 * it open to change. A person with every level is told so and shown what the next level asks more of, ticked in the same
 * way ("ก้าวต่อไป" on their profile leads here), or picks what to build on; one never levelled picks or types.
 * It sends the flow's own fields (`planValues` of contracts), so the API takes it as it takes a plan typed field by field.
 * `values`: what was recorded before, for a plan sent back or one สบค. began. `more` stands under the list.
 */
export function PlanForm({ plan, values = {}, send, more }: { plan: PlanPickDto; values?: Record<string, string>; send: string; more?: ReactNode }) {
  const [picks, setPicks] = useState<Pick[]>(() => {
    // of a plan typed in words, only one subject has a place in the list
    const before = planParts(values, plan).map((p) => again(p, plan))
    const kept = before.filter((p, i) => before.findIndex((q) => q.name === p.name) === i).slice(0, PLAN_MOST)
    return kept.length ? kept : plan.picked.map((name) => ticked(name, plan.skills.find((s) => s.name === name)))
  })
  const [own, setOwn] = useState<PlanOwn>(() => {
    // words recorded before are the person's own where the system would not have written the same
    const before = planParts(values, plan)
    const text = planText(before)
    const kept: PlanOwn = {}
    for (const [k] of TEXTS) if (values[PLAN[k]] && values[PLAN[k]] !== text[k]) kept[k] = values[PLAN[k]]
    if (before.length && planCost(values[PLAN.cost]) !== before.reduce((n, p) => n + p.cost, 0)) kept.cost = String(planCost(values[PLAN.cost]))
    return kept
  })

  // in the list's order, whichever was ticked first: the widest gap leads the plan
  const place = (p: Pick) => (p.name === null ? plan.skills.length : plan.skills.findIndex((s) => s.name === p.name))
  const parts = picks.toSorted((a, b) => place(a) - place(b)).map((p) => partOf(p, plan))
  const sent = planValues(parts, own)
  const [from, to] = (sent[PLAN.span] ?? "").split("/")
  const hours = parts.reduce((n, p) => n + p.hours, 0)

  const full = picks.length >= PLAN_MOST
  const pickOf = (name: string | null) => picks.find((p) => p.name === name)
  const toggle = (name: string | null, of?: PlanSkillDto) => setPicks((ps) => (ps.some((p) => p.name === name) ? ps.filter((p) => p.name !== name) : [...ps, ticked(name, of)]))
  const change = (name: string | null) => (to: Partial<Pick>) => setPicks((ps) => ps.map((p) => (p.name === name ? { ...p, ...to } : p)))
  const say = (k: keyof PlanOwn, v: string | undefined) => setOwn((o) => ({ ...o, [k]: v }))

  const short = plan.skills.filter((s) => s.level !== null && s.level < s.target)
  // with nothing short, what the next level asks more of leads the list
  const lead = short.length ? short : plan.skills.filter((s) => s.next)
  const rest = plan.skills.filter((s) => !lead.includes(s))
  const row = (s: PlanSkillDto) => <Skill key={s.name} s={s} plan={plan} pick={pickOf(s.name)} off={full && !pickOf(s.name)} onToggle={() => toggle(s.name, s)} onChange={change(s.name)} />
  const other = pickOf(null)

  return (
    <div data-plan-form className="@container">
      <div className="grid gap-x-8 gap-y-7 @4xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section aria-label="เรื่องที่จะพัฒนา" className="flex min-w-0 flex-col gap-3">
          <Head no={1} title="เลือกเรื่องที่จะพัฒนา" hint={full ? `ครบ ${PLAN_MOST} เรื่องแล้ว นำออกก่อนจึงเลือกเรื่องอื่นได้` : `ไม่เกิน ${PLAN_MOST} เรื่อง`} />
          {!plan.round ? (
            <Note icon={<Info className="mt-0.5 size-4 shrink-0" aria-hidden />} className="bg-surface-muted text-ink-2">
              ยังไม่มีผลประเมินที่ให้ระดับสมรรถนะครบทุกเรื่อง จึงยังบอกไม่ได้ว่าขาดเรื่องใด เลือกเรื่องที่อยากพัฒนา หรือพิมพ์เองได้
            </Note>
          ) : short.length ? (
            <p className="text-ink-2 text-[13.5px] leading-[1.6]">
              ขาด <b className="text-ink font-semibold">{short.length} เรื่อง</b> จาก {plan.skills.length} เรื่อง ตามผลประเมินสมรรถนะ{plan.round}
            </p>
          ) : (
            <>
              <Note icon={<CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />} className="bg-ok-bg text-ok font-medium">
                ถึงระดับที่ตำแหน่งต้องมีครบทั้ง {plan.skills.length} เรื่อง ตามผลประเมินสมรรถนะ{plan.round}
                {lead.length ? "" : " เลือกเรื่องที่อยากพัฒนาต่อ"}
              </Note>
              {lead.length ? (
                <p className="text-ink-2 text-[13.5px] leading-[1.6]">
                  ถ้าจะเลื่อนเป็นระดับ{plan.ahead} ต้องเพิ่มอีก <b className="text-ink font-semibold">{lead.length} เรื่อง</b>
                </p>
              ) : null}
            </>
          )}
          <ul className="flex flex-col gap-2.5">{(lead.length ? lead : rest).map(row)}</ul>
          {lead.length && rest.length ? (
            <details className="group" open={rest.some((s) => pickOf(s.name)) || undefined}>
              <summary className="text-ink-2 hover:text-primary flex min-h-10 cursor-pointer list-none items-center gap-1.5 text-[13.5px] font-medium [&::-webkit-details-marker]:hidden">
                อีก {rest.length} เรื่องครบแล้ว เลือกพัฒนาต่อได้
                <ChevronDown className="text-muted size-4 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <ul className="mt-1 flex flex-col gap-2.5">{rest.map(row)}</ul>
            </details>
          ) : null}
          <Box on={!!other} off={full && !other} onToggle={() => toggle(null)} title={<span className="block text-[14.5px] leading-[1.5] font-semibold">เรื่องอื่นที่อยากพัฒนา</span>}>
            {other ? (
              <div className="flex flex-col gap-3 px-4 pb-4">
                <Field label="เรื่องที่จะพัฒนา">
                  <input value={other.typed.skill} onChange={(e) => change(null)({ typed: { ...other.typed, skill: e.target.value } })} required className={INPUT} placeholder="เช่น ภาษาอังกฤษเพื่อการทำงาน" />
                </Field>
                <Own typed={other.typed} plan={plan} onChange={(typed) => change(null)({ typed })} />
              </div>
            ) : null}
          </Box>
          {more}
        </section>

        <section aria-label="แผนที่จะส่ง" className="border-line flex min-w-0 flex-col gap-4 max-@4xl:border-t max-@4xl:pt-6 @4xl:border-l @4xl:pl-8">
          <Head no={2} title="ตรวจแผน" hint="ระบบเขียนให้ แก้ได้ทุกช่อง" />
          {Object.entries(sent).map(([k, v]) => (TEXTS.some(([t]) => PLAN[t] === k) || k === PLAN.cost ? null : <input key={k} type="hidden" name={`f.${k}`} value={v} />))}
          {parts.length ? (
            <>
              <dl className="bg-surface-muted rounded-control grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 px-4 py-3 text-[14px]">
                <div>
                  <dt className="text-muted text-xs">ระยะเวลา</dt>
                  <dd className="font-semibold">{from && to ? thRange(from, to) : "ยังไม่ได้เลือกวันที่"}</dd>
                </div>
                {hours ? (
                  <div>
                    <dt className="text-muted text-xs">รวม</dt>
                    <dd className="font-semibold tabular-nums">{num(hours)} ชั่วโมง</dd>
                  </div>
                ) : null}
              </dl>
              {TEXTS.map(([k, label, rows]) => (
                <Field key={k} label={label} aside={own[k] !== undefined ? <Rewrite onClick={() => say(k, undefined)} what={label} /> : null}>
                  <textarea name={`f.${PLAN[k]}`} value={sent[PLAN[k]]} onChange={(e) => say(k, e.target.value)} required rows={rows} className={cn(INPUT, "field-sizing-content min-h-20 leading-[1.6]")} />
                </Field>
              ))}
              <Field label="ค่าใช้จ่าย (บาท)" aside={own.cost !== undefined ? <Rewrite onClick={() => say("cost", undefined)} what="ค่าใช้จ่าย" /> : null}>
                <input name={`f.${PLAN.cost}`} type="number" min={0} required value={sent[PLAN.cost]} onChange={(e) => say("cost", e.target.value)} className={cn(INPUT, "max-w-48 tabular-nums")} />
              </Field>
            </>
          ) : (
            <p className="border-line-strong text-muted rounded-control border border-dashed px-4 py-8 text-center text-[13.5px] leading-[1.6]">เลือกเรื่องที่จะพัฒนาแล้ว ระบบเขียนแผนให้ที่นี่</p>
          )}
          <Field label="หมายเหตุ (ถ้ามี)">
            <input name="note" className={INPUT} placeholder="ข้อความถึงผู้ทำขั้นถัดไป" />
          </Field>
          <div>
            <SubmitButton disabled={!parts.length}>{send}</SubmitButton>
          </div>
        </section>
      </div>
    </div>
  )
}

function Head({ no, title, hint }: { no: number; title: string; hint: string }) {
  return (
    <h3 className="text-[16px] leading-[1.5] font-semibold">
      {no}. {title}
      <span className="text-muted ml-2 text-[13px] font-normal">{hint}</span>
    </h3>
  )
}
function Note({ icon, className, children }: { icon: ReactNode; className: string; children: ReactNode }) {
  return (
    <p className={cn("rounded-control flex items-start gap-2 px-4 py-3 text-[13.5px] leading-[1.6]", className)}>
      {icon}
      {children}
    </p>
  )
}
function Field({ label, aside, className, children }: { label: string; aside?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <label className="flex flex-col gap-1.5 text-[13.5px]">
        <span className="text-ink-2 font-medium">{label}</span>
        {children}
      </label>
      {/* after the field and outside its label, which would otherwise name the button */}
      {aside ? <span className="absolute top-0 right-0">{aside}</span> : null}
    </div>
  )
}
/** Takes back what was typed over the system's words. */
function Rewrite({ onClick, what }: { onClick: () => void; what: string }) {
  return (
    <button type="button" onClick={onClick} className="text-primary cursor-pointer text-[13px] font-medium hover:underline">
      ใช้ข้อความของระบบ<span className="sr-only"> {what}</span>
    </button>
  )
}

/** A refusal resets the form, and a tick would go back to how it first came: what it goes back to is kept as it is now. */
const stay = (on: boolean) => (e: HTMLInputElement | null) => {
  if (e) e.defaultChecked = on
}

/** One subject to tick, with what is done about it under it once ticked. */
function Box({ on, off, onToggle, title, children }: { on: boolean; off: boolean; onToggle: () => void; title: ReactNode; children: ReactNode }) {
  return (
    <div className={cn("rounded-control border transition-colors", on ? "border-primary" : "border-line", !on && !off && "hover:border-line-strong")}>
      <label className={cn("flex items-start gap-3 px-4 py-3 has-focus-visible:ring-4 has-focus-visible:ring-selected rounded-control", off ? "text-idle cursor-not-allowed" : "cursor-pointer")}>
        <input ref={stay(on)} type="checkbox" checked={on} disabled={off} onChange={onToggle} className="accent-primary mt-1 size-4 shrink-0" />
        <span className="block min-w-0 flex-1">{title}</span>
      </label>
      {children}
    </div>
  )
}

function Skill({ s, plan, pick, off, onToggle, onChange }: { s: PlanSkillDto; plan: PlanPickDto; pick?: Pick; off: boolean; onToggle: () => void; onChange: (to: Partial<Pick>) => void }) {
  return (
    <li>
      <Box on={!!pick} off={off} onToggle={onToggle} title={<SkillLevel name={s.name} level={s.level} target={s.target} next={s.next && plan.ahead ? { level: plan.ahead, need: s.next } : undefined} />}>
        {pick ? (
          <fieldset className="border-line mx-4 border-t pt-1 pb-3">
            <legend className="sr-only">หลักสูตรสำหรับ{s.name}</legend>
            {s.courses.map((c, i) => (
              <Course key={c.title} of={s.name} on={pick.course === i} onPick={() => onChange({ course: i, run: 0 })} title={c.title} note={`${c.by} · ${c.way} ${c.hours} ชั่วโมง · ${cost(c.cost)}`}>
                <Runs c={c} run={pick.run} onChange={(run) => onChange({ run })} />
              </Course>
            ))}
            <Course of={s.name} on={pick.course < 0} onPick={() => onChange({ course: -1 })} title="หลักสูตรหรือกิจกรรมอื่น" note={s.courses.length ? "" : "ปีงบประมาณนี้ไม่มีหลักสูตรในรายการที่ยังไม่เริ่ม"}>
              <Own typed={pick.typed} plan={plan} onChange={(typed) => onChange({ typed })} />
            </Course>
          </fieldset>
        ) : null}
      </Box>
    </li>
  )
}

function Course({ of, on, onPick, title, note, children }: { of: string; on: boolean; onPick: () => void; title: string; note: string; children: ReactNode }) {
  return (
    <div className="border-line not-last:border-b py-2.5">
      <label className="has-focus-visible:ring-selected flex cursor-pointer items-start gap-3 rounded-tag has-focus-visible:ring-4">
        <input ref={stay(on)} type="radio" name={`course of ${of}`} checked={on} onChange={onPick} className="accent-primary mt-1 size-4 shrink-0" />
        <span className="min-w-0">
          <span className={cn("block text-[14px] leading-[1.5]", on ? "font-semibold" : "font-medium")}>{title}</span>
          {note ? <span className="text-muted block text-[13px] leading-[1.55]">{note}</span> : null}
        </span>
      </label>
      {on ? <div className="mt-2 pl-7">{children}</div> : null}
    </div>
  )
}

/** The days a course is given: said when there is one run left, chosen when there are more. */
function Runs({ c, run, onChange }: { c: PlanCourseDto; run: number; onChange: (run: number) => void }) {
  const label = c.way === "ห้องเรียน" ? "วันอบรม" : "ช่วงเวลา"
  const days = c.runs.map((r) => thRange(r.from, r.to))
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13.5px]">
      <span className="text-ink-2 font-medium">{label}</span>
      {days.length > 1 ? <Select value={String(run)} onChange={(v) => onChange(Number(v))} options={days.map((d, i) => ({ value: String(i), label: d }))} label={label} className={INPUT} wrap="w-full max-w-64" /> : <span className="font-semibold">{days[0]}</span>}
    </div>
  )
}

/** A course or an activity of the person's own, typed; its days stay inside the fiscal year. */
function Own({ typed, plan, onChange }: { typed: Typed; plan: PlanPickDto; onChange: (typed: Typed) => void }) {
  const set = (k: keyof Typed) => (v: string) => onChange({ ...typed, [k]: v })
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="ชื่อหลักสูตรหรือกิจกรรม" className="sm:col-span-2">
        <input value={typed.course} onChange={(e) => set("course")(e.target.value)} required className={INPUT} />
      </Field>
      <Field label="รูปแบบการพัฒนา">
        <Select value={typed.way} onChange={set("way")} options={WAYS} label="รูปแบบการพัฒนา" className={INPUT} />
      </Field>
      <Field label="สถาบันหรือผู้จัด">
        <input value={typed.by} onChange={(e) => set("by")(e.target.value)} className={INPUT} />
      </Field>
      <Field label="เริ่มวันที่">
        <DateField value={typed.from} min={plan.from} max={plan.to} onChange={(v) => onChange({ ...typed, from: v, to: !typed.to || typed.to < v ? v : typed.to })} required label="เริ่มวันที่" className={INPUT} />
      </Field>
      <Field label="ถึงวันที่">
        <DateField value={typed.to} min={typed.from || plan.from} max={plan.to} onChange={set("to")} required label="ถึงวันที่" className={INPUT} />
      </Field>
      <Field label="จำนวนชั่วโมง">
        <input type="number" min={1} value={typed.hours} onChange={(e) => set("hours")(e.target.value)} className={INPUT} />
      </Field>
    </div>
  )
}
