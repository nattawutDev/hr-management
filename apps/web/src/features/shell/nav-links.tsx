"use client"

import type { RoleKey } from "@mofhr/contracts"
import { ChevronDown, Ellipsis } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { MockTag } from "@/shared/ui/pill"
import { useAnchoredPopover } from "@/shared/ui/use-anchored-popover"
import { type NavEntry, type NavGroup, type NavLeaf, entryActive, entryKey, isActive, navFor } from "./nav-items"

type Badges = Record<string, number>

/**
 * The horizontal menu of the team's Figma: active item in navy with a 2px underline that slides to the item
 * you click at once. Related pages open from one item (บุคลากร, สรรหาและบรรจุ). The bar measures itself: when
 * the items do not fit it drops their icons, then moves the last items into "เพิ่มเติม" — items never overlap.
 */
export function NavLinks({ role, badges }: { role: RoleKey; badges: Badges }) {
  const path = usePathname()
  const entries = useMemo(() => navFor(role), [role])
  const [clicked, setClicked] = useState<string | null>(null)
  useEffect(() => setClicked(null), [path])
  const current = entries.find((e) => entryActive(e, path))
  const activeKey = clicked ?? (current ? entryKey(current) : null)

  // ── fit: how many items show, with or without icons ──
  const nav = useRef<HTMLElement>(null)
  const measure = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<{ icons: boolean; count: number }>({ icons: false, count: entries.length })
  useLayoutEffect(() => {
    const el = nav.current
    const m = measure.current
    if (!el || !m) return
    const compute = () => {
      const room = el.clientWidth
      const widths = (kind: string) => [...m.querySelectorAll<HTMLElement>(`[data-m="${kind}"]`)].map((x) => x.offsetWidth)
      const sum = (a: number[], n = a.length) => a.slice(0, n).reduce((s, x) => s + x, 0)
      const withIcons = widths("icon")
      const plain = widths("plain")
      const more = m.querySelector<HTMLElement>('[data-m="more"]')?.offsetWidth ?? 110
      if (sum(withIcons) <= room) return setFit({ icons: true, count: entries.length })
      if (sum(plain) <= room) return setFit({ icons: false, count: entries.length })
      let n = entries.length - 1
      while (n > 1 && sum(plain, n) + more > room) n -= 1
      setFit({ icons: false, count: n })
    }
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(el)
    void document.fonts?.ready.then(compute)
    return () => ro.disconnect()
  }, [entries])

  // The active item always stays on the bar, even when the others overflow.
  const activeIdx = entries.findIndex((e) => entryKey(e) === activeKey)
  let shown = entries.slice(0, fit.count)
  if (fit.count < entries.length && activeIdx >= fit.count) shown = [...entries.slice(0, fit.count - 1), entries[activeIdx]!]
  const overflow = entries.filter((e) => !shown.includes(e))

  // ── the sliding underline ──
  const items = useRef(new Map<string, HTMLElement>())
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null)
  const [animate, setAnimate] = useState(false)
  const place = useCallback(() => {
    const el = activeKey ? items.current.get(activeKey) : null
    setBar(el ? { x: el.offsetLeft + 6, w: el.offsetWidth - 12 } : null)
  }, [activeKey])
  useLayoutEffect(place, [place, fit, shown.length])
  useEffect(() => {
    const t = requestAnimationFrame(() => setAnimate(true))
    window.addEventListener("resize", place)
    return () => {
      cancelAnimationFrame(t)
      window.removeEventListener("resize", place)
    }
  }, [place])

  const ref = (key: string) => (el: HTMLElement | null) => {
    if (el) items.current.set(key, el)
    else items.current.delete(key)
  }

  return (
    <nav ref={nav} aria-label="เมนูหลัก" className="relative hidden h-full min-w-0 flex-1 items-stretch overflow-hidden xl:flex">
      {/* Invisible copies of every item, measured to decide what fits. */}
      <div ref={measure} aria-hidden inert className="pointer-events-none invisible absolute top-0 left-0 flex whitespace-nowrap">
        {entries.map((e) => (
          <span key={`i-${entryKey(e)}`} data-m="icon" className="flex shrink-0 px-0.5 text-[13.5px]">
            <ItemFace entry={e} on icons badge={badgeOf(e, badges)} />
          </span>
        ))}
        {entries.map((e) => (
          <span key={`p-${entryKey(e)}`} data-m="plain" className="flex shrink-0 px-0.5 text-[13.5px]">
            <ItemFace entry={e} on icons={false} badge={badgeOf(e, badges)} />
          </span>
        ))}
        <span data-m="more" className="flex shrink-0 px-0.5 text-[13.5px]">
          <MoreFace />
        </span>
      </div>

      {shown.map((e) => {
        const key = entryKey(e)
        const on = key === activeKey
        if (e.kind === "group") return <GroupItem key={key} group={e} on={on} icons={fit.icons} itemRef={ref(key)} onPick={() => setClicked(key)} path={path} />
        return (
          <Link
            key={key}
            ref={ref(key)}
            href={e.href}
            data-tip={e.hint}
            onClick={(ev) => {
              if (!ev.metaKey && !ev.ctrlKey && !ev.shiftKey && ev.button === 0) setClicked(key)
            }}
            aria-current={isActive(e.href, path) ? "page" : undefined}
            className={cn("group relative flex shrink-0 items-center px-0.5 text-[13.5px] whitespace-nowrap outline-none", on ? "text-primary" : "text-muted hover:text-ink")}
          >
            <ItemFace entry={e} on={on} icons={fit.icons} badge={badgeOf(e, badges)} />
            {bar === null && on ? <span className="bg-primary absolute inset-x-1.5 bottom-0 h-0.5 rounded-full" aria-hidden /> : null}
          </Link>
        )
      })}
      {overflow.length ? <MoreItem entries={overflow} badges={badges} path={path} onPick={(k) => setClicked(k)} /> : null}

      {bar ? (
        <span
          aria-hidden
          className={cn("bg-primary pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full", animate && "transition-[translate,width] duration-[420ms] ease-fluid")}
          style={{ width: bar.w, translate: `${bar.x}px 0` }}
        />
      ) : null}
    </nav>
  )
}

