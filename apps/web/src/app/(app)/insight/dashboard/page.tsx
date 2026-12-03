import type { DashboardDto } from "@mofhr/contracts"
import { Armchair, CalendarClock, ChevronRight, ClipboardList, Users } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { api } from "@/shared/lib/api"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

function Tile({ icon, label, value, unit }: { icon: ReactNode; label: string; value: number; unit: string }) {
  return (
    <div className="glass border-glass-edge shadow-soft rounded-card flex items-center gap-4 border px-5 py-4">
      <span className="bg-info-bg text-primary grid size-14 shrink-0 place-items-center rounded-full">{icon}</span>
      <span>
        <span className="text-muted block text-[13px]">{label}</span>
        <span className="block text-[30px] leading-[1.25] font-bold tabular-nums">{value}</span>
        <span className="text-muted block text-xs">{unit}</span>
      </span>
    </div>
  )
}

export default async function DashboardPage() {
  const d = await api<DashboardDto>("/insight/dashboard")
  const max = Math.max(...d.byUnit.map((u) => u.filled + u.vacant), 1)
  return (
    <>
      <PageHeader crumbs={[{ label: "ตัวอย่างแนวคิด" }, { label: "ภาพรวมผู้บริหาร" }]} title="แดชบอร์ดผู้บริหาร" meta={<span>ตัวเลขนับจากข้อมูลในระบบต้นแบบ และเปลี่ยนตามเมื่อเดินงานสรรหา</span>} actions={<MockTag>ตัวอย่างแนวคิด ยังไม่มีใน flow ของ SA</MockTag>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={<Users className="size-6" />} label="อัตรากำลังที่ครองอยู่" value={d.people} unit="คน" />
        <Tile icon={<Armchair className="size-6" />} label="ตำแหน่งว่าง" value={d.vacant} unit="ตำแหน่ง" />
        <Tile icon={<ClipboardList className="size-6" />} label="งานสรรหาที่เปิดอยู่" value={d.openCases} unit="งาน" />
        <Tile icon={<CalendarClock className="size-6" />} label={`ครบเกษียณภายใน พ.ศ. ${d.retiringWithinBe}`} value={d.retiring.length} unit="คน" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="การกระจายอัตรากำลัง จำแนกตามหน่วยงาน" subtitle="หน่วย: ตำแหน่ง" />
          <ul className="flex flex-col gap-3">
            {d.byUnit.map((u) => (
              <li key={u.unitName} className="grid grid-cols-[minmax(0,190px)_minmax(0,1fr)_auto] items-center gap-3 text-[13px]">
                <span className="truncate">{u.unitName}</span>
                <span className="bg-surface-muted flex h-3 overflow-hidden rounded-full">
                  <span className="bg-primary h-full" style={{ width: `${(u.filled / max) * 100}%` }} />
                  <span className="bg-accent h-full" style={{ width: `${(u.vacant / max) * 100}%` }} />
                </span>
                <span className="text-ink-2 tabular-nums">{u.filled} คน · ว่าง {u.vacant}</span>
              </li>
            ))}
          </ul>
          <p className="text-muted mt-4 flex gap-4 text-xs">
            <span className="flex items-center gap-1.5"><span className="bg-primary size-2 rounded-full" />มีผู้ครอง</span>
            <span className="flex items-center gap-1.5"><span className="bg-accent size-2 rounded-full" />ว่าง</span>
          </p>
        </Card>
        <Card>
          <CardHeader title="แผนการสืบทอดตำแหน่ง" subtitle={`ผู้ที่จะครบเกษียณภายใน พ.ศ. ${d.retiringWithinBe}`} />
          {d.retiring.length ? (
            <div className="border-line overflow-hidden rounded-control border">
              <table className="w-full text-[13px]">
                <thead className="bg-surface-muted text-muted text-left text-xs">
                  <tr><th className="px-3 py-2 font-semibold">ชื่อ</th><th className="px-3 py-2 font-semibold">ตำแหน่ง</th><th className="px-3 py-2 font-semibold">ปีที่ครบ</th></tr>
                </thead>
                <tbody className="divide-line divide-y">
                  {d.retiring.map((r) => (
                    <tr key={r.id} className="row-link">
                      <td className="px-3 py-2.5"><Link href={`/people/${r.id}`} className="row-target text-primary font-semibold">{r.name}</Link></td>
                      <td className="px-3 py-2.5">{r.title}</td>
                      <td className="px-3 py-2.5 tabular-nums">พ.ศ. {r.yearBe}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-muted text-[13px]">ไม่มี</p>
          )}
        </Card>
      </div>
      <Card>
        <CardHeader title="งานสรรหาที่เปิดอยู่" />
        {d.cases.length ? (
          <ul className="divide-line divide-y">
            {d.cases.map((c) => (
              <li key={c.no}>
                <Link href={`/recruitment/${c.no}`} className="group hover:bg-selected -mx-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-control px-3 py-3 text-[13px] transition-colors">
                  <span className="text-primary font-semibold">{c.no}</span>
                  <span className="min-w-[200px] flex-1 font-medium">{c.position.fullTitle}</span>
                  <span className="text-muted">{c.stageName}</span>
                  <Pill tone="warn">รอ {c.waitingFor.join(" · ")}</Pill>
                  <ChevronRight className="text-faint group-hover:text-primary size-4 transition-[color,translate] group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-[13px]">ไม่มี</p>
        )}
      </Card>
    </>
  )
}
