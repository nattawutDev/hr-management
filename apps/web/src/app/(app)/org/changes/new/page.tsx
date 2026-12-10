import type { OrgChangeFormDto } from "@mofhr/contracts"
import { ChangeForm } from "@/features/org/change-form"
import { api } from "@/shared/lib/api"
import { Card } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"

/** The unit's request to change a post: boxes 01–02 of the SA's M2B. `?position=` chooses the post beforehand. */
export default async function NewChangePage({ searchParams }: { searchParams: Promise<{ position?: string }> }) {
  const { position } = await searchParams
  const form = await api<OrgChangeFormDto>("/org/changes/form")
  return (
    <>
      <PageHeader
        crumbs={[{ label: "โครงสร้างและอัตรากำลัง", href: "/org" }, { label: "คำขอเปลี่ยนตำแหน่ง", href: "/org/changes" }, { label: "คำขอใหม่" }]}
        back={{ href: "/org/changes", label: "คำขอเปลี่ยนตำแหน่งทั้งหมด" }}
        title="ขอเปลี่ยนตำแหน่ง"
        meta={<span>ปรับปรุงการกำหนดตำแหน่ง เกลี่ยอัตรากำลัง หรือเปลี่ยนชื่อตำแหน่งในสายงาน ตามหลักเกณฑ์ ว 2/2558</span>}
      />
      <Card>
        <ChangeForm form={form} preset={position && /^\d{1,4}$/.test(position) ? position : null} />
      </Card>
    </>
  )
}
