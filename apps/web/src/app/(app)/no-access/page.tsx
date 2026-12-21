import { ROLES } from "@mofhr/contracts"
import { House, Lock } from "lucide-react"
import { PAGE_NAMES, type PageKey, ROLE_VIEWS } from "@/features/shell/role-views"
import { currentRole } from "@/shared/lib/api"
import { LinkButton } from "@/shared/ui/button"
import { MockTag } from "@/shared/ui/pill"

/** Shown, at the address asked for, when the current role may not see that page (see proxy.ts). */
export default async function NoAccessPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const [{ page }, role] = await Promise.all([searchParams, currentRole()])
  const info = ROLES.find((r) => r.key === role)!
  const name = page && page in PAGE_NAMES ? PAGE_NAMES[page as PageKey] : "หน้านี้"
  return (
    <section className="bg-surface border-line shadow-soft mx-auto mt-6 flex w-full max-w-lg flex-col items-center gap-3 rounded-card border px-6 py-10 text-center">
      <span className="bg-info-bg text-primary grid size-14 place-items-center rounded-full">
        <Lock className="size-7" aria-hidden />
      </span>
      <h1 className="text-xl font-bold">{info.name} ไม่มีสิทธิ์เปิด{name === "หน้านี้" ? "หน้านี้" : `หน้า “${name}”`}</h1>
      <p className="text-muted text-[13px]">{ROLE_VIEWS[role].scope}</p>
      {/* [mock] the role is changed only in the profile menu at the top right; no page points to it (lead, 21 Dec 2026: "ห้ามมีสลับบทบาท ในหน้าจอการทำงานเด็ดขาด ยกเว้นมุมบนขวาที่เดิม") */}
      <MockTag>สาธิต</MockTag>
      <LinkButton href="/" variant="primary" className="mt-2">
        <House className="size-4" aria-hidden />
        กลับหน้าหลัก
      </LinkButton>
    </section>
  )
}
