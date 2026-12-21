import type { PersonDto, RoleKey } from "@mofhr/contracts"
import type { LucideIcon } from "lucide-react"
import Link from "next/link"
import { type NavGroup, type NavLeaf, navFor, pagesIn } from "@/features/shell/nav-items"
import { cn } from "@/shared/lib/cn"
import { LinkPending } from "@/shared/ui/link-pending"

/*
 * The hub at the top of ทะเบียนประวัติ, after the lead's reference of 22 Dec 2026 (a Pinterest board of glass
 * infographics; its middle picture: a ringed glass platform of "underlying data", a cloud above it, glass bubbles with
 * icons floating around). Here the platform is the registry with its count of people, the cloud is the menu's module,
 * and each bubble is a page of that module the role may open, read from the menu itself so the two always agree.
 * Below 1024px the bubbles become a grid of plain links.
 */

interface Bubble {
  href: string
  label: string
  hint: string
  icon: LucideIcon
}

/**
 * The pages of the module "ข้อมูลบุคลากร" for a role, one bubble each: a system with a third level is one bubble that
 * opens the system's own page; a third level with no page of its own (จัดการข้อมูลบุคลากร) gives its pages.
 */
function bubblesFor(role: RoleKey): { module: NavGroup | null; bubbles: Bubble[] } {
  const g = navFor(role).find((e): e is NavGroup => e.kind === "group" && e.id === "people") ?? null
  if (!g) return { module: null, bubbles: [] }
  const out: Bubble[] = []
  const add = (l: NavLeaf) => {
    if (l.page !== "people") out.push({ href: l.href, label: l.label, hint: l.hint, icon: l.icon })
  }
  for (const c of g.children) {
    if (c.kind === "leaf") add(c)
    else if (c.kind === "branch") {
      if (c.base) out.push({ href: c.base, label: c.label, hint: c.hint, icon: c.icon })
      else pagesIn(c).forEach(add)
    }
  }
  return { module: g, bubbles: out }
}

// Bubbles orbit the platform on an ellipse drawn in perspective; those at the front are drawn larger, as in the
// reference. Places on the ellipse are picked so that no two bubbles (with their labels) touch: over the back, then
// the two sides at the front, then low at the front beside the platform; the top centre is the module's own.
const HEIGHT = 440
const CY = 232
const RX = 41 // % of the width
const RY = 128 // px
const SLOTS = [205, 335, 150, 30, 245, 295, 118, 62]
/** The places of n bubbles, clockwise from the front left, so the menu's order runs round the orbit. */
function orbit(n: number): { x: number; y: number; front: boolean }[] {
  const angles = n <= SLOTS.length ? SLOTS.slice(0, n) : Array.from({ length: n }, (_, i) => 140 + (i * 260) / (n - 1))
  return angles
    .sort((a, b) => ((a - 140 + 360) % 360) - ((b - 140 + 360) % 360))
    .map((deg) => (deg * Math.PI) / 180)
    .map((a) => ({ x: 50 + RX * Math.cos(a), y: CY + RY * Math.sin(a), front: Math.sin(a) > 0.05 }))
}

function BubbleLink({ b, front }: { b: Bubble; front: boolean }) {
  const Icon = b.icon
  return (
    <Link href={b.href} data-tip={b.hint} className="group/b relative flex w-[132px] flex-col items-center gap-1.5 rounded-card p-1 text-center">
      <span
        className={cn(
          "glass-strong border-glass-edge text-primary grid place-items-center rounded-full border shadow-[0_10px_24px_-10px_color-mix(in_srgb,var(--blue-600)_55%,transparent),inset_0_2px_6px_color-mix(in_srgb,var(--white)_90%,transparent)] transition duration-200 group-hover/b:-translate-y-1 group-hover/b:shadow-[0_16px_30px_-10px_color-mix(in_srgb,var(--blue-600)_65%,transparent)]",
          front ? "size-[60px]" : "size-[50px]",
        )}
      >
        <span className="grid size-[70%] place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--white)_0%,var(--blue-50)_60%,var(--lavender-100)_100%)]">
          <Icon aria-hidden className={front ? "size-5" : "size-[18px]"} />
        </span>
      </span>
      <span className="text-ink-2 group-hover/b:text-primary text-[13px] leading-snug font-semibold">{b.label}</span>
      <LinkPending />
    </Link>
  )
}

