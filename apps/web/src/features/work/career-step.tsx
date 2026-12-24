"use client"

import type { CareerStepDto, DocSampleDto, WorkTaskDto } from "@mofhr/contracts"
import { CircleAlert, CircleCheck, CircleX, FileText, Lock, Undo2 } from "lucide-react"
import { type ReactNode, useState } from "react"
import { FileField } from "@/features/recruitment/file-field"
import { cn } from "@/shared/lib/cn"
import { ActionForm, type ActionResult } from "@/shared/ui/action-form"
import { LinkButton } from "@/shared/ui/button"
import { DocSamples } from "@/shared/ui/doc-sample"
import { Pill, Tag } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"

const INPUT = "border-line bg-surface focus:border-primary focus:ring-selected rounded-control w-full border px-3 py-2 text-[14px] outline-none focus:ring-4"

/**
 * The steps of a request to be promoted (M7A A06–A09), after the SA's prototype of 23 Dec 2026 ("ใช้เป็นตัวอย่างได้"), in
 * this system's look: what is missing; the four parts of a request (the post asked for, the figures the systems hold, the
 * work, its papers); สบค.'s check point by point, or sending it back; the decision with its reason. The rules and the
 * words come from the API (`work/career/career.ts`), which refuses the same things.
 */
export function CareerStep({ t, c, action }: { t: WorkTaskDto; c: CareerStepDto; action: (form: FormData) => Promise<ActionResult> }) {
  if (t.box === "A06")
    return (
      <>
        <Gaps gaps={c.gaps} />
        <Held c={c} />
        <Papers docs={t.docs} files={[]} />
        {t.mine ? (
          <ActionForm action={action} className="flex flex-wrap gap-2">
            <SubmitButton>{t.send}</SubmitButton>
            <LinkButton href="/work/develop">ดูแผนพัฒนาของคุณ</LinkButton>
          </ActionForm>
        ) : null}
      </>
    )
  if (t.box === "A07") return t.mine ? <Request t={t} c={c} action={action} /> : <Held c={c} />
  return (
    <>
      <Asked c={c} />
      <Papers docs={t.docs} files={c.request?.files ?? []} />
      {t.box === "A09" ? (
        <Part title="ผลการตรวจของ สบค.">
          <ul className="flex flex-col gap-1.5 text-[14px]">
            {c.review.map((r) => (
              <li key={r.text} className="flex items-start gap-2">
                <Mark ok={r.ok} />
                {r.text}
              </li>
            ))}
          </ul>
        </Part>
      ) : null}
      {t.mine ? <ActionForm action={action}>{t.box === "A08" ? <Review t={t} /> : <Decide t={t} />}</ActionForm> : null}
    </>
  )
}

// ── what every step shows ───────────────────────────────────────────────────────────────────────────────────────────

function Part({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2.5">
      <h3 className="text-[15px] font-semibold">
        {title}
        {hint ? <span className="text-muted ml-2 text-[13px] font-normal">{hint}</span> : null}
      </h3>
      {children}
    </section>
  )
}

function Mark({ ok }: { ok: boolean }) {
  return ok ? <CircleCheck className="text-ok mt-0.5 size-[18px] shrink-0" aria-label="ผ่าน" /> : <CircleX className="text-danger mt-0.5 size-[18px] shrink-0" aria-label="ไม่ผ่าน" />
}

function Gaps({ gaps }: { gaps: string[] }) {
  return (
    <div className="bg-warn-bg text-warn rounded-control flex items-start gap-2.5 px-4 py-3 text-[14px]">
      <CircleAlert className="mt-0.5 size-[18px] shrink-0" aria-hidden />
      <ul className="flex flex-col gap-1 font-medium">
        {gaps.map((g) => (
          <li key={g}>{g}</li>
        ))}
      </ul>
    </div>
  )
}

