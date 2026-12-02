import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from "@nestjs/common"
import type { ProblemDto } from "@mofhr/contracts"
import type { Response } from "express"
import { ZodError } from "zod"
import { DomainError } from "./domain-error"

/** Every error leaves the API as RFC 9457 problem+json. */
@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly log = new Logger("problem")

  catch(error: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>()
    const problem = this.toProblem(error)
    if (problem.status >= 500) this.log.error(error instanceof Error ? (error.stack ?? error.message) : String(error))
    res.status(problem.status).type("application/problem+json").send(problem)
  }

  private toProblem(error: unknown): ProblemDto {
    if (error instanceof DomainError) return { type: `urn:mofhr:${error.code}`, title: error.message, status: error.status, code: error.code }
    if (error instanceof ZodError) {
      return { type: "urn:mofhr:invalid_input", title: "ข้อมูลที่ส่งมาไม่ถูกต้อง", status: 400, code: "invalid_input", detail: error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") }
    }
    if (error instanceof HttpException) {
      const status = error.getStatus()
      return { type: `urn:mofhr:http_${status}`, title: error.message, status, code: `http_${status}` }
    }
    return { type: "urn:mofhr:internal", title: "ระบบขัดข้อง ลองใหม่อีกครั้ง", status: 500, code: "internal" }
  }
}
