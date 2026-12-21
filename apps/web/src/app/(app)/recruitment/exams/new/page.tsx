import type { ExamFormDto } from "@mofhr/contracts"
import { ExamForm } from "@/features/recruitment/exam-form"
import { api } from "@/shared/lib/api"
import { PageHeader } from "@/shared/ui/page-header"

/** Channel (ข), the SANHA guide's screen 02b: create an exam from a vacant post. `?position=` arrives from the hub. */
export default async function NewExamPage({ searchParams }: { searchParams: Promise<{ position?: string; draft?: string }> }) {
  const sp = await searchParams
  const draft = sp.draft && /^E\d{3}$/.test(sp.draft) ? sp.draft : null
  const form = await api<ExamFormDto>(`/recruitment/exams/form${draft ? `?draft=${draft}` : ""}`)
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: "/recruitment" }, { label: "สรรหา โดยสอบแข่งขัน", href: "/recruitment/exams" }, { label: "สร้างตำแหน่งสอบ" }]}
        back={{ href: "/recruitment/exams", label: "ตำแหน่งสอบทั้งหมด" }}
        title={form.draft ? `แก้ไขร่างตำแหน่งสอบ ${form.draft.no}` : "สร้างตำแหน่งสอบแข่งขัน"}
        meta={<span>เลือกตำแหน่งว่าง แล้วกำหนดรายละเอียดการสอบ ด้านขวาสรุปและตรวจความครบถ้วนให้ตามที่กรอก</span>}
      />
      <ExamForm form={form} preset={sp.position && /^[0-9A-Za-z-]{1,12}$/.test(sp.position) ? sp.position : null} />
    </>
  )
}
