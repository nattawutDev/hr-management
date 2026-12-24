import { type PersonDto, type PositionDto, inService } from "@mofhr/contracts"
import { UserPlus } from "lucide-react"
import Link from "next/link"
import { PeopleTable } from "@/features/profile/people-table"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { buttonClass } from "@/shared/ui/button"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

export default async function PeoplePage() {
  const [people, positions, role] = await Promise.all([api<PersonDto[]>("/profile/people"), api<PositionDto[]>("/org/positions"), currentRole()])
  const serving = people.filter((p) => inService(p.status))
  const facts = [
    { label: "ข้อมูลส่วนบุคคลครบ 9 รายการ", value: serving.filter((p) => p.personalDone === 9).length },
    { label: "กำลังจัดทำทะเบียนประวัติ", value: serving.filter((p) => p.recordStep).length },
    { label: "ทดลองปฏิบัติหน้าที่ราชการ", value: serving.filter((p) => p.status === "ทดลองปฏิบัติหน้าที่ราชการ").length },
  ]
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "ทะเบียนประวัติ" }]}
        title="ทะเบียนประวัติ"
        meta={
          <>
            <span>{serving.length} คน</span>
            {facts.map((f) => (
              <span key={f.label}>
                {f.label} <span className="font-semibold tabular-nums">{f.value}</span> คน
              </span>
            ))}
            <MockTag>รายชื่อสมมติ</MockTag>
          </>
        }
        actions={
          // a new member of staff begins here too: their user account, then their e-record
          can(role, "users") ? (
            <Link href="/users/new" className={buttonClass("primary")} data-tip="สร้างผู้ใช้งานให้ผู้ที่บรรจุ บรรจุกลับ หรือรับโอน เพื่อเริ่มจัดทำทะเบียนประวัติ">
              <UserPlus className="size-4" aria-hidden />
              สร้างผู้ใช้งานให้เจ้าของประวัติ
            </Link>
          ) : null
        }
      />
      <PeopleTable people={people} positions={positions} />
    </>
  )
}
