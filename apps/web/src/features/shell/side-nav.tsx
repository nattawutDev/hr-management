"use client"

import type { RoleKey } from "@mofhr/contracts"
import { ChevronDown, ChevronLeft, ChevronRight, Lock, type LucideIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { NAV_COOKIE, type NavEntry, type NavGroup, type NavLeaf, type NavSoon, entryActive, leafActive, sideFor } from "./nav-items"

type Badges = Record<string, number>

/**
 * The side menu, laid out after the team's Figma "Direction · Side Menu B" (page 00, 17 Dec 2569; applied 21 Dec
 * 2026): a white column of 280px with the seal on top and the role's pages under "เมนูหลัก" ("งานของฉัน" and System
 * sit in the top bar, as a named button and a gear). The Figma's card of the unit at the foot was taken out (lead,
 * 21 Dec 2026); the role is named and changed in the profile menu.
 *
 * Second restyle, 21 Dec 2026 (lead: "อยากได้ side menu สวยกว่านี้ ดู smart ... responsive + เป็นมิตร", then on the
 * systems not built yet: "มันดูกลมกลืนกับที่ใช้ได้แล้ว มากเกินไปหน่อย"):
 * - each menu's icon sits in a rounded tile; the tile of the menu you are in is solid navy, so "where am I" reads from
 *   across the room without a bright colour;
 * - a menu's systems not built yet no longer stand in line with its pages: they fold under one row "รอพัฒนา · N
 *   ระบบ" at the menu's end, on a dashed guide line, each with a lock, smaller and fainter, never lit on hover;
 * - a menu with no page built at all is drawn faint, its tile bare, with a lock on its row (a text tag cut the longer names short), its systems listed when opened.
 * The same tree (`NavTree`) is the phone's drawer, so the two look and behave alike.
 *
 * The module menus work as an accordion: one open at a time. The column folds to a 76px rail of icons (the choice
 * is kept in a cookie so the server draws it folded too); a folded menu opens its pages beside it. Below 1280px the
 * column gives way to the drawer of `MobileNav`.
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

  return (
    <aside
      aria-label="เมนูหลัก"
      className={cn("bg-surface border-line ease-fluid sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r transition-[width] duration-[260ms] xl:flex print:hidden", folded ? "w-[76px]" : "w-[280px]")}
    >
      {/* The head is as tall as the top bar, so the two lines under them run on as one. */}
      <div className={cn("border-line flex h-16 shrink-0 items-center border-b", folded ? "justify-center" : "gap-2 pr-3 pl-4")}>
        {folded ? null : (
          <Link href="/" data-tip="หน้าหลัก" aria-label="MOF-HR หน้าหลัก" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-control">
            <Image src="/brand/mof-seal.png" alt="ตรากระทรวงการคลัง" width={34} height={34} priority />
            <span className="min-w-0">
              <span className="text-primary block text-base leading-6 font-bold tracking-wide">MOF-HR</span>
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
          className="border-line text-muted hover:bg-surface-muted hover:text-ink grid size-8 shrink-0 place-items-center rounded-full border transition-colors"
        >
          {folded ? <ChevronRight className="size-4" aria-hidden /> : <ChevronLeft className="size-4" aria-hidden />}
        </button>
      </div>

      {folded ? (
        <nav aria-label="หน้าในระบบ" className="nav-scroll flex min-h-0 flex-1 flex-col items-center gap-1.5 overflow-x-hidden overflow-y-auto px-3 py-4">
          {entries.map((e) =>
            e.kind === "leaf" ? (
              <RailLeaf key={e.href} leaf={e} on={leafActive(e, path)} badge={badges[e.href] ?? 0} />
            ) : (
              <RailGroup key={e.id} group={e} on={entryActive(e, path)} path={path} badges={badges} />
            ),
          )}
        </nav>
      ) : (
        <nav aria-label="หน้าในระบบ" className="nav-scroll flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-3 pb-6">
          <p className="text-faint px-2 pt-5 pb-2 text-xs leading-4 font-medium tracking-wide">เมนูหลัก</p>
          <NavTree entries={entries} path={path} badges={badges} />
        </nav>
      )}
    </aside>
  )
}