export function PeopleHub({ people, role }: { people: PersonDto[]; role: RoleKey }) {
  const { module, bubbles } = bubblesFor(role)
  if (!module) return null
  const serving = people.filter((p) => p.status !== "ออกจากราชการ")
  const facts = [
    { label: "ข้อมูลส่วนบุคคลครบ 9 รายการ", value: serving.filter((p) => p.personalDone === 9).length },
    { label: "กำลังจัดทำทะเบียนประวัติ", value: serving.filter((p) => p.recordStep).length },
    { label: "ทดลองปฏิบัติหน้าที่ราชการ", value: serving.filter((p) => p.status === "ทดลองปฏิบัติหน้าที่ราชการ").length },
  ]
  const ModuleIcon = module.icon

  return (
    <section aria-label={`${module.label}: หน้าในเมนูนี้`} className="border-line rounded-hero shadow-soft relative isolate overflow-hidden border bg-[radial-gradient(ellipse_at_50%_62%,var(--blue-50)_0%,var(--surface)_72%)]">
      {/* ── wide: the platform with the bubbles around it ── */}
      <div className="relative hidden lg:block" style={{ height: HEIGHT }}>
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 1000 ${HEIGHT}`} preserveAspectRatio="none">
          <ellipse cx={500} cy={CY} rx={RX * 10 + 40} ry={RY + 34} fill="none" className="stroke-(--lavender-200)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <ellipse cx={500} cy={CY} rx={RX * 10} ry={RY} fill="none" className="stroke-(--lavender-100)" strokeWidth={26} vectorEffect="non-scaling-stroke" />
          <ellipse cx={500} cy={CY} rx={RX * 10} ry={RY} fill="none" className="stroke-(--lavender-300)" strokeWidth={1} opacity={0.7} vectorEffect="non-scaling-stroke" />
          <ellipse cx={500} cy={CY} rx={RX * 10 - 120} ry={RY - 44} fill="none" className="stroke-(--lavender-200)" strokeWidth={1} strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* the module, floating above the registry, with the data dropping into it */}
        <span aria-hidden className="border-accent/50 absolute left-1/2 top-[132px] h-[78px] -translate-x-1/2 border-l-2 border-dashed" />
        <div className="text-primary-fg absolute top-[24px] left-1/2 grid size-[118px] -translate-x-1/2 place-items-center rounded-full bg-[radial-gradient(circle_at_34%_24%,var(--blue-100)_0%,var(--blue-500)_32%,var(--navy-700)_72%,var(--navy-900)_100%)] text-center shadow-[0_22px_44px_-16px_color-mix(in_srgb,var(--blue-600)_75%,transparent),inset_0_-12px_24px_color-mix(in_srgb,var(--navy-900)_55%,transparent),inset_0_6px_16px_color-mix(in_srgb,var(--white)_35%,transparent)]">
          <span aria-hidden className="absolute top-[6%] left-1/2 h-[28%] w-[56%] -translate-x-1/2 rounded-[50%] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--white)_26%,transparent)_0%,transparent_100%)] blur-[2px]" />
          <span className="relative flex flex-col items-center gap-1">
            <ModuleIcon aria-hidden className="size-6" />
            <span className="text-[13px] leading-tight font-bold">{module.label}</span>
          </span>
        </div>

        {/* the registry: a ringed glass platform with the count on its face */}
        <div className="absolute left-1/2 -translate-x-1/2" style={{ top: CY - 30 }}>
          <div className="relative h-[150px] w-[400px]">
            <span aria-hidden className="orb top-[70px] left-[40px] h-[70px] w-[320px] bg-[color-mix(in_srgb,var(--blue-500)_30%,transparent)]" />
            {/* the platform's side, then its rim, its blue ring and its face */}
            <span aria-hidden className="absolute top-[22px] left-[20px] h-[118px] w-[360px] rounded-[50%] bg-[linear-gradient(180deg,var(--blue-100)_0%,var(--blue-500)_55%,var(--navy-700)_100%)] opacity-90" />
            <span aria-hidden className="absolute top-[8px] left-[20px] h-[118px] w-[360px] rounded-[50%] border border-(--glass-edge) bg-[linear-gradient(180deg,var(--white)_0%,var(--lavender-100)_100%)] shadow-[inset_0_-6px_16px_color-mix(in_srgb,var(--blue-500)_35%,transparent)]" />
            <span aria-hidden className="absolute top-[22px] left-[58px] h-[90px] w-[284px] rounded-[50%] border-[7px] border-(--blue-500) shadow-[0_0_18px_color-mix(in_srgb,var(--blue-500)_55%,transparent)]" />
            <div className="bg-surface absolute top-[32px] left-[76px] flex h-[70px] w-[248px] flex-col items-center justify-center rounded-[50%] text-center shadow-[inset_0_2px_8px_color-mix(in_srgb,var(--navy-900)_12%,transparent)]">
              <span className="text-primary text-[13px] leading-tight font-bold">ฐานข้อมูลทะเบียนประวัติ</span>
              <span className="text-ink text-lg leading-tight font-bold tabular-nums">
                {serving.length.toLocaleString("th-TH")} <span className="text-muted text-xs font-semibold">คน</span>
              </span>
            </div>
          </div>
        </div>

        {orbit(bubbles.length).map((p, i) => {
          const b = bubbles[i]!
          return (
            <div key={b.href} className={cn("absolute -translate-x-1/2 -translate-y-[30px]", p.front ? "z-20" : "z-10")} style={{ left: `${p.x}%`, top: p.y }}>
              <BubbleLink b={b} front={p.front} />
            </div>
          )
        })}

        <dl className="absolute top-5 left-6 flex flex-col gap-1">
          {facts.map((f) => (
            <div key={f.label} className="flex items-baseline gap-2 text-[13px]">
              <dt className="text-muted">{f.label}</dt>
              <dd className="text-ink order-first w-9 text-right font-semibold tabular-nums">{f.value.toLocaleString("th-TH")}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* ── narrow: the registry's count, then the pages as a grid ── */}
      <div className="flex flex-col gap-4 p-4 sm:p-5 lg:hidden">
        <div className="flex items-center gap-4">
          <div className="text-primary-fg relative grid size-[84px] shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_34%_24%,var(--blue-100)_0%,var(--blue-500)_32%,var(--navy-700)_72%,var(--navy-900)_100%)] shadow-[0_16px_32px_-14px_color-mix(in_srgb,var(--blue-600)_75%,transparent),inset_0_-10px_18px_color-mix(in_srgb,var(--navy-900)_55%,transparent)]">
            <ModuleIcon aria-hidden className="size-7" />
          </div>
          <div className="min-w-0">
            <p className="text-primary text-[13px] font-bold">ฐานข้อมูลทะเบียนประวัติ</p>
            <p className="text-ink text-2xl leading-tight font-bold tabular-nums">
              {serving.length.toLocaleString("th-TH")} <span className="text-muted text-sm font-semibold">คน</span>
            </p>
            <p className="text-muted text-xs">
              {facts
                .filter((f) => f.value)
                .map((f) => `${f.label} ${f.value.toLocaleString("th-TH")}`)
                .join(" · ")}
            </p>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {bubbles.map((b) => {
            const Icon = b.icon
            return (
              <li key={b.href}>
                <Link href={b.href} className="bg-surface border-line hover:border-accent relative flex h-full items-center gap-2.5 overflow-hidden rounded-card border p-2.5 transition-colors">
                  <span className="text-primary grid size-9 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--white)_0%,var(--blue-50)_55%,var(--lavender-200)_100%)] shadow-[0_6px_14px_-8px_color-mix(in_srgb,var(--blue-600)_60%,transparent)]">
                    <Icon aria-hidden className="size-4" />
                  </span>
                  <span className="text-ink-2 text-[13px] leading-snug font-semibold">{b.label}</span>
                  <LinkPending />
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
