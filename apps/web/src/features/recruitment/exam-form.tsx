"use client"

import { EXAM_DATES, type ExamField, type ExamFields, type ExamFormDto, examProblems } from "@mofhr/contracts"
import { Check, CircleCheck, Lock, Minus, Plus, TriangleAlert } from "lucide-react"
import { useRouter } from "next/navigation"
import { type ReactNode, useMemo, useRef, useState, useTransition } from "react"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { buttonClass } from "@/shared/ui/button"
import { MockTag } from "@/shared/ui/pill"
import { saveExam } from "./actions"

const PASS_RATE = 0.6
const pass = (full: number) => Math.ceil(full * PASS_RATE)
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
/** Days from the opening day that the form proposes for each date; the person can change any of them. */
const OFFSETS: Record<(typeof EXAM_DATES)[number]["key"], number> = { applyFrom: 0, applyTo: 21, eligibleAt: 28, writtenAt: 39, interviewAt: 60, resultAt: 74 }

const INPUT = "bg-surface border-line-strong focus:border-primary h-11 w-full rounded-control border px-3 text-sm outline-none transition-colors"
const LOCKED = "bg-surface-muted border-line text-ink-2 flex h-11 items-center justify-between gap-2 rounded-control border px-3 text-sm"

/**
 * The form that creates a competitive exam, on the SANHA guide's screen 02b: four numbered parts on the left, a
 * summary and a completeness check on the right that follow what is typed. Ours where our data differs: a post is
 * one seat, so an exam opens exactly one; a post is open to an exam only while no other channel holds it.
 */
