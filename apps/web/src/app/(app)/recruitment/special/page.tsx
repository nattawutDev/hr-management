import type { SpecialDto } from "@mofhr/contracts"
import { Award, GraduationCap, type LucideIcon, Plus, Star } from "lucide-react"
import Link from "next/link"
import { OwnExpert } from "@/features/recruitment/own-application"
import { SpecialExpert } from "@/features/recruitment/special-expert"
import { SpecialScholars } from "@/features/recruitment/special-scholars"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { buttonClass } from "@/shared/ui/button"
import { LinkPending } from "@/shared/ui/link-pending"
import { PageHeader } from "@/shared/ui/page-header"

type Kind = "expert" | "scholar"

/**
 * Channel (ค), the SANHA guide's screens 03 and 03b behind one address: `?type=scholar` shows the scholars.
 * The third kind the guide lists (ผู้มีความสามารถพิเศษ) is not open there either.
 */
export default async function SpecialPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const [sp, d, role] = await Promise.all([searchParams, api<SpecialDto>("/recruitment/special"), currentRole()])
  const kind: Kind = sp.type === "scholar" && !d.own ? "scholar" : "expert"
  const tabs: { key: Kind | "talent"; title: string; sub: string; badge: string; icon: LucideIcon; href: string | null }[] = [
    { key: "expert", title: "ผู้เชี่ยวชาญเฉพาะทาง", sub: "ป.โท–เอก ประสบการณ์สูง เฉพาะด้าน", badge: `${d.expert ? 1 : 0} ตำแหน่ง`, icon: Award, href: "/recruitment/special" },
    { key: "scholar", title: "นักเรียนทุนรัฐบาล", sub: "ทุน ก.พ. / ทุนกระทรวงการคลัง ที่สำเร็จการศึกษา", badge: `${d.scholars.length} คน`, icon: GraduationCap, href: "/recruitment/special?type=scholar" },
    { key: "talent", title: "ผู้มีความสามารถพิเศษ", sub: "ผลงาน รางวัล หรือทักษะหายาก", badge: "ยังไม่เปิด", icon: Star, href: null },
  ]
  const add = kind === "expert" ? { label: "เปิดตำแหน่งคัดเลือกพิเศษ", why: "ฟอร์มเปิดตำแหน่งและตั้งเกณฑ์ยังไม่ได้ออกแบบ" } : { label: "นำเข้ารายชื่อนักเรียนทุน", why: "ยังไม่เปิดใช้ในต้นแบบ: ระบบจริงจะอัปโหลดไฟล์ตามแม่แบบ หรือดึงจากระบบของสำนักงาน ก.พ." }
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: "/recruitment" }, { label: "สรรหา โดยคัดเลือกพิเศษ" }]}
        back={{ href: "/recruitment", label: "ภาพรวมสรรหา" }}
        title="คัดเลือกพิเศษ"
        meta={
          <span>
            {kind === "expert"
              ? "สำหรับตำแหน่งที่ต้องการความรู้เฉพาะทาง คัดกรองด้วยเกณฑ์จำเป็นก่อน แล้วจึงให้คะแนนถ่วงน้ำหนักโดยคณะกรรมการ"
              : "นักเรียนทุนที่สำเร็จการศึกษาต้องบรรจุตามหน่วยงานที่กำหนดในสัญญาทุน ระบบจับคู่กับตำแหน่งว่างให้"}
          </span>
        }
        actions={
          d.canManage ? (
            <span data-tip={add.why} className="inline-flex cursor-not-allowed" tabIndex={0}>
              <button type="button" disabled className={buttonClass("primary")}>
                <Plus className="size-4" aria-hidden />
                {add.label}
              </button>
            </span>
          ) : null
        }
      />
      {d.own ? null : <nav aria-label="ประเภทการคัดเลือก" className="grid gap-3 md:grid-cols-3">
        {tabs.map((t) => {
          const on = t.key === kind
          const body = (
            <>
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-control", on ? "bg-glass-dark-hover" : "bg-info-bg text-primary")}>
                <t.icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{t.title}</span>
                <span className={cn("block truncate text-xs", on ? "opacity-85" : "text-muted")}>{t.sub}</span>
              </span>
              <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold", on ? "bg-glass-dark-hover" : "bg-surface-muted text-ink-2")}>{t.badge}</span>
            </>
          )
          const shell = "shadow-soft rounded-card relative flex items-center gap-3 border px-4 py-3.5"
          if (!t.href) return <span key={t.key} className={cn(shell, "bg-surface border-line cursor-not-allowed opacity-60")} data-tip="ยังไม่เปิดใช้ในต้นแบบนี้">{body}</span>
          return (
            <Link key={t.key} href={t.href} aria-current={on ? "page" : undefined} className={cn(shell, "transition-[background-color,border-color,box-shadow]", on ? "bg-primary border-primary text-primary-fg shadow-raised" : "bg-surface border-line hover:border-lavender-300 hover:shadow-raised")}>
              {body}
              <LinkPending />
            </Link>
          )
        })}
      </nav>}
      {kind === "scholar" ? (
        <SpecialScholars d={d} canProfile={can(role, "profile")} />
      ) : d.expert && d.own ? (
        <OwnExpert x={d.expert} />
      ) : d.expert ? (
        <SpecialExpert x={d.expert} canManage={d.canManage} role={role} />
      ) : (
        <p className="bg-surface border-line text-muted rounded-card border px-5 py-10 text-center text-[13px]">ยังไม่มีตำแหน่งที่เปิดคัดเลือกผู้เชี่ยวชาญเฉพาะทาง</p>
      )}
    </>
  )
}
