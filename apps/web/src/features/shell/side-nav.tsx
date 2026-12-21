"use client"

import type { RoleKey } from "@mofhr/contracts"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { NAV_COOKIE, type NavGroup, type NavLeaf, entryActive, leafActive, sideFor } from "./nav-items"

type Badges = Record<string, number>

/**
 * The side menu, laid out after the team's Figma "Direction · Side Menu B" (page 00, 17 Dec 2569; applied 21 Dec
 * 2026): a white column of 280px with the seal on top and the role's pages under "เมนูหลัก". Restyled the same day
 * at the lead's word ("side menu ยังไม่สวยมากพอ"): the page you are on is marked in navy on a lavender tint with a
 * bar at its left edge (the Figma's bright blue fought the navy brand), labels are medium weight and only the page
 * you are on is bold, and a menu's pages hang on a thin guide line under its icon. The Figma's card of the unit in
 * use at the foot was taken out (lead, 21 Dec 2026); the role is still named and changed in the profile menu.
 * The module menus work as an accordion: one open at a time.
 * It folds to a 76px rail of icons (the choice is kept in a cookie so the server draws it folded too); a folded menu
 * opens its pages beside it. Settings, help and sign-out of the Figma's "บัญชี" group are left out: the prototype has
 * none of those pages. Below 1280px the column gives way to the drawer of `MobileNav`.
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

  // An accordion (lead, 21 Dec 2026: "accordion menu ... จะได้ไม่รก"): one menu open at a time. The menu holding the
  // page you are on opens by itself when you arrive, closing any other; opening a menu by hand closes the one open.
  const groupHere = (p: string) => entries.find((e): e is NavGroup => e.kind === "group" && entryActive(e, p))?.id ?? null
  const [opened, setOpened] = useState<string | null>(() => groupHere(path))
  useEffect(() => {
    const here = entries.find((e): e is NavGroup => e.kind === "group" && entryActive(e, path))
    if (here) setOpened(here.id)
  }, [path, entries])
  const toggle = (id: string) => setOpened((o) => (o === id ? null : id))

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
          className="text-muted hover:bg-surface-muted hover:text-ink grid size-7 shrink-0 place-items-center rounded-full transition-colors"
        >
          {folded ? <ChevronRight className="size-4" aria-hidden /> : <ChevronLeft className="size-4" aria-hidden />}
        </button>
      </div>

      <nav aria-label="หน้าในระบบ" className={cn("flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto pb-4", folded ? "items-center gap-1 px-3 pt-4" : "gap-1 px-3")}>
        {folded ? null : <p className="text-faint px-3 pt-5 pb-2 text-xs leading-4 font-medium tracking-wide">เมนูหลัก</p>}
        {entries.map((e) =>
          e.kind === "leaf" ? (
            <LeafItem key={e.href} leaf={e} on={leafActive(e, path)} badge={badges[e.href] ?? 0} folded={folded} />
          ) : folded ? (
            <FoldedGroup key={e.id} group={e} on={entryActive(e, path)} path={path} badges={badges} />
          ) : (
            <GroupItem key={e.id} group={e} on={entryActive(e, path)} open={opened === e.id} onToggle={() => toggle(e.id)} path={path} badges={badges} />
          ),
        )}
      </nav>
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
        "relative flex shrink-0 items-center rounded-lg transition-colors",
        folded ? "size-11 justify-center" : "h-11 gap-3 px-3",
        on ? "bg-highlight-bg text-highlight" : "text-ink-2 hover:bg-surface-muted hover:text-ink",
      )}
    >
      {on && !folded ? <EdgeBar /> : null}
      <Icon className="size-5 shrink-0" strokeWidth={on ? 2 : 1.75} aria-hidden />
      {folded ? null : <span className={cn("min-w-0 flex-1 truncate text-sm leading-[22px]", on ? "font-semibold" : "font-medium")}>{leaf.label}</span>}
      <CountBadge n={badge} small={folded} />
    </Link>
  )
}

/** The mark of the page you are on: a short navy bar at the row's left edge. */
function EdgeBar() {
  return <span className="bg-highlight absolute inset-y-2.5 left-0 w-[3px] rounded-r-full" aria-hidden />
}

/** A menu of pages: a row that opens and closes the pages under it, which hang on a guide line under its icon. */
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
        className={cn(
          "relative flex h-11 items-center gap-3 rounded-lg px-3 text-left transition-colors",
          on ? "text-highlight" : "text-ink-2 hover:text-ink",
          on && !open ? "bg-highlight-bg" : "hover:bg-surface-muted",
        )}
      >
        {on && !open ? <EdgeBar /> : null}
        <Icon className="size-5 shrink-0" strokeWidth={on ? 2 : 1.75} aria-hidden />
        <span className={cn("min-w-0 flex-1 truncate text-sm leading-[22px]", on ? "font-semibold" : "font-medium")}>{group.label}</span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-200", on ? "text-highlight" : "text-faint", open && "rotate-180")} aria-hidden />
      </button>
      {/* Opens by its height, from nothing to what it holds. */}
      <div id={panel} className={cn("ease-fluid grid transition-[grid-template-rows] duration-[260ms]", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        {/* The guide line runs under the menu's icon (12px padding + half of a 20px icon). */}
        <ul className="ml-[22px] flex min-h-0 flex-col gap-0.5 overflow-hidden" inert={!open}>
          {group.children.map((c, i) => {
            const here = leafActive(c, path)
            return (
              <li key={c.href} className={cn("border-line relative border-l pl-3", i === 0 && "mt-0.5", i === group.children.length - 1 && "mb-1")}>
                {here ? <span className="bg-highlight absolute inset-y-1.5 -left-px w-0.5 rounded-full" aria-hidden /> : null}
                <Link
                  href={c.href}
                  aria-current={here ? "page" : undefined}
                  data-tip={c.hint}
                  className={cn("flex h-9 items-center gap-2 rounded-lg px-3 text-sm leading-[22px] transition-colors", here ? "bg-highlight-bg text-highlight font-semibold" : "text-muted hover:bg-surface-muted hover:text-ink")}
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
        className={cn("relative grid size-11 shrink-0 place-items-center rounded-lg transition-colors", on || open ? "bg-highlight-bg text-highlight" : "text-ink-2 hover:bg-surface-muted hover:text-ink")}
      >
        <Icon className="size-5" strokeWidth={on || open ? 2 : 1.75} aria-hidden />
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
