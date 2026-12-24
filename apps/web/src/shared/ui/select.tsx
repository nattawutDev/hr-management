"use client"

import { Check, ChevronDown, Search, X } from "lucide-react"
import { type InvalidEvent, type KeyboardEvent, type ReactNode, type RefObject, useEffect, useId, useMemo, useRef, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "./avatar"
import type { Option, Options } from "./options"
import { useListPopup } from "./use-list-popup"

const toOption = (o: string | Option): Option => (typeof o === "string" ? { value: o, label: o } : o)
const flat = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim()
const find = (options: Option[], q: string) => {
  const words = flat(q).split(" ").filter(Boolean)
  return words.length ? options.filter((o) => words.every((w) => flat(`${o.label} ${o.hint ?? ""} ${o.group ?? ""}`).includes(w))) : options
}
/** From this many rows a list is searched, not read. */
const SEARCHED = 9
/** At most three short answers stand side by side instead of behind a list: one press, nothing hidden. */
const sideBySide = (o: Option[]) => o.length > 1 && o.length <= 3 && o.every((x) => !x.hint && x.photo === undefined && x.label.length <= 16) && o.reduce((a, x) => a + x.label.length, 0) <= 36

interface SelectProps {
  options: Options
  /** The field's name in its form. */
  name?: string
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  /** Said in the field while nothing is chosen. */
  placeholder?: string
  /** With a placeholder: offer the empty choice again, by this name ("ทั้งหมด"). */
  clear?: string
  required?: boolean
  disabled?: boolean
  /** Said to a screen reader where no `<label>` stands around the field, and at the head of the phone's sheet. */
  label?: string
  /** What may be typed in the list's search. */
  search?: string
  /** Up to three short answers are shown side by side (forms; not filters or the cells of a table). */
  segments?: boolean
  /** The look of the field: border, height, text. */
  className?: string
  /** Its place in the layout: width, flex. */
  wrap?: string
}

/**
 * Every choice from a list in the system (the lead, 24 Dec 2026, of the browser's own list with 218 names in it: "แบบนี้
 * ทั้งเว็บอ่ะ ดูโคตรยาก ผมขอให้แก้ไขทั้งหมดด่วน เอาแบบ best uxui"); no page draws a `<select>` of its own. A long list is
 * searched as one types; a person shows their face, name, post and unit; the row chosen is ticked and in view when the
 * list opens. On a phone the list is a sheet from the foot of the screen. Arrow keys, Home, End, Enter, Esc and typing
 * work as they do on the browser's.
 *
 * A real `<select>` lies unseen under the field and carries the value: the form sends the same thing it always did, a
 * required field is refused by the browser as before, and a script that sets it still works.
 */
export function Select({ options: given, name, value, defaultValue, onChange, placeholder, clear, required, disabled, label, search, segments, className, wrap = "w-full" }: SelectProps) {
  const options = useMemo(() => given.map(toOption), [given])
  // as the browser's: a value the list does not have stands for the first choice, or for none where a placeholder says so
  const fit = (v: string | undefined): string => (v !== undefined && options.some((o) => o.value === v) ? v : placeholder === undefined ? (options[0]?.value ?? "") : "")
  const first = value ?? defaultValue
  const [own, setOwn] = useState(first)
  const [refused, setRefused] = useState(false)
  const now = fit(value ?? own)
  const chosen = options.find((o) => o.value === now)
  const real = useRef<HTMLSelectElement>(null)
  const field = useRef<HTMLButtonElement>(null)

  const choose = (v: string) => {
    setOwn(v)
    setRefused(false)
    if (v !== now) onChange?.(v)
  }
  /** A required field left empty: said under the field, where the browser would point at a field nobody sees. */
  const refuse = (e: InvalidEvent<HTMLSelectElement>) => {
    e.preventDefault()
    setRefused(true)
    const one = [...(e.currentTarget.form?.elements ?? [])].find((x) => x instanceof HTMLElement && "validity" in x && !(x as HTMLInputElement).validity.valid && (x as HTMLInputElement).willValidate)
    if (one === e.currentTarget) setTimeout(() => (field.current?.focus(), field.current?.scrollIntoView({ block: "center", behavior: "smooth" })))
  }

  // a form put back to how it came (a refusal does that) puts the field back too; the event comes before the reset
  const start = useRef(first)
  const held = useRef(value)
  useEffect(() => {
    held.current = value
  })
  useEffect(() => {
    const form = real.current?.form
    if (!form) return
    const onReset = () =>
      setTimeout(() => {
        const v = held.current ?? start.current
        setOwn(v)
        setRefused(false)
        // left as it is when the list has no such value: the next drawing sets it
        if (real.current && v !== undefined && [...real.current.options].some((o) => o.value === v)) real.current.value = v
      })
    form.addEventListener("reset", onReset)
    return () => form.removeEventListener("reset", onReset)
  }, [])

  const hidden = (
    <select ref={real} name={name} value={now} required={required} disabled={disabled} onChange={(e) => choose(e.target.value)} onInvalid={refuse} onFocus={() => field.current?.focus()} tabIndex={-1} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0">
      {placeholder !== undefined && !options.some((o) => o.value === "") ? <option value="">{placeholder}</option> : null}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )

  if (segments && sideBySide(options))
    return (
      <span className={cn("relative block min-w-0", wrap)}>
        {/* first, so that a press on the label's words reaches it and not an answer */}
        {hidden}
        <span role="radiogroup" aria-label={label} className={cn("bg-surface-muted rounded-control flex p-1", disabled && "text-idle")}>
          {options.map((o, i) => {
            const on = o.value === now
            return (
              <button
                key={o.value}
                ref={on || (!chosen && i === 0) ? field : undefined}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={disabled}
                tabIndex={on || (!chosen && i === 0) ? 0 : -1}
                onClick={() => choose(o.value)}
                onKeyDown={(e) => {
                  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
                  if (!step) return
                  e.preventDefault()
                  const at = (i + step + options.length) % options.length
                  choose(options[at]!.value)
                  ;(e.currentTarget.parentElement?.children[at] as HTMLElement | undefined)?.focus()
                }}
                className={cn("min-h-8 flex-1 cursor-pointer rounded-[8px] px-3 py-1 text-[13.5px] font-semibold transition-colors disabled:cursor-default", on ? "bg-surface text-primary shadow-soft" : "text-muted hover:text-ink")}
              >
                {o.label}
              </button>
            )
          })}
        </span>
      </span>
    )

  return (
    <span className={cn("relative block min-w-0", wrap)}>
      <Listed options={clear !== undefined ? [{ value: "", label: clear }, ...options] : options} now={now} chosen={chosen} field={field} placeholder={placeholder} disabled={disabled} label={label} search={search} className={cn(className, refused && "border-danger-dot!")} choose={choose} />
      {hidden}
      {refused ? (
        <span role="alert" className="text-danger mt-1 block text-xs font-medium">
          เลือกจากรายการก่อน
        </span>
      ) : null}
    </span>
  )
}

function Listed({ options, now, chosen, field, placeholder, disabled, label, search, className, choose }: { options: Option[]; now: string; chosen?: Option; field: RefObject<HTMLButtonElement | null>; placeholder?: string; disabled?: boolean; label?: string; search?: string; className?: string; choose: (v: string) => void }) {
  const id = useId()
  const pop = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const typed = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState("")
  const [at, setAt] = useState(0)
  const searched = options.length >= SEARCHED
  const shown = useMemo(() => find(options, q), [options, q])
  const { open, setOpen, close } = useListPopup(field, pop, () => {
    list.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "center" })
    // on a touch screen the keyboard would cover the list before it has been seen
    if (searched && !matchMedia("(pointer: coarse)").matches) {
      typed.current?.focus({ preventScroll: true })
      typed.current?.setSelectionRange(99, 99)
    } else list.current?.focus({ preventScroll: true })
  })

  const show = (first = "") => {
    if (disabled) return
    setQ(first)
    setAt(first ? 0 : Math.max(0, options.findIndex((o) => o.value === now)))
    setOpen(true)
  }
  const back = () => {
    close()
    field.current?.focus({ preventScroll: true })
  }
  const take = (o: Option | undefined) => {
    if (!o) return
    choose(o.value)
    back()
  }
  const move = (to: number) => {
    const next = Math.max(0, Math.min(shown.length - 1, to))
    setAt(next)
    list.current?.querySelector(`[data-at="${next}"]`)?.scrollIntoView({ block: "nearest" })
  }
  /** Typing on a short list goes to the next row that begins with the letter, as the browser's does. */
  const jump = (letter: string) => {
    const turn = shown.map((_, i) => (at + 1 + i) % shown.length)
    const hit = turn.find((i) => flat(shown[i]!.label).startsWith(letter.toLowerCase()))
    if (hit !== undefined) move(hit)
  }
  const onKeys = (e: KeyboardEvent) => {
    // a letter still being composed is not a key of the list
    if (e.nativeEvent.isComposing) return
    const page = { ArrowDown: at + 1, ArrowUp: at - 1, PageDown: at + 8, PageUp: at - 8 }[e.key] ?? (searched ? undefined : { Home: 0, End: shown.length - 1 }[e.key])
    if (page !== undefined) {
      e.preventDefault()
      return move(page)
    }
    if (e.key === "Enter" || (e.key === " " && !searched)) {
      e.preventDefault()
      return take(shown[at])
    }
    if (e.key === "Escape") {
      // this list only, not the panel or the dialog it stands in
      e.preventDefault()
      e.stopPropagation()
      return back()
    }
    if (e.key === "Tab") return back()
    if (!searched && e.key.length === 1 && !e.metaKey && !e.ctrlKey) jump(e.key)
  }

  return (
    <>
      <button
        ref={field}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-label={label}
        disabled={disabled}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (open) return
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault()
            show()
          } else if (searched && e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey) {
            e.preventDefault()
            show(e.key)
          }
        }}
        className={cn("flex w-full min-w-0 cursor-pointer items-center gap-2 text-left disabled:bg-surface-muted! disabled:text-idle disabled:cursor-default", className, open && "border-primary!")}
      >
        {chosen?.photo !== undefined ? <Avatar name={chosen.label} src={chosen.photo} className="-my-1 size-7 text-xs" /> : null}
        <span className="min-w-0 flex-1 truncate">
          {chosen ? (
            <>
              {chosen.label}
              {chosen.hint ? <span className="text-muted"> · {chosen.hint}</span> : null}
            </>
          ) : (
            <span className="text-muted">{placeholder ?? " "}</span>
          )}
        </span>
        <ChevronDown className={cn("text-muted size-4 shrink-0 transition-transform duration-150", open && "rotate-180")} aria-hidden />
      </button>
      {/* a press in here is not a press on the label around the field */}
      <div ref={pop} popover="manual" className="picker" onClick={(e) => e.preventDefault()} onKeyDown={onKeys}>
        {open ? (
          <>
            <PickerHead label={label ?? placeholder} close={back} />
            {searched ? (
              <SearchLine>
                <input
                  ref={typed}
                  type="text"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value)
                    setAt(0)
                    if (list.current) list.current.scrollTop = 0
                  }}
                  placeholder={search ?? "พิมพ์เพื่อค้นหา"}
                  aria-label={search ?? "พิมพ์เพื่อค้นหา"}
                  role="searchbox"
                  aria-controls={id}
                  aria-activedescendant={shown.length ? `${id}-${at}` : undefined}
                  autoComplete="off"
                  spellCheck={false}
                  className="min-w-0 flex-1 bg-transparent text-[14px] outline-none max-sm:text-[16px]"
                />
                <span className="text-muted shrink-0 text-xs tabular-nums" aria-live="polite">
                  {q ? `${shown.length} จาก ${options.length}` : options.length}
                </span>
              </SearchLine>
            ) : null}
            <Rows id={id} list={list} rows={shown} at={at} setAt={setAt} now={now} take={take} label={label} none={`ไม่พบ “${q.trim()}” ลองพิมพ์ให้สั้นลง`} />
          </>
        ) : null}
      </div>
    </>
  )
}

