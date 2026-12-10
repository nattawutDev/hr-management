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
    /** Take a vacant, free post for a request; false when it was taken meanwhile. */
    async holdForChange(no, changeNo, tx) {
        const done = await tx.orgPosition.updateMany({ where: { no, caseNo: null, changeNo: null }, data: { changeNo } });
        return done.count === 1;
    }
    releaseChange(changeNo, tx) {
        return tx.orgPosition.updateMany({ where: { changeNo }, data: { changeNo: null } });
    }
    /** Seed: every row in one statement, so a reset over a slow link stays short. */
    createUnits(rows, tx) {
        return (tx ?? this.prisma).orgUnit.createMany({ data: rows });
    }
    createPositions(rows, tx) {
        return (tx ?? this.prisma).orgPosition.createMany({ data: rows });
    }
    // ── changes of the structure (M2B) ──
    changes(tx) {
        return (tx ?? this.prisma).orgChange.findMany({ orderBy: [{ sort: "asc" }, { no: "asc" }] });
    }
    change(no, tx) {
        return (tx ?? this.prisma).orgChange.findUnique({ where: { no } });
    }
    createChange(row, tx) {
        return (tx ?? this.prisma).orgChange.create({ data: { ...row, data: row.data } });
    }
    createChanges(rows, tx) {
        return (tx ?? this.prisma).orgChange.createMany({ data: rows.map((r) => ({ ...r, data: r.data })) });
    }
    /** Move a request on, only if it still waits where it was read. */
    async moveChange(no, fromStep, to, tx) {
        const done = await tx.orgChange.updateMany({ where: { no, status: "open", step: fromStep }, data: { ...to, data: to.data } });
        return done.count === 1;
    }
    /** The next running number of a series, taken under a row lock so two requests never share one. */
    async nextNumber(key, tx) {
        await tx.$executeRaw `INSERT INTO number_series (key, next) VALUES (${key}, 1) ON CONFLICT (key) DO NOTHING`;
        const rows = await tx.$queryRaw `SELECT next FROM number_series WHERE key = ${key} FOR UPDATE`;
        const next = rows[0].next;
        await tx.numberSeries.update({ where: { key }, data: { next: next + 1 } });
        return next;
    }
    async clear(tx) {
        const db = tx ?? this.prisma;
        await db.orgChange.deleteMany();
        await db.orgPosition.deleteMany();
        await db.orgUnit.deleteMany();
    }
    transaction(work) {
        return this.prisma.$transaction(work, { timeout: 60_000, maxWait: 20_000 });
    }
};
exports.OrgRepository = OrgRepository;
exports.OrgRepository = OrgRepository = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], OrgRepository);
//# sourceMappingURL=org.repository.js.map