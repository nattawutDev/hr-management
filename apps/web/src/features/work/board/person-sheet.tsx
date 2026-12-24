import type { PersonMonthDto, RoleKey } from "@mofhr/contracts"
import { ChevronLeft, ChevronRight, FileText, Plus, X } from "lucide-react"
import Link from "next/link"
import { can } from "@/features/shell/role-views"
import { api } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { LinkButton } from "@/shared/ui/button"
import { PersonName } from "@/shared/ui/person-name"
import { SheetFrame } from "./sheet-frame"
import { Delta, FILL, INK } from "./system-board"
import { TimeMonth } from "./time-month"

/** A round arrow of the panel: a link, or a dimmed button at either end. */
function Arrow({ href, dir, label, small }: { href: string | null; dir: "prev" | "next"; label: string; small?: boolean }) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight
  const box = cn("border-line inline-flex items-center justify-center rounded-full border", small ? "size-7" : "size-9")
  return href ? (
    <Link href={href} scroll={false} aria-label={label} data-tip={label} className={cn(box, "text-ink hover:bg-surface-muted transition-colors")}>
      <Icon className="size-4" aria-hidden />
    </Link>
  ) : (
    <span className={cn(box, "text-faint opacity-60")} aria-hidden>
      <Icon className="size-4" />
    </span>
  )
}

/**
 * One person's month of time and leave, beside the time or leave page (the lead's reference of 22 Dec 2026): who they
 * are, six figures against the month before, the requests to correct their time still open, then the month day by day.
 * The arrows step through the people the role looks after in the order of today's roster, and through the months.
 */
