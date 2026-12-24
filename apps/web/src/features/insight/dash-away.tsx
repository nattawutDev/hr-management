"use client"

import type { AwayTodayDto } from "@mofhr/contracts"
import Link from "next/link"
import { type ReactNode, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { num } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { LinkPending } from "@/shared/ui/link-pending"
import { PersonName } from "@/shared/ui/person-name"
import { CornerLink, DashCard, DashScroll, Scope } from "./dash-cards"

type Group = AwayTodayDto["groups"][number]
type Key = Group["key"]
const TONE: Record<Key, string> = { absent: "text-danger", leave: "text-primary", late: "text-warn" }
const TIP: Partial<Record<Key, string>> = { absent: "ไม่มีเวลาเข้า และไม่มีใบลาหรือคำสั่งไปราชการ", late: "ลงเวลาเข้าหลัง 08:30 น." }
const NONE: Record<Key, string> = { absent: "ไม่มีใครขาดในตอนนี้", leave: "วันนี้ไม่มีใครลา", late: "วันนี้ไม่มีใครมาสาย" }

/**
 * Who is absent, on leave or late today (the meeting of 21 Dec 2026), from the time page. The small card counts; the
 * wide one names them, the three kinds side by side; the middle one lists one kind at a time, picked by its figure, as
 * does the wide one on a phone. `open`: the role may open the time page, so a name leads to the person's month there;
 * the executive has no such page and reads the names here.
 */
export function AwayCard({ day, size, open }: { day: AwayTodayDto | null; size: "s" | "b" | "m"; open: boolean }) {
  const [picked, setPicked] = useState<Key | null>(null)
  const corner = open ? <CornerLink href="/work/time" label="ดูระบบบันทึกเวลา" /> : null
  const card = (aside: ReactNode, body: ReactNode) => (
    <DashCard title="วันนี้ใครขาด ลา มาสาย" aside={aside}>
      {body}
    </DashCard>
  )
  if (!day || day.off) return card(corner, <p className="text-muted text-[13.5px]">{day ? "วันนี้เป็นวันหยุดราชการ ไม่มีการลงเวลา" : "ยังอ่านเวลาของวันนี้ไม่ได้ ลองเปิดหน้านี้อีกครั้ง"}</p>)

  const came = `ลงเวลาเข้าแล้ว ${num(day.came)} จาก ${num(day.people)} คน${day.duty ? ` · ไปราชการ ${num(day.duty)} คน` : ""}`
  const foot = <p className="text-muted border-line mt-auto shrink-0 border-t pt-3 text-[12.5px]">{came}</p>
  const count = (g: Group, figure: string) => (
    <>
      <b className={cn("leading-none font-semibold tabular-nums", g.rows.length ? TONE[g.key] : "text-muted", figure)}>{num(g.rows.length)}</b>
      <span className="text-ink-2 text-[12.5px]">{g.label}</span>
    </>
  )

  if (size === "s")
    return card(
      corner,
      <>
        <ul className="grid grid-cols-3 gap-2 pt-1 text-center">
          {day.groups.map((g) => (
            <li key={g.key} data-tip={TIP[g.key]} className="flex flex-col items-center gap-1.5">
              {count(g, "text-[34px]")}
            </li>
          ))}
        </ul>
        {foot}
      </>,
    )

  const at = day.groups.find((g) => g.key === picked) ?? day.groups.find((g) => g.rows.length) ?? day.groups[0]!
  /** The three figures as the choice of whose names are listed under them. */
  const choice = (low: boolean) => (
    <>
      <div role="group" aria-label="เลือกดูรายชื่อ" className={cn("grid shrink-0 grid-cols-3 gap-1.5", low ? "mb-1.5" : "mb-3")}>
        {day.groups.map((g) => (
          <button
            key={g.key}
            type="button"
            aria-pressed={g.key === at.key}
            onClick={() => setPicked(g.key)}
            data-tip={TIP[g.key]}
            className={cn(
              "rounded-control flex cursor-pointer flex-col items-center border px-1 transition-colors",
              low ? "gap-0.5 py-1.5" : "gap-1.5 py-3",
              g.key === at.key ? "bg-selected border-primary" : "border-line hover:border-line-strong hover:bg-surface-muted",
            )}
          >
            {count(g, low ? "text-[20px]" : "text-[28px]")}
          </button>
        ))}
      </div>
      <DashScroll key={at.key} fade={low}>
        <People of={at} open={open} low={low} />
      </DashScroll>
    </>
  )
  if (size === "m") return card(corner, <>{choice(false)}{foot}</>)
  return card(
    <span className="flex items-center gap-2">
      <span className="hidden @xl:inline">
        <Scope>{came}</Scope>
      </span>
      {corner}
    </span>,
    <>
      <div className="flex min-h-0 flex-1 flex-col @xl:hidden">{choice(true)}</div>
      <div className="divide-line hidden min-h-0 flex-1 grid-cols-3 divide-x @xl:grid">
        {day.groups.map((g) => (
          <section key={g.key} aria-label={g.label} className="flex min-h-0 min-w-0 flex-col px-4 first:pl-0 last:pr-0">
            <p data-tip={TIP[g.key]} className="mb-1.5 flex shrink-0 items-baseline gap-2">
              {count(g, "text-[26px]")}
            </p>
            <DashScroll fade>
              <People of={g} open={open} low />
            </DashScroll>
          </section>
        ))}
      </div>
    </>,
  )
}

/** The people of one kind; `low` in a card one row high, where a line says how late or which leave in place of the unit. */
function People({ of: g, open, low }: { of: Group; open: boolean; low: boolean }) {
  if (!g.rows.length) return <p className="text-muted py-1 text-[13px]">{NONE[g.key]}</p>
  return (
    <ul className={cn("flex flex-col", low ? "pb-3" : "divide-line divide-y")}>
      {g.rows.map(({ person: p, unit, note }) => {
        const row = cn("relative -mx-2 flex items-center rounded-[10px] px-2", low ? "gap-2 py-1" : "gap-3 py-2")
        const who = (
          <>
            <Avatar name={p.name} src={p.photo} className={low ? "size-7 text-xs" : "size-9 text-sm"} />
            <span className="min-w-0 flex-1">
              <span className={cn("block leading-snug", low ? "text-[13px]" : "text-[13.5px] font-medium")}>
                <PersonName name={p.name} />
              </span>
              <span className="text-muted block text-[12px] leading-snug">{low ? note || unit : unit}</span>
            </span>
            {note && !low ? <span className={cn("shrink-0 text-[12.5px] font-semibold", TONE[g.key])}>{note}</span> : null}
          </>
        )
        return (
          <li key={p.id}>
            {open ? (
              <Link href={`/work/time?person=${p.id}`} className={cn(row, "hover:bg-selected transition-colors")}>
                {who}
                <LinkPending className="inset-x-2" />
              </Link>
            ) : (
              <span className={row}>{who}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
