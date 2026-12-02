import { Controller, Get } from "@nestjs/common"
import type { OrgChartDto, PositionDto, RoleKey } from "@mofhr/contracts"
import { Role } from "../../shared/http/role"
import { OrgService } from "./org.service"

@Controller("org")
export class OrgController {
  constructor(private readonly org: OrgService) {}

  @Get("chart")
  chart(@Role() _role: RoleKey): Promise<OrgChartDto> {
    return this.org.chart()
  }

  @Get("positions")
  positions(@Role() _role: RoleKey): Promise<PositionDto[]> {
    return this.org.positions()
  }
}
