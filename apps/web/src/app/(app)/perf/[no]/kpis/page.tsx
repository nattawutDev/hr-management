import type { PerfKpiDto, PerfRoundDto } from "@mofhr/contracts"
import { Plus } from "lucide-react"
import type { ReactNode } from "react"
import { saveKpis } from "@/features/perf/actions"
import { BoxDetails, CELL_INPUT, RoundNav } from "@/features/perf/round-nav"
import { SETUP, setupAfter } from "@/features/perf/setup"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate, thRange } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { Card, CardHeader } from "@/shared/ui/card"
import { DateField } from "@/shared/ui/date-field"
import { PageHeader } from "@/shared/ui/page-header"
import { SubmitButton } from "@/shared/ui/submit-button"
import { Select } from "@/shared/ui/select"

const BLANK: PerfKpiDto = { id: "", group: "", name: "", target: "", criteria: "", weight: 0, unit: null, from: "", to: "" }
const ALL_UNITS = "ทุกหน่วยงานในรอบ"

/**
 * KPI-02: the library of indicators of a round, and the units they are passed down to. The people of those units are
 * the ones who get a form. Changeable until the forms are made; three empty ones add indicators. An indicator is a
 * row of two lines, never a wide table: its name has the widest place, the target and the weight stand at its right,
 * and what it is measured by reads under it, so nothing falls off the side of the screen.
 */
export default async function KpisPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const [r, role] = await Promise.all([api<PerfRoundDto>(`/perf/${no}`).catch(notFoundOn404), currentRole()])
  const edit = role === "hr" && !r.setup.forms
  const next = setupAfter(r, "kpis")
  const roundUnits = r.units.filter((u) => u.inRound)
  const chosen = new Set(roundUnits.map((u) => u.id))
  const unitName = (id: string | null) => (id ? (r.units.find((u) => u.id === id)?.name ?? id) : ALL_UNITS)
  const unitOptions = [{ value: "", label: ALL_UNITS }, ...roundUnits.map((u) => ({ value: u.id, label: u.name }))]

  const body = (
    <>
      <Card>
        <CardHeader title="หน่วยงานที่รับการถ่ายทอดตัวชี้วัด" subtitle="ข้าราชการของหน่วยงานที่เลือกจะได้รับใบประเมินในรอบนี้" />
        {edit ? (
          <div className="border-line grid max-h-72 grid-cols-1 gap-x-4 gap-y-1 overflow-auto rounded-control border p-3 sm:grid-cols-2 xl:grid-cols-3">
            {r.units.map((u) => (
              <label key={u.id} className="hover:bg-surface-muted flex items-center gap-2 rounded-control px-1.5 py-1 text-[13.5px]">
                <input type="checkbox" name="units" value={u.id} defaultChecked={chosen.has(u.id)} className="accent-primary size-4" />
                <span className="min-w-0 flex-1 truncate">{u.name}</span>
                <span className="text-muted text-xs">{u.people} คน</span>
              </label>
            ))}
          </div>
        ) : (
          <p className="text-ink-2 text-[13.5px]">{roundUnits.length ? roundUnits.map((u) => `${u.name} (${u.people} คน)`).join(" · ") : "ยังไม่ได้เลือก"}</p>
        )}
      </Card>

      <Card>
        <CardHeader title="คลังตัวชี้วัด" subtitle={edit ? "แก้ไขในช่องได้เลย ข้อที่ไม่มีชื่อจะไม่ถูกบันทึก" : `${r.kpis.length} ตัวชี้วัด`} />
        <ol className="flex flex-col">
          {r.kpis.map((k, i) => (edit ? <KpiFields key={`${k.id}-${i}`} k={k} i={i} round={r} units={unitOptions} /> : <KpiRow key={`${k.id}-${i}`} k={k} i={i} unit={unitName(k.unit)} />))}
        </ol>
        {edit ? (
          <details className="group mt-3" open={!r.kpis.length}>
            <summary className="text-primary inline-flex cursor-pointer items-center gap-1.5 rounded-control py-1.5 text-[13.5px] font-semibold">
              <Plus className="size-4 transition-transform group-open:rotate-45" aria-hidden />
              เพิ่มตัวชี้วัด
            </summary>
            <ol className="flex flex-col">
              {[0, 1, 2].map((n) => (
                <KpiFields key={n} k={BLANK} i={r.kpis.length + n} round={r} units={unitOptions} />
              ))}
            </ol>
          </details>
        ) : null}
        <p className="text-muted mt-2 text-xs">น้ำหนักเป็นค่าแนะนำ ผู้รับการประเมินปรับได้ตอนทำข้อตกลง แต่น้ำหนักรวมในข้อตกลงต้องเท่ากับ 100 · ช่วงดำเนินการคือแถบของตัวชี้วัดบนภาพรวมของรอบ</p>
        <div className="mt-4">
          <BoxDetails boxes={r.boxes} ids={["KPI-02"]} />
        </div>
      </Card>
    </>
  )

  return (
    <>
      <PageHeader
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: r.title, href: `/perf/${r.no}` }, { label: SETUP.kpis.entry }]}
        eyebrow={r.title}
        title={SETUP.kpis.entry}
        meta={<span>{thDate(r.from)} – {thDate(r.to)}</span>}
      />
      <RoundNav r={r} at="kpis" />
      {edit ? (
        <ActionForm action={saveKpis.bind(null, r.no, next)} className="flex flex-col gap-4">
          {body}
          <div>
            <SubmitButton>บันทึกคลังตัวชี้วัด แล้วไป{SETUP[next].name}</SubmitButton>
          </div>
        </ActionForm>
      ) : (
        body
      )}
    </>
  )
}


