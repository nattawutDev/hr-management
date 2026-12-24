import { PERSONAL_ITEMS, type PersonDetailDto, type PerfFormDto, type PerfRoundSummaryDto, type PositionDto, type RoleKey, type WorkSummaryDto, type WorkSystemDto, inService } from "@mofhr/contracts"
import Link from "next/link"
import type { ReactNode } from "react"
import { type NavGroup, navFor, pagesIn } from "@/features/shell/nav-items"
import { type PageKey, type WorkPage, can } from "@/features/shell/role-views"
import { api } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Pill, Tag, statusTone } from "@/shared/ui/pill"

/*
 * The hub at the top of a profile, after the lead's reference of 22 Dec 2026 for ทะเบียนประวัติ (a Pinterest board of
 * glass infographics: something in the middle, items to each side, where it is fed from at the edge). Here the person is
 * in the middle, the nine items of personal data to the left, the work the systems hold about them to the right, grouped
 * by the menu's modules, and the places the record is fed from at the foot. First drawn as a glossy sphere on rings; the
 * same evening the lead found it too much ("ลูกแก้วกับทั้งหน้า profile มันดูเยอะไป ดูล้นๆ ... มันดูไม่ minimal"), so it is
 * a plain white card of three columns, as content is everywhere else (glass stays on the chrome). Below 1024px the
 * columns stack, the person first.
 */

/** The systems of the work engine whose work is about one person (บริหารกำลังคน is about posts, so it is left out). */
const HUB_SYSTEMS = ["time", "leave", "career", "qual", "decor", "develop", "probation", "hipps", "pay", "overtime", "relocate", "exit", "discipline", "grievance", "appeal"] as const
type HubSystem = (typeof HUB_SYSTEMS)[number]
/** Probation is a tab of the evaluation's page, so it opens as "perf"; every other system is its own page. */
const pageOfSystem = (s: HubSystem): WorkPage => (s === "probation" ? "perf" : s)
/** Our short names for a chip on the arc; the system's full name rides in its tooltip. */
const SHORT: Record<HubSystem | "perf", string> = {
  time: "เวลา",
  leave: "การลา",
  career: "ความก้าวหน้า",
  qual: "คุณวุฒิ",
  decor: "เครื่องราชฯ",
  develop: "แผนพัฒนา",
  probation: "ทดลองงาน",
  hipps: "HiPPS",
  pay: "ค่าตอบแทน",
  overtime: "ค่าล่วงเวลา",
  relocate: "โอนย้าย",
  exit: "ออกจากราชการ",
  discipline: "วินัย",
  grievance: "ร้องทุกข์",
  appeal: "อุทธรณ์",
  perf: "ใบประเมิน",
}

export interface HubWork {
  systems: { key: HubSystem; name: string; items: WorkSummaryDto[] }[]
  /** This person's evaluation forms of the two newest rounds, newest first. */
  forms: PerfFormDto[]
}

/**
 * Everything the systems hold about one person, read in parallel from the lists that exist (no endpoint was added).
 * A list that cannot be read is left out rather than failing the profile.
 */
export async function readHubWork(personId: string): Promise<HubWork> {
  const [lists, forms] = await Promise.all([
    Promise.all(HUB_SYSTEMS.map((key) => api<WorkSystemDto>(`/work/${key}`).then((d) => ({ key, name: d.name, items: d.items.filter((i) => i.person?.id === personId) }), () => null))),
    // a person's form is numbered <round>-<person> (PR2570-1-p05): asked for directly, a 404 means no form in that round
    api<{ rounds: PerfRoundSummaryDto[] }>("/perf")
      .then((r) => Promise.all(r.rounds.slice(0, 2).map((x) => api<PerfFormDto>(`/perf/forms/${x.no}-${personId}`).catch(() => null))))
      .catch((): (PerfFormDto | null)[] => []),
  ])
  return { systems: lists.filter((x) => x !== null), forms: forms.filter((x): x is PerfFormDto => x !== null) }
}

interface Chip {
  key: string
  label: string
  count: number
  tip: string
  href: string
}
interface ModuleRow {
  label: string
  chips: Chip[]
  total: number
  open: number
}

const statusWord = (open: boolean) => (open ? "กำลังดำเนินการ" : "เสร็จแล้ว")

