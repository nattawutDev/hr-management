import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"

/**
 * An A4 sheet of official paper, drawn to scale (see `.paper` in globals.css). Used for the documents of a step and
 * for the certified e-record form. The sheet carries nothing a real paper would not (the lead, 11 Dec 2026: the
 * documents are to look like the real ones; the "ตัวอย่าง" watermark went). What is invented on it is said beside
 * the sheet, not on it.
 */
export function Paper({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("paper", className)}>{children}</div>
}

export function PaperPage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("paper-page", className)}>
      {children}
    </div>
  )
}

/**
 * The government Garuda (feet not raised), 3 cm high on an external letter, an order and an announcement, 1.5 cm on a
 * memorandum. The artwork is the one the MFA project uses (Wikimedia Commons, "Thai government Garuda emblem
 * (Version 5)").
 */
export function Garuda({ size = "letter", className }: { size?: "letter" | "memo"; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a static emblem scaled by the page's own centimetre
  return <img src="/brand/garuda.svg" alt="ตราครุฑ" data-size={size} className={cn("paper-garuda", className)} />
}

/** [mock] A signature in ink: a drawn flourish, the same for everyone, so that a signed paper looks signed. */
export function SignatureMark({ seed = 0 }: { seed?: number }) {
  const marks = [
    "M6 34c8-14 14-24 19-22 6 2-7 24-2 25 6 1 11-22 18-21 5 1-4 17 1 18 6 1 9-14 15-13 4 1-1 10 3 11 7 1 12-9 20-12 9-3 22 1 34-2",
    "M5 30c10-2 16-18 22-17 5 1-6 22 0 23 7 1 8-20 16-19 6 1-3 15 3 16 8 1 9-17 17-15 5 1 0 11 5 12 9 1 15-12 26-10 8 1 14 4 22 2",
    "M8 36c5-12 9-26 15-25 7 1-3 19 3 21 6 2 9-18 16-17 6 1-2 14 4 15 5 1 8-9 13-9 5 0 2 8 7 8 9 0 14-13 25-13 8 0 13 6 22 4",
  ]
  return (
    <svg viewBox="0 0 120 44" className="paper-ink" aria-hidden>
      <path d={marks[seed % marks.length]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** The registry's receiving stamp (Regulation on Correspondence, clause 37): office, number, date, time. */
export function ReceiptStamp({ office, no, date, time }: { office: string; no: string; date: string; time: string }) {
  return (
    <div className="paper-stamp" role="img" aria-label={`ตรารับหนังสือ ${office} เลขรับ ${no} วันที่ ${date}`}>
      <b>{office}</b>
      เลขรับ <span>{no}</span>
      <br />
      วันที่ <span>{date}</span>
      <br />
      เวลา <span>{time}</span>
    </div>
  )
}