/**
 * The menus as an open tree: pages of their own, then the module menus, which open in place one at a time (lead,
 * 21 Dec 2026: "accordion menu ... จะได้ไม่รก"). The menu holding the page you are on opens by itself when you arrive.
 * Used by the side column and by the phone's drawer.
 */
export function NavTree({ entries, path, badges, onGo }: { entries: NavEntry[]; path: string; badges: Badges; onGo?: () => void }) {
  const groupHere = (p: string) => entries.find((e): e is NavGroup => e.kind === "group" && entryActive(e, p))?.id ?? null
  const [opened, setOpened] = useState<string | null>(() => groupHere(path))
  useEffect(() => {
    const here = entries.find((e): e is NavGroup => e.kind === "group" && entryActive(e, path))
    if (here) setOpened(here.id)
  }, [path, entries])
  const toggle = (id: string) => setOpened((o) => (o === id ? null : id))
  return (
    <ul className="flex flex-col gap-1">
      {entries.map((e) =>
        e.kind === "leaf" ? (
          <li key={e.href}>
            <LeafItem leaf={e} on={leafActive(e, path)} badge={badges[e.href] ?? 0} onGo={onGo} />
          </li>
        ) : (
          <li key={e.id}>
            <GroupItem group={e} on={entryActive(e, path)} open={opened === e.id} onToggle={() => toggle(e.id)} path={path} badges={badges} onGo={onGo} />
          </li>
        ),
      )}
    </ul>
  )
}

/** A menu's icon in its tile: solid navy for the menu you are in, faint for one with nothing built yet. */
function Tile({ icon: Icon, on, idle, big }: { icon: LucideIcon; on: boolean; idle?: boolean; big?: boolean }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-[10px] transition-colors",
        big ? "size-10" : "size-8",
        on ? "bg-highlight text-primary-fg shadow-[0_2px_6px_-1px_color-mix(in_srgb,var(--highlight)_35%,transparent)]" : idle ? "text-faint" : "bg-surface-muted text-ink-2 group-hover:bg-surface group-hover:text-highlight",
      )}
    >
      <Icon className={big ? "size-5" : "size-[18px]"} strokeWidth={on ? 2 : 1.75} aria-hidden />
    </span>
  )
}

function CountBadge({ n, small }: { n: number; small?: boolean }) {
  if (!n) return null
  return (
    <span
      className={cn(
        "bg-warn-bg text-warn flex shrink-0 items-center gap-1 rounded-full font-semibold tabular-nums",
        small ? "ring-surface absolute -top-1 -right-1 px-1.5 text-[10px] leading-4 ring-2" : "px-2 text-xs leading-5",
      )}
    >
      {small ? null : <span className="bg-warn-dot size-1.5 rounded-full" aria-hidden />}
      {n}
      <span className="sr-only"> งานรออยู่</span>
    </span>
  )
}

/** A page of its own on the menu: tile, label, a count of waiting work if any. */
function LeafItem({ leaf, on, badge, onGo }: { leaf: NavLeaf; on: boolean; badge: number; onGo?: () => void }) {
  return (
    <Link
      href={leaf.href}
      onClick={onGo}
      aria-current={on ? "page" : undefined}
      data-tip={leaf.hint}
      className={cn("nav-row group flex h-11 items-center gap-3 rounded-xl px-1.5 transition-colors", on ? "bg-highlight-bg text-highlight" : "text-ink-2 hover:bg-surface-muted hover:text-ink")}
    >
      <Tile icon={leaf.icon} on={on} />
      <span className={cn("min-w-0 flex-1 truncate text-sm leading-[22px]", on ? "font-semibold" : "font-medium")}>{leaf.label}</span>
      <CountBadge n={badge} />
      <span className="w-1" aria-hidden />
    </Link>
  )
}

/** A system of the plan not built yet, as a row under its menu: a lock, its name, faint and small. */
function SoonRow({ item }: { item: NavSoon }) {
  return (
    <span
      role="link"
      aria-disabled="true"
      tabIndex={0}
      data-tip={`${item.label}\n${item.hint}\nยังไม่เปิดใช้ อยู่ระหว่างพัฒนา`}
      className="nav-row text-faint flex h-8 cursor-not-allowed items-center gap-2 rounded-lg px-3 text-[13px] leading-5 select-none"
    >
      <Lock className="size-3 shrink-0 opacity-70" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
    </span>
  )
}

