"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecruitmentModule = void 0;
const common_1 = require("@nestjs/common");
const org_1 = require("../org");
const profile_1 = require("../profile");
const channels_controller_1 = require("./channels/channels.controller");
const exam_service_1 = require("./channels/exam.service");
const opening_repository_1 = require("./channels/opening.repository");
const special_service_1 = require("./channels/special.service");
const recruitment_controller_1 = require("./recruitment.controller");
const recruitment_repository_1 = require("./recruitment.repository");
const recruitment_service_1 = require("./recruitment.service");
let RecruitmentModule = class RecruitmentModule {
};
exports.RecruitmentModule = RecruitmentModule;
exports.RecruitmentModule = RecruitmentModule = __decorate([
    (0, common_1.Module)({
        imports: [org_1.OrgModule, profile_1.ProfileModule],
        controllers: [recruitment_controller_1.RecruitmentController, channels_controller_1.ChannelsController],
        providers: [recruitment_repository_1.RecruitmentRepository, opening_repository_1.OpeningRepository, exam_service_1.ExamService, special_service_1.SpecialService, recruitment_service_1.RecruitmentService],
        exports: [recruitment_service_1.RecruitmentService, exam_service_1.ExamService, special_service_1.SpecialService],
    })
], RecruitmentModule);
//# sourceMappingURL=recruitment.module.js.map