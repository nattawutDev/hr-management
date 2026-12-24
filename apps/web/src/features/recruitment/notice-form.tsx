"use client"

import type { StartFormDto } from "@mofhr/contracts"
import { ListChecks, Paperclip, PencilLine } from "lucide-react"
import { type ReactNode, useMemo, useState } from "react"
import { docDate } from "@/shared/lib/thai-doc"
import { ActionForm } from "@/shared/ui/action-form"
import { DocSamples } from "@/shared/ui/doc-sample"
import { SubmitButton } from "@/shared/ui/submit-button"
import { reportVacancy } from "./actions"
import { Field, KeepTyped, type Values, opening } from "./step-fields"

/** Every sentence of a paper with the words in braces filled in. */
function filled<T>(x: T, words: Record<string, string>): T {
  if (typeof x === "string") return x.replace(/\{(\w+)\}/g, (whole, key: string) => words[key] ?? whole) as T
  if (Array.isArray(x)) return x.map((y) => filled(y, words)) as T
  return x && typeof x === "object" ? (Object.fromEntries(Object.entries(x).map(([key, y]) => [key, filled(y, words)])) as T) : x
}

function Head({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h3 className="text-ink-2 [&>svg]:text-primary mb-2 flex items-center gap-1.5 text-[13px] font-semibold [&>svg]:size-4">
      {icon}
      {children}
    </h3>
  )
}

/**
 * The unit reports a vacant post (the flow's first box, A01). The review of 16 Dec 2569 missed the letter itself, which
 * was first seen one step later: the system now writes it, and the report of the vacancy, from what is typed, and shows
 * both before anything is sent. They follow the cause, the number and the day as these change.
 */
export function NoticeForm({ form }: { form: StartFormDto }) {
  const off = !form.canStart || !!form.blocked
  const [values, setValues] = useState<Values>(() => opening(form.fields))
  const field = (f: StartFormDto["fields"][number]) => <Field key={f.key} f={f} value={values[f.key] ?? ""} onChange={(v) => setValues((now) => ({ ...now, [f.key]: v }))} disabled={off} />
  const { cause, memoNo, memoDate } = values
  const papers = useMemo(() => filled((form.papers.find((p) => p.cause === cause) ?? form.papers[0])?.docs ?? [], { memoNo: memoNo?.trim() || "........", memoDate: memoDate ? docDate(memoDate) : "........" }), [form.papers, cause, memoNo, memoDate])
  const send = async (data: FormData) => (!memoNo?.trim() ? { error: "ใส่เลขที่หนังสือก่อน แล้วกดอีกครั้ง" } : !memoDate ? { error: "ใส่วันที่ของหนังสือก่อน แล้วกดอีกครั้ง" } : reportVacancy(form.position.no, data))
  return (
    <KeepTyped>
      <ActionForm action={send} className="bg-surface border-lavender-300 shadow-raised ring-selected rounded-card flex flex-col gap-5 border p-5 ring-4">
        <h2 className="text-[19px] leading-[1.45] text-balance">{form.title}</h2>
        <section aria-label="สิ่งที่ต้องทำ">
          <Head icon={<ListChecks aria-hidden />}>สิ่งที่คุณต้องทำ</Head>
          <ol className="flex flex-col gap-1.5">
            {form.todo.map((line, i) => (
              <li key={line} className="flex gap-2.5 text-[14px] leading-[1.6]">
                <span className="bg-info-bg text-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[12px] font-bold tabular-nums">{i + 1}</span>
                <span className="min-w-0">{line}</span>
              </li>
            ))}
          </ol>
        </section>
        <section aria-label="ข้อมูลของหนังสือ">
          <Head icon={<PencilLine aria-hidden />}>ข้อมูลของหนังสือ</Head>
          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-3">{form.fields.filter((f) => f.kind !== "file").map(field)}</div>
        </section>
        <DocSamples docs={papers} title="หนังสือที่ระบบเขียนให้" />
        <section aria-label="ไฟล์ที่ลงนามแล้ว">
          <Head icon={<Paperclip aria-hidden />}>ไฟล์ที่ลงนามแล้ว</Head>
          <div className="grid gap-3">{form.fields.filter((f) => f.kind === "file").map(field)}</div>
        </section>
        <div className="border-line flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4">
          <SubmitButton disabled={off} pendingLabel="กำลังส่ง…">
            แจ้งตำแหน่งว่างและเริ่มสรรหา
          </SubmitButton>
          <span className="text-muted text-[13px]">เสร็จแล้วงานไปที่ ส่วนบริหารงานบุคคล (สบค.): ลงรับหนังสือ แล้วตรวจว่าตำแหน่งว่างจริง</span>
        </div>
      </ActionForm>
    </KeepTyped>
  )
}
