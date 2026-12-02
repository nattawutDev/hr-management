import { Controller, Get, Query } from "@nestjs/common"
import type { DashboardDto, MatchDto, RoleKey } from "@mofhr/contracts"
import { Role } from "../../shared/http/role"
import { InsightService } from "./insight.service"

@Controller("insight")
export class InsightController {
  constructor(private readonly insight: InsightService) {}

  @Get("dashboard")
  dashboard(@Role() _role: RoleKey): Promise<DashboardDto> {
    return this.insight.dashboard()
  }

  @Get("matching")
  matching(@Role() _role: RoleKey, @Query("position") position?: string): Promise<MatchDto> {
    return this.insight.match(position)
  }
}
