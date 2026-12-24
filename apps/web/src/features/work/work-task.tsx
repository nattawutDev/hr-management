import type { WorkFieldDto, WorkTaskDto } from "@mofhr/contracts"
import { Cpu, Info, ListChecks } from "lucide-react"
import { ScoreField } from "@/features/perf/score-field"
import { StarInput } from "@/features/perf/stars"
import { CareerStep } from "./career-step"
import { FileField } from "@/features/recruitment/file-field"
import { ActionForm, type ActionResult } from "@/shared/ui/action-form"
import { DocSamples } from "@/shared/ui/doc-sample"
import { LaneTag } from "@/shared/ui/lane"
import { MockTag, Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"

const INPUT = "border-line bg-surface focus:border-primary focus:ring-selected rounded-control w-full border px-3 py-2 text-[14px] outline-none focus:ring-4"

/** One input of a step, by the kind its spec suggests; a value the system fills in is shown, not typed. */
export function FieldInput({ f }: { f: WorkFieldDto }) {
  const name = `f.${f.key}`
  // the scores of a trial (ทดลองปฏิบัติหน้าที่ราชการ): the mentor's 1–5 in stars, the two marks against the pass mark
  if (f.key === "ระดับ 1–5" || f.key === "คะแนนผลสัมฤทธิ์" || f.key === "คะแนนพฤติกรรม") {
    return (
      <div className="flex flex-col gap-1.5 text-[13.5px]">
        <span className="text-ink-2 font-medium">{f.label}</span>
        {f.kind === "number" ? <ScoreField name={name} label={f.label} value={f.value} /> : <StarInput name={name} label={f.label} value={Number(f.value) || null} />}
      </div>
    )
  }
  return (
    <label className="flex flex-col gap-1.5 text-[13.5px]">
      <span className="text-ink-2 font-medium">{f.label}</span>
      {f.kind === "auto" ? (
        <span className="bg-surface-muted text-muted rounded-control inline-flex items-center gap-1.5 px-3 py-2 text-[13px]">
          <Cpu className="size-3.5 shrink-0" aria-hidden />
          {f.value || "ระบบเติมให้อัตโนมัติ"}
        </span>
      ) : f.kind === "long" ? (
        <textarea name={name} defaultValue={f.value} rows={3} className={INPUT} />
      ) : f.kind === "select" ? (
        <select name={name} defaultValue={f.value} className={INPUT}>
          {f.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : f.kind === "file" ? (
        <FileField name={name} sample={`${f.label}.pdf`} />
      ) : (
        <input name={name} defaultValue={f.value} type={f.kind === "date" ? "date" : f.kind === "number" ? "number" : "text"} className={INPUT} />
      )}
      {f.hint ? <span className="text-muted text-xs leading-[1.5]">{f.hint}</span> : null}
    </label>
  )
}

/** The inputs, checks and buttons of a step; also the start form of a piece of work whose first step is the starter's. */
export function StepInputs({ t, send }: { t: WorkTaskDto; send?: string }) {
  return (
    <>
      {t.fields.length ? (
        <section aria-label="สิ่งที่ต้องบันทึก" className="grid gap-3 sm:grid-cols-2">
          {t.fields.map((f) => (
            <div key={f.key} className={f.kind === "long" || f.kind === "file" ? "sm:col-span-2" : undefined}>
              <FieldInput f={f} />
            </div>
          ))}
        </section>
      ) : null}
      {t.checks.length ? (
        <section aria-label="ผลการตรวจของระบบ" className="bg-surface-muted rounded-control flex flex-col gap-2.5 p-3.5">
          <h3 className="text-ink-2 flex items-center gap-1.5 text-[13px] font-semibold">
            <Cpu className="text-primary size-4" aria-hidden />
            ระบบตรวจต่อให้ทันทีหลังบันทึก
          </h3>
          <MockTag tip="ผลการตรวจของระบบเลือกได้ในระบบต้นแบบ ระบบจริงตรวจจากข้อมูล" />
          {t.checks.map((c) => (
            <label key={c.box} className="grid gap-1 text-[13px] sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)] sm:items-center sm:gap-3">
              <span className="text-ink-2">{c.text}</span>
              <select name={`c.${c.box}`} defaultValue={c.usual} className={INPUT}>
                {c.options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </section>
      ) : null}
      <label className="flex flex-col gap-1.5 text-[13.5px]">
        <span className="text-ink-2 font-medium">หมายเหตุ (ถ้ามี)</span>
        <input name="note" className={INPUT} placeholder="ข้อความถึงผู้ทำขั้นถัดไป" />
      </label>
      <div className="flex flex-wrap gap-2">
        {t.choices.length ? (
          t.choices.map((c, i) => (
            <SubmitButton key={c} name="choice" value={c} variant={i === 0 ? "primary" : "outline"}>
              {c}
            </SubmitButton>
          ))
        ) : (
          <SubmitButton>{send ?? t.send}</SubmitButton>
        )}
      </div>
    </>
  )
}

/** A step waiting for someone, as a task: what to do, what was recorded before it, the inputs and the buttons. */
// No button on the card turns you into the role a step waits for (lead, 21 Dec 2026: "ไม่ต้องให้สลับ role ในหน้าปกติ ...
// ไม่ให้สลับได้ในหน้าที่แสดงรายละเอียดของแต่ละหน้า"): the profile menu at the top right stays the one place to change role.
export function WorkTask({ t, to = t.laneName, action }: { t: WorkTaskDto; to?: string; action: (form: FormData) => Promise<ActionResult> }) {
  return (
    <article className={t.mine ? "bg-surface border-lavender-300 shadow-raised ring-selected rounded-card flex flex-col gap-4 border p-5 ring-4" : "bg-surface border-line shadow-soft rounded-card flex flex-col gap-4 border p-5"}>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {t.mine ? (
            <span className="bg-primary text-primary-fg inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold">
              <span className="bg-ok-dot size-1.5 animate-pulse rounded-full" aria-hidden />
              งานของคุณ
            </span>
          ) : (
            <Pill tone="neutral">รอผู้รับผิดชอบ</Pill>
          )}
          <LaneTag lane={t.lane} name={t.laneName} />
        </div>
        <h2 className="text-[19px] leading-[1.45] text-balance">{t.title}</h2>
        {t.purpose ? <p className="text-ink-2 text-[14px] leading-[1.65]">{t.purpose}</p> : null}
      </header>

      {t.career ? <CareerStep t={t} c={t.career} action={action} /> : null}

      {t.shows.length ? (
        <section aria-label="ข้อมูลที่บันทึกไว้ก่อนหน้า">
          <h3 className="text-ink-2 mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
            <ListChecks className="text-primary size-4" aria-hidden />
            ข้อมูลที่บันทึกไว้ก่อนหน้า
          </h3>
          <dl className="grid gap-x-6 gap-y-2 text-[13.5px] sm:grid-cols-2">
            {t.shows.map((f) => (
              <div key={f.key}>
                <dt className="text-muted text-xs">{f.label}</dt>
                <dd className="font-medium">{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {t.docs?.length && !t.career ? <DocSamples docs={t.docs} /> : null}

      {t.mine && t.career ? null : t.mine ? (
        <ActionForm action={action} className="flex flex-col gap-4">
          <StepInputs t={t} />
        </ActionForm>
      ) : (
        <p className="text-muted text-[13px]">แจ้ง{to}แล้ว งานนี้อยู่ใน “งานของฉัน” ของผู้รับ</p>
      )}

      <details className="text-[13px]">
        <summary className="text-muted hover:text-ink inline-flex cursor-pointer items-center gap-1.5">
          <Info className="size-3.5" aria-hidden />
          รายละเอียดขั้นตอน
        </summary>
        <ul className="mt-2 flex flex-col gap-1.5">
          {t.boxes.map((b) => (
            <li key={b.id} className="flex gap-2">
              <span className="bg-surface-muted text-ink-2 h-fit rounded-tag px-1.5 font-mono text-xs">{b.id}</span>
              <span className="text-ink-2">{b.text}</span>
            </li>
          ))}
        </ul>
      </details>
    </article>
  )
}
