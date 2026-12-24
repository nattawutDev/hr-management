import type { PerfFormDto } from "@mofhr/contracts"
import { FormBody } from "@/features/perf/form-view"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { Avatar } from "@/shared/ui/avatar"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"

/**
 * One person's evaluation form (ใบประเมิน) of a round on a page of its own, where a task leads; the round's board opens the
 * same form beside it (`FormSheet`).
 */
export default async function FormPage({ params }: { params: Promise<{ no: string; person: string }> }) {
  const { no, person } = await params
  const [f, role] = await Promise.all([api<PerfFormDto>(`/perf/forms/${no}-${person}`).catch(notFoundOn404), currentRole()])
  // the round's page leads the civil servant back to this form: for them it is the whole of the round
  const own = role === "emp"
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: f.round.title, href: own ? undefined : `/perf/${f.round.no}` }, { label: f.person.name }]}
        back={own ? undefined : { href: `/perf/${f.round.no}`, label: f.round.title, history: true }}
        eyebrow={`ใบประเมิน · ${f.round.title}`}
        title={
          <span className="flex items-center gap-3">
            <Avatar name={f.person.name} src={f.person.photo} className="size-11" />
            {f.person.name}
          </span>
        }
        meta={
          <span className="flex flex-wrap items-center gap-x-2">
            {[f.person.title, f.person.unit, f.person.level && `ระดับ${f.person.level}`].filter(Boolean).join(" · ")}
            {f.level ? <Pill tone="ok">{f.level}</Pill> : null}
          </span>
        }
      />
      <FormBody f={f} />
    </>
  )
}
