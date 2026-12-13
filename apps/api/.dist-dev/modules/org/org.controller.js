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
exports.OrgController = void 0;
const common_1 = require("@nestjs/common");
const contracts_1 = require("@mofhr/contracts");
const domain_error_1 = require("../../shared/http/domain-error");
const role_1 = require("../../shared/http/role");
const org_service_1 = require("./org.service");
let OrgController = class OrgController {
    org;
    constructor(org) {
        this.org = org;
    }
    /** `at` (YYYY-MM-DD) draws the chart as it stood on an earlier day. */
    chart(_role, at) {
        return this.org.chart(at && /^\d{4}-\d{2}-\d{2}$/.test(at) ? at : undefined);
    }
    positions(_role) {
        return this.org.positions();
    }
    /** A vacant post that had no budget now has it. */
    async fund(role, no) {
        await this.org.fund(no, role);
    }
    // Requests to change a post (the SA's M2B).
    changes(role) {
        return this.org.changes(role);
    }
    changeForm(role) {
        return this.org.changeForm(role);
    }
    changeTasks(role) {
        return this.org.changeTasks(role);
    }
    /** The half-yearly report of the definitions of posts to the OCSC (M2B box 13). `round` is "<พ.ศ.>-04" or "<พ.ศ.>-10". */
    halfYear(_role, round) {
        return this.org.halfYear(round);
    }
    change(role, no) {
        return this.org.change(changeNo(no), role);
    }
    /** The report forms of an approved request: แบบ บอ. 1 and แบบ บอ. 2 of ว 2/2558. */
    bo1(_role, no) {
        return this.org.changeBo1(changeNo(no));
    }
    bo2(_role, no) {
        return this.org.changeBo2(changeNo(no));
    }
    createChange(role, body) {
        return this.org.createChange(contracts_1.OrgChangeInput.parse(body), role);
    }
    async changeAct(role, no, body) {
        await this.org.changeAct(changeNo(no), contracts_1.OrgChangeActInput.parse(body), role);
    }
};
exports.OrgController = OrgController;
__decorate([
    (0, common_1.Get)("chart"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Query)("at")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "chart", null);
__decorate([
    (0, common_1.Get)("positions"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "positions", null);
__decorate([
    (0, common_1.Post)("positions/:no/fund"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("no")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "fund", null);
__decorate([
    (0, common_1.Get)("changes"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "changes", null);
__decorate([
    (0, common_1.Get)("changes/form"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "changeForm", null);
__decorate([
    (0, common_1.Get)("changes/tasks"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "changeTasks", null);
__decorate([
    (0, common_1.Get)("changes/report"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Query)("round")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "halfYear", null);
__decorate([
    (0, common_1.Get)("changes/:no"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("no")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "change", null);
__decorate([
    (0, common_1.Get)("changes/:no/bo1"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("no")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "bo1", null);
__decorate([
    (0, common_1.Get)("changes/:no/bo2"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("no")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "bo2", null);
__decorate([
    (0, common_1.Post)("changes"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "createChange", null);
__decorate([
    (0, common_1.Post)("changes/:no/act"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("no")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], OrgController.prototype, "changeAct", null);
exports.OrgController = OrgController = __decorate([
    (0, common_1.Controller)("org"),
    __metadata("design:paramtypes", [org_service_1.OrgService])
], OrgController);
function changeNo(no) {
    if (!/^C\d{3}$/.test(no))
        throw new domain_error_1.DomainError("not_found", 404, "ไม่พบคำขอเปลี่ยนตำแหน่ง");
    return no;
}
//# sourceMappingURL=org.controller.js.map