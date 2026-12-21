import type { RecordSummaryDto } from "@mofhr/contracts"
import { ChevronRight, UserPlus } from "lucide-react"
import Link from "next/link"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Banner } from "@/shared/ui/banner"
import { buttonClass } from "@/shared/ui/button"
import { Card, CardHeader, StatCard } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

/** E-records being made for people appointed or transferred in through this system (the SA's M1A). */
export default async function RecordsPage() {
  const [rows, role] = await Promise.all([api<RecordSummaryDto[]>("/profile/records"), currentRole()])
  const open = rows.filter((r) => !r.done)
  // a record whose part 1 is complete may still wait for its profile to be confirmed or opened
  const mine = rows.filter((r) => r.mine && (!r.done || r.profileStep))
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "จัดทำทะเบียนประวัติ" }]}
        title="จัดทำทะเบียนประวัติ"
        meta={<span>ทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ 1 ของผู้ที่บรรจุ บรรจุกลับ หรือรับโอนผ่านระบบนี้</span>}
        actions={
          can(role, "users") ? (
            <Link href="/users/new" className={buttonClass("primary")}>
              <UserPlus className="size-4" aria-hidden />
              สร้างผู้ใช้งานให้เจ้าของประวัติ
            </Link>
          ) : null
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="กำลังจัดทำ" value={open.length} caption="ทะเบียน" />
        <StatCard label="รอคุณดำเนินการ" value={mine.length}>
          {mine.length ? <Pill tone="warn">ต้องดำเนินการ</Pill> : <Pill tone="ok">ไม่มีงานค้าง</Pill>}
        </StatCard>
        <StatCard label="ยังไม่มีผู้ใช้งาน" value={open.filter((r) => r.step === "02").length} caption="รอสร้างผู้ใช้งานให้เจ้าของประวัติ" />
        <StatCard label="สมบูรณ์แล้ว" value={rows.length - open.length} caption="ลงนามครบ 3 ฝ่าย" />
      </div>
      <Banner>
        เมื่อมีคำสั่งบรรจุ ทะเบียนประวัติของผู้นั้นจะเริ่มที่นี่: ผู้จัดทำทะเบียนประวัติสร้างผู้ใช้งานให้ เจ้าของประวัติยืนยันตัวตนและบันทึกข้อมูล 9 รายการ สบค. ตรวจ แล้วลงนามรับรองตามลำดับ
      </Banner>
      <Card>
        <CardHeader title="ทะเบียนประวัติที่จัดทำในระบบ" subtitle="คลิกแถวเพื่อเปิดและดำเนินการ" aside={role === "cand" ? <MockTag tip="ต้นแบบยังไม่มีการเข้าสู่ระบบ บทบาทนี้จึงเห็นทะเบียนของทุกคน ในระบบจริงเจ้าของประวัติเห็นเฉพาะของตนเอง">เห็นทุกทะเบียน (จำลอง)</MockTag> : null} />
        {rows.length ? (
          <div className="border-line overflow-x-auto rounded-control border">
            <table className="w-full min-w-[760px] text-[13px]">
              <thead className="bg-surface-muted text-muted text-left text-xs">
                <tr>
                  <th className="px-3 py-2 font-semibold">เจ้าของประวัติ</th>
                  <th className="px-3 py-2 font-semibold">งานที่รออยู่</th>
                  <th className="px-3 py-2 font-semibold">รอใคร</th>
                  <th className="px-3 py-2 font-semibold">ข้อมูล 9 รายการ</th>
                  <th className="px-3 py-2 font-semibold">เริ่มเมื่อ</th>
                  <th className="w-8 px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {rows.map((r) => (
                  <tr key={r.person.id} className="row-link group">
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-2.5">
                        <Avatar name={r.person.name} src={r.person.avatarUrl} className="size-9 text-[13px]" />
                        <Link href={`/records/${r.person.id}`} className="row-target text-primary font-semibold">
                          {r.person.name}
                        </Link>
                      </span>
                    </td>
                    <td className="max-w-[360px] px-3 py-2.5">{r.taskTitle ?? "ทะเบียนประวัติสมบูรณ์ ตรวจสอบได้ด้วย QR Code"}</td>
                    <td className="px-3 py-2.5">{r.done && !r.profileStep ? <Pill tone="ok">เสร็จแล้ว</Pill> : <Pill tone={r.mine ? "warn" : "neutral"}>{r.mine ? "รอคุณ" : r.laneName}</Pill>}</td>
                    <td className="px-3 py-2.5 tabular-nums">{r.person.personalDone} / 9</td>
                    <td className="px-3 py-2.5 tabular-nums">{thDate(r.startedAt)}</td>
                    <td className="px-3 py-2.5">
                      <ChevronRight className="text-faint group-hover:text-primary size-4 transition-[color,translate] group-hover:translate-x-0.5" aria-hidden />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted text-[13.5px]">ยังไม่มีทะเบียนประวัติที่จัดทำในระบบ ทะเบียนจะเริ่มเมื่อมีการสั่งบรรจุจากงานสรรหา การสอบแข่งขัน การคัดเลือกพิเศษ หรือการรับโอน</p>
        )}
      </Card>
    </>
  )
}
