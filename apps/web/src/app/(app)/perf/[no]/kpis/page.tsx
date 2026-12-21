import type { PerfKpiDto, PerfRoundDto } from "@mofhr/contracts"
import { saveKpis } from "@/features/perf/actions"
import { BoxDetails, CELL_INPUT, RoundNav } from "@/features/perf/round-nav"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate, thRange } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { SubmitButton } from "@/shared/ui/submit-button"

const BLANK: PerfKpiDto = { id: "", group: "", name: "", target: "", criteria: "", weight: 0, unit: null, from: "", to: "" }

/**
 * KPI-02: the library of indicators of a round, and the units they are passed down to. The people of those units are
 * the ones who get a form. Changeable until the forms are made; three empty rows add indicators.
 */
export default async function KpisPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const [r, role] = await Promise.all([api<PerfRoundDto>(`/perf/${no}`).catch(notFoundOn404), currentRole()])
  const edit = role === "hr" && !r.setup.forms
  const roundUnits = r.units.filter((u) => u.inRound)
  const chosen = new Set(roundUnits.map((u) => u.id))
  const rows = edit ? [...r.kpis, BLANK, BLANK, BLANK] : r.kpis
  const unitName = (id: string | null) => (id ? (r.units.find((u) => u.id === id)?.name ?? id) : "ทุกหน่วยงานในรอบ")

  const body = (
    <>
      <Card>
        <CardHeader title="หน่วยงานที่รับการถ่ายทอดตัวชี้วัด" subtitle="ข้าราชการของหน่วยงานที่เลือกจะได้รับใบประเมินในรอบนี้" />
        {edit ? (
          <div className="border-line grid max-h-72 gap-x-4 gap-y-1 overflow-auto rounded-control border p-3 sm:grid-cols-2 xl:grid-cols-3">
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
        <CardHeader title="คลังตัวชี้วัด" subtitle={edit ? "แก้ไขในตารางได้เลย แถวว่างด้านล่างใช้เพิ่มตัวชี้วัด แถวที่ไม่มีชื่อจะไม่ถูกบันทึก" : `${r.kpis.length} ตัวชี้วัด`} />
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[1180px] border-separate border-spacing-x-1 border-spacing-y-1.5 text-[13.5px]">
            <thead>
              <tr className="text-muted text-left text-xs">
                <th className="w-8 font-medium">#</th>
                <th className="w-44 font-medium">กลุ่มตัวชี้วัด</th>
                <th className="font-medium">ตัวชี้วัด</th>
                <th className="w-32 font-medium">ค่าเป้าหมาย</th>
                <th className="w-64 font-medium">เกณฑ์ให้คะแนน 1–5</th>
                <th className="w-20 font-medium">น้ำหนัก</th>
                <th className="w-64 font-medium">ช่วงดำเนินการ</th>
                <th className="w-44 font-medium">ถ่ายทอดให้</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((k, i) => (
                <tr key={`${k.id}-${i}`} className="align-top">
                  <td className="text-muted pt-2">{i + 1}</td>
                  {edit ? (
                    <>
                      <td><input name={`k.${i}.group`} defaultValue={k.group} className={CELL_INPUT} /></td>
                      <td><textarea name={`k.${i}.name`} defaultValue={k.name} rows={2} className={CELL_INPUT} /></td>
                      <td><input name={`k.${i}.target`} defaultValue={k.target} className={CELL_INPUT} /></td>
                      <td><textarea name={`k.${i}.criteria`} defaultValue={k.criteria} rows={2} className={CELL_INPUT} /></td>
                      <td><input name={`k.${i}.weight`} type="number" min={0} max={100} defaultValue={k.weight || ""} className={CELL_INPUT} /></td>
                      <td>
                        <span className="flex items-center gap-1">
                          <input name={`k.${i}.from`} type="date" min={r.from} max={r.to} defaultValue={k.from || r.from} className={CELL_INPUT} aria-label="เริ่ม" />
                          <input name={`k.${i}.to`} type="date" min={r.from} max={r.to} defaultValue={k.to || r.to} className={CELL_INPUT} aria-label="สิ้นสุด" />
                        </span>
                      </td>
                      <td>
                        <select name={`k.${i}.unit`} defaultValue={k.unit ?? ""} className={CELL_INPUT}>
                          <option value="">ทุกหน่วยงานในรอบ</option>
                          {roundUnits.map((u) => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                          ))}
                        </select>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="text-ink-2">{k.group}</td>
                      <td className="font-medium">{k.name}</td>
                      <td>{k.target}</td>
                      <td className="text-ink-2 text-[13px]">{k.criteria}</td>
                      <td>{k.weight}</td>
                      <td className="text-ink-2">{thRange(k.from, k.to)}</td>
                      <td className="text-ink-2">{unitName(k.unit)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: r.title, href: `/perf/${r.no}` }, { label: "ตัวชี้วัด" }]}
        title={`ตั้งตัวชี้วัด · ${r.title}`}
        meta={<span>{thDate(r.from)} – {thDate(r.to)}</span>}
      />
      <RoundNav r={r} at="kpis" />
      {edit ? (
        <ActionForm action={saveKpis.bind(null, r.no)} className="flex flex-col gap-4">
          {body}
          <div>
            <SubmitButton>บันทึกคลังตัวชี้วัด แล้วไปตั้งสมรรถนะ</SubmitButton>
          </div>
        </ActionForm>
      ) : (
        body
      )}
    </>
  )
}

