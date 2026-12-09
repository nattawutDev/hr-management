import type { ExpertApplicantDto, ExpertDto, RoleKey } from "@mofhr/contracts"
import { Check, ChevronRight, ShieldCheck, Target } from "lucide-react"
import Link from "next/link"
import { can } from "@/features/shell/role-views"
import { cn } from "@/shared/lib/cn"
import { initial, thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Card, CardHeader } from "@/shared/ui/card"
import { ConfirmButton } from "@/shared/ui/confirm-button"
import { MockTag, Pill, statusTone } from "@/shared/ui/pill"
import { selectExpert } from "./actions"

const STATUS: Record<ExpertApplicantDto["status"], { label: string; dot: string }> = {
  interview: { label: "เชิญสัมภาษณ์", dot: "bg-primary" },
  reserve: { label: "สำรอง", dot: "bg-faint" },
  appointed: { label: "ได้รับคัดเลือก · บรรจุแล้ว", dot: "bg-ok-dot" },
}

/**
 * Selection of an expert, on the SANHA guide's screen 03: the post, the two steps of the method on the left
 * (must-haves, then weighted scores), and on the right the funnel, the people who met every must-have, and the
 * people interviewed side by side. The one thing to do here: the committee's choice, which appoints.
 */
export function SpecialExpert({ x, canManage, role }: { x: ExpertDto; canManage: boolean; role: RoleKey }) {
  const open = x.status === "open"
  const interviewed = x.passed.filter((p) => p.rank <= x.funnel.interview)
  const top = Math.max(...x.criteria.map((c) => c.weight))
  const funnel = [
    { n: x.funnel.applicants, label: "ผู้สมัคร" },
    { n: x.funnel.passed, label: "ผ่านเกณฑ์จำเป็น" },
    { n: x.funnel.interview, label: "เชิญสัมภาษณ์" },
    { n: x.funnel.selected, label: "คัดเลือก" },
  ]
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Card>
          <div className="flex items-start gap-3">
            <span className="bg-primary text-primary-fg grid size-11 shrink-0 place-items-center rounded-control">
              <Target className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="text-[17px]">{x.position.fullTitle}</h2>
              <p className="text-muted text-[13px]">
                {x.field} · {x.position.unitName}
              </p>
            </div>
          </div>
          <dl className="bg-surface-muted mt-4 grid grid-cols-3 gap-2 rounded-control px-3 py-2.5">
            {[
              ["อัตราว่าง", open ? "1" : "0"],
              ["เลขที่ตำแหน่ง", x.position.no],
              ["ปิดรับ", thDate(x.closesAt)],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dd className="text-primary text-[15px] font-bold whitespace-nowrap tabular-nums">{v}</dd>
                <dt className="text-muted text-xs">{k}</dt>
              </div>
            ))}
          </dl>
          <p className="text-muted mt-3 font-mono text-xs">{x.no}</p>
        </Card>

        <Card>
          <StepHead n={1} title="เกณฑ์จำเป็น (ต้องผ่านทุกข้อ)" sub="ไม่ผ่านข้อใดข้อหนึ่ง = ไม่ถูกพิจารณาต่อ" />
          <ul className="flex flex-col gap-3 text-[13.5px]">
            {x.musts.map((m) => (
              <li key={m} className="flex items-start gap-2.5">
                <ShieldCheck className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
                {m}
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <StepHead n={2} title="เกณฑ์ให้คะแนนถ่วงน้ำหนัก" sub="คณะกรรมการให้คะแนนแต่ละเกณฑ์ เต็ม 100" />
          <ul className="flex flex-col gap-3 text-[13.5px]">
            {x.criteria.map((c) => (
              <li key={c.label}>
                <span className="flex justify-between gap-3">
                  {c.label}
                  <b className="tabular-nums">{c.weight}%</b>
                </span>
                <span className="bg-surface-muted mt-1.5 block h-1.5 overflow-hidden rounded-full">
                  <span className="bg-primary block h-full rounded-full" style={{ width: `${(c.weight / top) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <p className="text-muted mt-3 text-xs">แถบเทียบกับน้ำหนักสูงสุด ({top}%) · รวม {x.criteria.reduce((s, c) => s + c.weight, 0)}%</p>
        </Card>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        {x.appointee ? (
          <div className="bg-ok-bg flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card px-5 py-3.5">
            <Avatar name={x.appointee.name} src={x.appointee.avatarUrl} className="size-10 text-sm" />
            <span className="text-ok font-semibold">คัดเลือกและบรรจุแล้ว: {x.appointee.name}</span>
            <Pill tone={statusTone(x.appointee.status)}>{x.appointee.status}</Pill>
            {can(role, "profile") ? <Link href={`/people/${x.appointee.id}`} className="text-primary font-semibold underline-offset-2 hover:underline">ดู profile ›</Link> : null}
          </div>
        ) : null}

        <Card>
          <CardHeader title="ภาพรวมการคัดเลือก" subtitle="จำนวนลดลงตามลำดับของการคัดกรอง" />
          <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {funnel.map((f, i) => (
              <li key={f.label} className="relative">
                <span className={cn("block rounded-control px-4 py-3", i === 0 ? "bg-primary text-primary-fg" : i === 1 ? "bg-navy-700 text-primary-fg" : i === 2 ? "bg-accent text-primary-fg" : "bg-lavender-300 text-primary")}>
                  <span className="block text-2xl leading-tight font-bold tabular-nums">{f.n}</span>
                  <span className="block text-[13px] opacity-90">{f.label}</span>
                </span>
                {i < funnel.length - 1 ? <ChevronRight className="text-faint absolute top-1/2 -right-[14px] z-10 hidden size-4 -translate-y-1/2 lg:block" aria-hidden /> : null}
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <CardHeader
            title={`ผู้ผ่านเกณฑ์จำเป็น ${x.passed.length} คน`}
            subtitle={`เรียงตามคะแนนถ่วงน้ำหนัก · ไม่ผ่านเกณฑ์จำเป็น ${x.funnel.applicants - x.passed.length} คน (ซ่อนไว้)`}
            aside={<MockTag tip="ผู้สมัคร ผลงาน และคะแนนของคณะกรรมการเป็นข้อมูลสมมติเพื่อสาธิต ไม่ใช่บุคคลจริง">ผู้สมัครจำลอง</MockTag>}
          />
          <div className="border-line overflow-x-auto rounded-control border">
            <table className="w-full min-w-[820px] text-[13px]">
              <thead className="bg-surface-muted text-muted text-left text-xs">
                <tr>
                  <th className="w-8 px-3 py-2 font-semibold">#</th>
                  <th className="px-3 py-2 font-semibold">ผู้สมัคร</th>
                  <th className="px-3 py-2 font-semibold">เกณฑ์จำเป็น</th>
                  <th className="px-3 py-2 text-right font-semibold whitespace-nowrap">ผลงาน</th>
                  <th className="px-3 py-2 text-right font-semibold whitespace-nowrap">ประสบการณ์</th>
                  <th className="px-3 py-2 text-right font-semibold whitespace-nowrap">คะแนนถ่วงน้ำหนัก</th>
                  <th className="px-3 py-2 font-semibold">สถานะ</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {x.passed.map((p) => (
                  <tr key={p.key} className={cn(p.status === "appointed" && "bg-ok-bg/40")}>
                    <td className="px-3 py-3 font-bold tabular-nums">{p.rank}</td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-2.5">
                        <span className="bg-info-bg text-primary grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold" aria-hidden>
                          {initial(p.name)}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold">{p.name}</span>
                          <span className="text-muted block text-xs">{p.background}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1" data-tip={x.musts.map((m, i) => `${p.musts[i] ? "✓" : "✗"} ${m}`).join("\n")}>
                        {p.musts.map((ok, i) => (
                          <span key={i} className={cn("grid size-5 place-items-center rounded-full", ok ? "bg-ok-bg text-ok" : "bg-danger-bg text-danger")}>
                            <Check className="size-3" aria-hidden />
                          </span>
                        ))}
                        <span className="text-muted ml-1 text-xs tabular-nums">
                          {p.musts.filter(Boolean).length}/{p.musts.length}
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">{p.works} ชิ้น</td>
                    <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">{p.years} ปี</td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <b className="text-[17px] tabular-nums">{p.weighted}</b>
                      <span className="text-muted text-xs"> / 100</span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={cn("size-2 rounded-full", STATUS[p.status].dot)} aria-hidden />
                        {STATUS[p.status].label}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      {open && p.status === "interview" && canManage ? (
                        <ConfirmButton action={selectExpert.bind(null, x.no, p.key)} label="คัดเลือก" title="คัดเลือกและบรรจุ" confirm="คัดเลือกและบรรจุ" variant={p.rank === 1 ? "primary" : "outline"} size="sm" tip={`บันทึกมติคณะกรรมการ: คัดเลือก ${p.name}`}>
                          <p>
                            บันทึกมติคณะกรรมการให้ <b>{p.name}</b> (คะแนนถ่วงน้ำหนัก {p.weighted}) เป็นผู้ได้รับคัดเลือก และบรรจุเข้าตำแหน่ง <b>{x.position.fullTitle}</b> {x.position.unitName}
                          </p>
                          <p className="text-muted text-xs">ระบบจะสร้างทะเบียนประวัติ ตำแหน่งเลขที่ {x.position.no} จะมีผู้ครอง และการคัดเลือกนี้จะปิด ในระบบจริงต้องมีคำสั่งของผู้มีอำนาจตามมาตรา 57</p>
                        </ConfirmButton>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {open && !canManage ? <p className="text-muted mt-3 text-xs">บันทึกผลการคัดเลือกได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.)</p> : null}
        </Card>

        <Card>
          <CardHeader title={`เปรียบเทียบผู้เข้าสัมภาษณ์ ${interviewed.length} คน`} subtitle="คะแนนแต่ละเกณฑ์ (เต็ม 100) × น้ำหนัก = คะแนนถ่วงน้ำหนัก · ตัวหนาสีกรมคือสูงสุดของแถว" />
          <div className="border-line overflow-x-auto rounded-control border">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-surface-muted text-muted text-xs">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">เกณฑ์</th>
                  <th className="px-3 py-2 text-center font-semibold">น้ำหนัก</th>
                  {interviewed.map((p) => (
                    <th key={p.key} className="px-3 py-2 text-center font-semibold">
                      {p.name.replace(/^(นางสาว|นาง|นาย)/, "").split(" ")[0]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {x.criteria.map((c, i) => {
                  const best = Math.max(...interviewed.map((p) => p.scores[i] ?? 0))
                  return (
                    <tr key={c.label}>
                      <td className="px-4 py-2.5">{c.label}</td>
                      <td className="text-ink-2 px-3 py-2.5 text-center tabular-nums">{c.weight}%</td>
                      {interviewed.map((p) => (
                        <td key={p.key} className={cn("px-3 py-2.5 text-center tabular-nums", p.scores[i] === best ? "text-primary font-bold" : "text-ink-2")}>
                          {p.scores[i]}
                        </td>
                      ))}
                    </tr>
                  )
                })}
                <tr className="bg-selected text-primary font-bold">
                  <td className="px-4 py-3">คะแนนถ่วงน้ำหนักรวม</td>
                  <td className="px-3 py-3 text-center tabular-nums">100%</td>
                  {interviewed.map((p) => (
                    <td key={p.key} className="px-3 py-3 text-center text-[16px] tabular-nums">
                      {p.weighted}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}

function StepHead({ n, title, sub }: { n: number; title: string; sub: string }) {
  return (
    <header className="mb-4 flex items-start gap-2.5">
      <span className="bg-primary text-primary-fg mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold">{n}</span>
      <div>
        <h2 className="text-[15.5px]">{title}</h2>
        <p className="text-muted text-xs">{sub}</p>
      </div>
    </header>
  )
}