/** The three sides the system checked, each with the system it was read from, and the rounds of evaluation behind them. */
function Held({ c }: { c: CareerStepDto }) {
  return (
    <div className="border-line rounded-control border">
      <ul className="divide-line divide-y">
        {c.sides.map((s) => (
          <li key={s.text} className="flex items-start gap-2.5 px-4 py-3 text-[14px]">
            <Mark ok={s.ok} />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{s.has}</span>
              <span className="text-muted block text-[13px]">{s.text}</span>
            </span>
            <Tag className="max-sm:hidden">{s.source}</Tag>
          </li>
        ))}
      </ul>
      <dl className="bg-surface-muted/60 border-line grid grid-cols-2 gap-x-4 gap-y-2 border-t px-4 py-3 text-[13px] sm:grid-cols-4">
        {c.rounds.map((r) => (
          <div key={r.label} className={r.counted ? undefined : "text-muted"}>
            <dt className="text-xs">
              {r.label}
              {r.counted ? "" : " (ไม่ใช้นับ)"}
            </dt>
            <dd className={cn("font-semibold", r.counted && (r.ok ? "text-ok" : "text-danger"))}>{r.result}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** The request as it was sent: what is asked for and the work, beside what the systems hold about the person. */
function Asked({ c }: { c: CareerStepDto }) {
  const r = c.request
  if (!r) return null
  return (
    <>
      <Part title="ตำแหน่งที่ขอ">
        <p className="text-[15px]">
          <span className="text-ink-2">{c.post}</span>
          <span className="text-muted mx-2">เป็น</span>
          <span className="font-semibold">{r.to}</span>
        </p>
        <p className="text-muted -mt-1.5 text-[13px]">{r.type}</p>
      </Part>
      <Part title="ข้อมูลจากระบบ">
        {r.wrong ? (
          <p className="bg-warn-bg text-warn rounded-control flex items-start gap-2 px-4 py-3 text-[14px]">
            <CircleAlert className="mt-0.5 size-[18px] shrink-0" aria-hidden />
            <span>
              <span className="font-semibold">ผู้ขอแจ้งขอแก้ไขข้อมูล:</span> {r.wrong}
            </span>
          </p>
        ) : null}
        <Held c={c} />
      </Part>
      <Part title="ผลงานประกอบการประเมิน">
        <div className="text-[14px] leading-[1.65]">
          <p className="font-semibold">{r.title}</p>
          <p className="text-muted text-[13px]">
            {r.period} · มีส่วนร่วมร้อยละ {r.share}
          </p>
          <p className="mt-1.5">{r.summary}</p>
          <p className="mt-1.5">
            <span className="text-muted">ข้อเสนอแนวคิด: </span>
            {r.idea}
          </p>
        </div>
      </Part>
    </>
  )
}

/** The papers of a step: the check the system made and what the person attached, one opened at a time as its A4 sheet. */
function Papers({ docs, files }: { docs: DocSampleDto[]; files: { label: string; name: string; doc: string | null }[] }) {
  const [at, setAt] = useState<string | null>(null)
  const made = docs.filter((d) => !files.some((f) => f.doc === d.label)).map((d) => ({ label: d.label, name: "ระบบจัดทำจากข้อมูลในทะเบียนประวัติ", doc: d.label as string | null }))
  const open = docs.find((d) => d.label === at)
  return (
    <Part title="เอกสาร">
      <ul className="divide-line border-line rounded-control divide-y border">
        {[...made, ...files].map((f) => (
          <li key={f.label} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 text-[14px]">
            <FileText className="text-primary size-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 basis-48">
              <span className="block font-medium">{f.label}</span>
              <span className="text-muted block truncate text-[13px]">{f.name}</span>
            </span>
            {f.doc && docs.some((d) => d.label === f.doc) ? (
              <button type="button" aria-expanded={at === f.doc} onClick={() => setAt(at === f.doc ? null : f.doc)} className="text-primary cursor-pointer text-[13px] font-semibold hover:underline">
                {at === f.doc ? "ปิดเอกสาร" : "ดูเอกสาร"}
                <span className="sr-only"> {f.label}</span>
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      {open ? <DocSamples key={open.label} docs={[open]} title={open.label} /> : null}
    </Part>
  )
}

// ── A07: the request ───────────────────────────────────────────────────────────────────────────────────────────────

function Request({ t, c, action }: { t: WorkTaskDto; c: CareerStepDto; action: (form: FormData) => Promise<ActionResult> }) {
  const f = (key: string) => t.fields.find((x) => x.key === key)
  const own = f("ข้อมูลจากระบบ")
  const [wrong, setWrong] = useState(false)
  const may = c.paths.filter((p) => p.ok).length
  return (
    <ActionForm action={action} className="flex flex-col gap-6">
      {c.returned ? (
        <p className="bg-warn-bg text-warn rounded-control flex items-start gap-2.5 px-4 py-3 text-[14px]">
          <Undo2 className="mt-0.5 size-[18px] shrink-0" aria-hidden />
          <span>
            <span className="font-semibold">สบค. ส่งกลับให้แก้ไข:</span> {c.returned}
          </span>
        </p>
      ) : null}

      <Part title="1. เลือกตำแหน่งที่ขอ" hint={`คุณมีสิทธิ ${may} ตำแหน่ง`}>
        <div role="radiogroup" aria-label="ตำแหน่งที่ขอ" className="grid gap-3 sm:grid-cols-2">
          {c.paths.map((p) => (
            <label
              key={p.to}
              className={cn(
                "rounded-control flex items-start gap-3 border px-4 py-3",
                p.ok ? "border-line-strong hover:border-primary has-checked:border-primary has-checked:bg-selected cursor-pointer has-focus-visible:ring-4 has-focus-visible:ring-selected" : "border-line bg-surface-muted text-muted",
              )}
            >
              {p.ok ? <input type="radio" name="f.ตำแหน่งที่ขอ" value={p.to} required defaultChecked={p.to === f("ตำแหน่งที่ขอ")?.value} className="accent-primary mt-1 size-4 shrink-0" /> : <Lock className="mt-1 size-4 shrink-0" aria-hidden />}
              <span className="min-w-0">
                <span className="block text-[15px] leading-[1.45] font-semibold">{p.to}</span>
                <span className="block text-[13px]">{p.type}</span>
                <span className="text-muted mt-1 block text-[13px] leading-[1.5]">{p.need}</span>
                {p.why ? <span className="mt-1 block text-[13px] font-medium">{p.why}</span> : null}
              </span>
            </label>
          ))}
        </div>
      </Part>

      <Part title="2. ตรวจข้อมูลของคุณ" hint="ระบบดึงมาให้แล้ว">
        <Held c={c} />
        <div role="radiogroup" aria-label="ข้อมูลของคุณถูกต้องหรือไม่" className="flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
          {own?.options.map((o, i) => (
            <label key={o} className="inline-flex cursor-pointer items-center gap-2 font-medium">
              <input type="radio" name="f.ข้อมูลจากระบบ" value={o} required checked={i === 1 ? wrong : undefined} onChange={() => setWrong(i === 1)} className="accent-primary size-4" />
              {o}
            </label>
          ))}
        </div>
        {wrong ? (
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="text-ink-2 font-medium">ข้อมูลใดไม่ถูกต้อง และที่ถูกต้องคืออะไร</span>
            <textarea name="f.ข้อมูลที่ขอแก้ไข" required rows={2} className={INPUT} placeholder="เช่น ผลการประเมินรอบที่ 2/2568 ที่ถูกต้องคือ ดีมาก ตามหนังสือแจ้งผล" />
            <span className="text-muted text-xs">{f("ข้อมูลที่ขอแก้ไข")?.hint}</span>
          </label>
        ) : null}
      </Part>

      <Part title="3. ผลงานประกอบการประเมิน">
        <div className="grid gap-3 sm:grid-cols-2">
          {["ชื่อผลงาน", "ระยะเวลาดำเนินการ", "สัดส่วนการมีส่วนร่วม (%)", "สรุปผลงาน", "ข้อเสนอแนวคิดเพื่อพัฒนางาน"].map((key) => {
            const x = f(key)
            if (!x) return null
            return (
              <label key={key} className={cn("flex flex-col gap-1.5 text-[13.5px]", key !== "ระยะเวลาดำเนินการ" && x.kind !== "number" && "sm:col-span-2")}>
                <span className="text-ink-2 font-medium">{x.label}</span>
                {x.kind === "long" ? <textarea name={`f.${key}`} required defaultValue={x.value} rows={3} className={INPUT} /> : <input name={`f.${key}`} required type={x.kind === "number" ? "number" : "text"} min={1} max={100} defaultValue={x.value} className={INPUT} />}
              </label>
            )
          })}
        </div>
      </Part>

      <Part title="4. แนบเอกสาร">
        {t.fields
          .filter((x) => x.kind === "file")
          .map((x) => (
            <div key={x.key} className="flex flex-col gap-1.5 text-[13.5px]">
              <span className="text-ink-2 font-medium">
                {x.label}
                {x.hint ? <span className="text-muted font-normal"> ({x.hint})</span> : null}
              </span>
              <FileField name={`f.${x.key}`} sample={x.value} />
            </div>
          ))}
      </Part>

      <div>
        <SubmitButton>{t.send}</SubmitButton>
      </div>
    </ActionForm>
  )
}

// ── A08: สบค.'s check · A09: the decision ───────────────────────────────────────────────────────────────────────────

function Review({ t }: { t: WorkTaskDto }) {
  const checks = t.fields.filter((f) => f.kind === "select")
  const back = t.fields.find((f) => f.kind === "long")
  const [said, setSaid] = useState<Record<string, string>>({})
  const [why, setWhy] = useState("")
  const passed = checks.filter((x) => said[x.key] === "ผ่าน").length
  const [on, off] = t.choices
  return (
    <div className="flex flex-col gap-5">
      <Part title="ผลการตรวจสอบ" hint={`ผ่าน ${passed} จาก ${checks.length} ข้อ`}>
        <ul className="divide-line border-line rounded-control divide-y border">
          {checks.map((x, i) => (
            <li key={x.key} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 text-[14px]">
              <span className="min-w-0 flex-1 basis-60">
                {i + 1}. {x.label}
              </span>
              <span role="radiogroup" aria-label={x.label} className="border-line inline-flex rounded-full border p-0.5">
                {x.options.map((o) => (
                  <label
                    key={o}
                    className={cn(
                      "cursor-pointer rounded-full px-3.5 py-1 text-[13px] font-semibold transition-colors has-focus-visible:ring-4 has-focus-visible:ring-selected",
                      said[x.key] === o ? (o === "ผ่าน" ? "bg-ok-bg text-ok" : "bg-danger-bg text-danger") : "text-ink-2 hover:bg-surface-muted",
                    )}
                  >
                    <input type="radio" name={`f.${x.key}`} value={o} checked={said[x.key] === o} onChange={() => setSaid({ ...said, [x.key]: o })} className="sr-only" />
                    {o}
                  </label>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Part>
      {back ? <Why name={back.key} label={back.label} hint={back.hint} value={why} set={setWhy} placeholder="เช่น โปรดแนบหลักฐานสัดส่วนการมีส่วนร่วมที่ผู้ร่วมงานลงนาม" /> : null}
      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton name="choice" value={on} disabled={passed < checks.length}>
          {on}
        </SubmitButton>
        <SubmitButton name="choice" value={off} variant="outline" disabled={!why.trim()}>
          {off}
        </SubmitButton>
      </div>
      {passed < checks.length || !why.trim() ? (
        <p className="text-muted text-[13px]">
          {[passed < checks.length ? `“${on}” กดได้เมื่อผ่านครบ ${checks.length} ข้อ` : "", why.trim() ? "" : `“${off}” กดได้เมื่อเขียนสิ่งที่ต้องแก้`].filter(Boolean).join(" · ")}
        </p>
      ) : null}
    </div>
  )
}

function Decide({ t }: { t: WorkTaskDto }) {
  const reason = t.fields[0]
  const [why, setWhy] = useState("")
  const [yes, no] = t.choices
  return (
    <div className="flex flex-col gap-5">
      {reason ? <Why name={reason.key} label={reason.label} hint={reason.hint} value={why} set={setWhy} placeholder="เช่น ผลงานยังไม่แสดงการวิเคราะห์ในระดับที่ขอ" /> : null}
      <div className="flex flex-wrap gap-2">
        <SubmitButton name="choice" value={yes}>
          {yes}
        </SubmitButton>
        <SubmitButton name="choice" value={no} variant="outline" disabled={!why.trim()}>
          {no}
        </SubmitButton>
      </div>
      {why.trim() ? null : <p className="text-muted text-[13px]">“{no}” กดได้เมื่อเขียนเหตุผล</p>}
    </div>
  )
}

/** The text one of the two buttons needs before it can be pressed. */
function Why({ name, label, hint, value, set, placeholder }: { name: string; label: string; hint: string; value: string; set: (v: string) => void; placeholder: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13.5px]">
      <span className="text-ink-2 font-medium">
        {label}
        <span className="text-muted font-normal"> ({hint})</span>
      </span>
      <textarea name={`f.${name}`} rows={2} value={value} onChange={(e) => set(e.target.value)} className={INPUT} placeholder={placeholder} />
    </label>
  )
}
