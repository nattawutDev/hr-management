import { Module } from "@nestjs/common"
import { ProfileModule } from "../profile"
import { OrgController } from "./org.controller"
import { OrgRepository } from "./org.repository"
import { OrgService } from "./org.service"

@Module({ imports: [ProfileModule], controllers: [OrgController], providers: [OrgRepository, OrgService], exports: [OrgService] })
export class OrgModule {}
