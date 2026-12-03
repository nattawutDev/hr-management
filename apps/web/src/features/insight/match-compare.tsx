import type { MatchCandidateDto, MatchDto } from "@mofhr/contracts"
import Link from "next/link"
import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Card, CardHeader } from "@/shared/ui/card"
import { Pill } from "@/shared/ui/pill"
import { TIER, deptShort, matchHref } from "./match-ui"

/** The top three (and the person in view, if lower) side by side, the best of each row marked. */
export function CompareTable({ m, position }: { m: MatchDto; position: string }) {
  const top = m.candidates.slice(0, 3)
  // The DTO is plain JSON: people are the same person by key, never by object identity.
  const cols = m.pick && !top.some((c) => c.key === m.pick!.key) ? [...top, m.pick] : top
  const rankOf = (c: MatchCandidateDto) => m.candidates.findIndex((x) => x.key === c.key) + 1
  if (cols.length < 2) return null
  const factor = (c: MatchCandidateDto, key: string) => c.factors.find((f) => f.key === key)!
  const rows: { label: string; value: (c: MatchCandidateDto) => number | null; show: (c: MatchCandidateDto) => ReactNode }[] = [
    { label: "คะแนนรวม", value: (c) => c.score, show: (c) => <span className="flex flex-col items-start gap-1"><b className="text-[18px] tabular-nums">{c.score}%</b><Pill tone={TIER[c.tier].tone}>{TIER[c.tier].label}</Pill></span> },
    ...m.weights.map((w) => ({
      label: w.label,
      value: (c: MatchCandidateDto) => factor(c, w.key).points,
      show: (c: MatchCandidateDto) => (
        <span>
          <b className="tabular-nums">{factor(c, w.key).points}</b>
          <span className="text-muted">/{w.max}</span>
          <span className="text-muted block text-xs">{factor(c, w.key).note}</span>
        </span>
      ),
    })),
    { label: "รูปแบบการบรรจุ", value: () => null, show: (c) => <span className="text-[13px]">{c.moveLabel}</span> },
    { label: "ข้อควรพิจารณา", value: (c) => -c.cautions.length, show: (c) => <span className="text-[13px]">{c.cautions.length} ข้อ</span> },
  ]
  return (
    <Card>
      <div id="compare" className="scroll-mt-24" />
      <CardHeader title="เทียบผู้เหมาะสม" subtitle={`${cols.length} คน · ช่องสีเขียวคือดีที่สุดในแต่ละด้าน · คลิกชื่อเพื่อเปิดผลการจับคู่`} />
      <div className="border-line overflow-x-auto rounded-control border">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead className="bg-surface-muted text-left">
            <tr>
              <th className="text-muted w-44 px-3 py-2 text-xs font-semibold">ด้าน</th>
              {cols.map((c) => (
                <th key={c.key} className={cn("px-3 py-2 font-normal", c.key === m.pick?.key && "bg-selected")}>
                  <Link href={matchHref(position, c.key)} scroll={false} className="group flex items-center gap-2">
                    <Avatar name={c.name} src={c.avatarUrl} className="size-8 text-xs" />
                    <span className="min-w-0">
                      <span className="group-hover:text-primary block truncate font-semibold">{c.name}</span>
                      <span className="text-muted block truncate text-xs">{deptShort(c.deptKey, c.deptName)} · อันดับ {rankOf(c)}</span>
                    </span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {rows.map((r) => {
              const values = cols.map(r.value)
              const best = values.every((v) => v === null) ? null : Math.max(...values.map((v) => v ?? -Infinity))
              const lead = best !== null && values.filter((v) => v === best).length < cols.length
              return (
                <tr key={r.label}>
                  <th className="text-ink-2 px-3 py-2.5 text-left align-top text-xs font-semibold">{r.label}</th>
                  {cols.map((c, i) => (
                    <td key={c.key} className={cn("px-3 py-2.5 align-top", lead && values[i] === best ? "bg-ok-bg/60" : c.key === m.pick?.key && "bg-selected/60")}>
                      {r.show(c)}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
