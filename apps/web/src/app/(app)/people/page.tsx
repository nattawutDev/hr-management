import type { PersonDto, PositionDto } from "@mofhr/contracts"
import { UserPlus } from "lucide-react"
import Link from "next/link"
import { PeopleHub } from "@/features/profile/hub-module"
import { PeopleTable } from "@/features/profile/people-table"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { buttonClass } from "@/shared/ui/button"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

export default async function PeoplePage() {
  const [people, positions, role] = await Promise.all([api<PersonDto[]>("/profile/people"), api<PositionDto[]>("/org/positions"), currentRole()])
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "ทะเบียนประวัติ" }]}
        title="ทะเบียนประวัติ"
        meta={
          <>
            <span>{people.filter((p) => p.status !== "ออกจากราชการ").length} คน</span>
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
      <PeopleHub people={people} role={role} />
      <PeopleTable people={people} positions={positions} />
    </>
  )
}
