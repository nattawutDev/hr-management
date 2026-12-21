"use client"

import { ROLES, type RoleKey } from "@mofhr/contracts"
import { Building2, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { NAV_COOKIE, type NavGroup, type NavLeaf, entryActive, leafActive, sideFor } from "./nav-items"
import { ROLE_VIEWS } from "./role-views"
import { ACCOUNT_EVENT } from "./user-menu"

type Badges = Record<string, number>

/**
 * The side menu of the team's Figma, "Direction · Side Menu B" (page 00, 17 Dec 2569; applied 21 Dec 2026):
 * a white column of 280px with the seal on top, the role's pages in bold under "เมนู", the page you are on in the
 * highlight blue, and a card at the foot that names the unit and role in use. It folds to a 76px rail of icons
 * (the choice is kept in a cookie so the server draws it folded too); a folded menu opens its pages beside it.
 * Settings, help and sign-out of the Figma's "บัญชี" group are left out: the prototype has none of those pages.
 * Below 1280px the column gives way to the drawer of `MobileNav`.
 */
export function SideNav({ role, badges, folded: foldedAtFirst }: { role: RoleKey; badges: Badges; folded: boolean }) {
  const path = usePathname()
  const entries = useMemo(() => sideFor(role), [role])
  const [folded, setFolded] = useState(foldedAtFirst)
  const fold = () => {
    const next = !folded
    setFolded(next)
    document.cookie = `${NAV_COOKIE}=${next ? "folded" : "open"}; path=/; max-age=31536000; samesite=lax`
  }

  // A menu holding the page you are on opens by itself; others open and close by hand and stay as left.
  const [opened, setOpened] = useState<Set<string>>(() => new Set(entries.filter((e) => e.kind === "group" && entryActive(e, path)).map((e) => (e as NavGroup).id)))
  useEffect(() => {
    const here = entries.find((e): e is NavGroup => e.kind === "group" && entryActive(e, path))
    if (here) setOpened((s) => (s.has(here.id) ? s : new Set(s).add(here.id)))
  }, [path, entries])
  const toggle = (id: string) =>
    setOpened((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <aside
      aria-label="เมนูหลัก"
      className={cn("bg-surface border-line ease-fluid sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r transition-[width] duration-[260ms] xl:flex print:hidden", folded ? "w-[76px]" : "w-[280px]")}
    >
      {/* The head is as tall as the top bar, so the two lines under them run on as one. */}
      <div className={cn("border-line flex h-16 shrink-0 items-center border-b", folded ? "justify-center" : "gap-2 pr-3 pl-4")}>
        {folded ? null : (
          <Link href="/" data-tip="หน้าหลัก" aria-label="MOF-HR หน้าหลัก" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-control">
            <Image src="/brand/mof-seal.png" alt="ตรากระทรวงการคลัง" width={32} height={32} priority />
            <span className="min-w-0">
              <span className="text-primary block text-base leading-6 font-semibold">MOF-HR</span>
              <span className="text-muted block truncate text-xs leading-4">สำนักงานปลัดกระทรวงการคลัง</span>
            </span>
          </Link>
        )}
        <button
          type="button"
          onClick={fold}
          aria-label={folded ? "ขยายเมนู" : "พับเมนู"}
          aria-expanded={!folded}
          data-tip={folded ? "ขยายเมนู" : "พับเมนูให้เหลือแต่ไอคอน"}
          className="bg-surface-muted text-ink hover:bg-line grid size-7 shrink-0 place-items-center rounded-full transition-colors"
        >
          {folded ? <ChevronRight className="size-4" aria-hidden /> : <ChevronLeft className="size-4" aria-hidden />}
        </button>
      </div>

      <nav aria-label="หน้าในระบบ" className={cn("flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto", folded ? "items-center gap-1 px-3 pt-3" : "gap-0.5 px-4")}>
        {folded ? null : <p className="text-muted px-3 pt-3.5 pb-1.5 text-xs">เมนู</p>}
        {entries.map((e) =>
          e.kind === "leaf" ? (
            <LeafItem key={e.href} leaf={e} on={leafActive(e, path)} badge={badges[e.href] ?? 0} folded={folded} />
          ) : folded ? (
            <FoldedGroup key={e.id} group={e} on={entryActive(e, path)} path={path} badges={badges} />
          ) : (
            <GroupItem key={e.id} group={e} on={entryActive(e, path)} open={opened.has(e.id)} onToggle={() => toggle(e.id)} path={path} badges={badges} />
          ),
        )}
      </nav>

      <div className={cn("shrink-0", folded ? "flex justify-center px-3 pt-2 pb-3" : "px-4 pt-2 pb-4")}>
        <UnitCard role={role} folded={folded} />
      </div>
    </aside>
  )
}

function CountBadge({ n, small }: { n: number; small?: boolean }) {
  if (!n) return null
  return (
    <span className={cn("bg-warn-bg text-warn flex shrink-0 items-center gap-1 rounded-full font-semibold tabular-nums", small ? "absolute -top-1 -right-1 px-1.5 text-[10px] leading-4" : "px-2 py-0.5 text-xs leading-[18px]")}>
      {small ? null : <span className="bg-warn-dot size-1.5 rounded-full" aria-hidden />}
      {n}
      <span className="sr-only"> งานรออยู่</span>
    </span>
  )
}

/** A page of its own on the menu: icon, bold label, a count of waiting work if any. */
function LeafItem({ leaf, on, badge, folded }: { leaf: NavLeaf; on: boolean; badge: number; folded: boolean }) {
  const Icon = leaf.icon
  return (
    <Link
      href={leaf.href}
      aria-current={on ? "page" : undefined}
      aria-label={folded ? leaf.label : undefined}
      data-tip={folded ? `${leaf.label}\n${leaf.hint}` : leaf.hint}
      className={cn(
        "relative flex shrink-0 items-center rounded-control transition-colors",
        folded ? "size-11 justify-center" : "h-[46px] gap-3.5 px-3",
        on ? "bg-highlight-bg text-highlight" : "text-ink hover:bg-surface-muted",
      )}
    >
      <Icon className="size-[22px] shrink-0" strokeWidth={1.6} aria-hidden />
      {folded ? null : <span className="min-w-0 flex-1 truncate text-sm leading-[22px] font-semibold">{leaf.label}</span>}
      <CountBadge n={badge} small={folded} />
    </Link>
  )
}

/** A menu of pages: a bold row that opens and closes the pages under it. */
function GroupItem({ group, on, open, onToggle, path, badges }: { group: NavGroup; on: boolean; open: boolean; onToggle: () => void; path: string; badges: Badges }) {
  const Icon = group.icon
  const panel = useId()
  return (
    <div className="flex shrink-0 flex-col">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panel}
        data-tip={group.hint}
        className={cn("flex h-[46px] items-center gap-3.5 rounded-control px-3 text-left transition-colors", on ? "text-highlight" : "text-ink", on && !open ? "bg-highlight-bg" : "hover:bg-surface-muted")}
      >
        <Icon className="size-[22px] shrink-0" strokeWidth={1.6} aria-hidden />
        <span className="min-w-0 flex-1 truncate text-sm leading-[22px] font-semibold">{group.label}</span>
        <ChevronDown className={cn("-ml-1.5 size-4 shrink-0 transition-transform duration-200", on ? "text-highlight" : "text-muted", open && "rotate-180")} aria-hidden />
      </button>
      {/* Opens by its height, from nothing to what it holds. */}
      <div id={panel} className={cn("ease-fluid grid transition-[grid-template-rows] duration-[260ms]", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <ul className="flex min-h-0 flex-col gap-0.5 overflow-hidden" inert={!open}>
          {group.children.map((c, i) => {
            const here = leafActive(c, path)
            return (
              <li key={c.href} className={i === 0 ? "pt-0.5" : undefined}>
                <Link
                  href={c.href}
                  aria-current={here ? "page" : undefined}
                  data-tip={c.hint}
                  className={cn("flex h-[38px] items-center gap-2 rounded-lg pr-3 pl-12 text-sm leading-[22px] transition-colors", here ? "bg-highlight-bg text-highlight font-semibold" : "text-muted hover:bg-surface-muted hover:text-ink")}
                >
                  <span className="min-w-0 flex-1 truncate">{c.label}</span>
                  <CountBadge n={badges[c.href] ?? 0} />
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/** A native popover hung beside the menu, its top or its foot level with its button's. */
function useSidePopover(edge: "top" | "bottom") {
  const id = useId()
  const anchor = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const el = pop.current
    if (!el) return
    const place = () => {
      const r = anchor.current?.getBoundingClientRect()
      if (!r) return
      // beside the menu's column, not over its edge
      const edgeX = anchor.current?.closest("aside")?.getBoundingClientRect().right ?? r.right
      el.style.position = "fixed"
      el.style.left = `${Math.round(edgeX + 8)}px`
      el.style.right = "auto"
      el.style.transformOrigin = edge === "top" ? "top left" : "bottom left"
      if (edge === "top") {
        el.style.top = `${Math.max(12, Math.round(r.top))}px`
        el.style.bottom = "auto"
      } else {
        el.style.bottom = `${Math.max(12, Math.round(window.innerHeight - r.bottom))}px`
        el.style.top = "auto"
      }
    }
    const onBefore = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") place()
    }
    const onToggle = (e: Event) => setOpen((e as ToggleEvent).newState === "open")
    el.addEventListener("beforetoggle", onBefore)
    el.addEventListener("toggle", onToggle)
    window.addEventListener("resize", place)
    return () => {
      el.removeEventListener("beforetoggle", onBefore)
      el.removeEventListener("toggle", onToggle)
      window.removeEventListener("resize", place)
    }
  }, [edge])
  const close = useCallback(() => {
    if (pop.current?.matches(":popover-open")) pop.current.hidePopover()
  }, [])
  return { id, anchor, pop, open, close }
}

/** A menu on the folded rail: its icon opens its pages beside the rail, on a click or from the keyboard. */
function FoldedGroup({ group, on, path, badges }: { group: NavGroup; on: boolean; path: string; badges: Badges }) {
  const Icon = group.icon
  const { id, anchor, pop, open, close } = useSidePopover("top")
  const count = group.children.reduce((s, c) => s + (badges[c.href] ?? 0), 0)
  useEffect(close, [path, close])
  return (
    <>
      <button
        ref={anchor}
        type="button"
        popoverTarget={id}
        aria-expanded={open}
        aria-label={group.label}
        data-tip={group.label}
        className={cn("relative grid size-11 shrink-0 place-items-center rounded-control transition-colors", on || open ? "bg-highlight-bg text-highlight" : "text-ink hover:bg-surface-muted")}
      >
        <Icon className="size-[22px]" strokeWidth={1.6} aria-hidden />
        <CountBadge n={count} small />
      </button>
      <div ref={pop} id={id} popover="auto" className="pop">
        <div className="bg-surface border-line shadow-float flex w-[240px] flex-col gap-0.5 rounded-card border p-1.5">
          <p className="text-ink px-3 pt-1.5 pb-1 text-sm font-semibold">{group.label}</p>
          {group.children.map((c) => {
            const here = leafActive(c, path)
            return (
              <Link
                key={c.href}
                href={c.href}
                onClick={close}
                aria-current={here ? "page" : undefined}
                className={cn("flex h-[38px] items-center gap-2 rounded-lg px-3 text-sm transition-colors", here ? "bg-highlight-bg text-highlight font-semibold" : "text-muted hover:bg-surface-muted hover:text-ink")}
              >
                <span className="min-w-0 flex-1 truncate">{c.label}</span>
                <CountBadge n={badges[c.href] ?? 0} />
              </Link>
            )
          })}
        </div>
      </div>
    </>
  )
}

/**
 * The unit and role in use, at the foot of the menu, with a button to change them. [mock] The prototype has no
 * sign-in: the button opens the profile menu at the top right, whose list of roles stays the one place to change
 * role (the lead, 8 Dec 2026).
 */
function UnitCard({ role, folded }: { role: RoleKey; folded: boolean }) {
  const desk = ROLE_VIEWS[role].desk
  const name = ROLES.find((r) => r.key === role)?.name ?? ""
  const openAccount = () => window.dispatchEvent(new Event(ACCOUNT_EVENT))

  if (folded)
    return (
      <button
        type="button"
        onClick={openAccount}
        aria-label={`หน่วยงานที่ใช้งานอยู่ ${desk.unit} · สลับหน่วยงาน / บทบาท`}
        data-tip={`${desk.unit}\n${name}\nคลิกเพื่อสลับบทบาท (สาธิต)`}
        className="bg-unit-card grid size-[52px] place-items-center rounded-[14px] transition-opacity hover:opacity-90"
      >
        <span className="bg-surface/35 border-surface grid size-9 place-items-center rounded-full border">
          <Building2 className="text-highlight size-[18px]" aria-hidden />
        </span>
      </button>
    )

  return (
    <section aria-label="หน่วยงานที่ใช้งานอยู่" className="bg-unit-card flex flex-col gap-3 rounded-2xl p-4">
      <div className="flex items-center gap-3">
        <span className="bg-surface/35 border-surface grid size-10 shrink-0 place-items-center rounded-full border">
          <Building2 className="text-highlight size-5" aria-hidden />
        </span>
        <span className="text-ink min-w-0 flex-1">
          <span className="block text-xs leading-4">หน่วยงานที่ใช้งานอยู่ :</span>
          <span className="block truncate text-base leading-6 font-semibold">{desk.unit}</span>
        </span>
      </div>
      <p className="text-primary-fg text-xs leading-[18px]">{desk.line}</p>
      <button type="button" onClick={openAccount} data-tip="เปิดเมนูโปรไฟล์มุมขวาบน เพื่อสลับบทบาท (สาธิต)" className="bg-surface text-ink hover:bg-surface-muted h-11 rounded-full text-sm font-semibold transition-colors">
        สลับหน่วยงาน / บทบาท
      </button>
    </section>
  )
}
