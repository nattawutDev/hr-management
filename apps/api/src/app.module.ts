import { Module } from "@nestjs/common"
import { DemoModule } from "./modules/demo/demo.module"
import { InsightModule } from "./modules/insight"
import { OrgModule } from "./modules/org"
import { ProfileModule } from "./modules/profile"
import { RecruitmentModule } from "./modules/recruitment"
import { WorkModule } from "./modules/work"
import { HealthController } from "./shared/http/health.controller"
import { PrismaModule } from "./shared/prisma/prisma.module"

// Wiring only. Allowed dependencies between modules (enforced by review, see docs/structure.md):
//   org → profile · recruitment → org, profile · insight → org, profile, recruitment · work → org, profile · demo → all
@Module({
  imports: [PrismaModule, ProfileModule, OrgModule, RecruitmentModule, InsightModule, WorkModule, DemoModule],
  controllers: [HealthController],
})
export class AppModule {}
