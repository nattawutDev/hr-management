"use client"

import { type PerfFormDto, type PerfStepDto, perfScores } from "@mofhr/contracts"
import Link from "next/link"
import { type ReactNode, useState } from "react"
import { formAct } from "@/features/perf/actions"
import { cn } from "@/shared/lib/cn"
import { ActionForm } from "@/shared/ui/action-form"
import { buttonClass } from "@/shared/ui/button"
import { Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { ScoreBox } from "./score-box"
import { StarInput } from "./stars"

const FIELD = "border-line bg-surface focus:border-primary focus:ring-selected rounded-control w-full border px-3 py-2 text-[14px] outline-none focus:ring-4"

/**
 * The evaluator's sitting (KPI-11, CMP-07, CMP-08) as a scorecard: the score so far on top, then a card a criterion with
 * its stars and what to go by, the development plan and a note, and the buttons on a bar that stays. The score is counted
 * as it is given, by the API's own formula (`perfScores`). What is typed stays when the API refuses the form.
 */
export function EvaluateForm({ f, w, cancel }: { f: PerfFormDto; w: PerfStepDto; cancel?: string }) {
  const kpi = w.boxes.includes("KPI-11")
  const cmp = w.boxes.includes("CMP-07")
  const [scores, setScores] = useState(f.rows.map((x) => x.score))
  const [levels, setLevels] = useState(f.comps.map((x) => x.level ?? x.self))
  const [notes, setNotes] = useState(f.comps.map((x) => x.note))
  const [idp, setIdp] = useState(f.idp)
  const [note, setNote] = useState("")
  const put = <T,>(list: T[], i: number, v: T) => list.map((x, n) => (n === i ? v : x))
  const asked = (kpi ? scores.length : 0) + (cmp ? levels.length : 0)
  const given = (kpi ? scores.filter((x) => x !== null).length : 0) + (cmp ? levels.filter((x) => x !== null).length : 0)
  const s = perfScores(f.rows.map((x, i) => ({ score: scores[i]!, weight: x.weight })), f.comps.map((x, i) => ({ level: levels[i]!, expected: x.expected })), f.round.criteria)
  const whole = scores.every((x) => x !== null) && levels.every((x) => x !== null)
  return (
    <ActionForm action={formAct.bind(null, f.no, w.key)} className="flex flex-col gap-5">
      <ScoreBox total={whole ? s.total : null} level={whole ? s.level : null} kpiPct={scores.some((x) => x !== null) ? s.kpiPct : null} cmpPct={levels.some((x) => x !== null) ? s.cmpPct : null} kpiShare={f.round.criteria.kpiShare} note={`ให้คะแนนแล้ว ${given} จาก ${asked} ข้อ`} />

      {kpi ? (
        <Group title="ผลสัมฤทธิ์ของงาน" hint="ให้คะแนน 1–5 เทียบผลงานกับค่าเป้าหมาย" done={scores.filter((x) => x !== null).length} of={scores.length}>
          {f.rows.map((x, i) => {
            const by = f.choices.find((k) => k.id === x.kpiId)?.criteria
            return (
              <Item key={i} title={x.name} about={by ? `เกณฑ์: ${by}` : undefined} aside={`น้ำหนัก ${x.weight}`}>
                <p className="text-ink-2 text-[13.5px] leading-[1.6]">
                  เป้าหมาย {x.target} · ผลงาน {x.result || "–"}
                  {x.pct !== null ? ` · ทำได้ ${x.pct}% ของเป้าหมาย` : ""}
                  {x.evidence ? <span className="text-muted block text-xs">หลักฐาน: {x.evidence}</span> : null}
                </p>
                <StarInput name={`rows.${i}.score`} label={`คะแนนของ ${x.name}`} unit="คะแนน" value={scores[i]!} onPick={(n) => setScores((l) => put(l, i, n))} />
              </Item>
            )
          })}
        </Group>
      ) : null}

      {cmp ? (
        <Group title="สมรรถนะ" hint="ให้ระดับที่พบจริง 1–5 เทียบระดับที่คาดหวังของตำแหน่ง" done={levels.filter((x) => x !== null).length} of={levels.length}>
          {f.comps.map((c, i) => {
            const short = levels[i] !== null && levels[i]! < c.expected
            return (
              <Item key={c.id} title={c.name} about={c.behavior || c.kind} aside={`คาดหวังระดับ ${c.expected}`}>
                <p className="text-ink-2 text-[13.5px]">
                  ประเมินตนเองระดับ {c.self ?? "–"}
                  {c.selfNote ? ` · ${c.selfNote}` : ""}
                </p>
                <StarInput name={`comps.${i}.level`} label={`ระดับของ ${c.name}`} value={levels[i]!} meanings={f.round.scale} onPick={(n) => setLevels((l) => put(l, i, n))} />
                <label className="flex flex-col gap-1 text-[13px]">
                  <span className={cn("font-medium", short ? "text-warn" : "text-ink-2")}>พฤติกรรมที่พบ {short ? "(จำเป็น เพราะต่ำกว่าระดับที่คาดหวัง)" : "(ถ้ามี)"}</span>
                  <input name={`comps.${i}.note`} value={notes[i]} onChange={(e) => setNotes((l) => put(l, i, e.target.value))} className={cn(FIELD, short && !notes[i]?.trim() && "border-warn-dot")} />
                </label>
              </Item>
            )
          })}
          <label className="bg-surface border-line rounded-card flex flex-col gap-1.5 border p-4 text-[13.5px]">
            <span className="font-semibold">
              แผนพัฒนารายบุคคล (IDP) ที่ตกลงร่วมกัน <span className="text-muted font-normal">(จำเป็น)</span>
            </span>
            <textarea name="idp" rows={2} value={idp} onChange={(e) => setIdp(e.target.value)} className={FIELD} />
          </label>
        </Group>
      ) : null}

      <label className="flex flex-col gap-1.5 text-[13.5px]">
        <span className="text-ink-2 font-medium">{kpi ? "หมายเหตุ (จำเป็นเมื่อส่งกลับแก้ไข)" : "หมายเหตุ (ถ้ามี)"}</span>
        <textarea name="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={FIELD} />
      </label>

      <div className="border-line bg-surface/95 sticky bottom-0 z-10 -mx-6 flex flex-wrap items-center justify-end gap-2 border-t px-6 py-3.5 backdrop-blur-md">
        <span className="text-muted mr-auto text-[13px] tabular-nums">
          ให้คะแนนแล้ว {given} จาก {asked} ข้อ
        </span>
        {cancel ? (
          <Link href={cancel} scroll={false} className={buttonClass("quiet")}>
            ยกเลิก
          </Link>
        ) : null}
        {kpi ? (
          <SubmitButton name="choice" value="ส่งกลับแก้ไข" variant="outline">
            ส่งกลับให้แก้ไขหลักฐาน
          </SubmitButton>
        ) : null}
        <SubmitButton>บันทึกผลการประเมิน</SubmitButton>
      </div>
    </ActionForm>
  )
}

function Group({ title, hint, done, of, children }: { title: string; hint: string; done: number; of: number; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-[17px]">{title}</h3>
        <Pill tone={done === of ? "ok" : "info"}>
          {done}/{of} ข้อ
        </Pill>
        <p className="text-muted w-full text-[13px]">{hint}</p>
      </header>
      {children}
    </section>
  )
}

function Item({ title, about, aside, children }: { title: string; about?: string; aside: string; children: ReactNode }) {
  return (
    <article className="bg-surface border-line rounded-card border">
      <header className="border-line flex items-start justify-between gap-4 border-b px-4 py-3">
        <div className="min-w-0">
          <h4 className="text-[15px] leading-[1.45] font-semibold">{title}</h4>
          {about ? <p className="text-muted mt-0.5 text-[13px] leading-[1.55]">{about}</p> : null}
        </div>
        <span className="bg-surface-muted text-ink-2 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold">{aside}</span>
      </header>
      <div className="flex flex-col gap-2.5 px-4 py-3">{children}</div>
    </article>
  )
}
