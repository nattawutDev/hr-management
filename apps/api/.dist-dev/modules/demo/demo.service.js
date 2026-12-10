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
Object.defineProperty(exports, "__esModule", { value: true });
exports.DemoService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../shared/prisma/prisma.service");
const insight_1 = require("../insight");
const org_1 = require("../org");
const profile_1 = require("../profile");
const recruitment_1 = require("../recruitment");
/** [mock] Demo data: seeded on first start, and again whenever the presenter asks for a clean slate. */
let DemoService = class DemoService {
    prisma;
    org;
    profile;
    recruitment;
    insight;
    log = new common_1.Logger("demo");
    constructor(prisma, org, profile, recruitment, insight) {
        this.prisma = prisma;
        this.org = org;
        this.profile = profile;
        this.recruitment = recruitment;
        this.insight = insight;
    }
    async onApplicationBootstrap() {
        if (await this.org.isEmpty()) {
            await this.reset();
            this.log.log("database was empty: demo data seeded");
        }
    }
    /** Wipe every table and seed again, in one transaction. */
    async reset() {
        await this.prisma.$transaction(async (tx) => {
            await this.insight.clear(tx);
            await this.recruitment.clear(tx);
            await this.org.clear(tx);
            await this.profile.clear(tx);
            await this.profile.seed(tx, this.org.staffSlots());
            await this.org.seed(tx);
            await this.recruitment.seed(tx);
        }, { timeout: 120_000, maxWait: 20_000 });
    }
};
exports.DemoService = DemoService;
exports.DemoService = DemoService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        org_1.OrgService,
        profile_1.ProfileService,
        recruitment_1.RecruitmentService,
        insight_1.InsightService])
], DemoService);
//# sourceMappingURL=demo.service.js.map