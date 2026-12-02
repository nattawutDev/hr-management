import { Module } from "@nestjs/common"
import { OrgModule } from "../org"
import { ProfileModule } from "../profile"
import { RecruitmentController } from "./recruitment.controller"
import { RecruitmentRepository } from "./recruitment.repository"
import { RecruitmentService } from "./recruitment.service"

@Module({ imports: [OrgModule, ProfileModule], controllers: [RecruitmentController], providers: [RecruitmentRepository, RecruitmentService], exports: [RecruitmentService] })
export class RecruitmentModule {}
