import { Controller, Get, Param } from "@nestjs/common"
import type { PersonDetailDto, PersonDto, RoleKey } from "@mofhr/contracts"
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
  detail(@Role() _role: RoleKey, @Param("id") id: string): Promise<PersonDetailDto> {
    return this.profile.detail(id)
  }
}
