import { Body, Controller, Get, HttpCode, Param, Post, Put } from "@nestjs/common"
import { type AccountListDto, AccountPolicyInput, NewRecordInput, type PersonDetailDto, type PersonDto, PersonalInput, ProfileActInput, RecordActInput, type RecordDto, type RecordSummaryDto, type RecordVerifyDto, type RoleKey, type TaskDto } from "@mofhr/contracts"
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

  /** A new e-record begun from the "create user" button: the owner and their account in one step (boxes 01 and 02). */
  @Post("records")
  createRecord(@Role() role: RoleKey, @Body() body: unknown): Promise<{ id: string }> {
    return this.profile.createRecord(NewRecordInput.parse(body), role)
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

  /** The profile's own steps once the record is complete (the SA's M1A-PF boxes P09 and P10). */
  @Post("records/:id/profile-act")
  profileAct(@Role() role: RoleKey, @Param("id") id: string, @Body() body: unknown): Promise<{ next: "edit" | null }> {
    return this.profile.profileAct(id, ProfileActInput.parse(body ?? {}), role)
  }

  /** What a record's QR code leads to. Open to every role: the point of the code is that anyone holding it can check. */
  @Get("verify/:code")
  verify(@Role() _role: RoleKey, @Param("code") code: string): Promise<RecordVerifyDto> {
    return this.profile.verify(code)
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