// ── what the two kinds of list share ────────────────────────────────────────────────────────────────────────────────

/** The name and the way out at the head of a phone's sheet; the calendar of `DateField` has it too. */
export function PickerHead({ label, close }: { label?: string; close: () => void }) {
  return (
    <div className="picker-head">
      <span className="min-w-0 flex-1 truncate font-semibold">{label ?? "เลือกรายการ"}</span>
      <button type="button" onClick={close} aria-label="ปิดรายการ" className="text-muted hover:bg-surface-muted -mr-2 grid size-10 cursor-pointer place-items-center rounded-full">
        <X className="size-5" aria-hidden />
      </button>
    </div>
  )
}

function SearchLine({ children }: { children: ReactNode }) {
  return (
    <div className="border-line flex shrink-0 items-center gap-2.5 border-b px-3.5 py-2.5">
      <Search className="text-muted size-4 shrink-0" aria-hidden />
      {children}
    </div>
  )
}

function Rows({ id, list, rows, at, setAt, now, take, label, none }: { id: string; list: RefObject<HTMLUListElement | null>; rows: Option[]; at: number; setAt: (i: number) => void; now: string; take: (o: Option) => void; label?: string; none: string }) {
  if (!rows.length) return <p className="text-muted px-4 py-6 text-center text-[13.5px]">{none}</p>
  return (
    <ul ref={list} id={id} role="listbox" aria-label={label} tabIndex={-1} aria-activedescendant={`${id}-${at}`} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 outline-none">
      {rows.map((o, i) => {
        const on = o.value === now
        return [
          o.group && o.group !== rows[i - 1]?.group ? (
            <li key={`g-${o.group}-${i}`} role="presentation" className="text-muted bg-surface sticky -top-1.5 z-10 px-2.5 pt-2.5 pb-1 text-xs font-semibold">
              {o.group}
            </li>
          ) : null,
          <li
            key={o.value}
            id={`${id}-${i}`}
            data-at={i}
            role="option"
            aria-selected={on}
            onPointerMove={(e) => (e.movementX || e.movementY) && i !== at && setAt(i)}
            onClick={() => take(o)}
            className={cn("rounded-control flex min-h-10 cursor-pointer items-center gap-2.5 px-2.5 py-1.5 text-[14px] leading-[1.45] max-sm:min-h-12", i === at && "bg-surface-muted", on && "bg-selected! text-primary font-semibold")}
          >
            {o.photo !== undefined ? <Avatar name={o.label} src={o.photo} className="size-9 text-sm" /> : null}
            <span className="min-w-0 flex-1">
              <span className={cn("block", o.hint && "font-medium", on && "font-semibold")}>{o.label}</span>
              {o.hint ? <span className="text-muted block text-[12.5px] font-normal">{o.hint}</span> : null}
            </span>
            {o.count !== undefined ? <span className="text-muted shrink-0 text-xs font-normal tabular-nums">{o.count}</span> : null}
            {on ? <Check className="text-primary size-4 shrink-0" aria-hidden /> : null}
          </li>,
        ]
      })}
    </ul>
  )
}

