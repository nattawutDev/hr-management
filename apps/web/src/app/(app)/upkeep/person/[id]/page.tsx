import type { PositionDto, ServiceRecordDto } from "@mofhr/contracts"
import { ChevronRight, ClipboardPen, FileClock } from "lucide-react"
import Link from "next/link"
import { can } from "@/features/shell/role-views"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

const idText = (id: string): string => (/^\d{13}$/.test(id) ? `${id[0]}-${id.slice(1, 5)}-${id.slice(5, 10)}-${id.slice(10, 12)}-${id[12]}` : id)

/**
 * Part 2 of someone's e-record ("ข้อมูลประวัติข้าราชการ"): the general data, then the form's twenty-nine headings,
 * each with the rows this system holds. It is where a movement or a confirmed change is written (the SA's M1B box
 * 07). [mock] The real part 2 is kept by the OCSC's SEIS; headings this prototype has no data for say so.
 */
export default async function ServiceRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [r, posts, role] = await Promise.all([api<ServiceRecordDto>(`/profile/upkeep/person/${id}`).catch(notFoundOn404), api<PositionDto[]>("/org/positions").catch(() => [] as PositionDto[]), currentRole()])
  const post = posts.find((p) => p.occupant?.id === id)
  const p = r.personal
  const filled = r.categories.filter((c) => c.rows.length)
  const empty = r.categories.filter((c) => !c.rows.length)
  const general: [string, string][] = [
    ["กระทรวง", "กระทรวงการคลัง"],
    ["กรม", "สำนักงานปลัดกระทรวงการคลัง"],
    ["ชื่อ-นามสกุล", r.person.name],
    ["เลขประจำตัวประชาชน", p ? idText(p.nationalId) : "—"],
    ["วัน เดือน ปีเกิด", r.person.bornAt ? thDate(r.person.bornAt) : "—"],
    ["ความพิการ", p?.disability || "—"],
    ["ตำแหน่ง", post ? post.fullTitle : "—"],
    ["หน่วยงาน", post ? post.unitName : "—"],
    ["วันบรรจุ/บรรจุกลับ/รับโอน", thDate(r.person.startedAt)],
    ["วันครบเกษียณอายุราชการ", thDate(r.person.retireAt)],
  ]
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "ปรับปรุงทะเบียนประวัติ", href: "/upkeep" }, { label: r.person.name }]}
        back={{ href: "/upkeep", label: "ปรับปรุงทะเบียนประวัติ" }}
        eyebrow="ทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ 2/2"
        title="ข้อมูลประวัติข้าราชการ"
        meta={
          <>
            <span>{r.person.name}</span>
            <span>ข้อมูล ณ วันที่ {thDate(r.asOf)}</span>
            <Pill tone="info">มีรายการ {r.filled} จาก 29 หมวด</Pill>
            <MockTag tip="ต้นแบบแสดงเท่าที่มีข้อมูลในระบบ ทะเบียนประวัติ ส่วนที่ 2 ฉบับจริงอยู่ในระบบ SEIS ของสำนักงาน ก.พ.">แสดงเท่าที่ต้นแบบมีข้อมูล</MockTag>
          </>
        }
        actions={
          <span className="flex flex-wrap items-center gap-2">
            {role === "hr" ? (
              <LinkButton href={`/upkeep/new/movement?person=${id}`} variant="primary" tip="เมื่อมีคำสั่งหรือประกาศเกี่ยวกับบุคคลนี้">
                <FileClock className="size-4" aria-hidden />
                รับแจ้งคำสั่ง
              </LinkButton>
            ) : null}
            {role === "cand" ? (
              <LinkButton href={`/upkeep/new/edit?person=${id}`} variant="primary" tip="เจ้าของประวัติยื่นคำขอแก้ไขข้อมูลของตนเอง">
                <ClipboardPen className="size-4" aria-hidden />
                ยื่นคำขอแก้ไขข้อมูล
              </LinkButton>
            ) : null}
            {can(role, "profile") ? <LinkButton href={`/people/${id}`}>โปรไฟล์</LinkButton> : null}
          </span>
        }
      />
      {r.open.length ? (
        <Card>
          <CardHeader title="งานที่กำลังดำเนินการกับทะเบียนประวัตินี้" />
          <ul className="divide-line divide-y text-[13.5px]">
            {r.open.map((k) => (
              <li key={k.no} className="row-link group flex flex-wrap items-center gap-3 py-2.5">
                <Link href={`/upkeep/${k.no}`} className="row-target text-primary font-semibold">
                  {k.no}
                </Link>
                <span className="min-w-0 flex-1">{k.subject}</span>
                <Pill tone={k.mine ? "warn" : "neutral"}>{k.mine ? "รอคุณ" : `รอ ${k.waitingFor}`}</Pill>
                <ChevronRight className="text-faint group-hover:text-primary size-4" aria-hidden />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <div className="grid items-start gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="xl:sticky xl:top-[88px]">
          <div className="flex items-center gap-3">
            <Avatar name={r.person.name} src={r.person.avatarUrl} className="size-14 text-lg" />
            <div className="min-w-0">
              <p className="font-semibold">{r.person.name}</p>
              <p className="text-ink-2 text-[13px]">{post ? `${post.fullTitle} · ${post.unitName}` : r.person.status}</p>
            </div>
          </div>
          <h2 className="text-ink-2 mt-4 mb-2 text-[13px] font-semibold">ข้อมูลทั่วไป</h2>
          <dl className="flex flex-col gap-2 text-[13px]">
            {general.map(([label, value]) => (
              <div key={label} className="border-line flex items-baseline justify-between gap-3 border-b pb-2 last:border-0 last:pb-0">
                <dt className="text-muted shrink-0">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          {empty.length ? (
            <>
              <h2 className="text-ink-2 mt-5 mb-2 text-[13px] font-semibold">หมวดที่ยังไม่มีรายการ {empty.length} หมวด</h2>
              <ol className="text-muted flex flex-col gap-1 text-xs leading-[1.5]">
                {empty.map((c) => (
                  <li key={c.no}>
                    {c.no}. {c.name}
                  </li>
                ))}
              </ol>
            </>
          ) : null}
        </Card>
        <div className="flex min-w-0 flex-col gap-4">
          {filled.map((c) => (
            <Card key={c.no} className="scroll-mt-24">
              <CardHeader title={`${c.no}. ${c.name}`} subtitle={`${c.rows.length} รายการ`} />
              <div className="border-line overflow-x-auto rounded-control border">
                <table className="w-full text-[13px]">
                  <thead className="bg-surface-muted text-muted text-left text-xs">
                    <tr>
                      {c.head.map((h) => (
                        <th key={h} className="px-3 py-2 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-line divide-y">
                    {c.rows.map((row, i) => (
                      <tr key={`${c.no}-${i}`}>
                        {row.map((cell, j) => (
                          <td key={`${c.no}-${i}-${j}`} className={j === 0 && c.head.length > 2 ? "px-3 py-2 whitespace-nowrap tabular-nums" : "px-3 py-2"}>
                            {cell || "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </>
  )
}