export function ExamForm({ form, preset }: { form: ExamFormDto; preset: string | null }) {
  const router = useRouter()
  const start = form.draft?.input
  const [f, setF] = useState<ExamFields>(() => {
    if (start) return start
    const dates = Object.fromEntries(EXAM_DATES.map((d) => [d.key, addDays(form.today, OFFSETS[d.key])])) as Pick<ExamFields, (typeof EXAM_DATES)[number]["key"]>
    const post = form.posts.find((p) => p.position.no === preset && !p.blocked)
    return { positionNo: post?.position.no ?? "", degree: post?.degrees[0] ?? "", quals: post?.quals ?? "", ...dates, fullB: 200, fullC: 100 }
  })
  const [draftNo, setDraftNo] = useState<string | null>(form.draft?.no ?? null)
  const [note, setNote] = useState<{ tone: "ok" | "warn"; text: string } | null>(null)
  const [pending, run] = useTransition()
  const [sending, setSending] = useState<"publish" | "draft" | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  const post = form.posts.find((p) => p.position.no === f.positionNo) ?? null
  const problems = useMemo(() => examProblems(f, form.today), [f, form.today])
  const set = <K extends keyof ExamFields>(key: K, value: ExamFields[K]) => {
    setNote(null)
    setF((old) => ({ ...old, [key]: value }))
  }
  const choose = (no: string) => {
    const next = form.posts.find((p) => p.position.no === no)
    if (!next || next.blocked) return
    setNote(null)
    // the line of work sets what the announcement asks for; what was typed for another post no longer fits
    setF((old) => ({ ...old, positionNo: no, degree: next.degrees[0] ?? "", quals: next.quals }))
  }
  const scoresOk = [f.fullB, f.fullC].every((n) => Number.isInteger(n) && n >= 10 && n <= 1000)
  const dateKeys = EXAM_DATES.map((d) => d.key) as ExamField[]
  const done = {
    post: !problems.positionNo && Boolean(post) && !post?.blocked,
    detail: !problems.degree,
    dates: dateKeys.every((k) => !problems[k]),
    scores: scoresOk,
  }
  const ready = done.post && done.detail && done.dates && done.scores
  const missing = [...Object.values(problems), ...(scoresOk ? [] : ["คะแนนเต็มต้องเป็นจำนวนเต็ม 10–1000"])]

  const send = (publish: boolean) => {
    setSending(publish ? "publish" : "draft")
    run(async () => {
      const r = await saveExam({ ...f, draftNo, publish })
      setSending(null)
      dialog.current?.close()
      if ("error" in r) return setNote({ tone: "warn", text: r.error })
      setDraftNo(r.draftNo)
      setNote({ tone: "ok", text: `บันทึกร่าง ${r.draftNo} แล้ว ร่างยังไม่นับเป็นตำแหน่งสอบ และยังไม่จองตำแหน่งว่าง` })
      router.replace(`/recruitment/exams/new?draft=${r.draftNo}`, { scroll: false })
    })
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-4">
        <Part n={1} title="เลือกตำแหน่งว่างที่จะเปิดสอบ" sub="เปิดสอบได้เฉพาะตำแหน่งว่างที่ยังไม่มีช่องทางสรรหาอื่นเดินอยู่ หนึ่งตำแหน่งคือหนึ่งอัตรา">
          <div role="radiogroup" aria-label="ตำแหน่งว่าง" className="flex flex-col gap-2.5">
            {form.posts.map((p) => {
              const on = p.position.no === f.positionNo
              return (
                <label key={p.position.no} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control border px-4 py-3 transition-colors", p.blocked ? "bg-surface-muted border-line cursor-not-allowed" : on ? "bg-selected border-primary cursor-pointer" : "border-line hover:border-lavender-300 cursor-pointer")}>
                  <input type="radio" name="post" className="accent-primary size-4 shrink-0" checked={on} disabled={Boolean(p.blocked)} onChange={() => choose(p.position.no)} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block font-semibold", p.blocked && "text-ink-2")}>{p.position.fullTitle}</span>
                    <span className="text-muted block text-xs">
                      {p.position.unitName} · ระดับ{p.position.level}
                    </span>
                  </span>
                  {/* on a phone the figures and the reason drop under the title, in line with it */}
                  <span className="w-full pl-7 text-[13px] sm:w-auto sm:shrink-0 sm:pl-0 sm:text-right">
                    <span className="text-ink-2 block">เลขที่ {p.position.no} · อัตราว่าง 1</span>
                    {p.blocked ? (
                      <span className="text-muted inline-flex items-center gap-1 text-xs">
                        <Lock className="size-3.5" aria-hidden />
                        {p.blocked}
                      </span>
                    ) : (
                      <span className="text-ok inline-flex items-center gap-1 text-xs font-semibold">
                        <CircleCheck className="size-3.5" aria-hidden />
                        เปิดสอบได้ 1 อัตรา
                      </span>
                    )}
                  </span>
                </label>
              )
            })}
          </div>
        </Part>

        <Part n={2} title="รายละเอียดตำแหน่ง" sub="ข้อมูลตำแหน่งดึงจากผังองค์กร แก้ไขได้เฉพาะคุณวุฒิและคุณสมบัติเฉพาะตำแหน่ง">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="ชื่อตำแหน่ง">
              <span className={LOCKED}>
                {post?.position.fullTitle ?? "เลือกตำแหน่งในส่วนที่ 1"}
                <Lock className="text-faint size-4 shrink-0" aria-hidden />
              </span>
            </Field>
            <Field label="หน่วยงาน">
              <span className={LOCKED}>
                {post?.position.unitName ?? "—"}
                <Lock className="text-faint size-4 shrink-0" aria-hidden />
              </span>
            </Field>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-[220px_minmax(0,1fr)_minmax(0,1fr)]">
            <Field label="จำนวนอัตราที่เปิดสอบ" required hint="สูงสุด 1 อัตรา: หนึ่งเลขที่ตำแหน่งคือหนึ่งอัตรา">
              <span className="border-line-strong flex h-11 items-center justify-between rounded-control border">
                <button type="button" disabled className="text-faint grid h-full w-11 place-items-center" aria-label="ลดจำนวน">
                  <Minus className="size-4" aria-hidden />
                </button>
                <span className="text-sm font-semibold">1 อัตรา</span>
                <button type="button" disabled className="text-faint grid h-full w-11 place-items-center" aria-label="เพิ่มจำนวน">
                  <Plus className="size-4" aria-hidden />
                </button>
              </span>
            </Field>
            <Field label="คุณวุฒิ" required error={post ? problems.degree : undefined}>
              <select value={f.degree} onChange={(e) => set("degree", e.target.value)} disabled={!post} className={INPUT}>
                {post ? null : <option value="">เลือกตำแหน่งก่อน</option>}
                {/* a draft may carry a degree typed for it earlier */}
                {post && f.degree && !post.degrees.includes(f.degree) ? <option>{f.degree}</option> : null}
                {post?.degrees.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </Field>
            <Field label="อัตราเงินเดือน">
              <span className={LOCKED}>
                <span className="truncate">{post?.salary ?? "—"}</span>
                <Lock className="text-faint size-4 shrink-0" aria-hidden />
              </span>
            </Field>
          </div>
          <Field label="คุณสมบัติเฉพาะตำแหน่ง" className="mt-4">
            <textarea value={f.quals} onChange={(e) => set("quals", e.target.value)} rows={3} maxLength={800} className={cn(INPUT, "h-auto! py-2.5 leading-relaxed")} placeholder="ความรู้ ทักษะ หรือประสบการณ์ที่ตำแหน่งนี้ต้องการ" />
          </Field>
        </Part>

        <Part n={3} title="กำหนดการ" sub="วันที่แสดงเป็นปี พ.ศ. ใต้ช่อง ระบบเสนอระยะห่างให้ก่อน แก้ไขได้ และตรวจลำดับให้ทุกครั้งที่เปลี่ยน">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {EXAM_DATES.map((d) => (
              <Field key={d.key} label={d.label} required={d.required} error={problems[d.key]} hint={f[d.key] && !problems[d.key] ? thDate(f[d.key]) : undefined}>
                <input type="date" value={f[d.key]} onChange={(e) => set(d.key, e.target.value)} aria-invalid={Boolean(problems[d.key])} className={cn(INPUT, problems[d.key] && "border-danger-dot! focus:border-danger!")} />
              </Field>
            ))}
          </div>
        </Part>

        <Part n={4} title="วิธีการคัดเลือกและเกณฑ์คะแนน" sub="ผู้สอบผ่านต้องได้คะแนนแต่ละภาคไม่ต่ำกว่าร้อยละ 60 เกณฑ์ผ่านคำนวณให้จากคะแนนเต็ม">
          <div className="border-line overflow-x-auto rounded-control border">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-surface-muted text-muted text-left text-xs">
                <tr>
                  <th className="px-4 py-2 font-semibold">ภาค</th>
                  <th className="px-4 py-2 font-semibold">วิธีการ</th>
                  <th className="w-36 px-4 py-2 text-center font-semibold">คะแนนเต็ม</th>
                  <th className="w-28 px-4 py-2 text-center font-semibold">เกณฑ์ผ่าน</th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                <tr>
                  <td className="px-4 py-3">ภาค ก · ความรู้ความสามารถทั่วไป</td>
                  <td className="text-ink-2 px-4 py-3">ใช้ผลสอบผ่านของ ก.พ.</td>
                  <td className="px-4 py-3 text-center font-semibold">—</td>
                  <td className="px-4 py-3 text-center font-semibold">ต้องผ่าน</td>
                </tr>
                {(
                  [
                    ["fullB", "ภาค ข · ความรู้ความสามารถที่ใช้เฉพาะตำแหน่ง", "สอบข้อเขียน"],
                    ["fullC", "ภาค ค · ความเหมาะสมกับตำแหน่ง", "สอบสัมภาษณ์"],
                  ] as const
                ).map(([key, name, method]) => (
                  <tr key={key}>
                    <td className="px-4 py-3">{name}</td>
                    <td className="text-ink-2 px-4 py-3">{method}</td>
                    <td className="px-4 py-2 text-center">
                      <input type="number" min={10} max={1000} step={10} value={Number.isFinite(f[key]) ? f[key] : ""} onChange={(e) => set(key, Math.trunc(Number(e.target.value)))} aria-label={`คะแนนเต็ม ${name}`} className={cn(INPUT, "h-9! w-24! text-center font-semibold tabular-nums")} />
                    </td>
                    <td className="px-4 py-3 text-center font-semibold tabular-nums">{Number.isFinite(f[key]) && f[key] > 0 ? pass(f[key]) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Part>
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-[88px]">
        <section className="bg-surface border-line shadow-soft rounded-card border p-5">
          <h2 className="text-[17px]">สรุปตำแหน่งสอบ</h2>
          <div className={cn("mt-3 rounded-control px-4 py-3", post ? "bg-selected" : "bg-surface-muted")}>
            <p className={cn("font-semibold", post ? "text-primary" : "text-muted")}>{post?.position.fullTitle ?? "ยังไม่ได้เลือกตำแหน่ง"}</p>
            {post ? (
              <p className="text-muted text-xs">
                {post.position.unitName} · ระดับ{post.position.level} · เลขที่ {post.position.no}
              </p>
            ) : null}
          </div>
          <dl className="divide-line mt-2 divide-y text-sm">
            {[
              ["อัตราว่าง", post ? "1 อัตรา" : "—"],
              ["เปิดสอบครั้งนี้", post ? "1 อัตรา" : "—"],
              ["คงเหลือหลังเปิดสอบ", post ? "0 อัตรา" : "—"],
              ["รับสมัคร", f.applyFrom && f.applyTo && !problems.applyFrom && !problems.applyTo ? `${thDate(f.applyFrom)} – ${thDate(f.applyTo)}` : "—"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-ink-2">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className={cn("mt-2 flex items-start gap-2 rounded-control px-3 py-2.5 text-[13px]", post ? "bg-ok-bg text-ok" : "bg-surface-muted text-muted")}>
            <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            {post ? "ผู้สอบได้ลำดับที่ 1 จะถูกบรรจุเข้าตำแหน่งนี้ ผู้สอบได้ลำดับถัดไปขึ้นบัญชีไว้ 2 ปี" : "เลือกตำแหน่งว่างก่อน ระบบจะกรอกรายละเอียดให้"}
          </p>
        </section>

        <section className="bg-surface border-line shadow-soft rounded-card border p-5">
          <h2 className="text-[17px]">ความครบถ้วนของข้อมูล</h2>
          <ul className="mt-3 flex flex-col gap-2.5 text-sm">
            <Tick ok={done.post}>เลือกตำแหน่งว่าง</Tick>
            <Tick ok={done.detail}>รายละเอียดตำแหน่ง</Tick>
            <Tick ok={done.dates}>กำหนดการ</Tick>
            <Tick ok={done.scores}>เกณฑ์คะแนน</Tick>
            <li className="text-muted flex items-center gap-2.5">
              <span className="border-line-strong size-5 shrink-0 rounded-full border" aria-hidden />
              แนบไฟล์ประกาศ PDF (ไม่บังคับ)
              <MockTag tip="ต้นแบบยังไม่รับไฟล์แนบ">ยังไม่เปิดใช้</MockTag>
            </li>
          </ul>
        </section>

        {note ? (
          <p role="status" className={cn("flex items-start gap-2 rounded-control border-l-4 px-4 py-3 text-[13px] font-medium", note.tone === "ok" ? "bg-ok-bg border-ok-dot text-ok" : "bg-sand border-warn-dot text-warn")}>
            {note.tone === "ok" ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> : <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />}
            {note.text}
          </p>
        ) : null}

        {form.canManage ? (
          <div className="flex flex-col gap-2">
            <span data-tip={ready ? "ตรวจสรุปอีกครั้งก่อนเผยแพร่" : `ยังเผยแพร่ไม่ได้:\n${missing.join("\n")}`} className={cn("flex", !ready && "cursor-not-allowed")} tabIndex={ready ? undefined : 0}>
              <button type="button" disabled={!ready || pending} onClick={() => dialog.current?.showModal()} className={buttonClass("primary", "lg", "w-full")}>
                เผยแพร่ประกาศรับสมัคร
              </button>
            </span>
            <button type="button" disabled={pending} onClick={() => send(false)} className={buttonClass("outline", "lg", "w-full")} data-tip="บันทึกไว้ทำต่อ ไม่ต้องกรอกครบ ร่างยังไม่นับเป็นตำแหน่งสอบ">
              {sending === "draft" ? "กำลังบันทึก…" : draftNo ? `บันทึกร่าง ${draftNo}` : "บันทึกร่าง"}
            </button>
          </div>
        ) : (
          <p className="bg-surface-muted text-ink-2 rounded-control px-4 py-3 text-[13px]">สร้างตำแหน่งสอบได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.) บทบาทนี้ดูฟอร์มได้อย่างเดียว</p>
        )}
      </aside>

      <dialog ref={dialog} aria-labelledby="publish-title" onClick={(e) => e.target === dialog.current && dialog.current?.close()} className="bg-surface border-line shadow-float text-ink m-auto w-[min(520px,calc(100vw-32px))] rounded-card border p-0 backdrop:bg-[var(--scrim)] backdrop:backdrop-blur-sm">
        <div className="flex flex-col gap-4 p-6">
          <h2 id="publish-title" className="text-[18px]">
            เผยแพร่ประกาศรับสมัคร
          </h2>
          <div className="bg-selected rounded-control px-4 py-3">
            <p className="font-semibold">{post?.position.fullTitle}</p>
            <p className="text-muted text-xs">
              {post?.position.unitName} · เลขที่ {post?.position.no} · เปิดสอบ 1 อัตรา
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
            {EXAM_DATES.filter((d) => f[d.key]).map((d) => (
              <div key={d.key} className="flex justify-between gap-2">
                <dt className="text-muted">{d.label}</dt>
                <dd className="font-semibold">{thDate(f[d.key])}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted text-xs">เมื่อเผยแพร่แล้ว ตำแหน่งนี้จะถูกจองไว้สำหรับการสอบ ช่องทางสรรหาอื่นใช้ตำแหน่งนี้ไม่ได้จนกว่าจะประกาศผลหรือยกเลิกการสอบ</p>
          <footer className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className={buttonClass("outline")}>
              กลับไปแก้ไข
            </button>
            <button type="button" disabled={pending} onClick={() => send(true)} className={buttonClass("primary")}>
              {sending === "publish" ? "กำลังเผยแพร่…" : "ยืนยันและเผยแพร่"}
            </button>
          </footer>
        </div>
      </dialog>
    </div>
  )
}

function Part({ n, title, sub, children }: { n: number; title: string; sub: string; children: ReactNode }) {
  return (
    <section className="bg-surface border-line shadow-soft rounded-card border p-5">
      <header className="mb-4 flex items-start gap-3">
        <span className="bg-primary text-primary-fg grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold">{n}</span>
        <div>
          <h2 className="text-[17px]">{title}</h2>
          <p className="text-muted text-[13px]">{sub}</p>
        </div>
      </header>
      {children}
    </section>
  )
}

function Field({ label, required, error, hint, className, children }: { label: string; required?: boolean; error?: string; hint?: string; className?: string; children: ReactNode }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-[13px] font-semibold">
        {label}
        {required ? <span className="text-danger-dot ml-1">*</span> : null}
      </span>
      {children}
      {error ? <span className="text-danger text-xs font-medium">{error}</span> : hint ? <span className="text-muted text-xs">{hint}</span> : null}
    </label>
  )
}

function Tick({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", ok ? "bg-ok-dot text-primary-fg" : "border-line-strong border")} aria-hidden>
        {ok ? <Check className="size-3" /> : null}
      </span>
      <span className={ok ? undefined : "text-muted"}>{children}</span>
      <span className="sr-only">{ok ? "ครบแล้ว" : "ยังไม่ครบ"}</span>
    </li>
  )
}
