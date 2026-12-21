import { Body, Controller, Get, HttpCode, Param, Post, Query } from "@nestjs/common"
import { NewWorkInput, type RoleKey, type TaskDto, WorkActInput, type WorkDetailDto, type WorkFormDto, type WorkSystemDto } from "@mofhr/contracts"
import { Role } from "../../shared/http/role"
import { WorkService } from "./work.service"

/** The seven systems of the work engine: develop, perf, hipps, pay, discipline, grievance, appeal. */
@Controller("work")
export class WorkController {
  constructor(private readonly work: WorkService) {}

  @Get("tasks")
  tasks(@Role() role: RoleKey): Promise<TaskDto[]> {
    return this.work.tasks(role)
  }

  @Get(":sys")
  system(@Role() role: RoleKey, @Param("sys") sys: string, @Query("part") part?: string): Promise<WorkSystemDto> {
    return this.work.system(sys, role, part)
  }

  @Get(":sys/form/:kind")
  form(@Role() role: RoleKey, @Param("sys") sys: string, @Param("kind") kind: string): Promise<WorkFormDto> {
    return this.work.form(sys, kind, role)
  }

  @Post(":sys")
  create(@Role() role: RoleKey, @Param("sys") sys: string, @Body() body: unknown): Promise<{ no: string }> {
    return this.work.create(sys, NewWorkInput.parse(body), role)
  }

  @Get(":sys/:no")
  detail(@Role() role: RoleKey, @Param("sys") sys: string, @Param("no") no: string): Promise<WorkDetailDto> {
    return this.work.detail(sys, no, role)
  }

  @Post(":sys/:no/act")
  @HttpCode(204)
  async act(@Role() role: RoleKey, @Param("sys") sys: string, @Param("no") no: string, @Body() body: unknown): Promise<void> {
    await this.work.act(sys, no, WorkActInput.parse(body ?? {}), role)
  }
}
