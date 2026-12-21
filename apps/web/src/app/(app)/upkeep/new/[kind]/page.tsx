import { type UpkeepFormDto, type UpkeepKind, UPKEEP_KINDS } from "@mofhr/contracts"
import { notFound } from "next/navigation"
import { UpkeepNewForm } from "@/features/profile/upkeep-new-form"
import { api } from "@/shared/lib/api"
import { Banner } from "@/shared/ui/banner"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"

const TITLE: Record<UpkeepKind, { title: string; lead: string; card: string }> = {
  movement: { title: "รับแจ้งคำสั่งหรือประกาศ", lead: "เมื่อผู้มีอำนาจลงนามคำสั่งหรือประกาศแล้ว บันทึกว่าได้รับแจ้ง แล้วจึงบันทึกความเคลื่อนไหวลงทะเบียนประวัติพร้อมแนบหลักฐาน ภายใน 5 วันทำการ", card: "คำสั่งหรือประกาศที่ได้รับ" },
  edit: { title: "ยื่นคำขอแก้ไขข้อมูลส่วนตัว", lead: "เจ้าของประวัติยื่นคำขอแก้ไขหรือเพิ่มเติมข้อมูลส่วนตัว พร้อมเอกสารหลักฐาน ผู้จัดทำทะเบียนประวัติตรวจและยืนยันภายใน 5 วันทำการ", card: "คำขอของคุณ" },
  retire: { title: "เริ่มรอบควบคุมเกษียณอายุ", lead: "รอบประจำปี: จัดทำบัญชีผู้มีสิทธิได้รับบำเหน็จบำนาญที่จะอายุครบ 60 ปีในปีงบประมาณถัดไป เสนอ อ.ก.พ. กรม แล้วส่งให้เจ้ากระทรวงและกระทรวงการคลังภายในเดือนกรกฎาคม", card: "ปีงบประมาณของบัญชี" },
}

/** Start work on a record that already exists: one address per kind of work (the SA's M1B boxes 01, 03 and 09). */
export default async function NewUpkeepPage({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<{ person?: string }> }) {
  const [{ kind }, { person }] = await Promise.all([params, searchParams])
  if (!UPKEEP_KINDS.some((k) => k.key === kind)) notFound()
  const k = kind as UpkeepKind
  const form = await api<UpkeepFormDto>(`/profile/upkeep/form/${k}${person ? `?person=${encodeURIComponent(person)}` : ""}`)
  const t = TITLE[k]
  return (
    <>
      <PageHeader crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "ปรับปรุงทะเบียนประวัติ", href: "/upkeep" }, { label: t.title }]} back={{ href: `/upkeep?kind=${k}`, label: "ปรับปรุงทะเบียนประวัติ" }} title={t.title} meta={<span>{t.lead}</span>} />
      {form.canCreate ? (
        <Card className="max-w-[860px]">
          <CardHeader title={t.card} />
          <UpkeepNewForm key={`${k}-${form.person?.id ?? ""}`} kind={k} form={form} />
        </Card>
      ) : (
        <Banner tone="warn">{form.blocked}</Banner>
      )}
    </>
  )
}
