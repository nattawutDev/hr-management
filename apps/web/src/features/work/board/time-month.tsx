"use client"

import type { BoardDayDto } from "@mofhr/contracts"
import { CalendarDays, Rows3 } from "lucide-react"
import { type ReactNode, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { DayList } from "./day-list"
import type { Span } from "./day-parts"
import { MonthCalendar } from "./month-calendar"

const VIEWS = [
  { key: "month", label: "ปฏิทินเดือน", Icon: CalendarDays },
  { key: "list", label: "แถบเวลารายวัน", Icon: Rows3 },
] as const

/**
 * A person's month in two views: a calendar of the month, the first one shown (the lead, 22 Dec 2026: "ทำให้ view
 * แบบเดือนได้"), and the days as bars on the hours. `head` sits on the left of the switch (the panel's month and its
 * arrows). The view chosen stays while the panel steps to another person or month.
 */
export function TimeMonth({ head, ...p }: { head?: ReactNode; days: BoardDayDto[]; axis: Span; round: Span; lunch: Span; now?: number; legend: { code: string; name: string }[]; today: string }) {
  const [view, setView] = useState<(typeof VIEWS)[number]["key"]>("month")
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        {head}
        <div role="tablist" aria-label="มุมมอง" className="bg-surface-muted ml-auto inline-flex gap-0.5 rounded-full p-1">
          {VIEWS.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={view === key}
              onClick={() => setView(key)}
              className={cn("inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors", view === key ? "bg-surface text-primary shadow-sm" : "text-ink-2 hover:text-ink")}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </div>
      {view === "month" ? <MonthCalendar days={p.days} axis={p.axis} round={p.round} lunch={p.lunch} now={p.now} today={p.today} /> : <DayList {...p} />}
    </div>
  )
}
