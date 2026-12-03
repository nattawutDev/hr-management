import type { MatchCandidateDto, MatchDto } from "@mofhr/contracts"
import { ChevronDown } from "lucide-react"
import type { ReactNode } from "react"
import Link from "next/link"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Card, CardHeader } from "@/shared/ui/card"
import { LinkPending } from "@/shared/ui/link-pending"
import { SHOW_FROM, TIER, deptShort, matchHref } from "./match-ui"

/** The ranked list (left column of the Figma J03-6), with who was left out and how the score is made. */
export function CandidateList({ m, position }: { m: MatchDto; position: string }) {
  const shown = m.candidates.filter((c, i) => c.score >= SHOW_FROM || i < 3)
  const folded = m.candidates.slice(shown.length)
  const inOrg = m.candidates.filter((c) => c.inOrg).length
  const out = m.excluded.reduce((s, e) => s + e.count, 0)
  return (
    <Card>
      <CardHeader
        title="ผู้ที่เหมาะสม"
        subtitle={
          <>
            เรียงตามคะแนนความเหมาะสม · ใน สป.กค. {inOrg} คน{m.crossDept ? ` · ข้ามกรม ${m.candidates.length - inOrg} คน` : ""}
          </>
        }
      />
      {m.candidates.length ? (
        <ol className="flex flex-col gap-2">
          {shown.map((c, i) => (
            <li key={c.key}>
              <Row c={c} rank={i + 1} on={c.key === m.pick?.key} href={matchHref(position, c.key)} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-muted text-[13px]">ยังไม่มีใครเข้าเกณฑ์ของตำแหน่งนี้</p>
      )}
      {folded.length ? (
        <Fold title={`อีก ${folded.length} คน คะแนนต่ำกว่า ${SHOW_FROM}%`}>
          <ol className="flex flex-col gap-2" start={shown.length + 1}>
            {folded.map((c, i) => (
              <li key={c.key}>
                <Row c={c} rank={shown.length + i + 1} on={c.key === m.pick?.key} href={matchHref(position, c.key)} />
              </li>
            ))}
          </ol>
        </Fold>
      ) : null}
      <div className="border-line mt-4 flex flex-col gap-1 border-t pt-3">
        {out ? (
          <Fold title={`ไม่นำมาคิด ${out} คน`} tip="คนที่ไม่ตรงเงื่อนไขพื้นฐานของตำแหน่ง ระบบไม่ให้คะแนน">
            <ul className="flex flex-col gap-1 text-[13px]">
              {m.excluded.map((e) => (
                <li key={e.reason} className="flex justify-between gap-3">
                  <span className="text-ink-2">{e.reason}</span>
                  <span className="text-muted tabular-nums">{e.count} คน</span>
                </li>
              ))}
            </ul>
          </Fold>
        ) : null}
        <Fold title="วิธีคิดคะแนน" tip="คะแนนเต็ม 100 จาก 4 ด้าน ทุกคะแนนย้อนดูได้ว่ามาจากข้อมูลใด">
          <ul className="flex flex-col gap-2 text-[13px]">
            {m.weights.map((w) => (
              <li key={w.key}>
                <span className="flex justify-between gap-3 font-semibold">
                  {w.label}
                  <span className="text-primary tabular-nums">{w.max}</span>
                </span>
                <span className="text-muted block text-xs">{w.how}</span>
              </li>
            ))}
            <li className="text-muted text-xs">เกณฑ์: 80 ขึ้นไป เหมาะสมมาก · 65–79 เหมาะสม · 50–64 พอใช้ ต้องพัฒนา · ต่ำกว่า 50 ยังไม่แนะนำ</li>
          </ul>
        </Fold>
      </div>
    </Card>
  )
}

function Row({ c, rank, on, href }: { c: MatchCandidateDto; rank: number; on: boolean; href: string }) {
  const tier = TIER[c.tier]
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={on ? "true" : undefined}
      className={cn("relative flex items-center gap-3 overflow-hidden rounded-control border px-3 py-2.5 transition-[background-color,border-color] duration-200", on ? "border-primary bg-selected" : "border-line hover:bg-surface-muted hover:border-line-strong")}
    >
      <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums", on ? "bg-primary text-primary-fg" : "bg-info-bg text-primary")}>{rank}</span>
      <Avatar name={c.name} src={c.avatarUrl} className="size-10 text-sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold">{c.name}</span>
        <span className="flex items-center gap-1.5 text-xs">
          <span className={cn("shrink-0 rounded-full px-1.5 py-px text-[10.5px] font-bold", c.inOrg ? "bg-info-bg text-primary" : "bg-sand text-warn")} data-tip={c.deptName}>
            {deptShort(c.deptKey, c.deptName)}
          </span>
          <span className="text-muted truncate">{c.fullTitle}</span>
        </span>
        <span className="bg-surface-muted mt-1.5 block h-1.5 w-full max-w-40 overflow-hidden rounded-full" role="img" aria-label={`${tier.label} ${c.score}%`} data-tip={`${tier.label} · ${c.moveLabel}`}>
          <span className={cn("block h-full rounded-full", tier.bar)} style={{ width: `${c.score}%` }} />
        </span>
      </span>
      <b className="text-primary shrink-0 text-[15px] tabular-nums">{c.score}%</b>
      <LinkPending />
    </Link>
  )
}

function Fold({ title, tip, children }: { title: string; tip?: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="text-primary hover:bg-selected -mx-2 flex list-none items-center gap-1 rounded-control px-2 py-1.5 text-[13px] font-semibold transition-colors [&::-webkit-details-marker]:hidden" data-tip={tip}>
        {title}
        <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="pt-2 pb-1">{children}</div>
    </details>
  )
}
