import { PERF_COMP_KINDS, PERF_POST_LEVELS, type PerfCompetencyDto, type PerfRoundDto } from "@mofhr/contracts"
import { saveCompetencies } from "@/features/perf/actions"
import { BoxDetails, CELL_INPUT, RoundNav } from "@/features/perf/round-nav"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { SubmitButton } from "@/shared/ui/submit-button"

const BLANK: PerfCompetencyDto = { id: "", kind: PERF_COMP_KINDS[1], name: "", behavior: "" }

/**
 * CMP-01 and CMP-02: the scale of competency levels, the library of competencies (the core five and those the office
 * sets) and the level each level of post is expected to show. Changeable until the forms are made.
 */
export default async function CompetenciesPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const [r, role] = await Promise.all([api<PerfRoundDto>(`/perf/${no}`).catch(notFoundOn404), currentRole()])
  const edit = role === "hr" && !r.setup.forms && r.setup.kpis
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
          <table className="w-full min-w-[760px] border-separate border-spacing-x-1 border-spacing-y-1.5 text-[13.5px]">
            <thead>
              <tr className="text-muted text-left text-xs">
                <th className="w-8 font-medium">#</th>
                <th className="w-52 font-medium">ประเภท</th>
                <th className="w-64 font-medium">สมรรถนะ</th>
                <th className="font-medium">พฤติกรรมที่คาดหวัง</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c, i) => (
                <tr key={`${c.id}-${i}`} className="align-top">
                  <td className="text-muted pt-2">{i + 1}</td>
                  {edit ? (
                    <>
                      <td>
                        <select name={`c.${i}.kind`} defaultValue={c.kind} className={CELL_INPUT}>
                          {PERF_COMP_KINDS.map((k) => (
                            <option key={k} value={k}>{k}</option>
                          ))}
                        </select>
                      </td>
                      <td><input name={`c.${i}.name`} defaultValue={c.name} className={CELL_INPUT} /></td>
                      <td><textarea name={`c.${i}.behavior`} defaultValue={c.behavior} rows={2} className={CELL_INPUT} /></td>
                    </>
                  ) : (
                    <>
                      <td className="text-ink-2">{c.kind}</td>
                      <td className="font-medium">{c.name}</td>
                      <td className="text-ink-2 text-[13px]">{c.behavior}</td>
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
                <select name={`e.${lv}`} defaultValue={r.expected[lv] ?? 1} className={`${CELL_INPUT} w-28`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>ระดับ {n}</option>
                  ))}
                </select>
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
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: r.title, href: `/perf/${r.no}` }, { label: "สมรรถนะ" }]}
        title={`ตั้งสมรรถนะ · ${r.title}`}
        meta={<span>{thDate(r.from)} – {thDate(r.to)}</span>}
      />
      <RoundNav r={r} at="competencies" />
      {role === "hr" && !r.setup.kpis ? <p className="bg-warn-bg text-warn rounded-control px-4 py-3 text-[13.5px]">ตั้งตัวชี้วัดก่อน แล้วจึงตั้งสมรรถนะ</p> : null}
      {edit ? (
        <ActionForm action={saveCompetencies.bind(null, r.no)} className="flex flex-col gap-4">
          {body}
          <div>
            <SubmitButton>บันทึกคลังสมรรถนะ แล้วไปสร้างใบประเมิน</SubmitButton>
          </div>
        </ActionForm>
      ) : (
        body
      )}
    </>
  )
}
