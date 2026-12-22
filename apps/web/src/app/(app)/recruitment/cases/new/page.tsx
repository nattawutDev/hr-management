import type { PositionDto, StageDto, StartFormDto } from "@mofhr/contracts"
import { ArrowRight, Briefcase, CircleCheck, ListChecks, Network, PencilLine } from "lucide-react"
import Link from "next/link"
import { reportVacancy } from "@/features/recruitment/actions"
import { StageStepper } from "@/features/recruitment/stage-stepper"
import { Field } from "@/features/recruitment/step-card"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { Banner } from "@/shared/ui/banner"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"

/**
 * Starting a recruitment case without the org chart: choose a vacant post from a list, report the vacancy and attach
 * the unit's papers (the flow's first box, A01). The reviewers asked for both on 10 Dec 2569: a way in that does not
 * begin on the chart, and an upload step in the unit's own work. The chart's "เริ่มสรรหา" comes here too.
 *
 * Reached from channel (ก)'s own page (`?channel=list`), it asks for the post only: the SA team asked on 22 Dec 2569
 * that such a case begin at stage 3, the system passing stages 1 and 2 and the presenter telling what they do.
 */
/** What the system passes for a case of channel (ก), in this system's words (`machine.ts` `LIST_SKIP`, after A01). */
const SKIPPED = [
  { title: "แจ้งตำแหน่งว่างและแนบหนังสือแจ้งตำแหน่งว่าง", who: "กอง / สำนัก" },
  { title: "ลงรับหนังสือ และตรวจว่าตำแหน่งว่างจริง", who: "ส่วนบริหารงานบุคคล (สบค.)" },
  { title: "ตรวจงบประมาณจ้าง: มีงบประมาณ", who: "ส่วนบริหารงานบุคคล (สบค.)" },
  { title: "เสนอและเลือกช่องทางสรรหา: (ก) คัดเลือกจากบัญชี", who: "สบค. และผู้บริหาร" },
]

