import { Module } from "@nestjs/common"
import { OrgModule } from "../org"
import { ProfileModule } from "../profile"
import { RecruitmentModule } from "../recruitment"
import { InsightController } from "./insight.controller"
import { InsightService } from "./insight.service"

@Module({ imports: [OrgModule, ProfileModule, RecruitmentModule], controllers: [InsightController], providers: [InsightService] })
export class InsightModule {}
