import { Module } from "@nestjs/common"
import { OrgModule } from "../org"
import { ProfileModule } from "../profile"
import { PerfController } from "./perf/perf.controller"
import { PerfService } from "./perf/perf.service"
import { WorkController } from "./work.controller"
import { WorkRepository } from "./work.repository"
import { WorkService } from "./work.service"

@Module({ imports: [ProfileModule, OrgModule], controllers: [PerfController, WorkController], providers: [WorkRepository, WorkService, PerfService], exports: [WorkService, PerfService] })
export class WorkModule {}