/** The right arc: the menu's modules that hold systems about a person, in the menu's order, each with its systems' work. */
function moduleRows(role: RoleKey, personId: string, work: HubWork): ModuleRow[] {
  const groups = navFor(role).filter((e): e is NavGroup => e.kind === "group")
  const rows: ModuleRow[] = []
  for (const g of groups) {
    const pages = new Set<PageKey>(pagesIn(g).map((l) => l.page))
    const systems = work.systems.filter((s) => pages.has(pageOfSystem(s.key)))
    const hasPerf = pages.has("perf")
    if (!systems.length && !hasPerf) continue
    const chips: Chip[] = []
    if (hasPerf && work.forms.length) {
      const f = work.forms[0]!
      chips.push({
        key: "perf",
        label: SHORT.perf,
        count: work.forms.length,
        tip: ["ประเมินการปฏิบัติราชการ", ...work.forms.map((x) => `${x.round.title} · ${statusWord(x.status === "open")}`)].join("\n"),
        href: `/perf/${f.round.no}/${personId}`,
      })
    }
    for (const s of systems) {
      if (!s.items.length) continue
      const one = s.items.length === 1 ? s.items[0] : undefined
      chips.push({
        key: s.key,
        label: SHORT[s.key],
        count: s.items.length,
        tip: [s.name, ...s.items.slice(0, 5).map((i) => `${i.no} ${i.kindName} · ${statusWord(i.status === "open")}`), ...(s.items.length > 5 ? [`และอีก ${s.items.length - 5} เรื่อง`] : [])].join("\n"),
        href: one ? `/work/${s.key}/${one.no}` : `/work/${s.key}`,
      })
    }
    const all = [...systems.flatMap((s) => s.items.map((i) => i.status)), ...(hasPerf ? work.forms.map((f) => f.status) : [])]
    rows.push({ label: g.label, chips, total: all.length, open: all.filter((x) => x === "open").length })
  }
  return rows
}

/** A small mark before an item: navy where something is there, a hollow amber ring where it is still wanting. */
function Mark({ on, warn }: { on: boolean; warn?: boolean }) {
  return <span aria-hidden className={cn("size-2 shrink-0 rounded-full", on ? "bg-primary" : warn ? "ring-warn-dot ring-[1.5px] ring-inset" : "bg-line-strong")} />
}

function ChipLinks({ chips, className }: { chips: Chip[]; className?: string }) {
  return (
    <span className={cn("flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs", className)}>
      {chips.map((c) => (
        <Link key={c.key} href={c.href} data-tip={c.tip} className="text-primary underline-offset-2 hover:underline">
          {c.label} <span className="tabular-nums font-semibold">{c.count}</span>
        </Link>
      ))}
    </span>
  )
}

/** A heading of a column with its count at the right. */
function ColumnHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <p className="flex items-baseline justify-between gap-3">
      <span className="text-ink text-[15px] font-semibold">{title}</span>
      <span className="text-muted text-[13px]">{children}</span>
    </p>
  )
}

