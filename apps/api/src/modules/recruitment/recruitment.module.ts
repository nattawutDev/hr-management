import { Module } from "@nestjs/common"
import { OrgModule } from "../org"
import { ProfileModule } from "../profile"
import { ChannelsController } from "./channels/channels.controller"
import { ExamService } from "./channels/exam.service"
import { OpeningRepository } from "./channels/opening.repository"
import { SpecialService } from "./channels/special.service"
import { RecruitmentController } from "./recruitment.controller"
import { RecruitmentRepository } from "./recruitment.repository"
import { RecruitmentService } from "./recruitment.service"

@Module({
  imports: [OrgModule, ProfileModule],
  controllers: [RecruitmentController, ChannelsController],
  providers: [RecruitmentRepository, OpeningRepository, ExamService, SpecialService, RecruitmentService],
  exports: [RecruitmentService, ExamService, SpecialService],
})
export class RecruitmentModule {}
