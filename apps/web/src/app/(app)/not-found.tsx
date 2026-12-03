import { House, SearchX } from "lucide-react"
import { LinkButton } from "@/shared/ui/button"

/** A case or a person that does not exist (often: the demo data was started over). */
export default function NotFound() {
  return (
    <section className="bg-surface border-line shadow-soft mx-auto mt-6 flex w-full max-w-lg flex-col items-center gap-3 rounded-card border px-6 py-10 text-center">
      <span className="bg-info-bg text-primary grid size-14 place-items-center rounded-full">
        <SearchX className="size-7" aria-hidden />
      </span>
      <h1 className="text-xl font-bold">ไม่พบข้อมูลที่ต้องการ</h1>
      <p className="text-muted text-[13px]">รายการนี้อาจถูกล้างไปเมื่อเริ่มข้อมูลสาธิตใหม่ หรือลิงก์ไม่ถูกต้อง</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <LinkButton href="/" variant="primary">
          <House className="size-4" aria-hidden />
          กลับหน้าหลัก
        </LinkButton>
        <LinkButton href="/recruitment">งานสรรหา</LinkButton>
        <LinkButton href="/people">ทะเบียนประวัติ</LinkButton>
      </div>
    </section>
  )
}