export async function PersonSheet({ base, id, month, role }: { base: string; id: string; month?: string; role: RoleKey }) {
  const m = await api<PersonMonthDto>(`/boards/time/person/${encodeURIComponent(id)}${month ? `?month=${encodeURIComponent(month)}` : ""}`).catch(() => null)
  if (!m) {
    return (
      <SheetFrame close={base} label="ไม่พบบุคลากร">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
          <p className="text-[16px] font-semibold">ไม่พบบุคลากรนี้ในรายชื่อที่คุณดูแล</p>
          <LinkButton href={base}>ปิดแผงนี้</LinkButton>
        </div>
      </SheetFrame>
    )
  }
  const at = (person: string, mo: string | null) => `${base}?person=${person}${mo ? `&month=${mo}` : ""}`
  const keep = m.month.next === null ? null : m.month.key
  return (
    <SheetFrame close={base} label={`เวลาปฏิบัติราชการและการลาของ ${m.person.name}`}>
      <div className="border-line bg-surface/90 sticky top-0 z-10 flex items-center gap-2 border-b px-6 py-3 backdrop-blur-md">
        {m.at.total > 1 ? (
          <>
            <Arrow href={m.at.prev ? at(m.at.prev, keep) : null} dir="prev" label="คนก่อนหน้า" />
            <Arrow href={m.at.next ? at(m.at.next, keep) : null} dir="next" label="คนถัดไป" />
            <span className="text-muted ml-1 text-[13.5px] tabular-nums">
              {m.at.index.toLocaleString("th-TH")} จาก {m.at.total.toLocaleString("th-TH")} คน
            </span>
          </>
        ) : (
          <span className="text-ink-2 text-[14px] font-semibold">เวลาปฏิบัติราชการและการลาของคุณ</span>
        )}
        <Link href={base} scroll={false} aria-label="ปิดแผง" data-tip="ปิด (Esc)" className="text-ink hover:bg-surface-muted ml-auto inline-flex size-9 items-center justify-center rounded-full transition-colors">
          <X className="size-5" aria-hidden />
        </Link>
      </div>

      <div className="flex flex-col gap-5 px-6 pt-6 pb-6">
        <div className="flex flex-wrap items-start gap-x-5 gap-y-4">
          <Avatar name={m.person.name} src={m.person.photo} className="ring-highlight-bg size-[76px] ring-4" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[22px] leading-tight font-semibold"><PersonName name={m.person.name} /></h2>
            <dl className="mt-2.5 flex flex-wrap gap-x-8 gap-y-2">
              <div className="min-w-0">
                <dt className="text-muted text-xs">ตำแหน่ง</dt>
                <dd className="text-[14px] font-medium">{m.person.post}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted text-xs">หน่วยงาน</dt>
                <dd className="text-[14px] font-medium">{m.person.unit}</dd>
              </div>
              <div>
                <dt className="text-muted text-xs">รอบเวลาปฏิบัติราชการ</dt>
                <dd className="text-[14px] font-medium tabular-nums">08:30–16:30 น.</dd>
              </div>
            </dl>
          </div>
          <div className="flex flex-wrap gap-2">
            {!m.self && can(role, "profile") ? (
              <LinkButton href={`/people/${m.person.id}`}>
                <FileText className="size-4" aria-hidden />
                ทะเบียนประวัติ
              </LinkButton>
            ) : null}
            {m.start ? (
              <LinkButton href={m.start.href} variant="primary">
                <Plus className="size-4" aria-hidden />
                {m.start.label}
              </LinkButton>
            ) : null}
          </div>
        </div>

        {/* the six figures in one strip, as in the reference, each against the month before */}
        <div className="border-line bg-line grid grid-cols-2 gap-px overflow-hidden rounded-card border sm:grid-cols-3 xl:grid-cols-6">
          {m.figures.map((f) => (
            <div key={f.label} className="bg-surface flex min-w-0 flex-col px-4 py-3.5" data-tip={f.tip}>
              <p className="text-muted flex items-center gap-1.5 text-[13px]">
                <span className={cn("size-1.5 shrink-0 rounded-full", FILL[f.tone ?? "neutral"])} aria-hidden />
                <span className="truncate">{f.label}</span>
              </p>
              <p className="mt-1 flex items-baseline gap-1">
                <span className={cn("text-[26px] leading-[1.2] font-bold tabular-nums", f.tone === "danger" || f.tone === "warn" ? INK[f.tone] : "text-ink")}>{f.value}</span>
                {f.unit ? <span className="text-muted text-[13px]">{f.unit}</span> : null}
              </p>
              {f.delta ? <Delta d={f.delta} /> : f.caption ? <p className="text-muted mt-0.5 truncate text-xs">{f.caption}</p> : null}
            </div>
          ))}
        </div>

        {m.fixes.length ? (
          <div className="bg-warn-bg/60 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-control px-4 py-2.5 text-[13.5px]">
            <span className="text-warn font-semibold">คำขอแก้ไขเวลาที่ยังไม่เสร็จ</span>
            {m.fixes.map((f) => (
              <Link key={f.no} href={f.href} className="text-primary inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
                {f.title} {f.no}
                <ChevronRight className="size-3.5" aria-hidden />
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      <div className="border-line bg-bg flex-1 border-t px-6 pt-5 pb-8">
        <TimeMonth
          head={
            <>
              <h3 className="text-[20px] font-semibold">{m.month.label}</h3>
              <span className="flex gap-1">
                <Arrow href={m.month.prev ? at(m.person.id, m.month.prev) : null} dir="prev" label="เดือนก่อนหน้า" small />
                <Arrow href={m.month.next ? at(m.person.id, m.month.next) : null} dir="next" label="เดือนถัดไป" small />
              </span>
              <span className="text-muted text-[13px]">{m.month.next === null ? `ข้อมูลถึงวันนี้ ${m.month.upTo}` : `ทั้งเดือน ถึง ${m.month.upTo}`}</span>
            </>
          }
          days={m.days}
          axis={m.axis}
          round={m.round}
          lunch={m.lunch}
          now={m.now}
          legend={m.legend}
          today={m.today}
        />
      </div>
    </SheetFrame>
  )
}
