import { Controller, Get, Param, Query } from "@nestjs/common"
import type { AwayTodayDto, BoardDto, CareerAheadDto, LastPaidDto, PersonMonthDto, RoleKey } from "@mofhr/contracts"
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

  /** What is ahead of one person: "ก้าวต่อไป" on their profile. */
  @Get("career/person/:id")
  ahead(@Role() role: RoleKey, @Param("id") id: string): Promise<CareerAheadDto> {
    return this.boards.ahead(id, role)
  }

  // two cards of the executive dashboard, which `insight` may not work out itself: it does not import this module
  @Get("time/today")
  today(@Role() role: RoleKey): Promise<AwayTodayDto> {
    return this.boards.today(role)
  }
  @Get("pay/last")
  lastPaid(@Role() role: RoleKey): Promise<LastPaidDto> {
    return this.boards.lastPaid(role)
  }

  @Get(":system")
  board(@Role() role: RoleKey, @Param("system") system: string): Promise<BoardDto> {
    return this.boards.board(system, role)
  }
}
