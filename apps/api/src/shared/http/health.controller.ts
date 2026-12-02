import { Controller, Get } from "@nestjs/common"

/** Liveness for the container platform: no role, no database. */
@Controller("health")
export class HealthController {
  @Get()
  health(): { status: "ok" } {
    return { status: "ok" }
  }
}
