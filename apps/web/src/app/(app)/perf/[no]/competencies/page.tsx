import { PERF_COMP_KINDS, PERF_POST_LEVELS, type PerfCompetencyDto, type PerfRoundDto } from "@mofhr/contracts"
import { saveCompetencies } from "@/features/perf/actions"
import { BoxDetails, CELL_INPUT, RoundNav } from "@/features/perf/round-nav"
import { SETUP, setupAfter } from "@/features/perf/setup"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { SubmitButton } from "@/shared/ui/submit-button"
import { Select } from "@/shared/ui/select"

const BLANK: PerfCompetencyDto = { id: "", kind: PERF_COMP_KINDS[1], name: "", behavior: "" }
/** A line that grows with what is typed: the longest name is read whole. */
const GROWS = `${CELL_INPUT} field-sizing-content resize-none`
/** A cell of the library: under its heading on a wide screen, under a label of its own on a phone, where a row stacks. */
const CELL = "max-sm:col-start-2 max-sm:before:text-muted max-sm:before:mb-1 max-sm:before:block max-sm:before:text-xs max-sm:before:content-[attr(data-label)]"

/**
 * CMP-01 and CMP-02: the scale of competency levels, the library of competencies (the core five and those the office
 * sets) and the level each level of post is expected to show. Changeable until the forms are made, before the
 * indicators are set or after.
 */
export default async function CompetenciesPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const [r, role] = await Promise.all([api<PerfRoundDto>(`/perf/${no}`).catch(notFoundOn404), currentRole()])
  const edit = role === "hr" && !r.setup.forms
  const next = setupAfter(r, "competencies")
  const rows = edit ? [...r.competencies, BLANK, BLANK] : r.competencies

  const body = (
    <>
      <Card>
        <CardHeader title="มาตรวัดระดับสมรรถนะ" subtitle="ความหมายของแต่ละระดับ ใช้เทียบพฤติกรรมที่แสดงออกจริงกับระดับที่คาดหวัง" />
        <div className="grid gap-3 sm:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <label key={i} className="flex flex-col gap-1.5 text-[13.5px]">
              <span className="text-ink-2 font-medium">ระดับ {i + 1}</span>
              {edit ? <textarea name={`s${i}`} defaultValue={r.scale[i]} rows={3} className={CELL_INPUT} /> : <span className="bg-surface-muted text-ink-2 rounded-control px-3 py-2 text-[13px]">{r.scale[i]}</span>}
            </label>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="คลังสมรรถนะ" subtitle={edit ? "ต้องมีสมรรถนะหลักอย่างน้อย 1 รายการ แถวว่างด้านล่างใช้เพิ่มสมรรถนะ แถวที่ไม่มีชื่อจะไม่ถูกบันทึก" : `${r.competencies.length} สมรรถนะ`} />
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full border-separate border-spacing-x-1 border-spacing-y-1.5 text-[13.5px] max-sm:block sm:min-w-[760px]">
            <thead className="max-sm:hidden">
              <tr className="text-muted text-left text-xs">
                <th className="w-8 font-medium">#</th>
                <th className="w-52 font-medium">ประเภท</th>
                <th className="w-64 font-medium">สมรรถนะ</th>
                <th className="font-medium">พฤติกรรมที่คาดหวัง</th>
              </tr>
            </thead>
            <tbody className="max-sm:divide-line max-sm:block max-sm:divide-y">
              {rows.map((c, i) => (
                <tr key={`${c.id}-${i}`} className="align-top max-sm:grid max-sm:grid-cols-[1.5rem_minmax(0,1fr)] max-sm:gap-y-2.5 max-sm:py-4">
                  <td className={`text-muted ${edit ? "pt-2" : ""}`}>{i + 1}</td>
                  {edit ? (
                    <>
                      <td className={CELL} data-label="ประเภท">
                        <Select name={`c.${i}.kind`} defaultValue={c.kind} options={PERF_COMP_KINDS} label="ประเภทสมรรถนะ" className={CELL_INPUT} />
                      </td>
                      <td className={CELL} data-label="สมรรถนะ">
                        <textarea name={`c.${i}.name`} defaultValue={c.name} rows={1} aria-label="สมรรถนะ" className={GROWS} />
                      </td>
                      <td className={CELL} data-label="พฤติกรรมที่คาดหวัง">
                        <textarea name={`c.${i}.behavior`} defaultValue={c.behavior} rows={2} aria-label="พฤติกรรมที่คาดหวัง" className={GROWS} />
                      </td>
                    </>
                  ) : (
                    <>
                      <td className={`text-ink-2 ${CELL}`} data-label="ประเภท">{c.kind}</td>
                      <td className={`font-medium ${CELL}`} data-label="สมรรถนะ">{c.name}</td>
                      <td className={`text-ink-2 ${CELL}`} data-label="พฤติกรรมที่คาดหวัง">{c.behavior}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader title="ระดับสมรรถนะที่คาดหวังตามระดับตำแหน่ง" subtitle="ใช้กับทุกสมรรถนะในคลัง ระดับที่แสดงออกต่ำกว่านี้ถือเป็นช่องว่าง (Gap) ที่ต้องพัฒนา" />
        <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
          {PERF_POST_LEVELS.map((lv) => (
            <label key={lv} className="flex items-center justify-between gap-3 text-[13.5px]">
              <span className="text-ink-2">{lv}</span>
              {edit ? (
                <Select name={`e.${lv}`} defaultValue={String(r.expected[lv] ?? 1)} options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `ระดับ ${n}` }))} label={`ระดับที่คาดหวังของ${lv}`} className={CELL_INPUT} wrap="w-28" />
              ) : (
                <span className="font-semibold">ระดับ {r.expected[lv] ?? "-"}</span>
              )}
            </label>
          ))}
        </div>
        <div className="mt-4">
          <BoxDetails boxes={r.boxes} ids={["CMP-01", "CMP-02"]} />
        </div>
      </Card>
    </>
  )

  return (
    <>
      <PageHeader
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: r.title, href: `/perf/${r.no}` }, { label: SETUP.competencies.entry }]}
        eyebrow={r.title}
        title={SETUP.competencies.entry}
        meta={<span>{thDate(r.from)} – {thDate(r.to)}</span>}
      />
      <RoundNav r={r} at="competencies" />
      {edit ? (
        <ActionForm action={saveCompetencies.bind(null, r.no, next)} className="flex flex-col gap-4">
          {body}
          <div>
            <SubmitButton>บันทึกคลังสมรรถนะ แล้วไป{SETUP[next].name}</SubmitButton>
          </div>
        </ActionForm>
      ) : (
        body
      )}
    </>
  )
}
