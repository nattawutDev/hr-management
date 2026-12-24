import type { TalentHitDto, TalentScope, TalentSearchDto } from "@mofhr/contracts"
import { Building2, Check, ChevronRight, Globe2, SearchX, X } from "lucide-react"
import Link from "next/link"
import { RequestAccess } from "@/features/profile/request-access"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { buttonClass } from "@/shared/ui/button"
import { Card } from "@/shared/ui/card"
import { LinkPending } from "@/shared/ui/link-pending"
import { PageHeader } from "@/shared/ui/page-header"
import { PersonName } from "@/shared/ui/person-name"
import { MockTag } from "@/shared/ui/pill"
import { CARDS, type Query, href } from "./address"
import { SkillSearch } from "./skill-search"

function toggle(list: string[], name: string): string[] {
  return list.includes(name) ? list.filter((x) => x !== name) : [...list, name]
}

/**
 * Find people by skill, in สป.กค. or across the ministry's departments. Picked skills narrow the list (a person
 * must hold all of them); free text matches a skill, a name or a title. The first cards are drawn, the rest when asked
 * for (`show`). The links that only change the search are not fetched ahead: a page of cards holds a hundred of them.
 * [mock] People of other departments are invented, and their full record is behind a cross-department request.
 */
export default async function TalentPage({ searchParams }: { searchParams: Promise<{ q?: string; skills?: string; scope?: string; dept?: string; show?: string }> }) {
  const sp = await searchParams
  const at: Query = {
    q: (sp.q ?? "").trim(),
    skills: (sp.skills ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    scope: sp.scope === "org" ? "org" : "mof",
    dept: sp.dept ?? null,
  }
  const cards = Math.max(CARDS, /^\d{1,3}$/.test(sp.show ?? "") ? Number(sp.show) : 0)
  const find = (scope: TalentScope, dept: string | null, limit: number) => {
    const search = href(at, { scope, dept }).split("?")[1]
    return api<TalentSearchDto>(`/insight/talent?limit=${limit}${search ? `&${search}` : ""}`)
  }
  const searching = Boolean(at.q || at.skills.length)
  const [res, wider, role] = await Promise.all([
    find(at.scope, at.dept, cards),
    // Searching inside the office only: also count what the whole ministry would give, to offer it.
    at.scope === "org" && searching ? find("mof", null, 0) : null,
    currentRole(),
  ])
  const buttons = res.skillCounts.filter((k) => k.button)
  // a skill that was typed, or came with the address, stands first among the buttons while it is a condition
  const typed = at.skills.filter((k) => !buttons.some((t) => t.name === k)).map((name) => ({ name, count: 0 }))

  return (
    <>
      <PageHeader
        crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "ค้นหาตามทักษะ" }]}
        title="ค้นหาตามทักษะ"
        meta={
          <>
            <span>หาคนที่มีทักษะที่ต้องการ ใน สป.กค. หรือข้ามกรมในกระทรวงการคลัง</span>
            <MockTag tip="บุคลากรของกรมอื่นเป็นข้อมูลสมมติ ส่วนของ สป.กค. เป็นข้อมูลสาธิตชุดเดียวกับทะเบียนประวัติ">คนของกรมอื่นเป็นข้อมูลสมมติ</MockTag>
          </>
        }
      />

      <section className="bg-surface border-line shadow-soft flex flex-col gap-4 rounded-card border p-5">
        <div className="flex flex-wrap items-center gap-3">
          <SkillSearch at={at} skills={res.skillCounts.filter((k) => !at.skills.includes(k.name)).map((k) => k.name)} />
          {/* Where to look: this office only, or every department of the ministry. */}
          <div role="group" aria-label="ขอบเขตการค้นหา" className="bg-surface-muted flex rounded-full p-1">
            {(
              [
                ["org", "ใน สป.กค.", Building2, "ค้นหาเฉพาะบุคลากรของสำนักงานปลัดกระทรวงการคลัง"],
                ["mof", "ข้ามกรม", Globe2, "ค้นหาบุคลากรทุกกรมในกระทรวงการคลัง\nโปรไฟล์ของกรมอื่นต้องขอสิทธิ์ก่อนเปิดดู"],
              ] as const
            ).map(([key, label, Icon, tip]) => (
              <Link
                key={key}
                href={href(at, { scope: key, dept: null })}
                scroll={false}
                aria-current={at.scope === key ? "true" : undefined}
                data-tip={tip}
                className={cn("relative flex h-10 items-center gap-1.5 overflow-hidden rounded-full px-4 text-[13.5px] font-semibold transition-colors", at.scope === key ? "bg-surface text-primary shadow-soft" : "text-muted hover:text-ink")}
              >
                <Icon className="size-4" aria-hidden />
                {label}
                <LinkPending className="inset-x-3" />
              </Link>
            ))}
          </div>
        </div>

        <div>
          <p className="text-muted mb-2 text-xs font-semibold">
            เลือกได้หลายทักษะ คนที่พบต้องมีครบทุกทักษะที่เลือก · ทักษะอื่นพิมพ์ในช่องค้นหา
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {[...typed, ...buttons].map((k) => {
              const on = at.skills.includes(k.name)
              return (
                <li key={k.name}>
                  <Link
                    href={href(at, { skills: toggle(at.skills, k.name), dept: null })}
                    scroll={false}
                    prefetch={false}
                    data-tip={on ? `เอา “${k.name}” ออกจากเงื่อนไข` : `${k.count} คนมีทักษะนี้ · คลิกเพื่อเพิ่มเป็นเงื่อนไข`}
                    className={cn(
                      "relative inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-full border px-3 text-[13px] font-medium transition-[background-color,border-color,color,scale] active:scale-[0.96]",
                      on ? "bg-primary border-primary text-primary-fg" : "bg-surface border-line hover:border-accent hover:text-primary",
                    )}
                  >
                    {on ? <Check className="size-3.5" aria-hidden /> : null}
                    {k.name}
                    {on ? <X className="size-3.5 opacity-80" aria-hidden /> : k.count ? <span className="text-muted text-xs tabular-nums">{k.count}</span> : null}
                    <LinkPending className="inset-x-2" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px]" aria-live="polite">
          <b className="font-semibold">{searching ? `พบ ${res.total} คน` : `บุคลากรทั้งหมด ${res.total} คน`}</b>
          {searching ? (
            <Link href={href({ q: "", skills: [], scope: at.scope, dept: null }, {})} scroll={false} className="text-primary hover:bg-selected ml-2 rounded-full px-2 py-0.5 text-[13px] font-semibold">
              ล้างการค้นหา
            </Link>
          ) : null}
        </p>
        {at.scope === "mof" ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="กรองตามกรม">
            <li>
              <Link href={href(at, { dept: null })} scroll={false} className={cn("inline-flex h-8 items-center rounded-full px-3 text-[13px] font-medium transition-colors", !at.dept ? "bg-ink text-primary-fg" : "text-ink-2 hover:bg-surface-muted")}>
                ทุกกรม
              </Link>
            </li>
            {res.depts
              .filter((d) => d.count > 0)
              .map((d) => (
                <li key={d.key}>
                  <Link href={href(at, { dept: at.dept === d.key ? null : d.key })} scroll={false} data-tip={`ดูเฉพาะ${d.name}`} className={cn("relative inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-full px-3 text-[13px] font-medium transition-colors", at.dept === d.key ? "bg-ink text-primary-fg" : "text-ink-2 hover:bg-surface-muted")}>
                    {d.key === "ops" ? "สป.กค." : d.name}
                    <span className="font-normal tabular-nums">{d.count}</span>
                    <LinkPending className="inset-x-2" />
                  </Link>
                </li>
              ))}
          </ul>
        ) : null}
      </div>

      {res.hits.length ? (
        <>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {res.hits.map((h) => (
              <li key={`${h.deptKey}-${h.personId ?? h.name}`} className="min-w-0">
                <PersonCard hit={h} at={at} canProfile={can(role, "profile")} />
              </li>
            ))}
          </ul>
          {res.hits.length < res.total ? (
            <div className="flex flex-col items-center gap-2 pt-1">
              <p className="text-muted text-[13px]">
                แสดง {res.hits.length} จาก {res.total} คน
              </p>
              <Link href={href(at, {}, res.hits.length + CARDS)} replace scroll={false} prefetch={false} className={buttonClass("outline", "lg", "relative overflow-hidden")}>
                แสดงเพิ่มอีก {Math.min(CARDS, res.total - res.hits.length)} คน
                <LinkPending />
              </Link>
            </div>
          ) : null}
        </>
      ) : (
        <Card className="flex flex-col items-center gap-2 py-10 text-center">
          <SearchX className="text-faint size-9" aria-hidden />
          <p className="font-semibold">ไม่พบคนที่ตรงกับการค้นหา{at.scope === "org" ? "ใน สป.กค." : ""}</p>
          {wider && wider.total ? (
            <Link href={href(at, { scope: "mof", dept: null })} className="bg-primary text-primary-fg hover:bg-primary-hover mt-2 inline-flex h-10 items-center gap-2 rounded-full px-5 font-semibold">
              <Globe2 className="size-4" aria-hidden />
              ข้ามกรมพบ {wider.total} คน · ดูเลย
            </Link>
          ) : (
            <p className="text-muted text-[13px]">ลองลดเงื่อนไขทักษะ หรือพิมพ์คำที่สั้นลง</p>
          )}
        </Card>
      )}

      {at.scope === "org" && wider && res.total && wider.total > res.total ? (
        <Link href={href(at, { scope: "mof", dept: null })} className="bg-surface border-line hover:shadow-raised group flex items-center gap-3 rounded-card border px-5 py-4 transition-shadow" data-tip="ค้นหาเดียวกันนี้ในทุกกรมของกระทรวงการคลัง">
          <span className="bg-info-bg text-primary grid size-10 place-items-center rounded-full">
            <Globe2 className="size-5" aria-hidden />
          </span>
          <span className="flex-1">
            <span className="block font-semibold">ข้ามกรมพบเพิ่มอีก {wider.total - res.total} คน</span>
            <span className="text-muted text-[13px]">จากกรมอื่นในกระทรวงการคลัง ที่มีทักษะเดียวกัน</span>
          </span>
          <ChevronRight className="text-primary size-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      ) : null}
    </>
  )
}

function PersonCard({ hit: h, at, canProfile }: { hit: TalentHitDto; at: Query; canProfile: boolean }) {
  const matched = new Set(h.matched)
  const ordered = [...h.skills].sort((a, b) => Number(matched.has(b)) - Number(matched.has(a)))
  return (
    <article className={cn("bg-surface shadow-soft hover:shadow-raised flex h-full flex-col gap-3 rounded-card border p-4 transition-shadow", h.inOrg ? "border-line" : "border-sand")}>
      <div className="flex items-start gap-3">
        <Avatar name={h.name} src={h.avatarUrl} className="size-12" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            <PersonName name={h.name} />
          </p>
          <p className="text-ink-2 text-[13px] text-balance">{h.title}</p>
          <p className="text-muted text-xs text-balance">{h.unitName}</p>
        </div>
        {h.inOrg ? (
          <span className="bg-info-bg text-primary shrink-0 rounded-full px-2 py-0.5 text-[12px] font-bold" data-tip="บุคลากรของสำนักงานปลัดกระทรวงการคลัง">
            สป.กค.
          </span>
        ) : (
          <span className="bg-sand text-warn shrink-0 rounded-full px-2 py-0.5 text-[12px] font-bold" data-tip={`ข้ามกรม: ${h.deptName}`}>
            {h.deptName.replace(/^กรม/, "")}
          </span>
        )}
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {ordered.map((k) => (
          <li key={k}>
            <Link
              href={href({ ...at, dept: null }, { skills: at.skills.includes(k) ? at.skills : [...at.skills, k] })}
              scroll={false}
              prefetch={false}
              data-tip={matched.has(k) ? "ตรงกับที่ค้นหา" : `เพิ่ม “${k}” เป็นเงื่อนไข`}
              className={cn("inline-flex items-center gap-1 rounded-tag px-2 py-0.5 text-xs font-semibold transition-shadow hover:ring-2", matched.has(k) ? "bg-ok-bg text-ok hover:ring-ok-dot" : "bg-surface-muted text-ink-2 hover:ring-line-strong")}
            >
              {matched.has(k) ? <Check className="size-3" aria-hidden /> : null}
              {k}
            </Link>
          </li>
        ))}
      </ul>
      <div className="border-line mt-auto flex items-center justify-between gap-2 border-t pt-3">
        <span className="text-muted text-xs">รับราชการ {h.years} ปี</span>
        {h.inOrg && h.personId && canProfile ? (
          <Link href={`/people/${h.personId}`} className="text-primary hover:bg-selected group relative inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-[13px] font-semibold transition-colors">
            ดูโปรไฟล์
            <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            <LinkPending />
          </Link>
        ) : !h.inOrg ? (
          <RequestAccess dept={h.deptName} />
        ) : null}
      </div>
    </article>
  )
}
