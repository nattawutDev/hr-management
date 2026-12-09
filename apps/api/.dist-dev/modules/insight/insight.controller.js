"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InsightController = void 0;
const common_1 = require("@nestjs/common");
const contracts_1 = require("@mofhr/contracts");
const domain_error_1 = require("../../shared/http/domain-error");
const role_1 = require("../../shared/http/role");
const insight_service_1 = require("./insight.service");
let InsightController = class InsightController {
    insight;
    constructor(insight) {
        this.insight = insight;
    }
    dashboard(_role) {
        return this.insight.dashboard();
    }
    /** The hub of the recruitment menu: vacant posts, channels, what happened last. */
    recruiting(role) {
        return this.insight.recruiting(role);
    }
    /** Look people up by skill. Only the office's staff side may: other departments' records are personal data. */
    talent(role, q, skills, scope, dept) {
        if (!contracts_1.TALENT_ROLES.includes(role))
            throw new domain_error_1.DomainError("role_not_allowed", 403, "บทบาทนี้ค้นหาบุคลากรไม่ได้");
        const picked = (skills ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8);
        return this.insight.talent({ q: (q ?? "").slice(0, 80), skills: picked, scope: scope === "org" ? "org" : "mof", dept: dept && /^[a-z]{2,4}$/.test(dept) ? dept : null });
    }
    /** Other departments' staff are listed only for roles that may search them (as in talent). */
    matching(role, position, pick) {
        return this.insight.match(postNo(position) ?? undefined, personKey(pick) ?? undefined, role);
    }
    /** One person against one vacant post (the SANHA guide's screen 01c). */
    person(role, key, position) {
        const no = postNo(position);
        const k = personKey(key);
        if (!no || !k)
            throw new domain_error_1.DomainError("bad_request", 400, "ระบุตำแหน่งและบุคคลไม่ถูกต้อง");
        return this.insight.person(no, k, role);
    }
    /** Put a person forward for a vacant post: asks their home agency for consent. สบค. only. */
    nominate(role, body) {
        return this.insight.nominate(contracts_1.NominateInput.parse(body), role);
    }
    /** [mock] The home agency's answer, entered on its behalf: the Integration Hub is not built. */
    async reply(role, id, body) {
        await this.insight.reply(nominationId(id), contracts_1.NominationReplyInput.parse(body).agree, role);
    }
    /** After consent: the person takes the post. Answers with the profile that holds it now. */
    importNomination(role, id) {
        return this.insight.importNomination(nominationId(id), role);
    }
    async withdraw(role, id) {
        await this.insight.withdraw(nominationId(id), role);
    }
};
exports.InsightController = InsightController;
__decorate([
    (0, common_1.Get)("dashboard"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], InsightController.prototype, "dashboard", null);
__decorate([
    (0, common_1.Get)("recruiting"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], InsightController.prototype, "recruiting", null);
__decorate([
    (0, common_1.Get)("talent"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Query)("q")),
    __param(2, (0, common_1.Query)("skills")),
    __param(3, (0, common_1.Query)("scope")),
    __param(4, (0, common_1.Query)("dept")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], InsightController.prototype, "talent", null);
__decorate([
    (0, common_1.Get)("matching"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Query)("position")),
    __param(2, (0, common_1.Query)("pick")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], InsightController.prototype, "matching", null);
__decorate([
    (0, common_1.Get)("matching/people/:key"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("key")),
    __param(2, (0, common_1.Query)("position")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], InsightController.prototype, "person", null);
__decorate([
    (0, common_1.Post)("matching/nominations"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], InsightController.prototype, "nominate", null);
__decorate([
    (0, common_1.Post)("matching/nominations/:id/reply"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], InsightController.prototype, "reply", null);
__decorate([
    (0, common_1.Post)("matching/nominations/:id/import"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], InsightController.prototype, "importNomination", null);
__decorate([
    (0, common_1.Post)("matching/nominations/:id/withdraw"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], InsightController.prototype, "withdraw", null);
exports.InsightController = InsightController = __decorate([
    (0, common_1.Controller)("insight"),
    __metadata("design:paramtypes", [insight_service_1.InsightService])
], InsightController);
function postNo(v) {
    return v && /^[0-9A-Za-z-]{1,12}$/.test(v) ? v : null;
}
function personKey(v) {
    return v && /^[a-zA-Z0-9]{1,16}$/.test(v) ? v : null;
}
function nominationId(v) {
    if (!/^[0-9a-f-]{36}$/.test(v))
        throw new domain_error_1.DomainError("bad_request", 400, "รหัสรายการไม่ถูกต้อง");
    return v;
}
//# sourceMappingURL=insight.controller.js.map