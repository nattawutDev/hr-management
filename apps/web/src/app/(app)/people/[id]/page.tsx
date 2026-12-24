import { OTHER_DEPTS, PERSONAL_ITEMS, type PersonDetailDto, type PositionDto, holdLabel, inService } from "@mofhr/contracts"
import { Database, FileClock, Lock, Pencil, Plus } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { PersonHub, readHubWork } from "@/features/profile/hub-person"
import { KnowledgeGraph } from "@/features/profile/knowledge-graph"
import { NextStep, readAhead } from "@/features/profile/next-step"
import { PersonalItems } from "@/features/profile/personal-items"
import { PrintButton } from "@/features/profile/print-button"
import { VerifyCard } from "@/features/profile/verify-card"
import { can, mayOpen } from "@/features/shell/role-views"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { siteOrigin } from "@/shared/lib/origin"
import { Avatar } from "@/shared/ui/avatar"
import { Banner } from "@/shared/ui/banner"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill, Tag, type TagTone, statusTone } from "@/shared/ui/pill"

const LEDGER_TONE: Record<string, TagTone> = { บรรจุ: "neutral", ย้าย: "info", รับโอน: "accent", เลื่อนระดับ: "ok", พ้นทดลองงาน: "ok", ออกจากราชการ: "danger", ให้โอน: "neutral" }
// [mock] Systems named in the ideation deck's Integration Hub. None is connected yet.
const SYSTEMS = [
  { code: "SEIS", note: "ทะเบียนประวัติอิเล็กทรอนิกส์ของ ก.พ.", color: "var(--green-700)" },
  { code: "DPIS", note: "ตำแหน่ง และบัญชีรายชื่อ", color: "var(--lane-ocsc)" },
  { code: "GMIS", note: "ตามที่ระบุใน deck", color: "var(--periwinkle-500)" },
  { code: "PRSIS", note: "ตามที่ระบุใน deck", color: "var(--amber-500)" },
]

/** Time in service from the start date to today, in Thai: "5 ปี 5 เดือน". */
function serviceLength(startedAt: string): string {
  const [y, m, d] = startedAt.split("-").map(Number)
  const now = new Date()
  let months = (now.getFullYear() - (y ?? 0)) * 12 + (now.getMonth() + 1 - (m ?? 1))
  if (now.getDate() < (d ?? 1)) months -= 1
  if (months < 1) return "ไม่ถึง 1 เดือน"
  const years = Math.floor(months / 12)
  const rest = months % 12
  return [years ? `${years} ปี` : "", rest ? `${rest} เดือน` : ""].filter(Boolean).join(" ")
}

