"use client"

import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { type InvalidEvent, type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { BE, MONTHS, MONTHS_SHORT, beText, daysIn, firstWeekday, isoOf, readDate, todayIso } from "@/shared/lib/thai-date"
import { PickerHead } from "./select"
import { useListPopup } from "./use-list-popup"

interface DateFieldProps {
  /** The field's name in its form; what is sent is YYYY-MM-DD, or YYYY-MM with `month`. */
  name?: string
  value?: string
  defaultValue?: string
  onChange?: (iso: string) => void
  min?: string
  max?: string
  required?: boolean
  disabled?: boolean
  /** Asks for a month and a year only. */
  month?: boolean
  /** Said to a screen reader where no `<label>` stands around the field, and at the head of the phone's sheet. */
  label?: string
  /** The form's own rule finds the day wrong; the form says why. */
  invalid?: boolean
  /** The look of the field: border, height, text. */
  className?: string
  wrap?: string
}

const WEEK = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"]
const shift = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
/** The same day some months on, or the month's last where it is shorter. */
const shiftMonth = (iso: string, n: number) => {
  const [y, m, d] = iso.split("-").map(Number)
  const at = y! * 12 + m! - 1 + n
  const [ny, nm] = [Math.floor(at / 12), (at % 12) + 1]
  return isoOf(ny, nm, Math.min(d ?? 1, daysIn(ny, nm)))
}

/**
 * Every day asked for in the system, written as the office writes one: "24 ธ.ค. 2569" (the check of the screens, 24 Dec
 * 2026: the browser's own field said 24/12/2026 under a line that said 2569, and whoever filled it in had to take 543
 * off in their head). A press opens a calendar in years of the Buddhist Era; a day may also be typed, in any of the ways
 * `readDate` knows. The month's name leads to its months, and the year to twelve years at a time, for a date long ago.
 *
 * As with `Select`, the browser's own field lies unseen underneath and carries the value: a form sends what it always
 * did, `required`, `min` and `max` still refuse, and a script that sets it still works.
 */
export function DateField({ name, value, defaultValue, onChange, min, max, required, disabled, month = false, label, invalid, className, wrap = "w-full" }: DateFieldProps) {
  const id = useId()
  const first = value ?? defaultValue ?? ""
  const [own, setOwn] = useState(first)
  const now = value ?? own
  /** What is being typed; null while the field shows its day. */
  const [typed, setTyped] = useState<string | null>(null)
  /** Typed, and no day that may be sent: the form is refused until it is put right. */
  const [bad, setBad] = useState<string | null>(null)
  const [refused, setRefused] = useState<string | null>(null)
  const [at, setAt] = useState(first)
  const [moved, setMoved] = useState(false)
  const box = useRef<HTMLSpanElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const real = useRef<HTMLInputElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const { open, setOpen, close } = useListPopup(box, pop, undefined, true, true)

  const outside = (iso: string) => (!!min && iso < min) || (!!max && iso > max)
  const range = min && max ? `เลือกได้ตั้งแต่ ${beText(min)} ถึง ${beText(max)}` : min ? `เลือกได้ตั้งแต่ ${beText(min)} เป็นต้นไป` : max ? `เลือกได้ไม่เกิน ${beText(max)}` : null
  const thing = month ? "เดือน" : "วันที่"

  const choose = (v: string) => {
    setOwn(v)
    setTyped(null)
    setBad(null)
    setRefused(null)
    if (v !== now) onChange?.(v)
  }
  const take = (v: string) => {
    if (outside(v)) return
    choose(v)
    close()
  }
  /** What was typed becomes the day, or is said to be none. Answers whether the field is in order. */
  const commit = (): boolean => {
    if (typed === null) return true
    if (!typed.trim()) {
      choose("")
      return true
    }
    const v = readDate(typed, month)
    if (v && !outside(v)) {
      choose(v)
      return true
    }
    setBad(v ? range : `อ่าน${thing}ไม่ออก พิมพ์แบบ ${month ? "12/2569" : "24/12/2569"} หรือเลือกจากปฏิทิน`)
    return false
  }
  const show = () => {
    if (disabled || open) return
    const today = todayIso().slice(0, month ? 7 : 10)
    setAt(now || (outside(today) ? (max && today > max ? max : min!) : today))
    setMoved(false)
    setOpen(true)
  }
  const move = (to: string) => {
    if (outside(month ? to.slice(0, 7) : to)) return
    setAt(month ? to.slice(0, 7) : to)
    setMoved(true)
  }

  const onKeys = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === "Escape" && open) {
      e.preventDefault()
      e.stopPropagation()
      return close()
    }
    if (e.key === "Enter" && (open || typed !== null)) {
      // the day first, the form after: this press does not send it
      e.preventDefault()
      if (typed !== null) return void (commit() && close())
      return take(at)
    }
    if (!open) {
      if (e.key === "ArrowDown") {
        e.preventDefault()
        show()
      }
      return
    }
    const day = month ? `${at}-01` : at
    const to = {
      ArrowDown: () => (month ? shiftMonth(day, 3) : shift(day, 7)),
      ArrowUp: () => (month ? shiftMonth(day, -3) : shift(day, -7)),
      PageDown: () => shiftMonth(day, month ? 12 : 1),
      PageUp: () => shiftMonth(day, month ? -12 : -1),
      // the caret's own keys while something is being typed
      ...(typed === null ? { ArrowRight: () => (month ? shiftMonth(day, 1) : shift(day, 1)), ArrowLeft: () => (month ? shiftMonth(day, -1) : shift(day, -1)) } : {}),
    }[e.key]
    if (to) {
      e.preventDefault()
      move(to())
    }
  }

  const refuse = (e: InvalidEvent<HTMLInputElement>) => {
    e.preventDefault()
    const el = e.currentTarget
    setRefused(el.validity.valueMissing ? `ใส่${thing}ก่อน` : range)
    const one = [...(el.form?.elements ?? [])].find((x) => x instanceof HTMLElement && "validity" in x && !(x as HTMLInputElement).validity.valid && (x as HTMLInputElement).willValidate)
    if (one === el) setTimeout(() => (field.current?.focus(), field.current?.scrollIntoView({ block: "center", behavior: "smooth" })))
  }
  useEffect(() => real.current?.setCustomValidity(bad ?? ""), [bad])

  // a form put back to how it came puts the field back too, as `Select` does
  const start = useRef(first)
  useEffect(() => {
    const form = real.current?.form
    if (!form) return
    const onReset = () =>
      setTimeout(() => {
        setOwn(start.current)
        setTyped(null)
        setBad(null)
        setRefused(null)
      })
    form.addEventListener("reset", onReset)
    return () => form.removeEventListener("reset", onReset)
  }, [])

  const problem = bad ?? refused
  return (
    <span className={cn("block min-w-0", wrap)}>
      <span ref={box} className="relative block">
        <input
          ref={field}
          type="text"
          // a touch screen opens the calendar, not the keyboard over it
          inputMode="none"
          value={typed ?? beText(now)}
          placeholder={`เลือก${thing}`}
          disabled={disabled}
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={id}
          aria-invalid={invalid || !!problem || undefined}
          aria-required={required}
          aria-describedby={problem ? `${id}-why` : undefined}
          autoComplete="off"
          spellCheck={false}
          maxLength={24}
          onClick={show}
          onKeyDown={onKeys}
          onChange={(e) => {
            setTyped(e.target.value)
            setBad(null)
            setRefused(null)
            const v = readDate(e.target.value, month)
            if (v && !outside(v)) setAt(v)
          }}
          onBlur={() => {
            commit()
            close()
          }}
          className={cn(className, "pr-9! tabular-nums", problem && "border-danger-dot!")}
        />
        <CalendarDays className={cn("pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2", disabled ? "text-faint" : "text-muted")} aria-hidden />
        <input
          ref={real}
          type={month ? "month" : "date"}
          name={name}
          value={now}
          min={min}
          max={max}
          required={required}
          disabled={disabled}
          onChange={(e) => choose(e.target.value)}
          onInvalid={refuse}
          onFocus={() => field.current?.focus()}
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0"
        />
      </span>
      {/* a press in here is not a press on the label around the field, and leaves the field its focus */}
      <div ref={pop} id={id} popover="manual" role="dialog" aria-label={label ?? "ปฏิทิน"} className="picker" onClick={(e) => e.preventDefault()} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>
        {open ? (
          <>
            <PickerHead label={label ?? `เลือก${thing}`} close={close} />
            <Calendar at={at} now={now} month={month} min={min} max={max} take={take} />
            <div className="border-line flex items-center gap-3 border-t px-3 py-2 text-[13px]">
              <Foot today={month ? todayIso().slice(0, 7) : todayIso()} outside={outside} take={take} month={month} />
              {range ? <span className="text-muted min-w-0 flex-1 text-xs leading-[1.5]">{range}</span> : <span className="flex-1" />}
              {!required && now ? (
                <button
                  type="button"
                  onClick={() => {
                    choose("")
                    close()
                  }}
                  className="text-ink-2 hover:bg-surface-muted rounded-control h-9 shrink-0 cursor-pointer px-2.5 font-semibold"
                >
                  ล้าง
                </button>
              ) : null}
            </div>
            <span className="sr-only" aria-live="polite">
              {moved ? beText(at) : ""}
            </span>
          </>
        ) : null}
      </div>
      {problem ? (
        <span id={`${id}-why`} role="alert" className="text-danger mt-1 block text-xs font-medium">
          {problem}
        </span>
      ) : null}
    </span>
  )
}

