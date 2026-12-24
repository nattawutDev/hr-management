import type { MatchPersonDto } from "@mofhr/contracts"
import { Briefcase, CalendarDays, ChevronRight, Flag, GraduationCap, IdCard, Star, User } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { RequestAccess } from "@/features/profile/request-access"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Card } from "@/shared/ui/card"
import { PersonName } from "@/shared/ui/person-name"
import { Pill, Tag, type TagTone } from "@/shared/ui/pill"
import { Breakdown } from "./match-facts"
import { TIER, deptShort } from "./match-ui"
import { ScoreRing } from "./score-ring"

// Pieces of screen 01c (the SANHA guide): one person against one vacant post.

/** Who the person is (SANHA 01c ④): from the profile for สป.กค. staff; other departments' records are asked for (PDPA). */
export function ProfileCard({ p, canProfile }: { p: MatchPersonDto; canProfile: boolean }) {
  const c = p.candidate
  const pr = p.profile
  const facts: [ReactNode, string, ReactNode][] = [
    [<IdCard key="i" className="size-4" aria-hidden />, c.inOrg ? "เลขที่ตำแหน่งปัจจุบัน" : "สังกัด", c.inOrg ? (pr?.positionNo ?? "—") : c.deptName],
    [<User key="u" className="size-4" aria-hidden />, "อายุ / เพศ", `${c.age !== null ? `${c.age} ปี` : "—"}${c.gender ? ` · ${c.gender}` : ""}`],
    [<CalendarDays key="c" className="size-4" aria-hidden />, "เข้ารับราชการ", pr ? `${thDate(pr.startedAt)} (${c.years} ปี)` : `${c.years} ปี`],
    [<Briefcase key="b" className="size-4" aria-hidden />, "ดำรงระดับปัจจุบัน", pr?.levelSince ? `${c.level} ตั้งแต่ ${thDate(pr.levelSince)}` : c.level || "—"],
    [<GraduationCap key="g" className="size-4" aria-hidden />, "วุฒิสูงสุด", c.education],
  ]
  return (
    <Card className="text-center">
      <Avatar name={c.name} src={c.avatarUrl} className="ring-info-bg mx-auto size-24 text-3xl ring-4" />
      <h2 className="mt-3 text-[19px] leading-snug"><PersonName name={c.name} /></h2>
      <p className="text-ink-2 text-[13px]">{c.fullTitle}</p>
      <p className="text-muted text-[13px]">{c.inOrg ? `${c.unitName} · สป.กค.` : `${c.unitName} · ${c.deptName}`}</p>
      <span className="mt-3 flex flex-wrap justify-center gap-1.5">
        <span className="bg-primary text-primary-fg inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold">
          <Flag className="size-3.5" aria-hidden />
          อันดับ {p.rank} จาก {p.total} คน
        </span>
        <Tag tone={c.inOrg ? "info" : "warn"}>{deptShort(c.deptKey, c.deptName)}</Tag>
      </span>
      <dl className="divide-line mt-4 divide-y text-left text-[13px]">
        {facts.map(([icon, label, value]) => (
          <div key={label} className="flex items-center gap-2 py-2.5">
            <span className="text-muted">{icon}</span>
            <dt className="text-muted flex-1">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {c.inOrg && c.personId && canProfile ? (
        <Link href={`/people/${c.personId}`} className="text-primary hover:bg-selected group mt-2 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold">
          ดูทะเบียนประวัติ
          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      ) : !c.inOrg ? (
        <div className="bg-sand/60 mt-2 flex flex-col items-center gap-1 rounded-control px-3 py-2.5">
          <p className="text-warn text-xs">ข้อมูลเต็มของบุคลากร{c.deptName} ต้องขอผ่าน Integration Hub ตามสิทธิ์ (PDPA)</p>
          <RequestAccess dept={c.deptName} />
        </div>
      ) : null}
    </Card>
  )
}

/** The person's skills; the ones the post needs are lit (SANHA 01c ⑦). */
export function SkillsCard({ p }: { p: MatchPersonDto }) {
  const c = p.candidate
  const needed = c.skills.filter((s) => s.held).map((s) => s.name)
  return (
    <Card>
      <h2 className="mb-3 flex items-center gap-2 text-[16px]">
        <Star className="text-primary size-4" aria-hidden />
        ทักษะและความสามารถ
      </h2>
      <ul className="flex flex-wrap gap-1.5">
        {needed.map((k) => (
          <li key={k}>
            <Tag tone="accent">{k}</Tag>
          </li>
        ))}
        {c.extraSkills.map((k) => (
          <li key={k}>
            <Tag tone="neutral">{k}</Tag>
          </li>
        ))}
        {!needed.length && !c.extraSkills.length ? <li className="text-muted text-[13px]">ไม่มีข้อมูลทักษะ</li> : null}
      </ul>
      <p className="text-muted mt-3 text-xs">สีม่วง = ทักษะที่ตำแหน่งเป้าหมายต้องการ</p>
    </Card>
  )
}

/** The score and its make-up (SANHA 01c ⑤): the ring, the post, and each side with its weight. */
export function ScorePanel({ p }: { p: MatchPersonDto }) {
  const c = p.candidate
  const tier = TIER[c.tier]
  return (
    <section className="bg-surface border-line shadow-soft grid overflow-hidden rounded-card border md:grid-cols-[230px_minmax(0,1fr)]">
      <div className="bg-selected flex flex-col items-center justify-center gap-2 p-5">
        <ScoreRing value={c.score} size={150} label="คะแนนความเหมาะสม" />
        <p className="text-muted text-xs">คะแนนความเหมาะสม</p>
        <Pill tone={tier.tone}>{tier.label}</Pill>
      </div>
      <div className="p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-muted text-xs">ตำแหน่งเป้าหมาย</p>
            <p className="font-semibold">{p.position.fullTitle}</p>
            <p className="text-muted text-xs">{p.position.unitName} · เลขที่ {p.position.no}</p>
          </div>
          <Tag tone="neutral">อัตราว่าง 1 · {c.moveLabel}</Tag>
        </div>
        <Breakdown c={c} weights={p.weights} bare />
        <p className="text-muted mt-3 text-xs">ตัวเลขแต่ละด้านคือคะแนนเต็ม 100 ป้าย % คือน้ำหนัก รวมได้ {c.score} จาก 100</p>
      </div>
    </section>
  )
}

const LEDGER_TONE: Record<string, TagTone> = { บรรจุ: "neutral", ย้าย: "info", รับโอน: "accent", เลื่อนระดับ: "ok", พ้นทดลองงาน: "ok", ออกจากราชการ: "danger" }

/** Work history (SANHA 01c "ประวัติการทำงาน"): the career ledger, newest first; other departments' is asked for. */
export function WorkHistory({ p }: { p: MatchPersonDto }) {
  const c = p.candidate
  return (
    <Card>
      <h2 className="mb-4 flex items-center gap-2 text-[16px]">
        <Briefcase className="text-primary size-4" aria-hidden />
        ประวัติการทำงาน
      </h2>
      <ol className="border-line ml-2 flex flex-col gap-4 border-l pl-5">
        <li className="relative">
          <span className="bg-primary ring-surface absolute top-1 -left-[27px] size-3 rounded-full ring-4" aria-hidden />
          <p className="text-muted text-xs">ปัจจุบัน</p>
          <p className="font-semibold">{c.fullTitle}</p>
          <p className="text-muted text-[13px]">{c.inOrg ? `${c.unitName} · สป.กค.` : `${c.unitName} · ${c.deptName}`}</p>
        </li>
        {p.profile
          ? p.profile.ledger.map((e) => (
              <li key={`${e.at}-${e.text}`} className="relative">
                <span className="border-line-strong bg-surface absolute top-1 -left-[26px] size-2.5 rounded-full border-2" aria-hidden />
                <p className="text-muted flex items-center gap-2 text-xs">
                  {thDate(e.at)}
                  <Tag tone={LEDGER_TONE[e.type] ?? "neutral"}>{e.type}</Tag>
                </p>
                <p className="text-[13px]">{e.text}</p>
              </li>
            ))
          : null}
      </ol>
      {!p.profile ? <p className="text-muted mt-4 text-xs">ประวัติการทำงานย้อนหลังต้องขอจาก{c.deptName}ผ่าน Integration Hub</p> : null}
    </Card>
  )
}
