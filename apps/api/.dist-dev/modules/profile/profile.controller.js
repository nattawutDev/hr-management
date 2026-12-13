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
exports.ProfileController = void 0;
const common_1 = require("@nestjs/common");
const contracts_1 = require("@mofhr/contracts");
const role_1 = require("../../shared/http/role");
const profile_service_1 = require("./profile.service");
let ProfileController = class ProfileController {
    profile;
    constructor(profile) {
        this.profile = profile;
    }
    list(_role) {
        return this.profile.list();
    }
    detail(role, id) {
        return this.profile.detail(id, role);
    }
    // The e-record of someone appointed in this system (the SA's M1A).
    records(role) {
        return this.profile.records(role);
    }
    recordTasks(role) {
        return this.profile.recordTasks(role);
    }
    /** A new e-record begun from the "create user" button: the owner and their account in one step (boxes 01 and 02). */
    createRecord(role, body) {
        return this.profile.createRecord(contracts_1.NewRecordInput.parse(body), role);
    }
    record(role, id) {
        return this.profile.record(id, role);
    }
    async savePersonal(role, id, body) {
        await this.profile.savePersonal(id, contracts_1.PersonalInput.parse(body), role);
    }
    async recordAct(role, id, body) {
        await this.profile.recordAct(id, contracts_1.RecordActInput.parse(body ?? {}), role);
    }
    /** The profile's own steps once the record is complete (the SA's M1A-PF boxes P09 and P10). */
    profileAct(role, id, body) {
        return this.profile.profileAct(id, contracts_1.ProfileActInput.parse(body ?? {}), role);
    }
    /** What a record's QR code leads to. Open to every role: the point of the code is that anyone holding it can check. */
    verify(_role, code) {
        return this.profile.verify(code);
    }
    // User accounts, and who may make them.
    accounts(role) {
        return this.profile.accounts(role);
    }
    async setPolicy(role, body) {
        await this.profile.setPolicy(contracts_1.AccountPolicyInput.parse(body), role);
    }
};
exports.ProfileController = ProfileController;
__decorate([
    (0, common_1.Get)("people"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "list", null);
__decorate([
    (0, common_1.Get)("people/:id"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "detail", null);
__decorate([
    (0, common_1.Get)("records"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "records", null);
__decorate([
    (0, common_1.Get)("records/tasks"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "recordTasks", null);
__decorate([
    (0, common_1.Post)("records"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "createRecord", null);
__decorate([
    (0, common_1.Get)("records/:id"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "record", null);
__decorate([
    (0, common_1.Put)("records/:id/personal"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "savePersonal", null);
__decorate([
    (0, common_1.Post)("records/:id/act"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "recordAct", null);
__decorate([
    (0, common_1.Post)("records/:id/profile-act"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "profileAct", null);
__decorate([
    (0, common_1.Get)("verify/:code"),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Param)("code")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "verify", null);
__decorate([
    (0, common_1.Get)("accounts"),
    __param(0, (0, role_1.Role)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "accounts", null);
__decorate([
    (0, common_1.Put)("accounts/policy"),
    (0, common_1.HttpCode)(204),
    __param(0, (0, role_1.Role)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ProfileController.prototype, "setPolicy", null);
exports.ProfileController = ProfileController = __decorate([
    (0, common_1.Controller)("profile"),
    __metadata("design:paramtypes", [profile_service_1.ProfileService])
], ProfileController);
//# sourceMappingURL=profile.controller.js.map