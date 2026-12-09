import { Body, Controller, Get, HttpCode, Param, Post, Query } from "@nestjs/common"
import { ExamActionInput, type ExamDetailDto, type ExamFormDto, ExamInput, type ExamListDto, type ExamStatus, ExpertSelectInput, type RoleKey, type SpecialDto } from "@mofhr/contracts"
import { DomainError } from "../../../shared/http/domain-error"
import { Role } from "../../../shared/http/role"
import { ExamService } from "./exam.service"
import { SpecialService } from "./special.service"

/** Channels (ข) and (ค): the work screens of the SANHA guide. Channel (ก) keeps its own controller. */
@Controller("recruitment")
export class ChannelsController {
  constructor(
    private readonly exams: ExamService,
    private readonly special: SpecialService,
  ) {}

  @Get("exams")
  list(@Role() role: RoleKey): Promise<ExamListDto> {
    return this.exams.list(role)
  }

  @Get("exams/form")
  form(@Role() role: RoleKey, @Query("draft") draft?: string): Promise<ExamFormDto> {
    return this.exams.form(draft && /^E\d{3}$/.test(draft) ? draft : null, role)
  }

  @Get("exams/:no")
  detail(@Role() role: RoleKey, @Param("no") no: string): Promise<ExamDetailDto> {
    return this.exams.detail(examNo(no), role)
  }

  /** Save the exam form: a draft, or the published announcement. สบค. only. */
  @Post("exams")
  save(@Role() role: RoleKey, @Body() body: unknown): Promise<{ no: string; status: ExamStatus }> {
    return this.exams.save(ExamInput.parse(body), role)
  }

  @Post("exams/:no/act")
  @HttpCode(204)
  async act(@Role() role: RoleKey, @Param("no") no: string, @Body() body: unknown): Promise<void> {
    await this.exams.act(examNo(no), ExamActionInput.parse(body).action, role)
  }

  @Post("exams/:no/cancel")
  @HttpCode(204)
  async cancel(@Role() role: RoleKey, @Param("no") no: string): Promise<void> {
    await this.exams.cancel(examNo(no), role)
  }

  @Get("special")
  specialView(@Role() role: RoleKey): Promise<SpecialDto> {
    return this.special.view(role)
  }

  @Post("special/experts/:no/select")
  @HttpCode(200)
  select(@Role() role: RoleKey, @Param("no") no: string, @Body() body: unknown): Promise<{ personId: string }> {
    if (!/^S\d{3}$/.test(no)) throw new DomainError("bad_request", 400, "เลขที่การคัดเลือกไม่ถูกต้อง")
    return this.special.selectExpert(no, ExpertSelectInput.parse(body).key, role)
  }

  @Post("special/scholars/:id/place")
  @HttpCode(200)
  place(@Role() role: RoleKey, @Param("id") id: string): Promise<{ personId: string }> {
    return this.special.placeScholar(scholarId(id), role)
  }

  /** [mock] No message is sent: the request is only recorded. */
  @Post("special/scholars/:id/ask")
  @HttpCode(204)
  async ask(@Role() role: RoleKey, @Param("id") id: string): Promise<void> {
    await this.special.askSeat(scholarId(id), role)
  }
}

function examNo(v: string): string {
  if (!/^E\d{3}$/.test(v)) throw new DomainError("bad_request", 400, "เลขที่ตำแหน่งสอบไม่ถูกต้อง")
  return v
}
function scholarId(v: string): string {
  if (!/^g\d{1,2}$/.test(v)) throw new DomainError("bad_request", 400, "รหัสนักเรียนทุนไม่ถูกต้อง")
  return v
}
