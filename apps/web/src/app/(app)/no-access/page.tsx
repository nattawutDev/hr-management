import { ROLES } from "@mofhr/contracts"
import { House, Lock } from "lucide-react"
import { NAV, pagesIn } from "@/features/shell/nav-items"
import { PAGE_NAMES, type PageKey, can, mayOpen } from "@/features/shell/role-views"
import { currentRole } from "@/shared/lib/api"
import { LinkButton } from "@/shared/ui/button"
import { MockTag } from "@/shared/ui/pill"
import { AskedName } from "./asked-name"

/** Shown, at the address asked for, when the current role may not see that page (see proxy.ts). */
export default async function NoAccessPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const [{ page }, role] = await Promise.all([searchParams, currentRole()])
  const info = ROLES.find((r) => r.key === role)!
  const key = page && page in PAGE_NAMES ? (page as PageKey) : null
  // the pages of the system asked for; a role that has another part of it is offered the first of those
  const leaves = NAV.flatMap(pagesIn).filter((l) => l.page === key)
  const other = key && can(role, key) ? leaves.find((l) => mayOpen(role, l.href)) : undefined
  // a system the role does open is never said to be closed: only the part asked for is
  const fallback = !key || other ? "หน้านี้" : `หน้า “${PAGE_NAMES[key]}”`
  return (
    <section className="bg-surface border-line shadow-soft mx-auto mt-6 flex w-full max-w-lg flex-col items-center gap-3 rounded-card border px-6 py-10 text-center">
      <span className="bg-info-bg text-primary grid size-14 place-items-center rounded-full">
        <Lock className="size-7" aria-hidden />
      </span>
      <h1 className="text-xl font-bold text-balance">
        {info.name} ไม่มีสิทธิ์เปิด
        <AskedName parts={leaves.filter((l) => l.menu.includes("/")).map((l) => ({ href: l.href, label: l.label }))} fallback={fallback} />
      </h1>
      {/* [mock] the role is changed only in the profile menu at the top right; no page points to it (lead, 21 Dec 2026: "ห้ามมีสลับบทบาท ในหน้าจอการทำงานเด็ดขาด ยกเว้นมุมบนขวาที่เดิม") */}
      <MockTag>สาธิต</MockTag>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        {other ? (
          <LinkButton href={other.href} variant="primary">
            <other.icon className="size-4" aria-hidden />
            เปิด “{other.label}”
          </LinkButton>
        ) : null}
        <LinkButton href="/" variant={other ? "outline" : "primary"}>
          <House className="size-4" aria-hidden />
          กลับหน้าหลัก
        </LinkButton>
      </div>
    </section>
  )
}
