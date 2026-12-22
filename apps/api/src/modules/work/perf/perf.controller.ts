import { Body, Controller, Get, HttpCode, Param, Post, Query } from "@nestjs/common"
import {
  NewPerfRoundInput, PerfActInput, PerfCompetenciesInput, type PerfFormDto, type PerfFormSummaryDto, type PerfKpiDetailDto, PerfKpisInput, PerfRoundActInput, type PerfRoundDto, type PerfRoundSummaryDto, type RoleKey, type SkillGapDto,
  type TaskDto,
} from "@mofhr/contracts"
import { Role } from "../../../shared/http/role"
import { PerfService } from "./perf.service"

/** ประเมินการปฏิบัติราชการ: rounds, their set-up, and one form per person (the SA's Work Flow KPI and Competency). */
@Controller("perf")
export class PerfController {
  constructor(private readonly perf: PerfService) {}

  @Get()
  rounds(@Role() role: RoleKey): Promise<{ rounds: PerfRoundSummaryDto[]; canCreate: boolean; mine: PerfFormSummaryDto[] }> {
    return this.perf.rounds(role)
  }

  @Get("tasks")
  tasks(@Role() role: RoleKey): Promise<TaskDto[]> {
    return this.perf.tasks(role)
  }

  @Get("new")
  defaults() {
    return this.perf.newRoundDefaults()
  }

  @Post()
  create(@Role() role: RoleKey, @Body() body: unknown): Promise<{ no: string }> {
    return this.perf.createRound(NewPerfRoundInput.parse(body), role)
  }

  /** A person's skill gap and the courses for it, for the IDP of พัฒนาบุคลากร (M4A A07–A09). */
  @Get("gap/:person")
  gap(@Role() role: RoleKey, @Param("person") person: string): Promise<SkillGapDto> {
    return this.perf.skillGap(person, role)
  }

  @Get("forms/:no")
  form(@Role() role: RoleKey, @Param("no") no: string): Promise<PerfFormDto> {
    return this.perf.form(no, role)
  }

  @Post("forms/:no/act")
  @HttpCode(204)
  async formAct(@Role() role: RoleKey, @Param("no") no: string, @Body() body: unknown): Promise<void> {
    await this.perf.formAct(no, PerfActInput.parse(body ?? {}), role)
  }

  /** The round with its board; `unit` narrows the board to one unit of the round. */
  @Get(":no")
  round(@Role() role: RoleKey, @Param("no") no: string, @Query("unit") unit?: string): Promise<PerfRoundDto> {
    return this.perf.round(no, role, unit)
  }

  @Get(":no/kpi/:id")
  kpi(@Param("no") no: string, @Param("id") id: string): Promise<PerfKpiDetailDto> {
    return this.perf.kpi(no, id)
  }

  @Get(":no/import")
  importPreview(@Param("no") no: string) {
    return this.perf.importPreview(no)
  }

  @Post(":no/criteria")
  @HttpCode(204)
  async criteria(@Role() role: RoleKey, @Param("no") no: string, @Body() body: unknown): Promise<void> {
    await this.perf.saveCriteria(no, NewPerfRoundInput.parse(body), role)
  }

  @Post(":no/kpis")
  @HttpCode(204)
  async kpis(@Role() role: RoleKey, @Param("no") no: string, @Body() body: unknown): Promise<void> {
    await this.perf.saveKpis(no, PerfKpisInput.parse(body), role)
  }

  @Post(":no/competencies")
  @HttpCode(204)
  async competencies(@Role() role: RoleKey, @Param("no") no: string, @Body() body: unknown): Promise<void> {
    await this.perf.saveCompetencies(no, PerfCompetenciesInput.parse(body), role)
  }

  @Post(":no/forms")
  generate(@Role() role: RoleKey, @Param("no") no: string): Promise<{ forms: number }> {
    return this.perf.generate(no, role)
  }

  @Post(":no/act")
  @HttpCode(204)
  async act(@Role() role: RoleKey, @Param("no") no: string, @Body() body: unknown): Promise<void> {
    await this.perf.roundAct(no, PerfRoundActInput.parse(body ?? {}), role)
  }
}
