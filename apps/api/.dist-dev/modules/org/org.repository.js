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
exports.OrgRepository = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../shared/prisma/prisma.service");
/** The only place that queries org_* tables. No rules here. */
let OrgRepository = class OrgRepository {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    units(tx) {
        return (tx ?? this.prisma).orgUnit.findMany({ orderBy: { sort: "asc" } });
    }
    positions(tx) {
        return (tx ?? this.prisma).orgPosition.findMany({ orderBy: { sort: "asc" } });
    }
    position(no, tx) {
        return (tx ?? this.prisma).orgPosition.findUnique({ where: { no } });
    }
    countUnits(tx) {
        return (tx ?? this.prisma).orgUnit.count();
    }
    update(no, data, tx) {
        return (tx ?? this.prisma).orgPosition.update({ where: { no }, data });
    }
    createUnit(data, tx) {
        return (tx ?? this.prisma).orgUnit.create({ data });
    }
    createPosition(data, tx) {
        return (tx ?? this.prisma).orgPosition.create({ data });
    }
    async clear(tx) {
        await (tx ?? this.prisma).orgPosition.deleteMany();
        await (tx ?? this.prisma).orgUnit.deleteMany();
    }
};
exports.OrgRepository = OrgRepository;
exports.OrgRepository = OrgRepository = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], OrgRepository);
//# sourceMappingURL=org.repository.js.map