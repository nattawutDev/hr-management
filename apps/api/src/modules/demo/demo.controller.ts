import { Controller, HttpCode, Post } from "@nestjs/common"
import type { RoleKey } from "@mofhr/contracts"
import { Role } from "../../shared/http/role"
import { DemoService } from "./demo.service"

@Controller("demo")
export class DemoController {
  constructor(private readonly demo: DemoService) {}

  /** [mock] Start the demo data over. Not part of the real system. */
  @Post("reset")
  @HttpCode(204)
  async reset(@Role() _role: RoleKey): Promise<void> {
    await this.demo.reset()
  }
}