function badgeOf(e: NavEntry, badges: Badges): number {
  return e.kind === "leaf" ? (badges[e.href] ?? 0) : e.children.reduce((s, c) => s + (badges[c.href] ?? 0), 0)
}

/** What an item looks like: a rounded pill with an optional icon, the label (bold width reserved), a badge, a chevron for menus. */
function ItemFace({ entry, on, icons, badge, open }: { entry: NavEntry; on: boolean; icons: boolean; badge: number; open?: boolean }) {
  const Icon = entry.icon
  return (
    <span
      className={cn(
        "flex h-9 items-center gap-1.5 rounded-full px-2.5 transition-colors duration-150",
        open ? "bg-selected" : on ? "bg-selected/70" : "group-hover:bg-surface-muted/80",
        "group-focus-visible:outline-accent group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-[-2px]",
      )}
    >
      {icons ? <Icon className={cn("size-[17px] shrink-0 transition-transform duration-200 group-hover:-translate-y-px", on ? "stroke-[2.4]" : "stroke-2")} aria-hidden /> : null}
      <span className="grid">
        <span className={cn("col-start-1 row-start-1", on && "font-bold")}>{entry.label}</span>
        <span className="invisible col-start-1 row-start-1 font-bold" aria-hidden>
          {entry.label}
        </span>
      </span>
      {badge ? (
        <span className="bg-danger-dot text-primary-fg grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] leading-none font-bold tabular-nums">
          {badge}
          <span className="sr-only"> งานรออยู่</span>
        </span>
      ) : null}
      {entry.kind === "group" ? <ChevronDown className={cn("size-3.5 shrink-0 opacity-70 transition-transform duration-200", open && "rotate-180")} aria-hidden /> : null}
    </span>
  )
}

function MoreFace({ open }: { open?: boolean }) {
  return (
    <span className={cn("flex h-9 items-center gap-1.5 rounded-full px-2.5 transition-colors duration-150", open ? "bg-selected" : "group-hover:bg-surface-muted/80")}>
      <Ellipsis className="size-[17px]" aria-hidden />
      เพิ่มเติม
    </span>
  )
}

