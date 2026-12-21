import { Module } from "@nestjs/common"
import { OrgModule } from "../org"
import { ProfileModule } from "../profile"
import { BoardsController } from "./boards/boards.controller"
import { BoardsService } from "./boards/boards.service"
import { PerfController } from "./perf/perf.controller"
import { PerfService } from "./perf/perf.service"
import { WorkController } from "./work.controller"
import { WorkRepository } from "./work.repository"
import { WorkService } from "./work.service"

@Module({ imports: [ProfileModule, OrgModule], controllers: [PerfController, BoardsController, WorkController], providers: [WorkRepository, WorkService, PerfService, BoardsService], exports: [WorkService, PerfService] })
export class WorkModule {}
