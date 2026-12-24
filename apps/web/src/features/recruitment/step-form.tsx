"use client"

import type { EligibleListDto, StepChoiceDto, StepFindingDto, StepViewDto } from "@mofhr/contracts"
import { ArrowRight, Check, CircleAlert, CircleCheck, Lock, PencilLine, X } from "lucide-react"
import { useState } from "react"
import { cn } from "@/shared/lib/cn"
import { ActionForm } from "@/shared/ui/action-form"
import { Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { submitStep } from "./actions"
import { ListTable } from "./list-table"
import { MarksSheet, RulesEditor } from "./marks-sheet"
import { Field, KeepTyped, type Values, opening } from "./step-fields"

/**
 * What one step asks of the person whose turn it is: what the system worked out (to be confirmed, not guessed), the
 * table to choose in or the sheet to mark, what to record, and at a decision the ways out as equal choices that each
 * say what they lead to, with one button that sends the answer. Until 24 Dec 2026 each way out was a button of its
 * own, one solid and the rest not, which read as advice (the review of 16 Dec 2569 asked for another layout).
 *
 * To anyone else it shows what was found and says whose step it is: a form opened with its samples would read as
 * something already recorded.
 */
export function StepForm({ caseNo, step, lists, inside }: { caseNo: string; step: StepViewDto; lists: EligibleListDto[]; inside: boolean }) {
  const t = step.task
  const act = step.canAct
  const [values, setValues] = useState<Values>(() => opening([...t.fields, ...(step.choices ?? []).flatMap((c) => c.fields)]))
  const [choice, setChoice] = useState(() => firstOf(step))
  const [list, setList] = useState(() => lists.find((l) => l.best)?.agency)
  const field = (f: StepViewDto["task"]["fields"][number]) => <Field key={f.key} f={f} value={values[f.key] ?? ""} onChange={(v) => setValues((now) => ({ ...now, [f.key]: v }))} wide={f.kind === "text" && (f.sample.length > 44 || f.key === "reason")} />
  const way = step.choices?.find((c) => c.index === choice)
  const send = async (form: FormData) => (step.choices && form.get("choice") === null ? { error: "เลือก 1 ทางก่อน แล้วกดอีกครั้ง" } : submitStep(caseNo, step.id, form))
  // which lists are left and who still has the right to the post is not told to an outside agency or an applicant
  const finding = act || inside ? step.finding : null
  return (
    <KeepTyped>
      <ActionForm action={send} className="flex flex-col gap-4">
        {finding ? <Finding f={finding} /> : null}
        {act && step.lists ? <ListTable lists={lists} picked={list} onPick={step.lists === "pick" ? setList : undefined} /> : null}
        {act && step.sheet ? <MarksSheet sheet={step.sheet} /> : null}
        {act && t.fields.length ? (
          <section aria-label="สิ่งที่ต้องบันทึก">
            <h3 className="text-ink-2 mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
              <PencilLine className="text-primary size-4" aria-hidden />
              สิ่งที่ต้องบันทึก
            </h3>
            <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">{t.fields.map(field)}</div>
          </section>
        ) : null}
        {act && step.rules ? <RulesEditor rules={step.rules} /> : null}
        {act && step.choices ? <Ways title={t.title} choices={step.choices} propose={step.finding?.propose ?? null} chosen={choice} onChoose={setChoice} /> : null}
        {act && way?.fields.length ? <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">{way.fields.map(field)}</div> : null}

        <div className="border-line flex flex-col gap-3 border-t pt-4">
          {act ? (
            <span data-tip={step.system ? "ขั้นนี้ระบบทำเอง กดเพื่อให้ระบบทำงาน" : "เมื่อบันทึก งานจะไปต่อขั้นถัดไป และเก็บลงประวัติการดำเนินการ แก้ย้อนหลังไม่ได้"} className="self-start">
              <SubmitButton>
                {step.system ? null : <CircleCheck className="size-4" aria-hidden />}
                {t.done}
              </SubmitButton>
            </span>
          ) : (
            <div className="bg-surface-muted w-full rounded-control px-4 py-3 text-[13px]">
              งานนี้เป็นของ <b className="font-semibold">{step.laneName}</b>
              <span className="text-muted block text-xs">คุณเปิดดูได้ แต่ดำเนินการแทนไม่ได้ งานนี้อยู่ในรายการงานของ{step.laneName}แล้ว</span>
            </div>
          )}
          {t.next ? <Next text={t.next} /> : null}
        </div>
      </ActionForm>
    </KeepTyped>
  )
}

/** A decision opens on the answer the system proposes, or on the only one that can be given; a person's own choice opens on none. */
function firstOf(step: StepViewDto): number | null {
  if (step.finding && step.finding.propose !== null) return step.finding.propose
  const open = step.choices?.filter((c) => !c.blocked) ?? []
  return open.length === 1 ? open[0]!.index : null
}

function Next({ text }: { text: string }) {
  return (
    <span className="text-muted flex items-start gap-1.5 text-xs leading-[1.6]">
      <ArrowRight className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>{text}</span>
    </span>
  )
}

/** What the system worked out: the answer in one line, and the conditions behind it with what was found for each. */
function Finding({ f }: { f: StepFindingDto }) {
  const bad = f.propose === 1 || f.lines.some((l) => !l.ok)
  const Icon = bad ? CircleAlert : CircleCheck
  return (
    <section aria-label="ผลที่ระบบตรวจให้" className="border-line bg-surface rounded-control border">
      <div className="flex items-start gap-3 px-4 py-3">
        <Icon className={cn("mt-0.5 size-5 shrink-0", bad ? "text-danger" : "text-ok")} aria-hidden />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">{f.title}</p>
          {f.note ? <p className="text-ink-2 text-[13px]">{f.note}</p> : null}
        </div>
      </div>
      {f.lines.length ? (
        <ul className="border-line divide-line divide-y border-t px-4">
          {f.lines.map((l) => (
            <li key={l.label} className="grid grid-cols-[20px_minmax(0,1fr)] items-start gap-x-3 py-2 text-[13.5px] sm:grid-cols-[20px_minmax(0,1fr)_minmax(0,1.2fr)]">
              {l.ok ? <Check className="text-ok mt-0.5 size-4" role="img" aria-label="ผ่าน" /> : <X className="text-danger mt-0.5 size-4" role="img" aria-label="ไม่ผ่าน" />}
              <span className="font-medium">{l.label}</span>
              <span className={cn("max-sm:col-start-2", l.ok ? "text-muted" : "text-danger font-medium")}>{l.value}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}

/** The ways out of a decision, side by side and alike: what each is, what sets it apart, and where it leads. */
function Ways({ title, choices, propose, chosen, onChoose }: { title: string; choices: StepChoiceDto[]; propose: number | null; chosen: number | null; onChoose: (index: number) => void }) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {choices.map((c) => (
          <label
            key={c.index}
            className={cn(
              "rounded-control flex items-start gap-3 border px-4 py-3",
              c.blocked ? "border-line bg-surface-muted text-idle" : "border-line-strong hover:border-primary has-checked:border-primary has-checked:bg-selected has-focus-visible:ring-selected cursor-pointer has-focus-visible:ring-4",
            )}
          >
            {c.blocked ? <Lock className="mt-1 size-4 shrink-0" aria-hidden /> : <input type="radio" name="choice" value={c.index} checked={chosen === c.index} onChange={() => onChoose(c.index)} className="accent-primary mt-1 size-4 shrink-0" />}
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[15px] leading-[1.45] font-semibold">{c.title}</span>
                {propose === c.index ? (
                  <Pill tone="info" dot={false}>
                    ระบบเสนอ
                  </Pill>
                ) : null}
              </span>
              {c.note ? <span className={cn("mt-0.5 block text-[13px] leading-[1.5]", !c.blocked && "text-ink-2")}>{c.note}</span> : null}
              <span className="mt-1.5 block">{c.blocked ? <span className="block text-xs leading-[1.6]">{c.blocked}</span> : <Next text={c.next} />}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