/** W7 of the team's Figma (J02-2 · โปรไฟล์พนักงาน): person card · knowledge graph · career ledger, then cross-department data. */
export default async function PersonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const [{ id }, { from }] = await Promise.all([params, searchParams])
  // the hub's reads (every system's list, the person's evaluation forms) and what is ahead run beside the person's own
  const [p, positions, role, work, ahead] = await Promise.all([api<PersonDetailDto>(`/profile/people/${id}`).catch(notFoundOn404), api<PositionDto[]>("/org/positions"), currentRole(), readHubWork(id), readAhead(id)])
  const canSearch = can(role, "talent")
  // the civil servant opens one profile, their own (`OWN_PERSON`, proxy.ts): it is their ทะเบียนประวัติ
  const own = role === "emp"
  // an IDP is started by สบค. or by the person themself (`work/systems.ts`, develop's kind "idp")
  const canPlan = role === "hr" || own
  const pos = positions.find((x) => x.occupant?.id === p.id) ?? null
  // come from the skill gap of a plan, new ("idp") or already begun (its number): the way back leads there again
  const idp = from === "idp" ? `/work/develop/new/idp?person=${p.id}` : from && /^[A-Z]{2}\d+$/.test(from) ? `/work/develop/${from}` : null
  const facts: { label: string; value: ReactNode; wide?: boolean }[] = [
    { label: "วันเกิด", value: p.bornAt ? thDate(p.bornAt) : `พ.ศ. ${p.bornBe}` },
    { label: "วันเริ่มรับราชการ", value: thDate(p.startedAt) },
    { label: "สังกัดปัจจุบัน", value: pos?.unitName ?? "—" },
    { label: "ระดับ", value: pos?.level ?? "—" },
    { label: "เลขที่ตำแหน่ง", value: pos?.no ?? "—" },
    { label: "วันครบเกษียณ", value: <span data-tip="สิ้นปีงบประมาณ (30 กันยายน) ของปีที่อายุครบ 60 ปีบริบูรณ์ คำนวณจากวันเกิด ผู้เกิดตั้งแต่ 2 ตุลาคม จะครบในปีงบประมาณถัดไป">{thDate(p.retireAt)}</span> },
    { label: "คุณวุฒิ", value: p.education, wide: true },
  ]
  const missing = PERSONAL_ITEMS.filter((it) => !p.items[it.key]).map((it) => it.label)
  if (p.viaCaseNo) {
    facts.push({
      label: "ที่มา",
      value: (
        mayOpen(role, `/recruitment/${p.viaCaseNo}`) ? (
          <Link href={`/recruitment/${p.viaCaseNo}`} className="text-primary underline-offset-2 hover:underline">
            {holdLabel(p.viaCaseNo)}
          </Link>
        ) : (
          holdLabel(p.viaCaseNo)
        )
      ),
      wide: true,
    })
  }

  return (
    <>
      <PageHeader
        crumbs={own ? [{ label: "ข้อมูลบุคลากร" }, { label: "ทะเบียนประวัติ" }] : [{ label: "ทะเบียนประวัติ", href: "/people" }, { label: p.name }]}
        back={idp && mayOpen(role, idp) ? { href: idp, label: "กลับไปที่แผนพัฒนารายบุคคล" } : own ? undefined : { href: "/people", label: "ทะเบียนประวัติทั้งหมด" }}
        eyebrow={own ? "ทะเบียนประวัติของฉัน" : "โปรไฟล์บุคลากร"}
        title={p.name}
        actions={
          <span className="flex flex-wrap items-center gap-2 print:hidden">
            <PrintButton />
            {/* the data is changed by a request of the owner's, or by a movement the registrar records (the SA's M1B) */}
            {can(role, "upkeep") ? (
              <LinkButton href={`/upkeep/person/${p.id}`} tip="ทะเบียนประวัติ ส่วนที่ 2: ประวัติการรับราชการ 29 หมวด และงานปรับปรุงทะเบียนประวัติของบุคคลนี้">
                <FileClock className="size-4" aria-hidden />
                ประวัติการรับราชการ
              </LinkButton>
            ) : null}
            {role === "hr" && !p.recordStep ? (
              <LinkButton href={`/upkeep/new/movement?person=${p.id}`} variant="primary" tip="เมื่อมีคำสั่งหรือประกาศเกี่ยวกับบุคคลนี้ บันทึกลงทะเบียนประวัติพร้อมแนบหลักฐาน ภายใน 5 วันทำการ">
                <Pencil className="size-4" aria-hidden />
                รับแจ้งคำสั่ง
              </LinkButton>
            ) : null}
          </span>
        }
      />

      {from === "matching" && pos && can(role, "matching") ? (
        <Banner>
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>
              ยืนยันตำแหน่งเรียบร้อย: {p.name} ดำรงตำแหน่ง{pos.fullTitle} {pos.unitName} แล้ว (บันทึกในประวัติด้านล่าง)
            </span>
            <span className="flex gap-3 font-semibold">
              {can(role, "org") ? (
                <Link href="/org" className="underline-offset-2 hover:underline">
                  ดูในผังองค์กร ›
                </Link>
              ) : null}
              <Link href="/insight/matching" className="underline-offset-2 hover:underline">
                จับคู่ตำแหน่งว่างต่อ ›
              </Link>
            </span>
          </span>
        </Banner>
      ) : null}
      {from === "special" && pos && can(role, "special") ? (
        <Banner>
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>
              บรรจุเรียบร้อย: {p.name} ดำรงตำแหน่ง{pos.fullTitle} {pos.unitName} แล้ว (บันทึกในประวัติด้านล่าง)
            </span>
            <span className="flex gap-3 font-semibold">
              {can(role, "org") ? (
                <Link href="/org" className="underline-offset-2 hover:underline">
                  ดูในผังองค์กร ›
                </Link>
              ) : null}
              <Link href="/recruitment/special" className="underline-offset-2 hover:underline">
                กลับไปคัดเลือกพิเศษ ›
              </Link>
            </span>
          </span>
        </Banner>
      ) : null}
      {p.recordStep ? (
        <Banner tone="warn">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>ทะเบียนประวัติอิเล็กทรอนิกส์ของบุคคลนี้กำลังจัดทำ ข้อมูลส่วนบุคคลบันทึกแล้ว {missing.length ? 9 - missing.length : 9} จาก 9 รายการ</span>
            {can(role, "record") ? (
              <Link href={`/records/${p.id}`} className="font-semibold underline-offset-2 hover:underline">
                ไปที่หน้าจอ จัดทำทะเบียนประวัติ ›
              </Link>
            ) : null}
          </span>
        </Banner>
      ) : missing.length ? (
        <Banner tone="warn">ข้อมูลส่วนบุคคลยังไม่ครบ 9 รายการ ขาด: {missing.join(", ")}</Banner>
      ) : null}

      <PersonHub person={p} position={pos} role={role} work={work} />

      {/* the page's solid button is สบค.'s "รับแจ้งคำสั่ง"; the owner has none, so their next step may be it */}
      {ahead ? <NextStep a={ahead} plan={canPlan && pos ? `/work/develop/new/idp?person=${p.id}` : null} lead={own} /> : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,453fr)_minmax(0,571fr)_336px]">
        <Card className="flex flex-col gap-4 print:break-inside-avoid">
          <h2 className="text-[17px]">ข้อมูลบุคลากร</h2>
          {/* the photo and the nine items' bar are the hub's on screen (the lead, 22 Dec 2026: the page showed them
              three times, "ดูล้นๆ"); the hub is not printed, so the paper keeps them here. The name is the page's heading. */}
          <div className="hidden flex-col items-center gap-2 text-center print:flex">
            <Avatar name={p.name} src={p.avatarUrl} className="size-24 text-3xl" />
            <p className="text-muted">{pos?.fullTitle ?? "ไม่ได้ครองตำแหน่ง"}</p>
            <p className="flex flex-wrap justify-center gap-1.5">
              {inService(p.status) ? <Tag>ข้าราชการ</Tag> : null}
              {pos ? <Tag tone="accent">{pos.level}</Tag> : null}
              <Pill tone={statusTone(p.status)}>{p.status}</Pill>
            </p>
          </div>
          <dl className="border-line grid grid-cols-2 gap-x-4 gap-y-3.5 print:border-t print:pt-4">
            {facts.map((f) => (
              <div key={f.label} className={f.wide ? "col-span-2 min-w-0" : "min-w-0"}>
                <dt className="text-muted text-xs">{f.label}</dt>
                <dd className="font-semibold break-words">{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className="border-line border-t pt-4">
            <p className="text-muted text-xs">ทักษะ{canSearch ? " · คลิกเพื่อหาคนที่มีทักษะเดียวกัน" : ""}</p>
            <p className="mt-1.5 flex flex-wrap gap-1.5">
              {p.skills.map((k) =>
                canSearch ? (
                  <Link key={k} href={`/talent?skills=${encodeURIComponent(k)}`} data-tip={`หาคนที่มีทักษะ “${k}”\nใน สป.กค. และข้ามกรม`} className="bg-ok-bg text-ok hover:ring-ok-dot rounded-tag px-2 py-0.5 text-xs font-semibold transition-shadow hover:ring-2">
                    {k}
                  </Link>
                ) : (
                  <Tag key={k} tone="ok">
                    {k}
                  </Tag>
                ),
              )}
            </p>
          </div>
          <div className="border-line mt-auto hidden border-t pt-4 print:block">
            <p className="text-muted flex items-baseline justify-between text-[13px]" data-tip="นับจากข้อมูลส่วนบุคคล 9 รายการ ที่เจ้าของประวัติบันทึกเอง (คู่มือ ว 8/2567 ข้อ 2.2.1–2.2.9)">
              ข้อมูลส่วนบุคคล 9 รายการ<span className="text-ink text-sm font-semibold tabular-nums">{9 - missing.length} / 9</span>
            </p>
            <div className="bg-line rounded-tag mt-2 h-2 overflow-hidden">
              <div className="bg-primary rounded-tag h-full" style={{ width: `${p.completeness}%` }} />
            </div>
          </div>
        </Card>

        <Card id="graph" className="flex scroll-mt-24 flex-col print:break-inside-avoid">
          {/* "Personnel Knowledge Graph" on the team's W7 screen; a Thai name since 22 Dec 2026 (the lead: "เขียนผิด") */}
          <CardHeader
            title="ผังความเชื่อมโยงของบุคคล"
            subtitle={canSearch ? "ตำแหน่ง ทักษะ ภาษา สังกัด และคุณวุฒิ กดที่ทักษะเพื่อหาคนที่มีทักษะเดียวกัน" : "ตำแหน่ง ทักษะ ภาษา สังกัด และคุณวุฒิ"}
            aside={
              <>
                <MockTag />
                {/* the SA team's round of 22-12-2569: "+ เพิ่มแผนพัฒนา" leads to พัฒนาบุคลากร's IDP for this person, which
                    shows their skill gap and the courses for it (M4A A07–A10). Once on the page: since "ก้าวต่อไป" says
                    which skills to add, the button stands there, and here only where that card is not drawn. */}
                {canPlan && pos && !ahead ? (
                  <LinkButton href={`/work/develop/new/idp?person=${p.id}`} variant="quiet" size="sm" className="print:hidden" tip="จัดทำแผนพัฒนารายบุคคล (IDP) จากช่องว่างสมรรถนะในผลประเมิน และเลือกหลักสูตรที่แนะนำ">
                    <Plus className="size-4" aria-hidden />
                    เพิ่มแผนพัฒนา
                  </LinkButton>
                ) : null}
              </>
            }
          />
          <KnowledgeGraph person={p} position={pos} canSearch={canSearch} />
        </Card>

        <div id="ledger" className="flex scroll-mt-24 flex-col">
        <Card className="flex flex-1 flex-col print:break-inside-avoid">
          {/* was "Career History Ledger" (W7); Thai headings on Thai screens, as the design review of 10 Dec 2026 asked (the lead, 22 Dec 2026) */}
          <CardHeader title="ประวัติการรับราชการ" subtitle="บันทึกถาวร ตรวจสอบย้อนหลังได้" />
          <p>
            <Tag className="cursor-help" data-tip="บันทึกเพิ่มได้อย่างเดียว ไม่มีใครแก้ไขหรือลบรายการเดิมได้ เพื่อให้ตรวจสอบย้อนหลังได้">
              <Lock className="size-3" aria-hidden />
              แก้ไขไม่ได้
            </Tag>
          </p>
          <ol className="mt-4 mb-5 flex flex-col">
            {p.ledger.map((e, i) => {
              const last = i === p.ledger.length - 1
              return (
                <li key={`${e.at}-${i}`} className="flex gap-3">
                  <span className="flex w-2.5 shrink-0 flex-col items-center pt-1" aria-hidden>
                    <span className={`size-2.5 shrink-0 rounded-full ${i === 0 ? "bg-primary" : "bg-accent"}`} />
                    {last ? null : <span className="bg-line w-0.5 flex-1" />}
                  </span>
                  <div className={`flex min-w-0 flex-1 flex-col items-start gap-1 ${last ? "" : "pb-4"}`}>
                    <time dateTime={e.at} className="text-muted text-xs tabular-nums">
                      {thDate(e.at)}
                    </time>
                    <Tag tone={LEDGER_TONE[e.type] ?? "neutral"}>{e.type}</Tag>
                    <p className="text-[13px]">{e.text}</p>
                  </div>
                </li>
              )
            })}
          </ol>
          <dl className="bg-bg rounded-control mt-auto grid grid-cols-2 gap-3 p-3 pt-2.5">
            <div>
              <dt className="text-muted text-xs">อายุราชการ</dt>
              <dd className="font-semibold">{serviceLength(p.startedAt)}</dd>
            </div>
            <div>
              <dt className="text-muted text-xs">บันทึกในสมุด</dt>
              <dd className="font-semibold tabular-nums">{p.ledger.length} รายการ</dd>
            </div>
          </dl>
        </Card>
        </div>
      </div>

      <div id="personal-items" className="scroll-mt-24">
      <Card className="print:break-inside-avoid">
        <CardHeader
          title="ข้อมูลส่วนบุคคล 9 รายการ"
          subtitle="รายการที่เจ้าของประวัติบันทึกเอง ตามคู่มือ ว 8/2567 (สิ่งที่ส่งมาด้วย 3) ข้อ 2.2.1–2.2.9"
          aside={
            <>
              {p.account ? (
                <span className="text-muted text-[13px]" data-tip={`สร้างโดย ${p.account.createdByName}`}>
                  ผู้ใช้งาน <span className="text-ink font-mono font-semibold">{p.account.loginId ?? p.account.username}</span> · {p.account.statusLabel}
                </span>
              ) : (
                <Pill tone="warn">ยังไม่มีผู้ใช้งาน</Pill>
              )}
              <MockTag tip="ข้อมูลส่วนบุคคลในต้นแบบเป็นข้อมูลสมมติทั้งหมด เลขประจำตัวประชาชนไม่ใช่ของบุคคลจริง">ข้อมูลสมมติ</MockTag>
            </>
          }
        />
        <PersonalItems personal={p.personal} items={p.items} name={p.name} seesId={p.seesId} />
      </Card>
      </div>

      {p.recordVerify ? <VerifyCard verify={p.recordVerify} url={`${await siteOrigin()}/verify/${p.recordVerify.code}`} documentHref={can(role, "record") ? `/records/${p.id}/document` : null} /> : null}

      <Card className="print:break-inside-avoid">
        <CardHeader title="ข้อมูลเชื่อมโยงระหว่างหน่วยงาน" subtitle="ดึงข้อมูลจากหน่วยงานในสังกัดกระทรวงการคลังตามสิทธิ์ที่ได้รับ (PDPA)" aside={<MockTag />} />
        <div className="grid gap-4 md:grid-cols-3">
          {Object.entries(OTHER_DEPTS).map(([key, d]) => (
            <div key={key} className="bg-bg rounded-control flex items-center gap-3 p-4">
              <span className="bg-lavender-300 text-primary grid size-10 shrink-0 place-items-center rounded-full text-[13px] font-semibold">{d.short}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{d.name}</span>
                <span className="text-muted block text-[13px]">{d.data}</span>
              </span>
              {p.otherDept === key ? <Pill tone="ok">เคยสังกัด</Pill> : <span className="text-muted shrink-0 text-[13px]">ไม่พบประวัติ</span>}
            </div>
          ))}
        </div>
      </Card>

      <Card className="print:break-inside-avoid">
        <CardHeader title="แหล่งข้อมูลที่เชื่อม (Integration Hub)" subtitle="ข้อมูลแต่ละส่วนของ profile มาจากระบบใด" aside={<MockTag>จำลอง ยังไม่เชื่อมจริง</MockTag>} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SYSTEMS.map((s) => (
            <div key={s.code} className="bg-bg rounded-control flex items-center gap-3 p-4">
              <span className="bg-surface grid size-10 shrink-0 place-items-center rounded-full border-2" style={{ borderColor: s.color, color: s.color }}>
                <Database className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-[13px] font-bold">{s.code}</span>
                <span className="text-muted block text-[13px]">{s.note}</span>
              </span>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
