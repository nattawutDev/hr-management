import type { PersonDto, PositionDto } from "@mofhr/contracts"
import { PeopleTable } from "@/features/profile/people-table"
import { api } from "@/shared/lib/api"
import { Card } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

export default async function PeoplePage() {
  const [people, positions] = await Promise.all([api<PersonDto[]>("/profile/people"), api<PositionDto[]>("/org/positions")])
  return (
    <>
      <PageHeader crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "ทะเบียนประวัติ" }]} title="ทะเบียนประวัติ" meta={<><span>{people.filter((p) => p.status !== "ออกจากราชการ").length} คน</span><MockTag>รายชื่อสมมติ</MockTag></>} />
      <Card>
        <PeopleTable people={people} positions={positions} />
      </Card>
    </>
  )
}
