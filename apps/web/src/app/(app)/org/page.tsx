import type { OrgChartDto } from "@mofhr/contracts"
import { OrgExplorer } from "@/features/org/org-explorer"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { Card, CardHeader, StatCard } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

export default async function OrgPage() {
  const [chart, role] = await Promise.all([api<OrgChartDto>("/org/chart"), currentRole()])
  const { totals } = chart
  const top = chart.units.filter((u) => u.parentId === chart.units.find((x) => !x.parentId)?.id)
  return (
    <>
      <PageHeader
        crumbs={[{ label: "อัตรากำลัง" }, { label: "ผังองค์กร" }]}
        title="ผังองค์กรและอัตรากำลัง"
        meta={
          <>
            <span>ข้อมูล ณ วันที่ {thDate(chart.asOf)}</span>
            <MockTag>โครงสร้างและรายชื่อสมมติ</MockTag>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="อัตรากำลังตามแผน" value={totals.total} caption="ตำแหน่ง" />
        <StatCard label="คนครองจริง" value={totals.filled} caption={`คิดเป็น ${Math.round((totals.filled / totals.total) * 100)}% ของแผน`} />
        <StatCard label="ตำแหน่งว่าง" value={totals.vacant}>
          {totals.vacant ? <Pill tone="warn">ต้องดำเนินการ</Pill> : <Pill tone="ok">ครบ</Pill>}
        </StatCard>
        <StatCard label="กำลังสรรหา" value={totals.recruiting} caption={`จากตำแหน่งว่าง ${totals.vacant}`} />
      </div>
      <Card>
        <CardHeader title="ผังองค์กร" subtitle="คลิกหน่วยงานเพื่อดูตำแหน่ง เส้นสีน้ำเงินคือสายบังคับบัญชาของหน่วยงานที่เลือก" />
        <OrgExplorer
          units={chart.units}
          role={role}
          canMatch={can(role, "matching")}
          aside={
            <div>
          <h3 className="text-[15px]">เทียบแผนอัตรากำลัง <span className="text-muted font-normal">· ตามแผน เทียบกับคนครองจริง</span></h3>
          <div className="h-2" />
          <div className="border-line overflow-hidden rounded-control border">
            <table className="w-full text-[13px]">
              <thead className="bg-surface-muted text-muted text-left text-xs">
                <tr>
                  <th className="px-3 py-2 font-semibold">หน่วยงาน</th>
                  <th className="px-3 py-2 text-right font-semibold">แผน</th>
                  <th className="px-3 py-2 text-right font-semibold">ครองจริง</th>
                  <th className="px-3 py-2 font-semibold">ส่วนต่าง</th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {top.map((u) => (
                  <tr key={u.id}>
                    <td className="px-3 py-2.5 font-medium">{u.name}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{u.total}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{u.filled}</td>
                    <td className="px-3 py-2.5">{u.vacant ? <Pill tone={u.vacant >= 2 ? "danger" : "warn"}>ขาด {u.vacant}</Pill> : <Pill tone="ok">ตามแผน</Pill>}</td>
                  </tr>
                ))}
                <tr className="bg-surface-muted font-semibold">
                  <td className="px-3 py-2.5">รวม</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{totals.total}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{totals.filled}</td>
                  <td className="px-3 py-2.5">{totals.vacant ? <Pill tone="danger">ขาด {totals.vacant}</Pill> : <Pill tone="ok">ตามแผน</Pill>}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-muted mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <span className="flex items-center gap-1.5"><span className="bg-ok-dot size-2 rounded-full" />ตามแผน</span>
            <span className="flex items-center gap-1.5"><span className="bg-warn-dot size-2 rounded-full" />ขาด 1</span>
            <span className="flex items-center gap-1.5"><span className="bg-danger-dot size-2 rounded-full" />ขาด 2 ขึ้นไป</span>
          </p>
            </div>
          }
        />
      </Card>
    </>
  )
}
