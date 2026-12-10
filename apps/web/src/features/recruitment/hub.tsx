import type { ChannelDto, ChannelKey, RecruitActivityDto, RecruitOverviewDto, RoleKey, VacancyRowDto } from "@mofhr/contracts"
import { ArrowRight, ChevronRight, CircleDashed, Clock3, Lock, Plus, UserCheck } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { can } from "@/features/shell/role-views"
import { cn } from "@/shared/lib/cn"
import { num, thDate } from "@/shared/lib/format"
import { LinkPending } from "@/shared/ui/link-pending"
import { MockTag } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { startCase } from "./actions"
import { CHANNEL, CHANNELS, type ChannelMeta, refHref, refPage } from "./channels"

// The hub keeps the parts of the SANHA guide's screen 00 (figures, a card per channel, the table of vacant posts,
// the activity list) and draws them in the depth of our own home page: a navy hero with frosted tiles for the
// figures, solid white for what is read. Every colour, radius and shadow comes from tokens.css.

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

/** A share out of 100 as a ring on the navy hero. */
function Ring({ value, size = 60 }: { value: number; size?: number }) {
  const r = size / 2 - 5
  const c = 2 * Math.PI * r
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${value} เปอร์เซ็นต์`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--glass-dark-edge)" strokeWidth={6} />
        <circle className="ring-draw" cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--white)" strokeWidth={6} strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} />
      </svg>
      <span className="absolute text-[13px] font-bold tabular-nums">{value}%</span>
    </span>
  )
}

/**
 * The figures of the hub on one navy panel. The headline is the number of vacant posts; under it every post is one
 * segment whose white part is how far its recruitment has come (a segment leads to the post's row in the table).
 * Three frosted tiles carry the other figures.
 */
export function HubHero({ o }: { o: RecruitOverviewDto }) {
  const t = o.totals
  const share = t.vacant ? Math.round((t.recruiting / t.vacant) * 100) : 0
  return (
    <section className="text-primary-fg shadow-float rounded-hero relative isolate overflow-hidden bg-[linear-gradient(135deg,var(--navy-900)_0%,var(--navy-800)_55%,var(--navy-700)_100%)]">
      <span aria-hidden className="orb -top-28 -left-20 size-96 opacity-60" style={{ background: "var(--accent)" }} />
      <span aria-hidden className="orb bg-sky top-6 right-[-7rem] size-80 opacity-30" />
      <span aria-hidden className="orb bg-lavender-300 -bottom-40 left-1/3 size-96 opacity-25" />

      <div className="relative grid gap-7 p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span className="glass-dark border-glass-dark-edge inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold">
              <span className="bg-ok-dot size-2 rounded-full" aria-hidden />
              ข้อมูล ณ {thDate(o.asOf)}
            </span>
            <MockTag tip="โครงสร้างและกรอบอัตรากำลังเป็นของ สป.กค. ตามแผนภูมิ ส่วนตำแหน่งที่ว่างและรายชื่อเป็นข้อมูลสมมติเพื่อสาธิต ตัวเลขนับจากข้อมูลชุดนั้นจริง">ข้อมูลสาธิต</MockTag>
          </p>
          <h2 className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-bold">
            <span className="text-[60px] leading-[1.05] tracking-tight tabular-nums">{t.vacant}</span>
            <span className="text-[24px]">อัตราว่าง</span>
            <span className="text-lavender-300 text-[14.5px] font-normal">ใน {t.units} หน่วยงานของ สป.กค.</span>
          </h2>
          <p className="text-lavender-300 mt-1.5 max-w-xl text-[14px] leading-relaxed">ทุกคนที่สรรหาได้จะถูกบรรจุเข้าตำแหน่งว่างเหล่านี้ แต่ละช่องด้านล่างคือหนึ่งตำแหน่ง ส่วนสีขาวคือความคืบหน้าของการสรรหา</p>

          <div className="mt-5 flex gap-1.5" role="list" aria-label="ความคืบหน้าของแต่ละตำแหน่งว่าง">
            {o.vacancies.map((v) => {
              const p = v.progress
              return (
                <a
                  key={v.position.no}
                  href={`#post-${v.position.no}`}
                  role="listitem"
                  data-tip={`${v.position.fullTitle} · เลขที่ ${v.position.no}\n${v.channel ? `${CHANNEL[v.channel].name} · ` : ""}${p ? p.label : v.blocked ? `ยังสรรหาไม่ได้: ${v.blocked}` : "ยังไม่เริ่มสรรหา"}`}
                  className="bg-glass-dark-edge hover:bg-glass-dark-hover relative h-3 min-w-0 flex-1 overflow-hidden rounded-full transition-[background-color,scale] duration-300 hover:scale-y-150"
                >
                  {p ? <span className="grow-x bg-surface block h-full rounded-full" style={{ width: `${(p.at / p.of) * 100}%` }} /> : null}
                  <span className="sr-only">{v.position.fullTitle}</span>
                </a>
              )
            })}
          </div>
          <p className="text-lavender-300 mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="bg-surface h-1.5 w-4 rounded-full" aria-hidden />
              อยู่ระหว่างสรรหา {t.recruiting} ตำแหน่ง
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="bg-glass-dark-edge h-1.5 w-4 rounded-full" aria-hidden />
              พร้อมสรรหา {t.idle} · ยังสรรหาไม่ได้ {t.blocked}
            </span>
          </p>
        </div>

        <ul className="grid gap-3 sm:grid-cols-3">
          <HeroTile visual={<Ring value={share} />} value={t.recruiting} unit="ตำแหน่ง" label="อยู่ระหว่างสรรหา" caption={`ผ่าน ${t.channelsInUse} ช่องทางการสรรหา`} tip="ตำแหน่งว่างที่มีงานสรรหา การสอบ การคัดเลือก หรือคำขอนำเข้าเดินอยู่ คิดเป็นร้อยละของอัตราว่างทั้งหมด" />
          <HeroTile visual={<Clock3 />} value={t.idle} unit="อัตรา" label="พร้อมสรรหา ยังไม่เริ่ม" caption={t.blocked ? `อีก ${t.blocked} อัตรายังสรรหาไม่ได้` : "เลือกช่องทางได้จากตาราง"} tip="ตำแหน่งว่างที่มีงบประมาณและยังไม่มีช่องทางใดเดินอยู่ เลือกช่องทางได้จากตาราง ตำแหน่งที่ยังสรรหาไม่ได้คือตำแหน่งที่ไม่มีงบประมาณ หรืออยู่ระหว่างขอเปลี่ยนตำแหน่ง" />
          <HeroTile visual={<UserCheck />} value={t.appointed} unit="คน" label="บรรจุแล้วผ่านระบบนี้" caption="บรรจุ ย้าย และรับโอน" tip="บุคลากรที่เข้าตำแหน่งจากงานในเมนูนี้" />
        </ul>
      </div>
    </section>
  )
}