/** A line to type in that offers what is usually written there; anything else may be typed (a rank for a prefix). */
export function SuggestInput({ options: given, value, onChange, label, className, wrap = "w-full", ...rest }: { options: readonly string[]; value: string; onChange: (v: string) => void; label?: string; className?: string; wrap?: string; placeholder?: string; disabled?: boolean; maxLength?: number }) {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [at, setAt] = useState(-1)
  const [q, setQ] = useState("")
  const options = useMemo(() => given.map(toOption), [given])
  const shown = useMemo(() => find(options, q), [options, q])
  const { open, setOpen, close } = useListPopup(field, pop, undefined, false)
  const show = () => {
    // opened on what is already written, every offer is shown; the list narrows once something is typed
    setQ("")
    setAt(-1)
    setOpen(true)
  }
  const take = (o: Option) => {
    onChange(o.value)
    close()
    field.current?.focus({ preventScroll: true })
  }
  return (
    <span className={cn("relative block min-w-0", wrap)}>
      <input
        {...rest}
        ref={field}
        value={value}
        role="combobox"
        aria-expanded={open && shown.length > 0}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={open && at >= 0 ? `${id}-${at}` : undefined}
        aria-label={label}
        autoComplete="off"
        onClick={() => (open ? undefined : show())}
        onChange={(e) => {
          onChange(e.target.value)
          if (!open) show()
          setQ(e.target.value)
          setAt(-1)
        }}
        onBlur={(e) => {
          if (!pop.current?.contains(e.relatedTarget)) close()
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault()
            if (!open) return show()
            setAt((i) => Math.max(0, Math.min(shown.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))))
          } else if (e.key === "Enter" && open && at >= 0) {
            e.preventDefault()
            take(shown[at]!)
          } else if (e.key === "Escape" && open) {
            e.preventDefault()
            e.stopPropagation()
            close()
          }
        }}
        className={cn("pr-9", className)}
      />
      <ChevronDown className="text-muted pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" aria-hidden />
      <div ref={pop} popover="manual" className="picker" onClick={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} hidden={open && !shown.length}>
        {open && shown.length ? <Rows id={id} list={list} rows={shown} at={at} setAt={setAt} now={value} take={take} label={label} none="" /> : null}
      </div>
    </span>
  )
}
