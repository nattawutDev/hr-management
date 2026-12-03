"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const demo_module_1 = require("./modules/demo/demo.module");
const insight_module_1 = require("./modules/insight/insight.module");
const org_1 = require("./modules/org");
const profile_1 = require("./modules/profile");
const recruitment_1 = require("./modules/recruitment");
const health_controller_1 = require("./shared/http/health.controller");
const prisma_module_1 = require("./shared/prisma/prisma.module");
// Wiring only. Allowed dependencies between modules (enforced by review, see docs/structure.md):
//   org → profile · recruitment → org, profile · insight → org, profile, recruitment · demo → all
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [prisma_module_1.PrismaModule, profile_1.ProfileModule, org_1.OrgModule, recruitment_1.RecruitmentModule, insight_module_1.InsightModule, demo_module_1.DemoModule],
        controllers: [health_controller_1.HealthController],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map