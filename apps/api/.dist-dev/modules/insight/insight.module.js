"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InsightModule = void 0;
const common_1 = require("@nestjs/common");
const org_1 = require("../org");
const profile_1 = require("../profile");
const recruitment_1 = require("../recruitment");
const insight_controller_1 = require("./insight.controller");
const insight_repository_1 = require("./insight.repository");
const insight_service_1 = require("./insight.service");
let InsightModule = class InsightModule {
};
exports.InsightModule = InsightModule;
exports.InsightModule = InsightModule = __decorate([
    (0, common_1.Module)({ imports: [org_1.OrgModule, profile_1.ProfileModule, recruitment_1.RecruitmentModule], controllers: [insight_controller_1.InsightController], providers: [insight_repository_1.InsightRepository, insight_service_1.InsightService], exports: [insight_service_1.InsightService] })
], InsightModule);
//# sourceMappingURL=insight.module.js.map