/**
 * A menu of pages: a row that opens and closes what is under it. Its pages hang on a guide line under its tile; its
 * systems not built yet fold under one row at the end, on a dashed line, so they never read as pages you can open.
 */
function GroupItem({ group, on, open, onToggle, path, badges, onGo }: { group: NavGroup; on: boolean; open: boolean; onToggle: () => void; path: string; badges: Badges; onGo?: () => void }) {
  const panel = useId()
  const pages = group.children.filter((c): c is NavLeaf => c.kind === "leaf")
  const later = group.children.filter((c): c is NavSoon => c.kind === "soon")
  const idle = pages.length === 0
  // a closed menu says how much waits inside it; open, its pages say it one by one
  const count = pages.reduce((s, c) => s + (badges[c.href] ?? 0), 0)
  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panel}
        data-tip={idle ? `${group.hint}\nยังไม่เปิดใช้ อยู่ระหว่างพัฒนา` : group.hint}
        className={cn(
          "nav-row group flex h-11 items-center gap-3 rounded-xl px-1.5 text-left transition-colors",
          on ? "text-highlight" : idle ? "text-muted hover:bg-surface-muted/70" : "text-ink-2 hover:text-ink",
          on && !open ? "bg-highlight-bg" : !idle && "hover:bg-surface-muted",
        )}
      >
        <Tile icon={group.icon} on={on} idle={idle} />
        <span className={cn("min-w-0 flex-1 truncate text-sm leading-[22px]", on ? "font-semibold" : idle ? "font-normal" : "font-medium")}>{group.label}</span>
        {idle ? <Lock className="text-faint size-3.5 shrink-0" aria-label="รอพัฒนา" /> : null}
        {open ? null : <CountBadge n={count} />}
        <ChevronDown className={cn("mr-1 size-4 shrink-0 transition-transform duration-200", on ? "text-highlight" : "text-faint", open && "rotate-180")} aria-hidden />
      </button>
      {/* Opens by its height, from nothing to what it holds. */}
      <div id={panel} className={cn("ease-fluid grid transition-[grid-template-rows] duration-[260ms]", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="min-h-0 overflow-hidden" inert={!open}>
          {pages.length ? (
            // the guide line runs under the tile's middle (6px padding + half of a 32px tile)
            <ul className="border-line mt-1 ml-[21px] flex flex-col gap-0.5 border-l py-0.5">
              {pages.map((c) => {
                const here = leafActive(c, path)
                return (
                  <li key={c.href} className="relative pl-2.5">
                    {here ? <span className="bg-highlight absolute inset-y-1.5 -left-px w-0.5 rounded-full" aria-hidden /> : null}
                    <Link
                      href={c.href}
                      onClick={onGo}
                      aria-current={here ? "page" : undefined}
                      data-tip={c.hint}
                      className={cn("nav-row flex h-9 items-center gap-2 rounded-lg px-3 text-sm leading-[22px] transition-colors", here ? "bg-highlight-bg text-highlight font-semibold" : "text-ink-2 hover:bg-surface-muted hover:text-ink")}
                    >
                      <span className="min-w-0 flex-1 truncate">{c.label}</span>
                      <CountBadge n={badges[c.href] ?? 0} />
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : null}
          {later.length ? <LaterFold items={later} folds={pages.length > 0} /> : null}
        </div>
      </div>
    </div>
  )
}

/**
 * The systems of a menu not built yet (lead, 21 Dec 2026: "ถ้าเมนูไหนยังไม่ได้ทำ ให้ disable รอไว้ก่อน", then "มันดูกลมกลืน
 * กับที่ใช้ได้แล้ว มากเกินไปหน่อย"). Under a menu that has pages they fold behind one row that says how many there are;
 * under a menu with none they are listed at once, since there is nothing else to see there.
 */
function LaterFold({ items, folds }: { items: NavSoon[]; folds: boolean }) {
  const [shown, setShown] = useState(!folds)
  const list = useId()
  return (
    <div className="mt-1 mb-1 ml-[21px] border-l border-dashed border-line-strong pl-2.5">
      {folds ? (
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-expanded={shown}
          aria-controls={list}
          data-tip="ระบบในแผนที่ยังไม่เปิดใช้"
          className="nav-row text-faint hover:text-muted flex h-8 w-full items-center gap-2 rounded-lg px-3 text-left text-xs leading-4 transition-colors"
        >
          <span className="min-w-0 flex-1">
            รอพัฒนา <span className="tabular-nums">· {items.length} ระบบ</span>
          </span>
          <ChevronDown className={cn("size-3.5 shrink-0 transition-transform duration-200", shown && "rotate-180")} aria-hidden />
        </button>
      ) : null}
      <div id={list} className={cn("ease-fluid grid transition-[grid-template-rows] duration-[220ms]", shown ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <ul className="flex min-h-0 flex-col overflow-hidden" inert={!shown}>
          {items.map((c) => (
            <li key={c.label}>
              <SoonRow item={c} />
            </li>
          ))}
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
        el.style.top = `${Math.max(12, Math.min(Math.round(r.top), window.innerHeight - el.offsetHeight - 12))}px`
        el.style.bottom = "auto"
      } else {
        el.style.bottom = `${Math.max(12, Math.round(window.innerHeight - r.bottom))}px`
        el.style.top = "auto"
      }
    }
    const onBefore = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") requestAnimationFrame(place)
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

/** A page of its own on the folded rail: its tile alone, its name on hover. */
function RailLeaf({ leaf, on, badge }: { leaf: NavLeaf; on: boolean; badge: number }) {
  return (
    <Link href={leaf.href} aria-current={on ? "page" : undefined} aria-label={leaf.label} data-tip={`${leaf.label}\n${leaf.hint}`} className="group relative grid size-11 shrink-0 place-items-center rounded-xl">
      <Tile icon={leaf.icon} on={on} big />
      <CountBadge n={badge} small />
    </Link>
  )
}

/** A menu on the folded rail: its tile opens its pages beside the rail, on a click or from the keyboard. */
function RailGroup({ group, on, path, badges }: { group: NavGroup; on: boolean; path: string; badges: Badges }) {
  const { id, anchor, pop, open, close } = useSidePopover("top")
  const pages = group.children.filter((c): c is NavLeaf => c.kind === "leaf")
  const later = group.children.filter((c): c is NavSoon => c.kind === "soon")
  const count = pages.reduce((s, c) => s + (badges[c.href] ?? 0), 0)
  useEffect(close, [path, close])
  return (
    <>
      <button ref={anchor} type="button" popoverTarget={id} aria-expanded={open} aria-label={group.label} data-tip={group.label} className="group relative grid size-11 shrink-0 place-items-center rounded-xl">
        <Tile icon={group.icon} on={on || open} idle={!pages.length && !open} big />
        <CountBadge n={count} small />
      </button>
      <div ref={pop} id={id} popover="auto" className="pop">
        <div className="bg-surface border-line shadow-float flex max-h-[calc(100dvh-24px)] w-[248px] flex-col overflow-y-auto rounded-card border p-1.5">
          <p className="text-ink px-3 pt-1.5 pb-1 text-sm font-semibold">{group.label}</p>
          {pages.map((c) => {
            const here = leafActive(c, path)
            return (
              <Link
                key={c.href}
                href={c.href}
                onClick={close}
                aria-current={here ? "page" : undefined}
                className={cn("flex h-[38px] shrink-0 items-center gap-2 rounded-lg px-3 text-sm transition-colors", here ? "bg-highlight-bg text-highlight font-semibold" : "text-ink-2 hover:bg-surface-muted hover:text-ink")}
              >
                <span className="min-w-0 flex-1 truncate">{c.label}</span>
                <CountBadge n={badges[c.href] ?? 0} />
              </Link>
            )
          })}
          {later.length ? (
            <div className={cn("flex flex-col", pages.length > 0 && "border-line mt-1.5 border-t border-dashed pt-1.5")}>
              <p className="text-faint px-3 pb-0.5 text-xs">รอพัฒนา · {later.length} ระบบ</p>
              {later.map((c) => (
                <SoonRow key={c.label} item={c} />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </>
  )
}
