import { Module } from "@nestjs/common"
import { OrgModule } from "../org"
import { ProfileModule } from "../profile"
import { RecruitmentModule } from "../recruitment"
import { InsightController } from "./insight.controller"
import { InsightRepository } from "./insight.repository"
import { InsightService } from "./insight.service"

@Module({ imports: [OrgModule, ProfileModule, RecruitmentModule], controllers: [InsightController], providers: [InsightRepository, InsightService], exports: [InsightService] })
export class InsightModule {}
