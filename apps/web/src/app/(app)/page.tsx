import { Suspense } from "react"
import { mayHaveInsights } from "@/features/home/insights"
import { Briefing, BriefingSkeleton, Focus, FocusSkeleton, Modules, ModulesSkeleton, Shortcuts, Welcome } from "@/features/home/sections"
import { ROLE_VIEWS } from "@/features/shell/role-views"
import { currentRole } from "@/shared/lib/api"

/**
 * Home is a portal, and it differs by role. Top to bottom: who you are with a search; the one thing to do next; the
 * few things this role comes to start; what the data says today beside what just happened; and every part of the
 * system the role may open, with its latest figure. The office's staff and its head get all five, but for the civil
 * servant, for whom no sentence of the data is one to act on. Outside agencies, the committee and the applicant see
 * only their own part of the work, so they get the first three.
 *
 * The page itself waits for nothing but the role: the greeting, the search and the shortcuts are on the screen at
 * once, and each part that reads the API streams in behind its own skeleton (the database is far away; rule in
 * poc/CLAUDE.md). The reads are shared between the parts (features/home/data.ts).
 */
export default async function HomePage() {
  const role = await currentRole()
  const space = ROLE_VIEWS[role].space
  const wide = space === "staff" || space === "exec"
  return (
    <>
      <Welcome role={role} />
      <Suspense fallback={<FocusSkeleton />}>
        <Focus role={role} />
      </Suspense>
      <Shortcuts role={role} />
      {wide ? (
        <>
          {mayHaveInsights(role) ? (
            <Suspense fallback={<BriefingSkeleton />}>
              <Briefing role={role} />
            </Suspense>
          ) : null}
          <Suspense fallback={<ModulesSkeleton />}>
            <Modules role={role} />
          </Suspense>
        </>
      ) : null}
    </>
  )
}
