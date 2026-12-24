import type { ChannelDto, ChannelKey, RecruitActivityDto, RecruitOverviewDto, RoleKey, VacancyRowDto } from "@mofhr/contracts"
import { ArrowRight, ChevronRight, CircleDashed, Clock3, Lock, Plus, UserCheck, UserSearch } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { can } from "@/features/shell/role-views"
import { cn } from "@/shared/lib/cn"
import { num, thDate } from "@/shared/lib/format"
import { LinkPending } from "@/shared/ui/link-pending"
import { MockTag } from "@/shared/ui/pill"
import { StatCard } from "@/shared/ui/stat-card"
import { SubmitButton } from "@/shared/ui/submit-button"
import { startCase } from "./actions"
import { CHANNEL, CHANNELS, type ChannelMeta, refHref, refPage } from "./channels"

// The hub keeps the parts of the SANHA guide's screen 00 (figures, a card per channel, the table of vacant posts,
// the activity list), flat on white. Every colour, radius and shadow comes from tokens.css.

const plain = (html: string) => html.replace(/<[^>]+>/g, "")
const CHIP = "bg-info-bg text-primary inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"

/** A channel as a round chip, as on the guide. One tone for all: it names a kind, it is not a status. */
export function ChannelChip({ channel, href, children, tip }: { channel: ChannelKey; href?: string; children?: ReactNode; tip?: string }) {
  const label = children ?? CHANNEL[channel].name
  if (!href) return <span className={CHIP} data-tip={tip}>{label}</span>
  return (
    <Link href={href} data-tip={tip} className={cn(CHIP, "hover:bg-lavender-300 transition-colors")}>
      {label}
    </Link>
  )
}

/**
 * The figures of the hub on white cards, as the other overviews have theirs (the lead, 24 Dec 2026: "ให้ปรับเป็นพื้นขาวเรียบ";
 * until then a navy panel with frosted tiles). The first is the number of vacant posts with one segment a post, filled
 * as far as its recruitment has come: a picture only, for the table below lists the same posts to open.
 * [mock] Which posts are vacant and who was appointed; the structure and the frame are the office's own chart.
 */
export function HubFigures({ o }: { o: RecruitOverviewDto }) {
  const t = o.totals
  const share = t.vacant ? Math.round((t.recruiting / t.vacant) * 100) : 0
  return (
    <section aria-label="ตัวเลขการสรรหา" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
      <StatCard value={t.vacant} unit="ตำแหน่ง" label={`อัตราว่างใน ${t.units} หน่วยงาน`} className="col-span-2 sm:col-span-3 xl:col-span-1">
        <div className="mt-3 flex gap-1" role="img" aria-label={`กำลังสรรหา ${t.recruiting} จาก ${t.vacant} ตำแหน่ง`}>
          {o.vacancies.map((v) => (
            <span key={v.position.no} className="bg-line-strong h-2 min-w-0 flex-1 overflow-hidden rounded-full">
              {v.progress ? <span className="grow-x bg-primary block h-full rounded-full" style={{ width: `${(v.progress.at / v.progress.of) * 100}%` }} /> : null}
            </span>
          ))}
        </div>
        <p className="text-muted mt-1.5 text-xs">หนึ่งช่องคือหนึ่งตำแหน่ง สีน้ำเงินคือความคืบหน้า</p>
      </StatCard>
      <StatCard value={t.recruiting} unit="ตำแหน่ง" label="อยู่ระหว่างสรรหา" icon={UserSearch} tip="ตำแหน่งว่างที่มีงานสรรหา การสอบ การคัดเลือก หรือคำขอยืนยันตำแหน่งเดินอยู่ คิดเป็นร้อยละของอัตราว่างทั้งหมด">
        <p className={CAPTION}>ร้อยละ {share} ของอัตราว่าง ผ่าน {t.channelsInUse} ช่องทาง</p>
      </StatCard>
      <StatCard value={t.idle} unit="ตำแหน่ง" label="พร้อมสรรหา ยังไม่เริ่ม" icon={Clock3} tip="ตำแหน่งว่างที่มีงบประมาณและยังไม่มีช่องทางใดเดินอยู่ เลือกช่องทางได้จากตาราง ตำแหน่งที่ยังสรรหาไม่ได้คือตำแหน่งที่ไม่มีงบประมาณ หรืออยู่ระหว่างขอเปลี่ยนตำแหน่ง">
        <p className={CAPTION}>{t.blocked ? `อีก ${t.blocked} ตำแหน่งยังสรรหาไม่ได้` : "เลือกช่องทางได้จากตาราง"}</p>
      </StatCard>
      <StatCard value={t.appointed} unit="คน" label="บรรจุแล้วผ่านระบบนี้" icon={UserCheck} className="max-sm:col-span-2" tip="บุคลากรที่เข้าตำแหน่งจากงานในเมนูนี้">
        <p className={CAPTION}>บรรจุ ย้าย และรับโอน</p>
      </StatCard>
    </section>
  )
}
const CAPTION = "text-muted text-xs leading-[1.6]"

