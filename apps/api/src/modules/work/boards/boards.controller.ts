import { Controller, Get, Param, Query } from "@nestjs/common"
import type { BoardDto, PersonMonthDto, RoleKey } from "@mofhr/contracts"
import { Role } from "../../../shared/http/role"
import { BoardsService } from "./boards.service"

/** The figures a system's page shows above its list, for the role asking (`GET /boards/time`). */
@Controller("boards")
export class BoardsController {
  constructor(private readonly boards: BoardsService) {}

  /** One person's month of time and leave (`?month=2026-12`), opened beside the time and leave pages. */
  @Get("time/person/:id")
  person(@Role() role: RoleKey, @Param("id") id: string, @Query("month") month?: string): Promise<PersonMonthDto> {
    return this.boards.person(id, role, month)
  }

  @Get(":system")
  board(@Role() role: RoleKey, @Param("system") system: string): Promise<BoardDto> {
    return this.boards.board(system, role)
  }
}