/** A menu on the bar that opens its pages in a panel, each with a line on what it is for. */
function GroupItem({ group, on, icons, itemRef, onPick, path }: { group: NavGroup; on: boolean; icons: boolean; itemRef: (el: HTMLElement | null) => void; onPick: () => void; path: string }) {
  const { id, anchor, pop, open, close } = useAnchoredPopover(6, "start")
  return (
    <>
      <button
        ref={(el) => {
          anchor.current = el
          itemRef(el)
        }}
        type="button"
        popoverTarget={id}
        data-tip={group.hint}
        aria-expanded={open}
        className={cn("group relative flex shrink-0 items-center px-0.5 text-[13.5px] whitespace-nowrap outline-none", on ? "text-primary" : "text-muted hover:text-ink")}
      >
        <ItemFace entry={group} on={on} icons={icons} badge={0} open={open} />
      </button>
      <div ref={pop} id={id} popover="auto" className="pop">
        <MenuPanel
          title={group.label}
          hint={group.hint}
          leaves={group.children}
          path={path}
          onPick={() => {
            onPick()
            close()
          }}
        />
      </div>
    </>
  )
}

/** Items that did not fit on the bar. */
function MoreItem({ entries, badges, path, onPick }: { entries: NavEntry[]; badges: Badges; path: string; onPick: (key: string) => void }) {
  const { id, anchor, pop, open, close } = useAnchoredPopover(6, "end")
  const pick = (key: string) => {
    onPick(key)
    close()
  }
  return (
    <>
      <button ref={anchor} type="button" popoverTarget={id} aria-expanded={open} className="group text-muted hover:text-ink relative flex shrink-0 items-center px-0.5 text-[13.5px] whitespace-nowrap outline-none">
        <MoreFace open={open} />
      </button>
      <div ref={pop} id={id} popover="auto" className="pop">
        <div className="glass-strong border-glass-edge shadow-float flex w-[340px] flex-col gap-1 overflow-hidden rounded-card border p-1.5">
          {entries.map((e) =>
            e.kind === "leaf" ? (
              <LeafRow key={e.href} leaf={e} path={path} badge={badges[e.href] ?? 0} onPick={() => pick(e.href)} />
            ) : (
              <div key={e.id}>
                <p className="text-muted px-3 pt-2 pb-1 text-xs font-semibold">{e.label}</p>
                {e.children.map((c) => (
                  <LeafRow key={c.href} leaf={c} path={path} badge={badges[c.href] ?? 0} onPick={() => pick(entryKey(e))} />
                ))}
              </div>
            ),
          )}
        </div>
      </div>
    </>
  )
}

function MenuPanel({ title, hint, leaves, path, onPick }: { title: string; hint: string; leaves: NavLeaf[]; path: string; onPick: () => void }) {
  return (
    <div className="glass-strong border-glass-edge shadow-float flex w-[340px] flex-col overflow-hidden rounded-card border p-1.5">
      <p className="px-3 pt-2 pb-1.5">
        <span className="block text-[13px] font-semibold">{title}</span>
        <span className="text-muted block text-xs">{hint}</span>
      </p>
      {leaves.map((l) => (
        <LeafRow key={l.href} leaf={l} path={path} badge={0} onPick={onPick} />
      ))}
    </div>
  )
}

function LeafRow({ leaf, path, badge, onPick }: { leaf: NavLeaf; path: string; badge: number; onPick: () => void }) {
  const on = isActive(leaf.href, path)
  const Icon = leaf.icon
  return (
    <Link href={leaf.href} onClick={onPick} aria-current={on ? "page" : undefined} className={cn("group flex items-center gap-3 rounded-control px-3 py-2.5 transition-colors", on ? "bg-selected" : "hover:bg-surface-muted/80")}>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-control transition-colors", on ? "bg-primary text-primary-fg" : "bg-info-bg text-primary")}>
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("flex items-center gap-2 text-[13.5px]", on ? "text-primary font-semibold" : "font-medium")}>
          {leaf.label}
          {leaf.concept ? <MockTag>แนวคิด</MockTag> : null}
        </span>
        <span className="text-muted block text-xs">{leaf.hint}</span>
      </span>
      {badge ? <span className="bg-danger-dot text-primary-fg grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold">{badge}</span> : null}
    </Link>
  )
}
