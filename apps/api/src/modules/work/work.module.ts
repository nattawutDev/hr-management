import { Module } from "@nestjs/common"
import { OrgModule } from "../org"
import { ProfileModule } from "../profile"
import { WorkController } from "./work.controller"
import { WorkRepository } from "./work.repository"
import { WorkService } from "./work.service"

@Module({ imports: [ProfileModule, OrgModule], controllers: [WorkController], providers: [WorkRepository, WorkService], exports: [WorkService] })
export class WorkModule {}
