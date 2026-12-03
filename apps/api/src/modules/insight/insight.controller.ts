import { Controller, Get, Query } from "@nestjs/common"
import { type DashboardDto, type MatchDto, type RoleKey, TALENT_ROLES, type TalentSearchDto } from "@mofhr/contracts"
import { DomainError } from "../../shared/http/domain-error"
import { Role } from "../../shared/http/role"
import { InsightService } from "./insight.service"

@Controller("insight")
export class InsightController {
  constructor(private readonly insight: InsightService) {}

  @Get("dashboard")
  dashboard(@Role() _role: RoleKey): Promise<DashboardDto> {
    return this.insight.dashboard()
  }

  /** Look people up by skill. Only the office's staff side may: other departments' records are personal data. */
  @Get("talent")
  talent(@Role() role: RoleKey, @Query("q") q?: string, @Query("skills") skills?: string, @Query("scope") scope?: string, @Query("dept") dept?: string): Promise<TalentSearchDto> {
    if (!TALENT_ROLES.includes(role)) throw new DomainError("role_not_allowed", 403, "บทบาทนี้ค้นหาบุคลากรไม่ได้")
    const picked = (skills ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8)
    return this.insight.talent({ q: (q ?? "").slice(0, 80), skills: picked, scope: scope === "org" ? "org" : "mof", dept: dept && /^[a-z]{2,4}$/.test(dept) ? dept : null })
  }

  /** Other departments' staff are listed only for roles that may search them (as in talent). */
  @Get("matching")
  matching(@Role() role: RoleKey, @Query("position") position?: string, @Query("pick") pick?: string): Promise<MatchDto> {
    const no = position && /^[0-9A-Za-z-]{1,12}$/.test(position) ? position : undefined
    const key = pick && /^[a-z0-9]{1,12}$/.test(pick) ? pick : undefined
    return this.insight.match(no, key, role)
  }
}
