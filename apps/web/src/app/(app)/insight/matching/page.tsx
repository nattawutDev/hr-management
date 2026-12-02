import type { MatchDto } from "@mofhr/contracts"
import { Briefcase } from "lucide-react"
import Link from "next/link"
import { ScoreRing } from "@/features/insight/score-ring"
import { api } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Banner } from "@/shared/ui/banner"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

export default async function MatchingPage({ searchParams }: { searchParams: Promise<{ position?: string }> }) {
  const { position } = await searchParams
  const m = await api<MatchDto>(`/insight/matching${position ? `?position=${encodeURIComponent(position)}` : ""}`)
  return (
    <>
      <PageHeader crumbs={[{ label: "ตัวอย่างแนวคิด" }, { label: "จับคู่ตำแหน่ง" }]} title="ระบบจับคู่ตำแหน่ง" actions={<MockTag>ตัวอย่างแนวคิด ยังไม่มีใน flow ของ SA</MockTag>} />
      <Banner tone="warn">คะแนนในหน้านี้เป็นค่าสมมติ ยังไม่มีการคำนวณจริง ใช้เพื่อให้เห็นภาพหน้าจอเท่านั้น</Banner>
      {m.position ? (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader title="ผู้ที่เหมาะสม" subtitle="บุคลากรภายในที่ใกล้เคียงกับตำแหน่งที่เลือก" />
            <ol className="flex flex-col gap-3">
              {m.picks.map((p, i) => (
                <li key={p.person.id} className="border-line relative flex items-center gap-4 rounded-control border py-3 pr-4 pl-12">
                  <span className="bg-accent text-primary-fg absolute top-0 left-3 grid h-8 w-6 place-items-center rounded-b text-xs font-bold">{i + 1}</span>
                  <Avatar name={p.person.name} src={p.person.avatarUrl} className="size-14 text-lg" />
                  <span className="min-w-0 flex-1">
                    <Link href={`/people/${p.person.id}`} className="font-semibold underline-offset-2 hover:underline">{p.person.name}</Link>
                    <span className="text-muted block text-[13px]">{p.title}</span>
                    <Pill tone="info" dot={false} className="mt-1">{p.unitName}</Pill>
                  </span>
                  <span className="text-center">
                    <ScoreRing value={p.score} label="ความเหมาะสม" />
                    <span className="text-muted block text-xs">ความเหมาะสม</span>
                  </span>
                </li>
              ))}
              {m.picks.length ? null : <li className="text-muted text-[13px]">ไม่มีข้อมูลตัวอย่างสำหรับตำแหน่งนี้</li>}
            </ol>
          </Card>
          <Card>
            <CardHeader title="การจับคู่ตำแหน่ง" subtitle="เลือกตำแหน่งว่างเพื่อดูผู้ที่ใกล้เคียง" />
            <ul className="flex flex-col gap-2">
              {m.vacancies.map((v) => (
                <li key={v.no}>
                  <Link href={`/insight/matching?position=${v.no}`} className={cn("flex items-center gap-3 rounded-control border px-4 py-3", v.no === m.position!.no ? "border-primary bg-selected" : "border-line hover:bg-surface-muted")}>
                    <span className="bg-info-bg text-primary grid size-10 shrink-0 place-items-center rounded-full"><Briefcase className="size-5" aria-hidden /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{v.fullTitle}</span>
                      <span className="text-muted block text-[13px]">{v.unitName} · เลขที่ {v.no}</span>
                    </span>
                    {v.caseNo ? <Pill tone="warn">กำลังสรรหา {v.caseNo}</Pill> : <Pill tone="neutral">ว่าง</Pill>}
                  </Link>
                </li>
              ))}
            </ul>
            {m.picks[0] ? (
              <div className="mt-6 flex flex-col items-center gap-2">
                <Pill tone="info" dot={false}>ผลการจับคู่</Pill>
                <ScoreRing value={m.picks[0].score} size={150} label="Compatibility Score" />
                <p className="font-semibold">Compatibility Score</p>
                <p className="text-muted text-[13px]">{m.picks[0].person.name} กับ {m.position.fullTitle}</p>
              </div>
            ) : null}
          </Card>
        </div>
      ) : (
        <Card><p className="text-muted">ตอนนี้ไม่มีตำแหน่งว่าง</p></Card>
      )}
    </>
  )
}