function Foot({ today, outside, take, month }: { today: string; outside: (iso: string) => boolean; take: (iso: string) => void; month: boolean }) {
  if (outside(today)) return null
  return (
    <button type="button" onClick={() => take(today)} className="text-primary hover:bg-selected rounded-control h-9 shrink-0 cursor-pointer px-2.5 font-semibold">
      {month ? "เดือนนี้" : "วันนี้"}
    </button>
  )
}

/** The calendar itself: a month's days, a year's months, or twelve years, one step up at each press of the heading. */
function Calendar({ at, now, month, min, max, take }: { at: string; now: string; month: boolean; min?: string; max?: string; take: (iso: string) => void }) {
  const [y0, m0] = at.split("-").map(Number) as [number, number]
  const [seen, setSeen] = useState(at)
  const [view, setView] = useState({ y: y0, m: m0 })
  const [level, setLevel] = useState<"days" | "months" | "years">(month ? "months" : "days")
  // the field was typed in, or the arrow keys moved: show where that is
  if (seen !== at) {
    setSeen(at)
    setView({ y: y0, m: m0 })
    setLevel(month ? "months" : "days")
  }
  const today = todayIso()
  const { y, m } = view
  // twelve years, most of them behind: a day long ago is asked for more often than one far ahead
  const from = y - 9
  const step = (n: number) => setView(level === "days" ? { y: m + n < 1 ? y - 1 : m + n > 12 ? y + 1 : y, m: ((m + n + 11) % 12) + 1 } : level === "months" ? { y: y + n, m } : { y: y + n * 12, m })
  /** Whether nothing from one day to another may be picked. */
  const off = (a: string, b = a) => (!!min && b < min) || (!!max && a > max)

  const cell = "rounded-control h-11 cursor-pointer text-[14px] transition-colors disabled:cursor-default disabled:text-faint enabled:hover:bg-surface-muted"
  const on = "bg-primary! text-primary-fg! font-semibold"
  return (
    <div className="flex min-h-0 flex-col gap-1 overflow-y-auto p-3 sm:w-[300px]">
      <div className="flex items-center gap-1">
        <Turn label={level === "days" ? "เดือนก่อน" : level === "months" ? "ปีก่อน" : "12 ปีก่อนหน้า"} onClick={() => step(-1)}>
          <ChevronLeft className="size-5" aria-hidden />
        </Turn>
        <button type="button" onClick={() => setLevel(level === "days" ? "months" : "years")} disabled={level === "years"} aria-live="polite" className="rounded-control enabled:hover:bg-surface-muted mx-auto inline-flex h-10 items-center gap-1 px-3 text-[15px] font-semibold enabled:cursor-pointer">
          {level === "days" ? `${MONTHS[m - 1]} ${y + BE}` : level === "months" ? `พ.ศ. ${y + BE}` : `พ.ศ. ${from + BE} – ${from + BE + 11}`}
          {level === "years" ? null : <ChevronDown className="text-muted size-4" aria-hidden />}
        </button>
        <Turn label={level === "days" ? "เดือนถัดไป" : level === "months" ? "ปีถัดไป" : "12 ปีถัดไป"} onClick={() => step(1)}>
          <ChevronRight className="size-5" aria-hidden />
        </Turn>
      </div>
      {level === "days" ? (
        <div className="grid grid-cols-7 text-center">
          {WEEK.map((w, i) => (
            <span key={w} className={cn("text-muted py-1 text-xs font-medium", i > 4 && "font-normal")} aria-hidden>
              {w}
            </span>
          ))}
          {Array.from({ length: daysIn(y, m) }, (_, i) => {
            const iso = isoOf(y, m, i + 1)
            return (
              <button
                key={iso}
                type="button"
                tabIndex={-1}
                disabled={off(iso)}
                onClick={() => take(iso)}
                aria-label={beText(iso)}
                aria-current={iso === today ? "date" : undefined}
                aria-pressed={iso === now}
                style={i === 0 ? { gridColumnStart: firstWeekday(y, m) + 1 } : undefined}
                className={cn("mx-auto grid size-10 cursor-pointer place-items-center rounded-full text-[14px] tabular-nums transition-colors disabled:cursor-default disabled:text-faint sm:size-9", iso === today && "text-primary font-semibold ring-1 ring-lavender-300", iso === at && "bg-selected", iso !== now && "enabled:hover:bg-surface-muted", iso === now && on)}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1 pt-1">
          {level === "months"
            ? MONTHS_SHORT.map((name, i) => {
                const iso = `${y}-${String(i + 1).padStart(2, "0")}`
                return (
                  <button
                    key={name}
                    type="button"
                    tabIndex={-1}
                    disabled={month ? off(iso) : off(`${iso}-01`, `${iso}-31`)}
                    aria-label={`${MONTHS[i]} ${y + BE}`}
                    onClick={() => {
                      if (month) return take(iso)
                      setView({ y, m: i + 1 })
                      setLevel("days")
                    }}
                    className={cn(cell, iso === at.slice(0, 7) && "bg-selected text-primary font-semibold", iso === now.slice(0, 7) && on)}
                  >
                    {name}
                  </button>
                )
              })
            : Array.from({ length: 12 }, (_, i) => from + i).map((yy) => (
                <button
                  key={yy}
                  type="button"
                  tabIndex={-1}
                  disabled={off(`${yy}-01`, `${yy}-12-31`)}
                  onClick={() => {
                    setView({ y: yy, m })
                    setLevel("months")
                  }}
                  className={cn(cell, "tabular-nums", yy === y && "bg-selected text-primary font-semibold")}
                >
                  {yy + BE}
                </button>
              ))}
        </div>
      )}
    </div>
  )
}

function Turn({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" tabIndex={-1} aria-label={label} onClick={onClick} className="text-ink-2 hover:bg-surface-muted grid size-10 shrink-0 cursor-pointer place-items-center rounded-full">
      {children}
    </button>
  )
}
