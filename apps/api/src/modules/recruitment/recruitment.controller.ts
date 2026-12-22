import { Body, Controller, Get, HttpCode, Param, Post } from "@nestjs/common"
import { AutoRunInput, type CaseDetailDto, type CaseSummaryDto, CompleteStepInput, type FlowInfoDto, type RoleKey, StartCaseInput, type StartFormDto, type TaskDto } from "@mofhr/contracts"
import { Role } from "../../shared/http/role"
import { RecruitmentService } from "./recruitment.service"

@Controller("recruitment")
export class RecruitmentController {
  constructor(private readonly recruitment: RecruitmentService) {}

  @Get("flow")
  flow(@Role() _role: RoleKey): FlowInfoDto {
    return this.recruitment.flowInfo()
  }

  @Get("tasks")
  tasks(@Role() role: RoleKey): Promise<TaskDto[]> {
    return this.recruitment.tasks(role)
  }

  @Get("cases")
  list(@Role() role: RoleKey): Promise<CaseSummaryDto[]> {
    return this.recruitment.list(role)
  }

  @Get("cases/:no")
  detail(@Role() role: RoleKey, @Param("no") no: string): Promise<CaseDetailDto> {
    return this.recruitment.detail(no, role)
  }

  /** The unit's first step, before a case exists: the post, and what reporting its vacancy asks for. */
  @Get("start-form/:positionNo")
  startForm(@Role() role: RoleKey, @Param("positionNo") positionNo: string): Promise<StartFormDto> {
    return this.recruitment.startForm(positionNo, role)
  }

  @Post("cases")
  start(@Role() role: RoleKey, @Body() body: unknown): Promise<{ no: string }> {
    const input = StartCaseInput.parse(body)
    return this.recruitment.start(input.positionNo, role, undefined, input.fields, input.channel)
  }

  @Post("cases/:no/steps/:box/complete")
  @HttpCode(204)
  async complete(@Role() role: RoleKey, @Param("no") no: string, @Param("box") box: string, @Body() body: unknown): Promise<void> {
    const input = CompleteStepInput.parse(body ?? {})
    await this.recruitment.complete(no, box, input.choice ?? null, role, input.fields)
  }

  /** [mock] Presenter's shortcut. Not part of the real system. */
  @Post("cases/:no/auto")
  @HttpCode(204)
  async auto(@Role() _role: RoleKey, @Param("no") no: string, @Body() body: unknown): Promise<void> {
    await this.recruitment.auto(no, AutoRunInput.parse(body).until)
  }
}
