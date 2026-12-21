import type { WorkSystemDto } from "@mofhr/contracts"
import { ChevronRight, Plus, Repeat } from "lucide-react"
import Link from "next/link"
import { actAs } from "@/features/work/actions"
import { api, notFoundOn404 } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { LaneTag } from "@/shared/ui/lane"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"

/**
 * The page of one of the seven systems of the work engine (21 Dec 2026): the kinds of work it has, who may start
 * each, and every piece of work with what it waits for. Work waiting for the role comes first.
 */
export default async function WorkSystemPage({ params, searchParams }: { params: Promise<{ system: string }>; searchParams: Promise<{ show?: string }> }) {
  const [{ system }, { show }] = await Promise.all([params, searchParams])
  const s = await api<WorkSystemDto>(`/work/${system}`).catch(notFoundOn404)
  const mine = s.items.filter((i) => i.mine)
  const filter = show === "mine" ? "mine" : show === "done" ? "done" : show === "open" ? "open" : "all"
  const shown = (filter === "mine" ? mine : filter === "done" ? s.items.filter((i) => i.status === "done") : filter === "open" ? s.items.filter((i) => i.status === "open") : s.items).toSorted((a, b) => Number(b.mine) - Number(a.mine))
  const tabs = [
    { key: "all", label: `ทั้งหมด ${s.items.length}` },
    { key: "mine", label: `รอคุณ ${mine.length}` },
    { key: "open", label: `กำลังดำเนินการ ${s.items.filter((i) => i.status === "open").length}` },
    { key: "done", label: `เสร็จแล้ว ${s.items.filter((i) => i.status === "done").length}` },
  ]
  return (
    <>
      <PageHeader crumbs={[{ label: s.module }, { label: s.name }]} title={s.name} meta={<span>{s.hint}</span>} />

      <div className={cn("grid gap-4", s.kinds.length > 1 ? "md:grid-cols-2 xl:grid-cols-3" : "")}>
        {s.kinds.map((k) => (
          <Card key={k.key} className="flex flex-col gap-3">
            <div>
              <h2 className="text-[16px] leading-[1.4]">{k.name}</h2>
              <p className="text-ink-2 mt-0.5 text-[13px] leading-[1.55]">{k.hint}</p>
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-2 text-[13px]">
              <Pill tone={s.items.some((i) => i.kind === k.key && i.status === "open") ? "warn" : "ok"}>กำลังดำเนินการ {s.items.filter((i) => i.kind === k.key && i.status === "open").length}</Pill>
              <span className="flex-1" />
              {k.canStart ? (
                <LinkButton href={`/work/${s.key}/new/${k.key}`} variant="primary" size="sm">
                  <Plus className="size-4" aria-hidden />
                  เริ่ม{k.name}
                </LinkButton>
              ) : (
                // [mock] testers play every role: one press becomes the role that starts it and opens the form
                <form action={actAs.bind(null, k.starter, `/work/${s.key}/new/${k.key}`)} className="flex flex-col items-end gap-1">
                  <SubmitButton variant="outline" size="sm" pendingLabel="กำลังสลับ…">
                    <Repeat className="size-4" aria-hidden />
                    เริ่ม{k.name}
                  </SubmitButton>
                  <span className="text-muted text-xs">สลับเป็น{k.startedBy}</span>
                </form>
              )}
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          title="รายการ"
          subtitle="งานที่รอคุณอยู่ด้านบน คลิกแถวเพื่อเปิดและดำเนินการ"
          aside={
            <nav aria-label="กรองรายการ" className="flex flex-wrap gap-1.5">
              {tabs.map((t) => (
                <Link key={t.key} href={t.key === "all" ? `/work/${s.key}` : `/work/${s.key}?show=${t.key}`} className={cn("rounded-full border px-3 py-1 text-[13px] font-medium transition-colors", filter === t.key ? "bg-highlight-bg text-highlight border-transparent" : "border-line text-ink-2 hover:bg-surface-muted")}>
                  {t.label}
                </Link>
              ))}
            </nav>
          }
        />
        {shown.length ? (
          <ul className="divide-line -mx-2 flex flex-col divide-y">
            {shown.map((i) => (
              <li key={i.no}>
                <Link href={`/work/${s.key}/${i.no}`} className={cn("hover:bg-surface-muted group grid items-center gap-x-4 gap-y-1.5 rounded-control px-2 py-3 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.4fr)_auto]", i.mine && "bg-info-bg/50")}>
                  <span className="flex min-w-0 items-center gap-3">
                    {i.person ? <Avatar name={i.person.name} src={i.person.photo} className="size-9" /> : null}
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-semibold">{i.title}</span>
                      <span className="text-muted block text-xs">
                        {i.no} · {i.kindName} · เริ่ม {thDate(i.startedAt)}
                      </span>
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    {i.status === "done" ? (
                      <span className="text-ink-2 truncate text-[13px]">{i.ended}</span>
                    ) : (
                      i.waiting.slice(0, 2).map((w) => (
                        <span key={w.box} className="flex min-w-0 flex-wrap items-center gap-x-2 text-[13px]">
                          <span className="truncate font-medium">{w.title}</span>
                          <LaneTag lane={w.lane} name={w.laneName} />
                        </span>
                      ))
                    )}
                    {i.stage ? <span className="text-muted truncate text-xs">ช่วง: {i.stage}</span> : null}
                  </span>
                  <span className="flex items-center gap-2 justify-self-end">
                    {i.mine ? <Pill tone="info">รอคุณ</Pill> : i.status === "done" ? <Pill tone="ok">เสร็จแล้ว</Pill> : <Pill tone="warn">กำลังดำเนินการ</Pill>}
                    <ChevronRight className="text-faint size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted py-6 text-center text-[13.5px]">ไม่มีรายการ</p>
        )}
      </Card>

    </>
  )
}
