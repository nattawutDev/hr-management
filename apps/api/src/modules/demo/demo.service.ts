import { Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common"
import { PrismaService } from "../../shared/prisma/prisma.service"
import { InsightService } from "../insight"
import { OrgService } from "../org"
import { ProfileService } from "../profile"
import { RecruitmentService } from "../recruitment"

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
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (await this.org.isEmpty()) {
      await this.reset()
      this.log.log("database was empty: demo data seeded")
    }
  }

  /** Wipe every table and seed again, in one transaction. */
  async reset(): Promise<void> {
    await this.prisma.$transaction(
      async (tx) => {
        await this.insight.clear(tx)
        await this.recruitment.clear(tx)
        await this.org.clear(tx)
        await this.profile.clear(tx)
        await this.profile.seed(tx, this.org.staffSlots())
        await this.org.seed(tx)
        await this.recruitment.seed(tx)
      },
      { timeout: 120_000, maxWait: 20_000 },
    )
  }
}