export function PersonHub({ person, position, role, work }: { person: PersonDetailDto; position: PositionDto | null; role: RoleKey; work: HubWork }) {
  const items = PERSONAL_ITEMS.map((it) => ({ key: it.key, label: it.label, hint: it.hint, done: person.items[it.key] }))
  const done = items.filter((i) => i.done).length
  const rows = moduleRows(role, person.id, work)
  const busy = rows.filter((r) => r.total > 0)
  const quiet = rows.filter((r) => r.total === 0)
  const total = busy.reduce((n, r) => n + r.total, 0)
  const open = busy.reduce((n, r) => n + r.open, 0)
  const unitHref = position && can(role, "org") ? "/org" : undefined
  // [mock] none of these is connected: the civil registry and the OCSC's SEIS are simulated, the Comptroller General's
  // data is the invented cross-department data further down the page
  const sources = [
    {
      lead: "ข้อมูลส่วนบุคคลมาจาก",
      items: [
        { label: "ทะเบียนราษฎร กรมการปกครอง", tip: "เลขประจำตัวประชาชน และวัน เดือน ปีเกิด (รายการที่ 2–3)" },
        { label: "เจ้าของประวัติบันทึกเอง", tip: "ข้อมูลส่วนบุคคลที่เจ้าของประวัติบันทึกเอง ตามคู่มือ ว 8/2567 ข้อ 2.2" },
      ],
    },
    {
      lead: "เชื่อมกับ",
      items: [
        { label: "SEIS ก.พ.", tip: "ทะเบียนประวัติอิเล็กทรอนิกส์ของ ก.พ." },
        { label: "กรมบัญชีกลาง", tip: "ข้อมูลเชื่อมโยงระหว่างหน่วยงานในสังกัดกระทรวงการคลัง" },
      ],
    },
  ]

  return (
    <section aria-label={`ศูนย์รวมข้อมูลของ ${person.name}`} className="bg-surface border-line shadow-soft rounded-card min-w-0 border print:hidden">
      <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(240px,280px)_minmax(0,1fr)] lg:gap-0">
        {/* the person, in the middle; first when the columns stack */}
        <div className="flex flex-col items-center gap-2.5 text-center lg:order-2 lg:px-6">
          <span className="border-line rounded-full border p-1.5">
            <Avatar name={person.name} src={person.avatarUrl} className="size-20 text-2xl" />
          </span>
          {/* the name is the page's heading, so it is not said again here */}
          <span className="text-ink text-[15px] leading-snug font-semibold">{position?.fullTitle ?? "ไม่ได้ครองตำแหน่ง"}</span>
          <span className="flex flex-wrap justify-center gap-1.5">
            {inService(person.status) ? <Tag>ข้าราชการ</Tag> : null}
            {position ? <Tag tone="accent">{position.level}</Tag> : null}
            <Pill tone={statusTone(person.status)}>{person.status}</Pill>
          </span>
          <span className="text-muted flex flex-wrap justify-center gap-x-2 text-[13px]">
            {unitHref ? (
              <Link href={unitHref} data-tip="สังกัดปัจจุบัน ดูในผังองค์กร" className="text-primary underline-offset-2 hover:underline">
                {position?.unitName}
              </Link>
            ) : position ? (
              <span>{position.unitName}</span>
            ) : null}
            {/* who holds no post is told so by the line above */}
            {position ? <span aria-hidden>·</span> : null}
            <a href="#ledger" data-tip="ประวัติการรับราชการ: บันทึกถาวร ตรวจสอบย้อนหลังได้" className="text-primary underline-offset-2 hover:underline">
              สมุดประวัติ {person.ledger.length} รายการ
            </a>
          </span>
        </div>

        {/* left: the nine items of personal data, each opening the card that lists them */}
        <div className="border-line border-t pt-5 lg:order-1 lg:border-t-0 lg:border-r lg:pt-0 lg:pr-6">
          <ColumnHead title="ข้อมูลส่วนบุคคล">
            บันทึกแล้ว <span className="text-ink font-semibold tabular-nums">{done}</span> / 9
          </ColumnHead>
          <span className="bg-line mt-2 block h-1 overflow-hidden rounded-full">
            <span className="bg-primary block h-full rounded-full" style={{ width: `${(done / 9) * 100}%` }} />
          </span>
          <ol className="mt-3.5 grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-x-4 gap-y-2">
            {items.map((it) => (
              <li key={it.key} className="flex min-w-0 items-start gap-2">
                {/* a long name wraps rather than end in "…" */}
                <span className="mt-[6px] flex">
                  <Mark on={it.done} warn={!it.done} />
                </span>
                <a href="#personal-items" data-tip={it.hint} className={cn("min-w-0 text-[13px] leading-snug underline-offset-2 hover:underline", it.done ? "text-ink-2" : "text-warn")}>
                  {it.label}
                  {it.done ? null : <span className="sr-only"> ยังไม่บันทึก</span>}
                </a>
              </li>
            ))}
          </ol>
        </div>

        {/* right: the menu's modules that hold work about this person */}
        <div className="border-line border-t pt-5 lg:order-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <ColumnHead title="งานในระบบ">{total ? `${total} เรื่อง${open ? ` · กำลังดำเนินการ ${open}` : ""}` : "ยังไม่มีเรื่อง"}</ColumnHead>
          {busy.length ? (
            <ul className="mt-3.5 grid gap-2.5">
              {busy.map((r) => (
                <li key={r.label} className="flex items-start gap-2">
                  <span className="mt-[7px]">
                    <Mark on />
                  </span>
                  <span className="min-w-0">
                    <span className="text-ink block text-[13px] font-semibold">
                      {r.label}
                      <span className="text-muted ml-1.5 text-xs font-normal tabular-nums">{r.total} เรื่อง</span>
                    </span>
                    {r.chips.length ? <ChipLinks chips={r.chips} /> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {quiet.length ? <p className="text-muted mt-3 text-xs leading-relaxed">ไม่มีเรื่องใน {quiet.map((r) => r.label).join(" · ")}</p> : null}
        </div>
      </div>

      {/* the foot: where each side of the record is fed from */}
      <div className="border-line text-muted flex flex-wrap justify-between gap-x-6 gap-y-1 border-t px-5 py-3 text-xs sm:px-6">
        {sources.map((side) => (
          <p key={side.lead}>
            {side.lead}{" "}
            {side.items.map((x, i) => (
              <span key={x.label}>
                {i ? <span aria-hidden> · </span> : null}
                <span data-tip={x.tip} className="text-ink-2 cursor-help font-medium">
                  {x.label}
                </span>
              </span>
            ))}
          </p>
        ))}
      </div>
    </section>
  )
}