function HeroTile({ visual, value, unit, label, caption, tip }: { visual: ReactNode; value: number; unit: string; label: string; caption: string; tip: string }) {
  return (
    <li className="glass-dark border-glass-dark-edge flex items-center gap-4 rounded-card border p-4 sm:flex-col sm:items-start sm:gap-0" data-tip={tip}>
      <span className="grid size-[60px] shrink-0 place-items-center [&>svg]:bg-glass-dark-edge [&>svg]:size-11 [&>svg]:rounded-control [&>svg]:p-2.5">{visual}</span>
      <span className="flex min-w-0 flex-col">
        <span className="flex items-baseline gap-1.5 sm:mt-3">
          <span className="text-[32px] leading-none font-bold tracking-tight tabular-nums">{value}</span>
          <span className="text-lavender-300 text-[13.5px]">{unit}</span>
        </span>
        <span className="mt-1.5 text-[14px] font-semibold">{label}</span>
        <span className="text-lavender-300 text-xs">{caption}</span>
      </span>
    </li>
  )
}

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
      {/* depth without colour of its own: a light in the corner, and the channel's icon very faint behind the text */}
      <span className="pointer-events-none absolute -top-14 -right-14 size-44 rounded-full bg-[radial-gradient(closest-side,var(--aura-3),transparent)] opacity-70 transition-opacity duration-500 group-hover:opacity-100" aria-hidden />
      <c.icon className="text-primary/[0.04] pointer-events-none absolute top-16 -right-8 size-32 transition-transform duration-500 ease-fluid group-hover:-translate-x-1 group-hover:scale-105" aria-hidden />
      <span className="relative flex items-start justify-between gap-2">
        <span className="from-primary to-navy-700 text-primary-fg shadow-raised grid size-12 place-items-center rounded-[13px] bg-linear-to-br">
          <c.icon className="size-6" aria-hidden />
        </span>
      </span>
      <span className="relative mt-4 block text-[19px] leading-tight font-bold">{c.name}</span>
      <span className="text-ink-2 relative mt-1.5 block flex-1 text-[13.5px] leading-relaxed">{c.blurb}</span>
      <span className="border-line bg-surface/70 relative mt-4 grid grid-cols-2 rounded-control border">
        {[a, b].map((f, i) => (
          <span key={i} className={cn("min-w-0 px-3.5 py-2.5", i > 0 && "border-line border-l")}>
            <span className="text-primary block text-[22px] leading-tight font-bold tabular-nums">{f ? num(f.value) : "—"}</span>
            <span className="text-muted block text-xs leading-snug">{f?.label}</span>
          </span>
        ))}
      </span>
      <span className={cn("relative mt-4 flex items-center justify-between gap-2 text-[13.5px] font-semibold", open ? "text-primary" : "text-faint")}>
        {open ? `เข้าสู่เมนู${c.name}` : "บทบาทนี้เปิดเมนูนี้ไม่ได้"}
        {open ? (
          <span className="bg-info-bg group-hover:bg-primary group-hover:text-primary-fg grid size-7 place-items-center rounded-full transition-colors duration-300">
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
          </span>
        ) : null}
      </span>
    </>
  )
  const shell = cn("bg-surface border-line shadow-soft rounded-card relative flex flex-col overflow-hidden border p-5", className)
  if (!open) return <div className={cn(shell, "opacity-75")}>{body}</div>
  return (
    <Link
      href={c.href}
      className={cn(
        shell,
        "group hover:shadow-raised hover:border-lavender-300 transition-[translate,box-shadow,border-color] duration-300 ease-fluid hover:-translate-y-1 active:translate-y-0",
        // a line of the brand's colours along the top edge, drawn in on hover
        "after:from-primary after:to-accent after:absolute after:inset-x-0 after:top-0 after:h-[3px] after:origin-left after:scale-x-0 after:bg-linear-to-r after:transition-transform after:duration-500 hover:after:scale-x-100",
      )}
    >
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
  const busy = rows.filter((r) => r.channel).length
  return (
    <section className="bg-surface border-line shadow-soft rounded-card min-w-0 overflow-hidden border">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pt-5 pb-4">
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
      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] text-[13.5px]">
          <thead className="bg-surface-muted text-muted text-xs">
            <tr>
              <th className="px-5 py-2.5 text-left font-semibold">ตำแหน่ง / หน่วยงาน</th>
              <th className="px-3 py-2.5 text-left font-semibold">ระดับ</th>
              <th className="px-3 py-2.5 text-left font-semibold">ความคืบหน้า</th>
              <th className="px-3 py-2.5 text-left font-semibold">ช่องทางการสรรหา</th>
              <th className="px-5 py-2.5 text-left font-semibold">สถานะ</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {rows.map((r) => {
              const p = r.progress
              const linked = r.ref && can(role, refPage(r.ref, r.channel))
              const Icon = r.channel ? CHANNEL[r.channel].icon : r.blocked ? Lock : CircleDashed
              return (
                <tr key={r.position.no} id={`post-${r.position.no}`} className="hover:bg-selected/45 scroll-mt-24 transition-colors duration-200">
                  <td className="px-5 py-3.5">
                    <span className="flex items-center gap-3">
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-control", r.channel ? "bg-info-bg text-primary" : "border-line-strong text-faint border border-dashed")}>
                        <Icon className="size-[18px]" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[14.5px] font-semibold whitespace-nowrap">{r.position.fullTitle}</span>
                        <span className="text-muted block text-xs whitespace-nowrap">
                          {r.position.unitName} · เลขที่ {r.position.no}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className="text-ink-2 px-3 py-3.5 whitespace-nowrap">{r.position.level}</td>
                  <td className="px-3 py-3.5">
                    {/* the name of the stretch the work is in, not "step 4 of 6": a number alone told nobody what was going on */}
                    <span className="block w-44 cursor-help" data-tip={p ? `${p.label}\nช่วงที่ ${p.at} จาก ${p.of} ของช่องทางนี้` : r.blocked ? "ตำแหน่งนี้ยังเปิดสรรหาไม่ได้" : "ยังไม่มีช่องทางใดเดินอยู่"}>
                      <span className={cn("mb-1.5 block text-[13px] leading-snug", p ? "font-semibold" : "text-muted")}>{p ? p.label : r.blocked ? "ยังเริ่มไม่ได้" : "ยังไม่เริ่ม"}</span>
                      {p ? <Steps at={p.at} of={p.of} /> : <span className="bg-line block h-1.5 rounded-full" aria-hidden />}
                    </span>
                  </td>
                  <td className="px-3 py-3.5">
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
                  <td className="px-5 py-3.5 whitespace-nowrap">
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
      <footer className="bg-surface-muted border-line flex flex-wrap justify-between gap-x-6 gap-y-1 border-t px-5 py-3 text-[13px]">
        <span className="text-ink-2">รวม {rows.length} ตำแหน่ง</span>
        <span className="font-semibold">
          อัตราว่าง {rows.length} · อยู่ระหว่างสรรหา {busy} · พร้อมสรรหา {rows.filter((r) => !r.channel && !r.blocked).length} · ยังสรรหาไม่ได้ {rows.filter((r) => r.blocked).length}
        </span>
      </footer>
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
    <div className="flex flex-wrap items-center gap-1.5">
      {matching ? (
        <ChannelChip channel="select" href={`/insight/matching?position=${no}`} tip={`ดูข้าราชการ สป.กค. เปรียบเทียบ แล้วนำเข้าตำแหน่ง\n${r.poolIn ? `คะแนนจับคู่ 50% ขึ้นไป ${r.poolIn} คน` : "ยังไม่มีใครได้คะแนนจับคู่ถึง 50%"}`}>
          คัดสรร{r.poolIn ? ` ${r.poolIn}` : ""}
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
          แข่งขัน
        </ChannelChip>
      ) : null}
      {canStart ? (
        <form action={startCase.bind(null, no)} data-tip="เริ่มงานสรรหา: ตรวจตำแหน่งว่าง ตรวจงบประมาณ แล้วให้ผู้บริหารเลือกช่องทาง">
          <SubmitButton variant="outline" size="sm" pendingLabel="กำลังเปิด…" className="hover:border-primary! hover:text-primary! h-[22px]! rounded-full! px-2.5! text-xs! shadow-none!">
            <Plus className="size-3" aria-hidden />
            เริ่มงานสรรหา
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
