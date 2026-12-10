import { type OrgChartDto, STAFF_KINDS } from "@mofhr/contracts"
import { CalendarDays, FileText, Lock, Replace, Undo2 } from "lucide-react"
import Link from "next/link"
import { VACANCY_STATES as STATES, VACANCY_TONE } from "@/features/org/vacancy"
import { OrgExplorer } from "@/features/org/org-explorer"
import { OrgHistory } from "@/features/org/org-history"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { num, thDate } from "@/shared/lib/format"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader, StatCard } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

/**
 * The office's structure and establishment, from its own chart (สำนัก / ศูนย์ / กลุ่ม → ส่วน → ฝ่าย): the four kinds of
 * staff, every post of a civil servant, where each vacant post stands, the day the data is of, and the orders the
 * structure rests on. `?at=YYYY-MM-DD` draws the chart as it stood on an earlier day.
 */
export default async function OrgPage({ searchParams }: { searchParams: Promise<{ at?: string }> }) {
  const { at } = await searchParams
  const wanted = at && /^\d{4}-\d{2}-\d{2}$/.test(at) ? at : null
  const [chart, role] = await Promise.all([api<OrgChartDto>(`/org/chart${wanted ? `?at=${wanted}` : ""}`), currentRole()])
  const { totals } = chart
  const past = chart.asOf < chart.today
  const root = chart.units.find((u) => !u.parentId)
  const top = chart.units.filter((u) => u.parentId === root?.id)
  const figures: Record<(typeof STAFF_KINDS)[number]["key"], number> = { gov: totals.total, emp: totals.emp, perm: totals.perm, temp: totals.temp }
  return (
    <>
      <PageHeader
        crumbs={[{ label: "โครงสร้างและอัตรากำลัง" }, { label: "ผังองค์กร" }]}
        title="ผังองค์กรและอัตรากำลัง"
        meta={
          <>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CalendarDays className="size-4" aria-hidden />
              ข้อมูล ณ วันที่ {thDate(chart.asOf)}
            </span>
            <MockTag tip="หน่วยงาน ลำดับชั้น ตำแหน่งตามสายงานและระดับ และจำนวนบุคลากร 4 ประเภท เป็นของ สป.กค. ตามแผนภูมิ ส่วนเลขที่ตำแหน่ง ตำแหน่งที่ว่าง และผู้ครองตำแหน่ง เป็นข้อมูลสมมติเพื่อสาธิต">ผู้ครองตำแหน่งเป็นข้อมูลสมมติ</MockTag>
          </>
        }
        actions={
          can(role, "changes") ? (
            <LinkButton href="/org/changes" tip="คำขอปรับปรุง เกลี่ย หรือเปลี่ยนชื่อตำแหน่ง และมติของ อ.ก.พ. กระทรวง">
              <Replace className="size-4" aria-hidden />
              คำขอเปลี่ยนตำแหน่ง{chart.openChanges ? ` (${chart.openChanges})` : ""}
            </LinkButton>
          ) : null
        }
      />

      {/* which day, which frame, which order: the three things a figure on this page rests on */}
      <section aria-label="ที่มาของข้อมูล" className={cn("rounded-card flex flex-col gap-2 border px-5 py-4 text-[13.5px]", past ? "bg-sand border-warn-dot/40" : "bg-surface border-line shadow-soft")}>
        {past ? (
          <p className="text-warn flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
            กำลังดูผังย้อนหลัง ณ วันที่ {thDate(chart.asOf)}
            <Link href="/org" scroll={false} className="text-primary inline-flex items-center gap-1 underline-offset-2 hover:underline">
              <Undo2 className="size-4" aria-hidden />
              กลับมาดูวันนี้
            </Link>
          </p>
        ) : null}
        <p className="flex flex-wrap items-start gap-x-2 gap-y-1">
          <FileText className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="text-muted">กรอบโครงสร้างและอัตรากำลัง: </span>
            {chart.frame.name} ข้อมูล ณ วันที่ {thDate(chart.frame.asOf)}
          </span>
        </p>
        {chart.basis ? (
          <p className="flex flex-wrap items-start gap-x-2 gap-y-1">
            <CalendarDays className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="text-muted">โครงสร้างช่วงนี้เป็นไปตาม: </span>
              {chart.basis.order || chart.basis.resolution} <span className="text-muted">· {chart.basis.source === "chart" ? "นับช่วงตั้งแต่" : "มีผลตั้งแต่"} {thDate(chart.basis.effectiveAt)}</span>
              <span className="text-muted block text-xs">{chart.basis.resolution}</span>
            </span>
          </p>
        ) : (
          <p className="text-muted">ยังไม่มีคำสั่งเปลี่ยนโครงสร้างที่มีผล ณ วันที่ดู</p>
        )}
        {past ? <p className="text-ink-2 text-xs">ผังย้อนหลังแสดงหน่วยงานและตำแหน่งตามช่วงเวลานั้น ผู้ครองตำแหน่งและสถานะตำแหน่งว่างเป็นของวันนี้ และเริ่มงานจากมุมมองนี้ไม่ได้</p> : null}
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STAFF_KINDS.map((k) => (
          <StatCard key={k.key} label={`${k.name} (${k.short})`} value={num(figures[k.key])} caption={k.key === "gov" ? `ครองอยู่ ${totals.filled} · ว่าง ${totals.vacant} ตำแหน่ง` : "อัตราตามแผนภูมิ"} tip={k.key === "gov" ? "ข้าราชการมีข้อมูลรายตำแหน่งในผัง จึงนับผู้ครองและตำแหน่งว่างได้" : `${k.name}: แผนภูมิให้จำนวนรวมต่อหน่วยงาน ระบบยังไม่มีข้อมูลรายคน${k.key === "temp" ? " (จ้างจากเงินนอกงบประมาณทั้งหมด)" : ""}`} />
        ))}
      </div>

      <section aria-label="สถานะตำแหน่งว่าง" className="bg-surface border-line shadow-soft rounded-card flex flex-wrap items-center gap-x-6 gap-y-3 border px-5 py-4">
        <p className="text-[15px] font-semibold">
          ตำแหน่งว่าง {totals.vacant} <span className="text-muted text-[13px] font-normal">จากกรอบข้าราชการ {totals.total} ตำแหน่ง</span>
        </p>
        <ul className="flex flex-1 flex-wrap gap-x-5 gap-y-2">
          {STATES.map((k) => (
            <li key={k} className="flex items-center gap-2 text-[13.5px]" data-tip={VACANCY_TONE[k].hint}>
              <span className={cn("inline-flex h-6 min-w-6 items-center justify-center gap-1 rounded-full px-2 text-xs font-bold tabular-nums", VACANCY_TONE[k].chip)}>
                {k === "blocked" ? <Lock className="size-3" aria-hidden /> : <span className={cn("size-1.5 rounded-full", VACANCY_TONE[k].dot)} aria-hidden />}
                {totals[k]}
              </span>
              {VACANCY_TONE[k].label}
            </li>
          ))}
        </ul>
        <span className="text-muted text-xs">ตัวเลขสีเดียวกันบนการ์ดของแต่ละหน่วยงาน</span>
      </section>

      <Card>
        <CardHeader title="ผังองค์กร" subtitle="กดเลขบนการ์ดเพื่อเปิดหน่วยงานย่อย (สำนัก → ส่วน → ฝ่าย) คลิกชื่อหน่วยงานเพื่อดูตำแหน่ง เส้นสีน้ำเงินคือสายบังคับบัญชาของหน่วยงานที่เลือก" />
        <OrgExplorer key={chart.asOf} units={chart.units} role={role} canMatch={can(role, "matching")} past={past} aside={<OrgHistory chart={chart} />} />
      </Card>

      <Card>
        <CardHeader title="อัตรากำลังรายหน่วยงาน แยกตามประเภทบุคลากร" subtitle="ข้าราชการนับจากตำแหน่งในผัง อีก 3 ประเภทเป็นจำนวนตามแผนภูมิ" />
        <div className="border-line overflow-x-auto rounded-control border">
          <table className="w-full min-w-[820px] text-[13px]">
            <thead className="bg-surface-muted text-muted text-xs">
              <tr>
                <th rowSpan={2} className="px-3 py-2 text-left align-bottom font-semibold">
                  หน่วยงาน
                </th>
                <th colSpan={3} className="border-line border-l px-3 py-1.5 text-center font-semibold">
                  ข้าราชการ (ขรก.)
                </th>
                <th rowSpan={2} className="border-line border-l px-3 py-2 text-right align-bottom font-semibold">
                  พนักงานราชการ
                </th>
                <th rowSpan={2} className="px-3 py-2 text-right align-bottom font-semibold">
                  ลูกจ้างประจำ
                </th>
                <th rowSpan={2} className="px-3 py-2 text-right align-bottom font-semibold">
                  ลูกจ้างชั่วคราว
                </th>
              </tr>
              <tr>
                <th className="border-line border-l px-3 py-1.5 text-right font-semibold">กรอบ</th>
                <th className="px-3 py-1.5 text-right font-semibold">ครอง</th>
                <th className="px-3 py-1.5 text-left font-semibold">ว่าง ตามสถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              <tr>
                <td className="px-3 py-2.5">
                  <span className="font-medium">ผู้บริหารและที่ปรึกษา</span>
                  <span className="text-muted block text-xs">ปลัดกระทรวง รองปลัด ผู้ตรวจราชการ ผู้ช่วยปลัด ที่ปรึกษา</span>
                </td>
                <td className="border-line border-l px-3 py-2.5 text-right tabular-nums">{root?.positions.length ?? 0}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{root?.positions.filter((p) => p.occupant).length ?? 0}</td>
                <td className="px-3 py-2.5">
                  <Pill tone="ok">ครบ</Pill>
                </td>
                <td className="border-line text-muted border-l px-3 py-2.5 text-right">—</td>
                <td className="text-muted px-3 py-2.5 text-right">—</td>
                <td className="text-muted px-3 py-2.5 text-right">—</td>
              </tr>
              {top.map((u) => (
                <tr key={u.id}>
                  <td className="px-3 py-2.5 font-medium">{u.name}</td>
                  <td className="border-line border-l px-3 py-2.5 text-right tabular-nums">{u.total}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{u.filled}</td>
                  <td className="px-3 py-2.5">
                    {u.vacant ? (
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="text-muted w-4 tabular-nums">{u.vacant}</span>
                        {STATES.filter((k) => u[k] > 0).map((k) => (
                          <span key={k} className={cn("inline-flex h-5 items-center gap-1 rounded-full px-1.5 text-xs font-semibold tabular-nums", VACANCY_TONE[k].chip)} data-tip={`${VACANCY_TONE[k].label} ${u[k]} ตำแหน่ง`}>
                            {k === "blocked" ? <Lock className="size-2.5" aria-hidden /> : <span className={cn("size-1.5 rounded-full", VACANCY_TONE[k].dot)} aria-hidden />}
                            {u[k]}
                          </span>
                        ))}
                      </span>
                    ) : (
                      <Pill tone="ok">ครบ</Pill>
                    )}
                  </td>
                  <td className="border-line border-l px-3 py-2.5 text-right tabular-nums">{u.staff?.emp ?? "—"}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{u.staff?.perm ?? "—"}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{u.staff?.temp ?? "—"}</td>
                </tr>
              ))}
              <tr className="bg-surface-muted font-semibold">
                <td className="px-3 py-2.5">รวม สป.กค.</td>
                <td className="border-line border-l px-3 py-2.5 text-right tabular-nums">{totals.total}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{totals.filled}</td>
                <td className="px-3 py-2.5 tabular-nums">{totals.vacant}</td>
                <td className="border-line border-l px-3 py-2.5 text-right tabular-nums">{totals.emp}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{totals.perm}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{totals.temp}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-muted mt-3 text-xs leading-[1.6]">
          หมายเหตุ: แผนภูมิหน้า 9 ระบุข้าราชการของสำนักตรวจสอบและประเมินผลไว้ 22 แต่รายการตำแหน่งที่แสดงรวมได้ 21 ระบบใช้ตามรายการตำแหน่ง ยอดรวมข้าราชการจึงเป็น {totals.total} (แผนภูมิระบุ 232)
        </p>
      </Card>
    </>
  )
}
