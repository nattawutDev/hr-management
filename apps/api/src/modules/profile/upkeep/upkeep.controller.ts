import { Body, Controller, Get, HttpCode, Param, Post, Query } from "@nestjs/common"
import { NewUpkeepInput, type RoleKey, type ServiceRecordDto, type TaskDto, UpkeepActInput, type UpkeepDetailDto, type UpkeepFormDto, type UpkeepKind, type UpkeepSummaryDto } from "@mofhr/contracts"
import { DomainError } from "../../../shared/http/domain-error"
import { Role } from "../../../shared/http/role"
import { UpkeepService } from "./upkeep.service"

const KINDS: UpkeepKind[] = ["movement", "edit", "retire"]

/** Work on a record that already exists (the SA's M1B): movements, requests to change personal data, the retirement round. */
@Controller("profile/upkeep")
export class UpkeepController {
  constructor(private readonly upkeep: UpkeepService) {}

  @Get()
  list(@Role() role: RoleKey): Promise<UpkeepSummaryDto[]> {
    return this.upkeep.list(role)
  }

  @Get("tasks")
  tasks(@Role() role: RoleKey): Promise<TaskDto[]> {
    return this.upkeep.tasks(role)
  }

  /** What the form that starts a kind of work offers; `person` names whose record it is about. */
  @Get("form/:kind")
  form(@Role() role: RoleKey, @Param("kind") kind: string, @Query("person") person?: string): Promise<UpkeepFormDto> {
    if (!KINDS.includes(kind as UpkeepKind)) throw new DomainError("kind_unknown", 404, "ไม่มีงานประเภทนี้")
    return this.upkeep.form(kind as UpkeepKind, person || undefined, role)
  }

  /** Part 2 of someone's e-record: the twenty-nine headings, each with its rows. */
  @Get("person/:id")
  serviceRecord(@Role() role: RoleKey, @Param("id") id: string): Promise<ServiceRecordDto> {
    return this.upkeep.serviceRecord(id, role)
  }

  @Get(":no")
  detail(@Role() role: RoleKey, @Param("no") no: string): Promise<UpkeepDetailDto> {
    return this.upkeep.detail(no, role)
  }

  @Post()
  create(@Role() role: RoleKey, @Body() body: unknown): Promise<{ no: string }> {
    return this.upkeep.create(NewUpkeepInput.parse(body), role)
  }

  @Post(":no/act")
  @HttpCode(204)
  async act(@Role() role: RoleKey, @Param("no") no: string, @Body() body: unknown): Promise<void> {
    await this.upkeep.act(no, UpkeepActInput.parse(body ?? {}), role)
  }
}
