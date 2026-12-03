"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProblemFilter = void 0;
const common_1 = require("@nestjs/common");
const zod_1 = require("zod");
const domain_error_1 = require("./domain-error");
/** Every error leaves the API as RFC 9457 problem+json. */
let ProblemFilter = class ProblemFilter {
    log = new common_1.Logger("problem");
    catch(error, host) {
        const res = host.switchToHttp().getResponse();
        const problem = this.toProblem(error);
        if (problem.status >= 500)
            this.log.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
        res.status(problem.status).type("application/problem+json").send(problem);
    }
    toProblem(error) {
        if (error instanceof domain_error_1.DomainError)
            return { type: `urn:mofhr:${error.code}`, title: error.message, status: error.status, code: error.code };
        if (error instanceof zod_1.ZodError) {
            return { type: "urn:mofhr:invalid_input", title: "ข้อมูลที่ส่งมาไม่ถูกต้อง", status: 400, code: "invalid_input", detail: error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
        }
        if (error instanceof common_1.HttpException) {
            const status = error.getStatus();
            return { type: `urn:mofhr:http_${status}`, title: error.message, status, code: `http_${status}` };
        }
        return { type: "urn:mofhr:internal", title: "ระบบขัดข้อง ลองใหม่อีกครั้ง", status: 500, code: "internal" };
    }
};
exports.ProblemFilter = ProblemFilter;
exports.ProblemFilter = ProblemFilter = __decorate([
    (0, common_1.Catch)()
], ProblemFilter);
//# sourceMappingURL=problem.filter.js.map