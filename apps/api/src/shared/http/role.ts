import { createParamDecorator, type ExecutionContext } from "@nestjs/common"
import { ROLE_HEADER, RoleKey } from "@mofhr/contracts"
import type { Request } from "express"
import { DomainError } from "./domain-error"

/**
 * The caller's role. The POC has no login: the web sends the role chosen in the switcher as a header,
 * and the API checks every action against it, so a role sees and does only what its lane allows.
 * [mock] The real system takes the role from a signed session, never from a header.
 */
export const Role = createParamDecorator((_: unknown, ctx: ExecutionContext): RoleKey => {
  const req = ctx.switchToHttp().getRequest<Request>()
  const parsed = RoleKey.safeParse(req.headers[ROLE_HEADER])
  if (!parsed.success) throw new DomainError("role_required", 401, "ต้องระบุ role ของผู้ใช้")
  return parsed.data
})