/** The ways to fill a post, one card each, with two figures of what is under way. */
export function ChannelCards({ channels, role }: { channels: RecruitOverviewDto["channels"]; role: RoleKey }) {
  return (
    // five cards: two rows of 3 + 2 would leave a hole, so the middle width splits them 3 / 2 across the full row
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6 xl:grid-cols-5">
      {CHANNELS.map((c, i) => {
        const figures = channels.find((x) => x.key === c.key)
        return (
          <ChannelCard
            key={c.key} c={c} a={figures?.a} b={figures?.b} open={can(role, c.page)}
            className={cn(i < 3 ? "lg:col-span-2" : "lg:col-span-3", "xl:col-span-1", i === 4 && "sm:max-lg:col-span-2")}
          />
        )
      })}
    </div>
  )
}

function ChannelCard({ c, a, b, open, className }: { c: ChannelMeta; a?: { label: string; value: number }; b?: { label: string; value: number }; open: boolean; className?: string }) {
  const body = (
    <>
      <span className="flex items-center gap-3">
        <span className="bg-info-bg text-primary grid size-10 shrink-0 place-items-center rounded-control" aria-hidden>
          <c.icon className="size-5" />
        </span>
        <span className="min-w-0 text-[16px] leading-[1.35] font-semibold">{c.name}</span>
      </span>
      <span className="text-ink-2 mt-3 block flex-1 text-[13px] leading-[1.6]">{c.blurb}</span>
      <span className="border-line mt-4 grid grid-cols-2 gap-3 border-t pt-3.5">
        {[a, b].map((f, i) => (
          <span key={i} className="min-w-0">
            <span className="text-ink block text-[22px] leading-tight font-bold tabular-nums">{f ? num(f.value) : "—"}</span>
            <span className="text-muted block text-xs leading-[1.5]">{f?.label}</span>
          </span>
        ))}
      </span>
      <span className={cn("mt-3.5 flex items-center gap-1 text-[13px] font-semibold", open ? "text-primary" : "text-idle")}>
        {open ? "เข้าสู่เมนูนี้" : "บทบาทนี้เปิดเมนูนี้ไม่ได้"}
        {open ? <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden /> : null}
      </span>
    </>
  )
  const shell = cn("bg-surface border-line shadow-soft rounded-card relative flex flex-col border p-4", className)
  if (!open) return <div className={shell}>{body}</div>
  return (
    <Link href={c.href} className={cn(shell, "group hover:border-lavender-300 hover:shadow-raised transition-[box-shadow,border-color] duration-300")}>
      {body}
      <LinkPending />
    </Link>
  )
}

/** Steps as segments: done, the one under way, and the ones still to come. */
function Steps({ at, of }: { at: number; of: number }) {
  return (
    <span className="flex gap-1" aria-hidden>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < at - 1 ? "bg-primary" : i === at - 1 ? "bg-accent animate-pulse" : "bg-line")} />
      ))}
    </span>
  )
}

/**
 * Every vacant post: where anyone recruited ends up. A post under way names its channel and shows how far it has
 * come; an idle one offers the channels it can start on. One post is one seat, so one channel at a time.
 */
