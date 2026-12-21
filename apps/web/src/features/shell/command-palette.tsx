"use client"

import type { RoleKey } from "@mofhr/contracts"
import { BriefcaseBusiness, CornerDownLeft, Globe2, IdCard, LoaderCircle, type LucideIcon, Search, Sparkles } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react"
import { cn } from "@/shared/lib/cn"
import { type PaletteData, paletteData } from "./actions"
import { navFor, pagesIn } from "./nav-items"
import { can } from "./role-views"

interface Hit {
  key: string
  group: string
  label: string
  note?: string
  href: string
  icon: LucideIcon
}

const has = (text: string, q: string) => text.toLowerCase().includes(q)

/**
 * ⌘K (Ctrl+K, or "/") from anywhere: one box that goes to a page, a person, a recruitment case or a skill.
 * It looks only through what the current role may see, and reads its lists the first time it opens.
 */
export function CommandPalette({ role }: { role: RoleKey }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const router = useRouter()
  const path = usePathname()
  const [q, setQ] = useState("")
  const [sel, setSel] = useState(0)
  const [data, setData] = useState<PaletteData | null>(null)
  const [loading, start] = useTransition()

  // A new role sees different things: read again on the next open.
  useEffect(() => setData(null), [role])

  const open = useCallback(() => {
    const d = dialog.current
    if (!d || d.open) return
    setQ("")
    setSel(0)
    d.showModal()
    requestAnimationFrame(() => input.current?.focus())
    if (!data) start(async () => setData(await paletteData()))
  }, [data])
  const close = () => dialog.current?.close()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A key can come from the document itself (no element focused), which has no closest().
      const typing = e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault()
        open()
      }
    }
    const onOpen = () => open()
    window.addEventListener("keydown", onKey)
    window.addEventListener("mofhr:search", onOpen)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("mofhr:search", onOpen)
    }
  }, [open])
  useEffect(close, [path])

  const hits = useMemo<Hit[]>(() => {
    const t = q.trim().toLowerCase()
    const pages: Hit[] = navFor(role)
      .flatMap(pagesIn)
      // a page the menu names twice (the executive overview) is listed once, under its first name
      .filter((l, i, all) => all.findIndex((x) => x.href === l.href) === i)
      .filter((l) => !t || has(`${l.label} ${l.hint}`, t))
      .map((l) => ({ key: `p:${l.href}`, group: "ไปที่หน้า", label: l.label, note: l.hint, href: l.href, icon: l.icon }))
    if (!t) return pages
    const out: Hit[] = [...pages]
    for (const c of data?.cases ?? [])
      if (has(`${c.no} ${c.title} ${c.stage}`, t)) out.push({ key: `c:${c.no}`, group: "งานสรรหา", label: `${c.no} · ${c.title}`, note: c.open ? `อยู่ที่ช่วง ${c.stage}` : "ปิดแล้ว", href: `/recruitment/${c.no}`, icon: BriefcaseBusiness })
    for (const p of data?.people ?? [])
      if (has(`${p.name} ${p.title} ${p.skills.join(" ")}`, t)) out.push({ key: `u:${p.id}`, group: "บุคลากร", label: p.name, note: [p.title, p.skills.join(" · ")].filter(Boolean).join(" — "), href: `/people/${p.id}`, icon: IdCard })
    if (can(role, "talent")) {
      for (const s of (data?.skills ?? []).filter((s) => has(s, t)).slice(0, 4))
        out.push({ key: `s:${s}`, group: "หาคนตามทักษะ", label: `ทักษะ “${s}”`, note: "ใน สป.กค. และข้ามกรม", href: `/talent?skills=${encodeURIComponent(s)}`, icon: Sparkles })
      out.push({ key: "s:any", group: "หาคนตามทักษะ", label: `ค้นหา “${q.trim()}” ทั้งกระทรวง`, note: "ทักษะ ชื่อ หรือตำแหน่ง ทุกกรมในกระทรวงการคลัง", href: `/talent?q=${encodeURIComponent(q.trim())}`, icon: Globe2 })
    }
    return out
  }, [q, data, role])

  useEffect(() => setSel(0), [q])
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" })
  }, [sel])

  const go = (h: Hit | undefined) => {
    if (!h) return
    close()
    router.push(h.href)
  }

  let last = ""
  return (
    <>
      <button
        type="button"
        onClick={open}
        data-tip={"ค้นหาทุกอย่าง: หน้า คน งานสรรหา ทักษะ\nกด ⌘K หรือ Ctrl+K ได้จากทุกหน้า"}
        aria-label="ค้นหา"
        className="text-ink-2 hover:bg-surface-muted/80 xl:bg-bg xl:border-line xl:text-muted xl:hover:border-line-strong grid size-10 place-items-center rounded-full transition-colors xl:flex xl:h-9 xl:w-[240px] 2xl:w-[320px] xl:items-center xl:gap-2 xl:rounded-lg xl:border xl:px-2.5 xl:hover:bg-bg"
      >
        <Search className="size-5 shrink-0 xl:size-4" aria-hidden />
        {/* From 1280px the button looks like the Figma's search field: a hint and the shortcut. */}
        <span className="hidden min-w-0 flex-1 truncate text-left text-sm xl:block">ค้นหาคน งานสรรหา ทักษะ หรือหน้า</span>
        <kbd className="border-line bg-surface hidden shrink-0 rounded-tag border px-1.5 font-sans text-xs leading-4 xl:block">Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="ค้นหา"
        className="palette"
        onClick={(e) => {
          if (e.target === dialog.current) close()
        }}
      >
        <div className="glass-strong border-glass-edge shadow-float flex max-h-[70vh] w-[min(640px,calc(100vw-24px))] flex-col overflow-hidden rounded-[18px] border">
          <label className="border-glass-line flex items-center gap-3 border-b px-5">
            {loading ? <LoaderCircle className="text-primary size-5 animate-spin" aria-hidden /> : <Search className="text-muted size-5" aria-hidden />}
            <input
              ref={input}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") (e.preventDefault(), setSel((i) => Math.min(i + 1, hits.length - 1)))
                else if (e.key === "ArrowUp") (e.preventDefault(), setSel((i) => Math.max(i - 1, 0)))
                else if (e.key === "Enter") (e.preventDefault(), go(hits[sel]))
              }}
              placeholder="พิมพ์ชื่อคน เลขงานสรรหา ทักษะ หรือชื่อหน้า"
              aria-label="คำค้น"
              role="combobox"
              aria-expanded
              aria-controls="palette-list"
              aria-activedescendant={hits[sel] ? `pal-${sel}` : undefined}
              className="h-16 min-w-0 flex-1 bg-transparent text-[17px] outline-none"
            />
            <kbd className="border-line text-muted rounded-tag border px-1.5 py-0.5 font-mono text-[11px]">esc</kbd>
          </label>
          <ul ref={list} id="palette-list" role="listbox" className="flex-1 overflow-y-auto p-2">
            {hits.map((h, i) => {
              const head = h.group !== last ? h.group : null
              last = h.group
              const Icon = h.icon
              return (
                <li key={h.key} role="presentation">
                  {head ? <p className="text-muted px-3 pt-2.5 pb-1 text-xs font-semibold">{head}</p> : null}
                  <button
                    type="button"
                    id={`pal-${i}`}
                    data-i={i}
                    role="option"
                    aria-selected={i === sel}
                    onMouseMove={() => setSel(i)}
                    onClick={() => go(h)}
                    className={cn("flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left transition-colors", i === sel ? "bg-primary text-primary-fg" : "")}
                  >
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-control", i === sel ? "bg-glass-dark-edge" : "bg-info-bg text-primary")}>
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{h.label}</span>
                      {h.note ? <span className={cn("block truncate text-xs", i === sel ? "text-lavender-300" : "text-muted")}>{h.note}</span> : null}
                    </span>
                    {i === sel ? <CornerDownLeft className="size-4 shrink-0 opacity-80" aria-hidden /> : null}
                  </button>
                </li>
              )
            })}
            {!hits.length ? <li className="text-muted px-3 py-8 text-center text-[13px]">{loading ? "กำลังโหลด…" : "ไม่พบสิ่งที่ตรงกับคำค้น"}</li> : null}
          </ul>
          <p className="border-glass-line text-muted flex flex-wrap gap-x-4 gap-y-1 border-t px-5 py-2.5 text-xs">
            <span>↑ ↓ เลือก</span>
            <span>Enter เปิด</span>
            <span>Esc ปิด</span>
            <span className="ml-auto">เห็นเฉพาะสิ่งที่บทบาทนี้เข้าถึงได้</span>
          </p>
        </div>
      </dialog>
    </>
  )
}
