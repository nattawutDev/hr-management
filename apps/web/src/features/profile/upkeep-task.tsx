import type { UpkeepDetailDto } from "@mofhr/contracts"
import { CalendarClock, ListChecks, PencilLine, Undo2 } from "lucide-react"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { LaneTag } from "@/shared/ui/lane"
import { MockTag, Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { upkeepAct } from "./upkeep-actions"
import { UPKEEP_INPUT, UpkeepFields } from "./upkeep-fields"
import { UpkeepSignForm } from "./upkeep-sign-form"

/**
 * The waiting step of an item as a task (the SA's M1B): what to do, by when, what to record, and the button that does
 * it. The list of a retirement round takes the registrar's remarks in the same form (box 10); the controller's
 * signature on it is asked for through a dialog (box 11).
 */
export function UpkeepTask({ k, today }: { k: UpkeepDetailDto; today: string }) {
  const t = k.task
  if (!t) return null
  return (
    <article className={t.canAct ? "bg-surface border-lavender-300 shadow-raised ring-selected rounded-card flex flex-col gap-4 border p-5 ring-4" : "bg-surface border-line shadow-soft rounded-card flex flex-col gap-4 border p-5"}>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {t.canAct ? (
            <span className="bg-primary text-primary-fg inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold">
              <span className="bg-ok-dot size-1.5 animate-pulse rounded-full" aria-hidden />
              งานของคุณ
            </span>
          ) : (
            <Pill tone="neutral">รอผู้รับผิดชอบ</Pill>
          )}
          <LaneTag lane={t.lane} name={t.laneName} />
          {t.dueAt ? (
            <span className="text-ink-2 inline-flex items-center gap-1.5 text-[13px]" data-tip={t.dueNote ?? undefined}>
              <CalendarClock className="size-4" aria-hidden />
              ภายใน {thDate(t.dueAt)}
              {k.late ? <Pill tone="danger">เกินกำหนด</Pill> : null}
            </span>
          ) : null}
        </div>
        <h2 className="text-[19px] leading-[1.45] text-balance">{t.title}</h2>
      </header>

      <section aria-label="สิ่งที่ต้องทำ">
        <h3 className="text-ink-2 mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
          <ListChecks className="text-primary size-4" aria-hidden />
          {t.canAct ? "สิ่งที่คุณต้องทำ" : "สิ่งที่ต้องทำในขั้นนี้"}
        </h3>
        <ol className="flex flex-col gap-1.5">
          {t.todo.map((line, i) => (
            <li key={line} className="flex gap-2.5 text-[14px] leading-[1.6]">
              <span className="bg-info-bg text-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums">{i + 1}</span>
              <span className="min-w-0">{line}</span>
            </li>
          ))}
        </ol>
      </section>

      {k.returned ? (
        <p className="bg-warn-bg text-warn flex items-start gap-2 rounded-control px-4 py-3 text-[13.5px] font-medium">
          <Undo2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            ผู้จัดทำทะเบียนประวัติส่งกลับให้แก้ไข: <span className="font-semibold">{k.returned}</span>
          </span>
        </p>
      ) : null}

      {t.mock ? (
        <p className="text-muted flex flex-wrap items-center gap-2 text-xs">
          <MockTag tip={t.mock}>จำลอง</MockTag>
          {t.mock}
        </p>
      ) : null}

      {!t.canAct ? (
        <div className="bg-surface-muted rounded-control px-4 py-3 text-[13px]">
          งานนี้เป็นของ <b className="font-semibold">{t.laneName}</b>
          <span className="text-muted block text-xs">คุณเปิดดูได้ แต่ดำเนินการแทนไม่ได้</span>
        </div>
      ) : t.sign ? (
        <UpkeepSignForm
          action={upkeepAct.bind(null, k.no, t.step)}
          fields={t.fields}
          today={today}
          label={t.choices[0]?.label ?? "ลงลายมือชื่อ"}
          text={t.sign}
          refuse={t.choices[1] ? { label: t.choices[1].label, text: "เมื่อบันทึกว่าไม่เห็นชอบ รอบควบคุมเกษียณอายุรอบนี้จะสิ้นสุดทันที ผู้จัดทำทะเบียนประวัติต้องแก้ไขแล้วเริ่มรอบใหม่ของปีงบประมาณเดียวกัน" } : null}
        />
      ) : (
        <ActionForm action={upkeepAct.bind(null, k.no, t.step)} className="border-line flex flex-col gap-4 border-t pt-4">
          {t.fields.length ? (
            <fieldset className="flex flex-col gap-3">
              <legend className="text-ink-2 mb-2 flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                <PencilLine className="text-primary size-4" aria-hidden />
                {t.step === "03" ? "คำขอของคุณ แก้ไขได้ก่อนส่งใหม่" : "สิ่งที่ต้องบันทึก"}
                {t.step === "03" || t.step === "05" ? null : <MockTag tip="ค่าที่เติมไว้ให้เป็นข้อมูลสมมติของต้นแบบ แก้ไขได้ก่อนกดบันทึก">เติมค่าตัวอย่างให้แล้ว</MockTag>}
              </legend>
              <UpkeepFields fields={t.fields} today={today} />
            </fieldset>
          ) : null}
          {t.step === "10" && k.retire ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="text-ink-2 mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
                <PencilLine className="text-primary size-4" aria-hidden />
                หมายเหตุของแต่ละราย (ถ้ามี)
              </legend>
              <div className="border-line overflow-x-auto rounded-control border">
                <table className="w-full min-w-[640px] text-[13px]">
                  <thead className="bg-surface-muted text-muted text-left text-xs">
                    <tr>
                      <th className="w-10 px-3 py-2 font-semibold">ลำดับ</th>
                      <th className="px-3 py-2 font-semibold">ชื่อ - นามสกุล</th>
                      <th className="px-3 py-2 font-semibold">เกิดวันที่</th>
                      <th className="px-3 py-2 font-semibold">หมายเหตุ เช่น ให้รับราชการต่อไป 4 ปี</th>
                    </tr>
                  </thead>
                  <tbody className="divide-line divide-y">
                    {k.retire.rows.map((r, i) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 tabular-nums">{i + 1}</td>
                        <td className="px-3 py-2 font-medium">{r.name}</td>
                        <td className="px-3 py-2 tabular-nums">{r.bornAt ? thDate(r.bornAt) : "—"}</td>
                        <td className="px-3 py-1.5">
                          <input name={`f.note.${r.id}`} defaultValue={r.note} maxLength={120} aria-label={`หมายเหตุของ ${r.name}`} className={`${UPKEEP_INPUT} h-9`} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </fieldset>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            {t.choices.map((c) => (
              <SubmitButton key={c.index} name="choice" value={String(c.index)} variant={c.tone}>
                {c.label}
              </SubmitButton>
            ))}
          </div>
        </ActionForm>
      )}
    </article>
  )
}
