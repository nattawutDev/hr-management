import { Body, Controller, Get, HttpCode, Param, Post, Put } from "@nestjs/common"
import { type AccountListDto, AccountPolicyInput, type PersonDetailDto, type PersonDto, PersonalInput, RecordActInput, type RecordDto, type RecordSummaryDto, type RoleKey, type TaskDto } from "@mofhr/contracts"
import { Role } from "../../shared/http/role"
import { ProfileService } from "./profile.service"

@Controller("profile")
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get("people")
  list(@Role() _role: RoleKey): Promise<PersonDto[]> {
    return this.profile.list()
  }

  @Get("people/:id")
  detail(@Role() role: RoleKey, @Param("id") id: string): Promise<PersonDetailDto> {
    return this.profile.detail(id, role)
  }

  // The e-record of someone appointed in this system (the SA's M1A).
  @Get("records")
  records(@Role() role: RoleKey): Promise<RecordSummaryDto[]> {
    return this.profile.records(role)
  }

  @Get("records/tasks")
  recordTasks(@Role() role: RoleKey): Promise<TaskDto[]> {
    return this.profile.recordTasks(role)
  }

  @Get("records/:id")
  record(@Role() role: RoleKey, @Param("id") id: string): Promise<RecordDto> {
    return this.profile.record(id, role)
  }

  @Put("records/:id/personal")
  @HttpCode(204)
  async savePersonal(@Role() role: RoleKey, @Param("id") id: string, @Body() body: unknown): Promise<void> {
    await this.profile.savePersonal(id, PersonalInput.parse(body), role)
  }

  @Post("records/:id/act")
  @HttpCode(204)
  async recordAct(@Role() role: RoleKey, @Param("id") id: string, @Body() body: unknown): Promise<void> {
    await this.profile.recordAct(id, RecordActInput.parse(body ?? {}), role)
  }

  // User accounts, and who may make them.
  @Get("accounts")
  accounts(@Role() role: RoleKey): Promise<AccountListDto> {
    return this.profile.accounts(role)
  }

  @Put("accounts/policy")
  @HttpCode(204)
  async setPolicy(@Role() role: RoleKey, @Body() body: unknown): Promise<void> {
    await this.profile.setPolicy(AccountPolicyInput.parse(body), role)
  }
}
