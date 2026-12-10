import { Body, Controller, Get, HttpCode, Param, Post, Query } from "@nestjs/common"
import { OrgChangeActInput, type OrgChangeDetailDto, type OrgChangeFormDto, OrgChangeInput, type OrgChangeSummaryDto, type OrgChartDto, type PositionDto, type RoleKey, type TaskDto } from "@mofhr/contracts"
import { DomainError } from "../../shared/http/domain-error"
import { Role } from "../../shared/http/role"
import { OrgService } from "./org.service"

@Controller("org")
export class OrgController {
  constructor(private readonly org: OrgService) {}

  /** `at` (YYYY-MM-DD) draws the chart as it stood on an earlier day. */
  @Get("chart")
  chart(@Role() _role: RoleKey, @Query("at") at?: string): Promise<OrgChartDto> {
    return this.org.chart(at && /^\d{4}-\d{2}-\d{2}$/.test(at) ? at : undefined)
  }

  @Get("positions")
  positions(@Role() _role: RoleKey): Promise<PositionDto[]> {
    return this.org.positions()
  }

  /** A vacant post that had no budget now has it. */
  @Post("positions/:no/fund")
  @HttpCode(204)
  async fund(@Role() role: RoleKey, @Param("no") no: string): Promise<void> {
    await this.org.fund(no, role)
  }

  // Requests to change a post (the SA's M2B).
  @Get("changes")
  changes(@Role() role: RoleKey): Promise<{ requests: OrgChangeSummaryDto[]; canCreate: boolean }> {
    return this.org.changes(role)
  }

  @Get("changes/form")
  changeForm(@Role() role: RoleKey): Promise<OrgChangeFormDto> {
    return this.org.changeForm(role)
  }

  @Get("changes/tasks")
  changeTasks(@Role() role: RoleKey): Promise<TaskDto[]> {
    return this.org.changeTasks(role)
  }

  @Get("changes/:no")
  change(@Role() role: RoleKey, @Param("no") no: string): Promise<OrgChangeDetailDto> {
    return this.org.change(changeNo(no), role)
  }

  @Post("changes")
  createChange(@Role() role: RoleKey, @Body() body: unknown): Promise<{ no: string }> {
    return this.org.createChange(OrgChangeInput.parse(body), role)
  }

  @Post("changes/:no/act")
  @HttpCode(204)
  async changeAct(@Role() role: RoleKey, @Param("no") no: string, @Body() body: unknown): Promise<void> {
    await this.org.changeAct(changeNo(no), OrgChangeActInput.parse(body), role)
  }
}

function changeNo(no: string): string {
  if (!/^C\d{3}$/.test(no)) throw new DomainError("not_found", 404, "ไม่พบคำขอเปลี่ยนตำแหน่ง")
  return no
}
