"use client"

import { ROLES, type RoleKey } from "@mofhr/contracts"
import { Check, ChevronDown, LoaderCircle, RotateCcw } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState, useTransition } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { MockTag } from "@/shared/ui/pill"
import { useAnchoredPopover } from "@/shared/ui/use-anchored-popover"
import { resetDemo } from "./actions"
import { ROLE_VIEWS } from "./role-views"
import { useSwitchRole } from "./use-switch-role"

type Load = Partial<Record<string, number>>

/** Sent by the side menu's card to open this menu. */
export const ACCOUNT_EVENT = "mofhr:account"

/**
 * The person signed in, at the right of the top bar as on the Figma's side layout B: picture, name and role.
 * It opens a menu to act as another role. [mock] The real system signs a person in and has no switcher. Each
 * role shows how many steps wait for it, so the presenter knows where the flow is.
 */
export function UserMenu({ role, load }: { role: RoleKey; load: Load }) {
  const { id, anchor, pop, open, close } = useAnchoredPopover()
  const info = ROLES.find((r) => r.key === role)!
  const [pending, start] = useTransition()
  const [confirming, setConfirming] = useState(false)
  const router = useRouter()
  useEffect(() => {
    if (!open) setConfirming(false)
  }, [open])
  // The side menu's card ("สลับหน่วยงาน / บทบาท") opens this same menu: it stays the one place to change role.
  useEffect(() => {
    const show = () => {
      if (pop.current && !pop.current.matches(":popover-open")) pop.current.showPopover()
    }
    window.addEventListener(ACCOUNT_EVENT, show)
    return () => window.removeEventListener(ACCOUNT_EVENT, show)
  }, [pop])

  const reset = () =>
    start(async () => {
      await resetDemo()
      setConfirming(false)
      close()
      router.push("/")
    })

  return (
    <>
      <button
        ref={anchor}
        type="button"
        popoverTarget={id}
        data-tip={`${info.persona} · ${info.name}\nคลิกเพื่อสลับบทบาท (สาธิต)`}
        className={cn("hover:bg-surface-muted/80 flex items-center gap-2 rounded-full py-1 pr-2 pl-1 text-left transition-colors sm:rounded-control", open && "bg-selected")}
      >
        <Avatar name={info.persona} src={info.avatar} className="ring-surface size-[34px] ring-2" />
        <span className="hidden max-w-[180px] min-w-0 flex-col sm:flex">
          <span className="truncate text-sm leading-[22px] font-semibold">{info.persona}</span>
          {/* Whose screen this is, in the role's colour. */}
          <span className="text-muted flex items-center gap-1.5 truncate text-xs leading-4">
            <span className="size-2 shrink-0 rounded-full bg-[var(--role)]" aria-hidden />
            <span className="truncate">{ROLE_VIEWS[role].short}</span>
          </span>
        </span>
        <span className="sr-only">
          {info.persona} · {info.name} · เปลี่ยนบทบาท
        </span>
        <ChevronDown className={cn("text-muted size-4 shrink-0 transition-transform duration-200", open && "rotate-180")} aria-hidden />
      </button>

      <div ref={pop} id={id} popover="auto" className="pop">
        <div className="glass-strong border-glass-edge shadow-float w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-card border">
          <div className="flex items-center gap-3 px-4 pt-4 pb-3">
            <Avatar name={info.persona} src={info.avatar} className="size-12" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{info.persona}</p>
              <p className="text-primary truncate text-[13px] font-semibold">{info.name}</p>
              <p className="text-muted text-xs">{ROLE_VIEWS[role].scope}</p>
            </div>
          </div>

          <div className="border-glass-line border-t px-1.5 pt-2.5 pb-1.5">
            <RoleList role={role} load={load} onDone={close} />
          </div>

          <div className="border-glass-line border-t p-1.5">
            {confirming ? (
              <div className="bg-danger-bg/60 flex flex-col gap-2 rounded-control p-3">
                <p className="text-danger text-[13px] font-semibold">เริ่มข้อมูลสาธิตใหม่?</p>
                <p className="text-ink-2 text-xs">งานสรรหาที่เดินไว้และคนที่บรรจุระหว่างสาธิตจะถูกล้าง กลับไปเป็นข้อมูลตั้งต้น</p>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setConfirming(false)} className="hover:bg-surface h-8 rounded-control px-3 text-[13px] font-semibold">
                    ยกเลิก
                  </button>
                  <button type="button" onClick={reset} disabled={pending} className="bg-danger text-primary-fg flex h-8 items-center gap-1.5 rounded-control px-3 text-[13px] font-semibold hover:opacity-90 disabled:opacity-60">
                    {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />}
                    {pending ? "กำลังเริ่มใหม่…" : "เริ่มใหม่"}
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="text-ink-2 hover:bg-surface-muted/80 flex w-full items-center gap-2.5 rounded-control px-2.5 py-2 text-left text-[13px] transition-colors">
                <RotateCcw className="text-muted size-4" aria-hidden />
                เริ่มข้อมูลสาธิตใหม่
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

/** [mock] The roles to act as, each with the steps waiting for it; `onDone` closes the menu. */
function RoleList({ role, load, onDone }: { role: RoleKey; load: Load; onDone: () => void }) {
  const [pending, start] = useTransition()
  const [target, setTarget] = useState<RoleKey | null>(null)
  const switchRole = useSwitchRole()

  const pick = (key: RoleKey) => {
    if (key === role) return onDone()
    setTarget(key)
    start(async () => {
      await switchRole(key)
      setTarget(null)
      onDone()
    })
  }

  return (
    <>
      <p className="text-muted flex items-center gap-2 px-2.5 pb-1.5 text-xs font-semibold">
        สาธิตในฐานะ <MockTag />
      </p>
      <ul className="flex max-h-[52vh] flex-col overflow-y-auto">
        {ROLES.map((r) => {
          const on = r.key === role
          const count = load[r.key] ?? 0
          return (
            <li key={r.key}>
              <button
                type="button"
                onClick={() => pick(r.key)}
                disabled={pending}
                aria-current={on ? "true" : undefined}
                className={cn("group flex w-full items-center gap-3 rounded-control px-2.5 py-2 text-left transition-colors disabled:cursor-wait", on ? "bg-selected" : "hover:bg-surface-muted/80")}
              >
                <span className="relative shrink-0">
                  <Avatar name={r.persona} src={r.avatar} className="size-8" />
                  <span className="ring-surface absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2" style={{ background: `var(--lane-${r.key})` }} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-[13px]", on ? "text-primary font-semibold" : "font-medium")}>{r.name}</span>
                  <span className="text-muted block truncate text-xs">{r.persona}</span>
                </span>
                {count ? <span className="bg-warn-bg text-warn rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap">รอ {count} งาน</span> : null}
                <span className="grid size-5 shrink-0 place-items-center">
                  {pending && target === r.key ? (
                    <LoaderCircle className="text-primary size-4 animate-spin" aria-label="กำลังสลับ" />
                  ) : on ? (
                    <Check className="text-primary size-4" aria-label="บทบาทปัจจุบัน" />
                  ) : null}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
