import { Module } from "@nestjs/common"
import { ProfileController } from "./profile.controller"
import { ProfileRepository } from "./profile.repository"
import { ProfileService } from "./profile.service"
import { UpkeepController } from "./upkeep/upkeep.controller"
import { UpkeepService } from "./upkeep/upkeep.service"

@Module({ controllers: [UpkeepController, ProfileController], providers: [ProfileRepository, ProfileService, UpkeepService], exports: [ProfileService] })
export class ProfileModule {}