export function VacancyTable({ rows, role, canStart, canManage }: { rows: VacancyRowDto[]; role: RoleKey; canStart: boolean; canManage: boolean }) {
  return (
    <section className="pill-panel min-w-0">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 pt-3.5 pb-3">
        <div className="min-w-0">
          <h2 className="text-[19px]">ตำแหน่งว่างและช่องทางที่กำลังใช้</h2>
          <p className="text-muted mt-0.5 text-[13px]">หนึ่งตำแหน่งคือหนึ่งอัตรา จึงเดินได้ทีละช่องทาง ตำแหน่งที่ยังไม่เริ่มเลือกช่องทางได้จากแถวของตัวเอง</p>
        </div>
        {can(role, "org") ? (
          <Link href="/org" className="text-primary hover:bg-selected -mr-2 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[13.5px] font-semibold transition-colors">
            ดูในผังองค์กร <ChevronRight className="size-4" aria-hidden />
          </Link>
        ) : null}
      </header>
      <div className="pill-sheet overflow-x-auto">
        <table className="pill-table pill-stack min-w-[880px] text-[13.5px]!">
          <thead>
            <tr>
              <th>ตำแหน่ง / หน่วยงาน</th>
              <th>ความคืบหน้า</th>
              <th>ช่องทางการสรรหา</th>
              <th>สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const p = r.progress
              const linked = r.ref && can(role, refPage(r.ref, r.channel))
              const Icon = r.channel ? CHANNEL[r.channel].icon : r.blocked ? Lock : CircleDashed
              return (
                <tr key={r.position.no} id={`post-${r.position.no}`} className="scroll-mt-24">
                  <td>
                    <span className="flex items-center gap-3">
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-control", r.channel ? "bg-info-bg text-primary" : "border-line-strong text-faint border border-dashed")}>
                        <Icon className="size-[18px]" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[14.5px] font-semibold sm:whitespace-nowrap">{r.position.fullTitle}</span>
                        <span className="text-muted block text-xs sm:whitespace-nowrap">
                          {r.position.unitName} · เลขที่ {r.position.no}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td data-label="ความคืบหน้า">
                    {/* the name of the stretch the work is in, not "step 4 of 6": a number alone told nobody what was going on */}
                    <span className="block w-44 cursor-help" data-tip={p ? `${p.label}\nช่วงที่ ${p.at} จาก ${p.of} ของช่องทางนี้` : r.blocked ? "ตำแหน่งนี้ยังเปิดสรรหาไม่ได้" : "ยังไม่มีช่องทางใดเดินอยู่"}>
                      <span className={cn("mb-1.5 block text-[13px] leading-snug", p ? "font-semibold" : "text-muted")}>{p ? p.label : r.blocked ? "ยังเริ่มไม่ได้" : "ยังไม่เริ่ม"}</span>
                      {p ? <Steps at={p.at} of={p.of} /> : <span className="bg-line block h-1.5 rounded-full" aria-hidden />}
                    </span>
                  </td>
                  <td data-label="ช่องทาง">
                    {r.channel && r.ref ? (
                      <span className="flex flex-col items-start gap-1">
                        <ChannelChip channel={r.channel} href={linked ? refHref(r.ref, r.channel) : undefined} tip={linked ? "เปิดดูงานที่เดินอยู่ของตำแหน่งนี้" : "บทบาทนี้เปิดหน้าของช่องทางนี้ไม่ได้"}>
                          {CHANNEL[r.channel].name}
                          {r.ref.kind === "match" ? "" : ` ${r.ref.no}`}
                          {linked ? <ChevronRight className="-mr-1 size-3" aria-hidden /> : null}
                        </ChannelChip>
                        <span className="text-muted text-xs">{r.detail}</span>
                      </span>
                    ) : r.blocked ? (
                      <span className="text-ink-2 flex max-w-64 flex-col gap-1 text-[13px]">
                        <span>{r.blocked}</span>
                        {can(role, "org") ? (
                          <Link href="/org" className="text-primary text-xs font-semibold underline-offset-2 hover:underline">
                            ดูในผังองค์กร ›
                          </Link>
                        ) : null}
                      </span>
                    ) : (
                      <StartChips r={r} role={role} canStart={canStart} canManage={canManage} />
                    )}
                  </td>
                  <td data-label="สถานะ" className="whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      <span className={cn("size-2 rounded-full", r.channel ? "bg-primary" : r.blocked ? "bg-faint" : "bg-warn-dot")} aria-hidden />
                      {r.channel ? "อยู่ระหว่างสรรหา" : r.blocked ? "ยังสรรหาไม่ได้" : "พร้อมสรรหา"}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** The channels an idle post can start on, each a link to that channel's screen with the post already chosen. */
function StartChips({ r, role, canStart, canManage }: { r: VacancyRowDto; role: RoleKey; canStart: boolean; canManage: boolean }) {
  const no = r.position.no
  const matching = can(role, "matching")
  const transfer = can(role, "transfer")
  if (!(matching || transfer || canStart || canManage)) return <span className="text-muted">ยังไม่กำหนด</span>
  return (
    // on a phone the chips are tall enough for a finger
    <div className="flex flex-wrap items-center gap-1.5 max-sm:gap-2 max-sm:[&_a]:min-h-9 max-sm:[&_a]:px-3.5">
      {matching ? (
        <ChannelChip channel="select" href={`/insight/matching?position=${no}`} tip={`ดูข้าราชการ สป.กค. เปรียบเทียบ แล้วยืนยันตำแหน่ง\n${r.poolIn ? `คะแนนจับคู่ 50% ขึ้นไป ${r.poolIn} คน` : "ยังไม่มีใครได้คะแนนจับคู่ถึง 50%"}`}>
          จับคู่ตำแหน่ง{r.poolIn ? ` ${r.poolIn}` : ""}
        </ChannelChip>
      ) : null}
      {transfer && r.poolOut ? (
        <ChannelChip channel="transfer" href={`/recruitment/transfer?position=${no}`} tip={`ข้าราชการกรมอื่นในกระทรวงที่คะแนนจับคู่ 50% ขึ้นไป ${r.poolOut} คน`}>
          รับโอน {r.poolOut}
        </ChannelChip>
      ) : null}
      {canManage ? (
        <ChannelChip channel="exam" href={`/recruitment/exams/new?position=${no}`} tip="สร้างตำแหน่งสอบแข่งขันสำหรับตำแหน่งนี้">
          <Plus className="size-3" aria-hidden />
          สอบแข่งขัน
        </ChannelChip>
      ) : null}
      {canStart ? (
        <form action={startCase.bind(null, no)} data-tip="เริ่มงานสรรหา: ตรวจตำแหน่งว่าง ตรวจงบประมาณ แล้วให้ผู้บริหารเลือกช่องทาง">
          <SubmitButton variant="outline" size="sm" pendingLabel="กำลังเปิด…" className="hover:border-primary! hover:text-primary! h-[22px]! max-sm:h-9! rounded-full! px-2.5! max-sm:px-3.5! text-xs! shadow-none!">
            <Plus className="size-3" aria-hidden />
            เริ่มสรรหา
          </SubmitButton>
        </form>
      ) : null}
    </div>
  )
}

/** "วันนี้", "เมื่อวาน", "3 วันก่อน", then the date itself once it is more than a week old. */
function ago(at: string, today: string): string {
  const days = Math.round((Date.parse(today) - Date.parse(at)) / 86_400_000)
  return days <= 0 ? "วันนี้" : days === 1 ? "เมื่อวาน" : days < 8 ? `${days} วันก่อน` : thDate(at)
}

/** What happened last across the channels, newest first: a timeline, one icon per channel. */
export function ActivityFeed({ items, role, asOf }: { items: RecruitActivityDto[]; role: RoleKey; asOf: string }) {
  const shown = items.slice(0, 5)
  return (
    <section className="bg-surface border-line shadow-soft rounded-card min-w-0 border p-5">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[19px]">กิจกรรมล่าสุด</h2>
          <p className="text-muted mt-0.5 text-[13px]">ใหม่สุดอยู่บน</p>
        </div>
        <MockTag tip="วันที่ของข้อมูลตั้งต้นถูกสร้างย้อนหลังเพื่อสาธิต">ข้อมูลสาธิต</MockTag>
      </header>
      {shown.length ? (
        <ol className="flex flex-col">
          {shown.map((a, i) => {
            const Icon = CHANNEL[a.channel].icon
            const body = (
              <>
                <span className="relative flex shrink-0 flex-col items-center">
                  <span className="bg-info-bg text-primary ring-surface relative z-[1] grid size-8 place-items-center rounded-full ring-4">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {i < shown.length - 1 ? <span className="bg-line-strong absolute top-8 -bottom-5 w-px" aria-hidden /> : null}
                </span>
                <span className="min-w-0 flex-1 pb-5">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span className="text-primary text-xs font-semibold">{CHANNEL[a.channel].name}</span>
                    <span className="text-muted text-xs tabular-nums" data-tip={thDate(a.at)}>{ago(a.at, asOf)}</span>
                  </span>
                  {a.flow ? <span className="flow-text mt-1 block text-[13.5px] leading-snug" dangerouslySetInnerHTML={{ __html: a.text }} /> : <span className="mt-1 block text-[13.5px] leading-snug">{a.text}</span>}
                  <span className="text-muted mt-1 block truncate text-xs">{a.title}</span>
                </span>
              </>
            )
            const row = "relative -mx-2 flex gap-3 rounded-control px-2 pt-2"
            return (
              <li key={`${a.ref.no}-${i}`}>
                {/* a role that may not open the screen still reads what happened */}
                {can(role, refPage(a.ref, a.channel)) ? (
                  <Link href={refHref(a.ref, a.channel)} className={cn(row, "hover:bg-selected/60 transition-colors")}>
                    {body}
                    <LinkPending />
                  </Link>
                ) : (
                  <span className={row}>{body}</span>
                )}
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="text-muted text-[13px]">ยังไม่มีกิจกรรม</p>
      )}
    </section>
  )
}
