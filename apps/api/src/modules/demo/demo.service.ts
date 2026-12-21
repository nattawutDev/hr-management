import { Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common"
import { PrismaService } from "../../shared/prisma/prisma.service"
import { InsightService } from "../insight"
import { OrgService } from "../org"
import { ProfileService } from "../profile"
import { RecruitmentService } from "../recruitment"
import { PerfService, WorkService } from "../work"

/** [mock] Demo data: seeded on first start, and again whenever the presenter asks for a clean slate. */
@Injectable()
export class DemoService implements OnApplicationBootstrap {
  private readonly log = new Logger("demo")

  constructor(
    private readonly prisma: PrismaService,
    private readonly org: OrgService,
    private readonly profile: ProfileService,
    private readonly recruitment: RecruitmentService,
    private readonly insight: InsightService,
    private readonly work: WorkService,
    private readonly perf: PerfService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (await this.org.isEmpty()) {
      await this.reset()
      this.log.log("database was empty: demo data seeded")
    } else {
      // a database seeded before the work engine (21 Dec 2026), or before one of its systems or the evaluation's own pages
      // were added, keeps what testers did and gains the demo work it has none of (rows of the evaluation as the engine
      // kept it before then, kinds kpi, cmp, om01 and prb under "perf", are left alone and read by nothing)
      // never fatal: the API starts without the demo work rather than not at all; a reset seeds it again
      try {
        const [missing, rounds] = await Promise.all([this.work.unseeded(), this.perf.seeded()])
        if (!missing.length && rounds) return
        await this.prisma.$transaction(
          async (tx) => {
            if (missing.length) await this.work.seed(tx, missing)
            if (!rounds) await this.perf.seed(tx)
          },
          { timeout: 120_000, maxWait: 20_000 },
        )
        this.log.log(`demo work seeded for ${[...missing, ...(rounds ? [] : ["perf"])].join(", ")}`)
      } catch (e) {
        this.log.error(`work engine demo work not seeded: ${e instanceof Error ? e.message : String(e)}`)
      }
    }
  }

  /** Wipe every table and seed again, in one transaction. */
  async reset(): Promise<void> {
    await this.prisma.$transaction(
      async (tx) => {
        await this.insight.clear(tx)
        await this.work.clear(tx)
        await this.recruitment.clear(tx)
        await this.org.clear(tx)
        await this.profile.clear(tx)
        await this.profile.seed(tx, this.org.staffSlots())
        await this.org.seed(tx)
        await this.recruitment.seed(tx)
        await this.work.seed(tx)
        await this.perf.seed(tx)
      },
      { timeout: 120_000, maxWait: 20_000 },
    )
  }
}
