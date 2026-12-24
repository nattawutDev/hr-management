import { Body, Controller, Get, HttpCode, Param, Post, Query } from "@nestjs/common"
import { type DashboardDto, type MatchDto, type MatchPersonDto, NominateInput, NominationReplyInput, type RecruitOverviewDto, type RoleKey, TALENT_ROLES, type TalentSearchDto } from "@mofhr/contracts"
import { DomainError } from "../../shared/http/domain-error"
import { Role } from "../../shared/http/role"
import { InsightService } from "./insight.service"

@Controller("insight")
export class InsightController {
  constructor(private readonly insight: InsightService) {}

  @Get("dashboard")
  dashboard(@Role() role: RoleKey): Promise<DashboardDto> {
    return this.insight.dashboard(role)
  }

  /** The hub of the recruitment menu: vacant posts, channels, what happened last. */
  @Get("recruiting")
  recruiting(@Role() role: RoleKey): Promise<RecruitOverviewDto> {
    return this.insight.recruiting(role)
  }

  /** Look people up by skill. Only the office's staff side may: other departments' records are personal data. */
  @Get("talent")
  talent(@Role() role: RoleKey, @Query("q") q?: string, @Query("skills") skills?: string, @Query("scope") scope?: string, @Query("dept") dept?: string, @Query("limit") limit?: string): Promise<TalentSearchDto> {
    if (!TALENT_ROLES.includes(role)) throw new DomainError("role_not_allowed", 403, "บทบาทนี้ค้นหาบุคลากรไม่ได้")
    const picked = (skills ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8)
    return this.insight.talent({ q: (q ?? "").slice(0, 80), skills: picked, scope: scope === "org" ? "org" : "mof", dept: dept && /^[a-z]{2,4}$/.test(dept) ? dept : null, limit: limit && /^\d{1,4}$/.test(limit) ? Number(limit) : undefined })
  }

  /** Other departments' staff are listed only for roles that may search them (as in talent). */
  @Get("matching")
  matching(@Role() role: RoleKey, @Query("position") position?: string, @Query("pick") pick?: string): Promise<MatchDto> {
    return this.insight.match(postNo(position) ?? undefined, personKey(pick) ?? undefined, role)
  }

  /** One person against one vacant post (the SANHA guide's screen 01c). */
  @Get("matching/people/:key")
  person(@Role() role: RoleKey, @Param("key") key: string, @Query("position") position?: string): Promise<MatchPersonDto> {
    const no = postNo(position)
    const k = personKey(key)
    if (!no || !k) throw new DomainError("bad_request", 400, "ระบุตำแหน่งและบุคคลไม่ถูกต้อง")
    return this.insight.person(no, k, role)
  }

  /** Put a person forward for a vacant post: asks their home agency for consent. สบค. only. */
  @Post("matching/nominations")
  nominate(@Role() role: RoleKey, @Body() body: unknown): Promise<{ id: string }> {
    return this.insight.nominate(NominateInput.parse(body), role)
  }

  /** [mock] The home agency's answer, entered on its behalf: the Integration Hub is not built. */
  @Post("matching/nominations/:id/reply")
  @HttpCode(204)
  async reply(@Role() role: RoleKey, @Param("id") id: string, @Body() body: unknown): Promise<void> {
    await this.insight.reply(nominationId(id), NominationReplyInput.parse(body).agree, role)
  }

  /** After consent: the person takes the post. Answers with the profile that holds it now. */
  @Post("matching/nominations/:id/import")
  @HttpCode(200)
  importNomination(@Role() role: RoleKey, @Param("id") id: string): Promise<{ personId: string }> {
    return this.insight.importNomination(nominationId(id), role)
  }

  @Post("matching/nominations/:id/withdraw")
  @HttpCode(204)
  async withdraw(@Role() role: RoleKey, @Param("id") id: string): Promise<void> {
    await this.insight.withdraw(nominationId(id), role)
  }
}

function postNo(v?: string): string | null {
  return v && /^[0-9A-Za-z-]{1,12}$/.test(v) ? v : null
}
function personKey(v?: string): string | null {
  return v && /^[a-zA-Z0-9]{1,16}$/.test(v) ? v : null
}
function nominationId(v: string): string {
  if (!/^[0-9a-f-]{36}$/.test(v)) throw new DomainError("bad_request", 400, "รหัสรายการไม่ถูกต้อง")
  return v
}
