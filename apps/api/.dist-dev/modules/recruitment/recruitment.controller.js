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
exports.RecruitmentController = void 0;
const common_1 = require("@nestjs/common");
const contracts_1 = require("@mofhr/contracts");
const role_1 = require("../../shared/http/role");
const recruitment_service_1 = require("./recruitment.service");
let RecruitmentController = class RecruitmentController {
    recruitment;
    constructor(recruitment) {
        this.recruitment = recruitment;
    }
    flow(_role) {
        return this.recruitment.flowInfo();
    }
    tasks(role) {
        return this.recruitment.tasks(role);
    }
    list(_role) {
        return this.recruitment.list();
    }
    detail(role, no) {
        return this.recruitment.detail(no, role);
    }
    /** The unit's first step, before a case exists: the post, and what reporting its vacancy asks for. */
    startForm(role, positionNo) {
        return this.recruitment.startForm(positionNo, role);
    }
    start(role, body) {
        const input = contracts_1.StartCaseInput.parse(body);
        return this.recruitment.start(input.positionNo, role, undefined, input.fields);
    }
    async complete(role, no, box, body) {
        const input = contracts_1.CompleteStepInput.parse(body ?? {});
        await this.recruitment.complete(no, box, input.choice ?? null, role, input.fields);
    }
    /** [mock] Presenter's shortcut. Not part of the real system. */
    async auto(_role, no, body) {
        await this.recruitment.auto(no, contracts_1.AutoRunInput.parse(body).until);
    }
};
exports.RecruitmentController = RecruitmentController;
__decorate([
    (0, common_1.Get)("flow"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Object)
], RecruitmentController.prototype, "flow", null);
__decorate([
    (0, common_1.Get)("tasks"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], RecruitmentController.prototype, "tasks", null);
__decorate([
    (0, common_1.Get)("cases"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], RecruitmentController.prototype, "list", null);
__decorate([
    (0, common_1.Get)("cases/:no"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("no")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], RecruitmentController.prototype, "detail", null);
__decorate([
    (0, common_1.Get)("start-form/:positionNo"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("positionNo")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], RecruitmentController.prototype, "startForm", null);
__decorate([
    (0, common_1.Post)("cases"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], RecruitmentController.prototype, "start", null);
__decorate([
    (0, common_1.Post)("cases/:no/steps/:box/complete"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("no")),
    __param(2, (0, common_1.Param)("box")),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Object]),
    __metadata("design:returntype", Promise)
], RecruitmentController.prototype, "complete", null);
__decorate([
    (0, common_1.Post)("cases/:no/auto"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("no")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], RecruitmentController.prototype, "auto", null);
exports.RecruitmentController = RecruitmentController = __decorate([
    (0, common_1.Controller)("recruitment"),
    __metadata("design:paramtypes", [recruitment_service_1.RecruitmentService])
], RecruitmentController);
//# sourceMappingURL=recruitment.controller.js.map