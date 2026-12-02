import { Module } from "@nestjs/common"
import { OrgModule } from "../org"
import { ProfileModule } from "../profile"
import { RecruitmentModule } from "../recruitment"
import { DemoController } from "./demo.controller"
import { DemoService } from "./demo.service"

@Module({ imports: [OrgModule, ProfileModule, RecruitmentModule], controllers: [DemoController], providers: [DemoService] })
export class DemoModule {}