const ROW = "border-line grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2 border-b py-4 last:border-b-0 sm:gap-x-3"

/** An indicator as it reads. */
function KpiRow({ k, i, unit }: { k: PerfKpiDto; i: number; unit: string }) {
  return (
    <li className={ROW}>
      <span className="text-muted pt-px text-[13.5px] tabular-nums">{i + 1}</span>
      <div className="grid gap-x-6 gap-y-2 sm:grid-cols-[minmax(0,1fr)_9rem_4rem]">
        <div className="min-w-0">
          <p className="text-[15px] leading-[1.5] font-semibold">{k.name}</p>
          <p className="text-ink-2 mt-1 text-[13px] leading-[1.6]">
            {k.group} · {unit} · <span className="whitespace-nowrap">{thRange(k.from, k.to)}</span>
          </p>
          <p className="text-ink-2 text-[13px] leading-[1.6]">
            <span className="text-muted">เกณฑ์ให้คะแนน</span> {k.criteria}
          </p>
        </div>
        <dl className="flex gap-x-8 sm:contents">
          <div>
            <dt className="text-muted text-xs">ค่าเป้าหมาย</dt>
            <dd className="mt-0.5 text-[14px] font-semibold">{k.target}</dd>
          </div>
          <div className="sm:text-right">
            <dt className="text-muted text-xs">น้ำหนัก</dt>
            <dd className="mt-0.5 text-[14px] font-semibold tabular-nums">{k.weight}</dd>
          </div>
        </dl>
      </div>
    </li>
  )
}

/** A line of text that grows with what is typed (two lines where the browser cannot size it). */
const GROWS = `${CELL_INPUT} [field-sizing:content] resize-none`

/** The same indicator to fill in: every field under its own name, in the order the row reads. */
function KpiFields({ k, i, round, units }: { k: PerfKpiDto; i: number; round: PerfRoundDto; units: { value: string; label: string }[] }) {
  return (
    <li className={ROW}>
      <span className="text-muted pt-7 text-[13.5px] tabular-nums">{i + 1}</span>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-12">
        <Field label="ตัวชี้วัด" className="col-span-2 sm:col-span-8">
          <textarea name={`k.${i}.name`} defaultValue={k.name} rows={2} className={GROWS} />
        </Field>
        <Field label="ค่าเป้าหมาย" className="sm:col-span-2">
          <input name={`k.${i}.target`} defaultValue={k.target} className={CELL_INPUT} />
        </Field>
        <Field label="น้ำหนัก" className="sm:col-span-2">
          <input name={`k.${i}.weight`} type="number" min={0} max={100} defaultValue={k.weight || ""} className={CELL_INPUT} />
        </Field>
        <Field label="เกณฑ์ให้คะแนน 1–5" className="col-span-2 sm:col-span-12">
          <textarea name={`k.${i}.criteria`} defaultValue={k.criteria} rows={2} className={GROWS} />
        </Field>
        <Field label="กลุ่มตัวชี้วัด" className="col-span-2 sm:col-span-4">
          <input name={`k.${i}.group`} defaultValue={k.group} className={CELL_INPUT} />
        </Field>
        <Field label="เริ่ม" className="sm:col-span-2">
          <DateField name={`k.${i}.from`} min={round.from} max={round.to} defaultValue={k.from || round.from} label="เริ่ม" className={CELL_INPUT} />
        </Field>
        <Field label="สิ้นสุด" className="sm:col-span-2">
          <DateField name={`k.${i}.to`} min={round.from} max={round.to} defaultValue={k.to || round.to} label="สิ้นสุด" className={CELL_INPUT} />
        </Field>
        <div className="col-span-2 flex min-w-0 flex-col gap-1 sm:col-span-4">
          <span className="text-muted text-xs">ถ่ายทอดให้</span>
          <Select name={`k.${i}.unit`} defaultValue={k.unit ?? ""} options={units} label="ถ่ายทอดให้" search="ค้นหาหน่วยงาน" className={CELL_INPUT} />
        </div>
      </div>
    </li>
  )
}

function Field({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-muted text-xs">{label}</span>
      {children}
    </label>
  )
}
