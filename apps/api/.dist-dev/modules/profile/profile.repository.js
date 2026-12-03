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
exports.ProfileRepository = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../shared/prisma/prisma.service");
/** The only place that queries profile_* tables. No rules here. */
let ProfileRepository = class ProfileRepository {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    list(tx) {
        return (tx ?? this.prisma).profilePerson.findMany({ orderBy: [{ sort: "asc" }, { id: "asc" }] });
    }
    find(id, tx) {
        return (tx ?? this.prisma).profilePerson.findUnique({ where: { id }, include: { ledger: { orderBy: { at: "desc" } } } });
    }
    findMany(ids, tx) {
        return (tx ?? this.prisma).profilePerson.findMany({ where: { id: { in: ids } } });
    }
    count(tx) {
        return (tx ?? this.prisma).profilePerson.count();
    }
    create(data, tx) {
        return (tx ?? this.prisma).profilePerson.create({ data });
    }
    setStatus(id, status, tx) {
        return (tx ?? this.prisma).profilePerson.update({ where: { id }, data: { status } });
    }
    addLedger(personId, entry, tx) {
        return (tx ?? this.prisma).profileLedgerEntry.create({ data: { personId, ...entry } });
    }
    async clear(tx) {
        await (tx ?? this.prisma).profileLedgerEntry.deleteMany();
        await (tx ?? this.prisma).profilePerson.deleteMany();
    }
};
exports.ProfileRepository = ProfileRepository;
exports.ProfileRepository = ProfileRepository = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ProfileRepository);
//# sourceMappingURL=profile.repository.js.map