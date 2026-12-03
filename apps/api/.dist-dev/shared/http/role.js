"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Role = void 0;
const common_1 = require("@nestjs/common");
const contracts_1 = require("@mofhr/contracts");
const domain_error_1 = require("./domain-error");
/**
 * The caller's role. The POC has no login: the web sends the role chosen in the switcher as a header,
 * and the API checks every action against it, so a role sees and does only what its lane allows.
 * [mock] The real system takes the role from a signed session, never from a header.
 */
exports.Role = (0, common_1.createParamDecorator)((_, ctx) => {
    const req = ctx.switchToHttp().getRequest();
    const parsed = contracts_1.RoleKey.safeParse(req.headers[contracts_1.ROLE_HEADER]);
    if (!parsed.success)
        throw new domain_error_1.DomainError("role_required", 401, "ต้องระบุ role ของผู้ใช้");
    return parsed.data;
});
//# sourceMappingURL=role.js.map