export default async function NewCasePage({ searchParams }: { searchParams: Promise<{ position?: string; channel?: string }> }) {
  const { position, channel } = await searchParams
  const list = channel === "list"
  const [positions, role] = await Promise.all([api<PositionDto[]>("/org/positions"), currentRole()])
  const ready = positions.filter((p) => p.vacancy === "ready")
  const form = position ? await api<StartFormDto>(`/recruitment/start-form/${encodeURIComponent(position)}`).catch(() => null) : null
  const units = [...new Set(ready.map((p) => p.unitName))]
  const stages: StageDto[] = list
    ? [
        { name: "เลือกตำแหน่งว่าง", note: "ตำแหน่งที่พร้อมสรรหา", state: form ? "done" : "now" },
        { name: "เริ่มสรรหา", note: "ระบบผ่านขั้นตอนที่ 1–2 ให้", state: form ? "now" : "todo" },
        { name: "ค้นหาบัญชีผู้สอบแข่งขันได้", note: "ขั้นตอนที่ 3 · สบค.", state: "todo" },
      ]
    : [
        { name: "เลือกตำแหน่งว่าง", note: "ตำแหน่งที่พร้อมสรรหา", state: form ? "done" : "now" },
        { name: "แจ้งตำแหน่งว่างและแนบเอกสาร", note: "เหตุที่ว่าง หนังสือแจ้ง รายงานตำแหน่งว่าง", state: form ? "now" : "todo" },
        { name: "สบค. ลงรับและตรวจ", note: "ตรวจว่าตำแหน่งว่างจริง และมีงบประมาณ", state: "todo" },
      ]
  const other = { recruiting: positions.filter((p) => p.vacancy === "recruiting").length, blocked: positions.filter((p) => p.vacancy === "blocked").length }
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: "/recruitment" }, { label: "สรรหา โดยคัดเลือกจากบัญชี", href: "/recruitment/cases" }, { label: list ? "เริ่มสรรหา" : "แจ้งตำแหน่งว่าง" }]}
        back={{ href: "/recruitment/cases", label: "งานสรรหาจากบัญชีทั้งหมด" }}
        title={list ? "เริ่มสรรหาโดยคัดเลือกจากบัญชี" : "แจ้งตำแหน่งว่างและเริ่มสรรหา"}
        meta={<span>{list ? "เลือกตำแหน่งว่างจากรายการ แล้วงานเริ่มที่ขั้นค้นหาบัญชีผู้สอบแข่งขันได้" : "งานของ กอง / สำนัก ที่มีตำแหน่งว่าง เลือกตำแหน่งจากรายการได้เลย ไม่ต้องเปิดผังองค์กร"}</span>}
        actions={
          can(role, "org") ? (
            <Link href="/org" className="text-primary hover:bg-selected inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-semibold transition-colors">
              <Network className="size-4" aria-hidden />
              เลือกจากผังองค์กรแทน
            </Link>
          ) : null
        }
      />
      <StageStepper stages={stages} />

      <div className="grid items-start gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card>
          <CardHeader title={`ตำแหน่งว่างที่พร้อมสรรหา ${ready.length} ตำแหน่ง`} subtitle="ตำแหน่งข้าราชการที่ว่าง มีงบประมาณ และยังไม่มีงานสรรหา" />
          {ready.length ? (
            <div className="-mr-2 flex max-h-[560px] flex-col gap-3 overflow-y-auto overscroll-contain pr-2 [scrollbar-width:thin]">
              {units.map((unit) => (
                <div key={unit}>
                  <p className="text-muted mb-1 text-xs font-semibold">{unit}</p>
                  <ul className="flex flex-col gap-1.5">
                    {ready
                      .filter((p) => p.unitName === unit)
                      .map((p) => {
                        const on = p.no === form?.position.no
                        return (
                          <li key={p.no}>
                            <Link
                              href={`/recruitment/cases/new?position=${p.no}${list ? "&channel=list" : ""}`}
                              scroll={false}
                              aria-current={on ? "true" : undefined}
                              className={cn("flex items-center gap-3 rounded-control border px-3 py-2 transition-colors", on ? "border-lavender-300 bg-selected" : "border-line hover:bg-surface-muted")}
                            >
                              <span className="text-muted w-9 font-mono text-xs" data-tip="เลขที่ตำแหน่ง">
                                {p.no}
                              </span>
                              <span className="min-w-0 flex-1 text-[13.5px] font-medium">{p.fullTitle}</span>
                              {on ? <Pill tone="info">เลือกอยู่</Pill> : <ArrowRight className="text-faint size-4 shrink-0" aria-hidden />}
                            </Link>
                          </li>
                        )
                      })}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted text-[13.5px]">ตอนนี้ไม่มีตำแหน่งว่างที่พร้อมสรรหา</p>
          )}
          <p className="border-line text-muted mt-4 border-t pt-3 text-xs leading-[1.6]">
            ตำแหน่งว่างอีก {other.recruiting} ตำแหน่งอยู่ระหว่างสรรหา และ {other.blocked} ตำแหน่งยังสรรหาไม่ได้ จึงไม่อยู่ในรายการนี้
          </p>
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          {form ? (
            <>
              <Card>
                <div className="flex flex-wrap items-center gap-4">
                  <span className="bg-info-bg text-primary grid size-12 shrink-0 place-items-center rounded-control">
                    <Briefcase className="size-6" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-muted text-xs">ตำแหน่งที่แจ้งว่าง</p>
                    <p className="text-[18px] font-bold">{form.position.fullTitle}</p>
                    <p className="text-ink-2 text-[13.5px]">
                      เลขที่ตำแหน่ง {form.position.no} · {form.position.unitName}
                    </p>
                  </div>
                  <Pill tone="warn">ว่าง · พร้อมสรรหา</Pill>
                </div>
              </Card>
              {form.blocked ? <Banner tone="warn">{form.blocked}</Banner> : null}
              {form.canStart ? null : <Banner tone="warn">เริ่มงานสรรหาได้เฉพาะบทบาท กอง / สำนัก หรือ สบค.</Banner>}
              {list ? (
                <form action={reportVacancy.bind(null, form.position.no)} className="bg-surface border-lavender-300 shadow-raised ring-selected rounded-card flex flex-col gap-4 border p-5 ring-4">
                  <input type="hidden" name="channel" value="list" />
                  <h2 className="text-[19px] leading-[1.45] text-balance">เริ่มสรรหาตำแหน่งนี้โดยคัดเลือกจากบัญชี</h2>
                  <section aria-label="ขั้นตอนที่ระบบผ่านให้">
                    <h3 className="text-ink-2 mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
                      <ListChecks className="text-primary size-4" aria-hidden />
                      ขั้นตอนที่ 1–2 ระบบผ่านให้
                    </h3>
                    <ul className="flex flex-col gap-1.5">
                      {SKIPPED.map((s) => (
                        <li key={s.title} className="flex gap-2.5 text-[14px] leading-[1.6]">
                          <CircleCheck className="text-ok mt-0.5 size-5 shrink-0" aria-hidden />
                          <span className="min-w-0">
                            {s.title} <span className="text-muted text-[13px]">· {s.who}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                  <div className="border-line flex flex-wrap items-center gap-3 border-t pt-4">
                    <SubmitButton disabled={!form.canStart || !!form.blocked} pendingLabel="กำลังเริ่ม…">
                      เริ่มสรรหา
                    </SubmitButton>
                    <span className="text-muted text-[13px]">งานเริ่มที่ขั้นตอนที่ 3: ส่วนบริหารงานบุคคล (สบค.) ค้นหาบัญชีผู้สอบแข่งขันได้จากระบบของ ก.พ.</span>
                  </div>
                </form>
              ) : (
              <form action={reportVacancy.bind(null, form.position.no)} className="bg-surface border-lavender-300 shadow-raised ring-selected rounded-card flex flex-col gap-4 border p-5 ring-4">
                <h2 className="text-[19px] leading-[1.45] text-balance">{form.title}</h2>
                <section aria-label="สิ่งที่ต้องทำ">
                  <h3 className="text-ink-2 mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
                    <ListChecks className="text-primary size-4" aria-hidden />
                    สิ่งที่คุณต้องทำ
                  </h3>
                  <ol className="flex flex-col gap-1.5">
                    {form.todo.map((line, i) => (
                      <li key={line} className="flex gap-2.5 text-[14px] leading-[1.6]">
                        <span className="bg-info-bg text-primary mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums">{i + 1}</span>
                        <span className="min-w-0">{line}</span>
                      </li>
                    ))}
                  </ol>
                </section>
                <fieldset className="border-line border-t pt-4" disabled={!form.canStart || !!form.blocked}>
                  <legend className="text-ink-2 float-left mb-3 flex w-full items-center gap-1.5 text-[13px] font-semibold">
                    <PencilLine className="text-primary size-4" aria-hidden />
                    ข้อมูลและเอกสารที่แนบ
                  </legend>
                  <div className="clear-both grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    {form.fields.map((f) => (
                      <Field key={f.key} f={f} disabled={!form.canStart || !!form.blocked} wide={false} />
                    ))}
                  </div>
                </fieldset>
                <div className="flex flex-wrap items-center gap-3">
                  <SubmitButton disabled={!form.canStart || !!form.blocked} pendingLabel="กำลังส่ง…">
                    แจ้งตำแหน่งว่างและเริ่มสรรหา
                  </SubmitButton>
                  <span className="text-muted text-[13px]">เสร็จแล้วงานไปที่ ส่วนบริหารงานบุคคล (สบค.): ลงรับหนังสือ แล้วตรวจว่าตำแหน่งว่างจริง</span>
                </div>
              </form>
              )}
            </>
          ) : (
            <Card>
              <p className="text-ink-2 flex items-center gap-2 text-[14px] font-semibold">
                <Briefcase className="text-primary size-5" aria-hidden />
                {list ? "เลือกตำแหน่งว่างจากรายการ เพื่อเริ่มสรรหาโดยคัดเลือกจากบัญชี" : "เลือกตำแหน่งว่างจากรายการ เพื่อแจ้งตำแหน่งว่างและแนบเอกสาร"}
              </p>
              {list ? (
                <p className="text-muted mt-3 text-[13.5px] leading-[1.65]">
                  ระบบผ่านขั้นตอนที่ 1–2 ให้ ได้แก่ แจ้งและตรวจตำแหน่งว่าง ตรวจงบประมาณ และเลือกช่องทาง (ก) แล้วงานเริ่มที่ขั้นค้นหาบัญชีผู้สอบแข่งขันได้ และเดินต่อตามผู้รับผิดชอบแต่ละขั้น
                </p>
              ) : (
                <ol className="text-muted mt-3 flex list-decimal flex-col gap-1.5 pl-5 text-[13.5px] leading-[1.65]">
                  <li>กอง / สำนัก แจ้งตำแหน่งว่าง พร้อมแนบหนังสือแจ้งตำแหน่งว่างและรายงานตำแหน่งว่าง</li>
                  <li>สบค. ลงรับหนังสือ ตรวจว่าตำแหน่งว่างจริง และตรวจงบประมาณ</li>
                  <li>ผู้บริหารเลือกช่องทางสรรหา แล้วงานเดินต่อตามผู้รับผิดชอบแต่ละขั้น</li>
                </ol>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  )
}
