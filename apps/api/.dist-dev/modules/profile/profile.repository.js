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
const client_1 = require("../../generated/prisma/client");
const prisma_service_1 = require("../../shared/prisma/prisma.service");
/** The only place that queries profile_* tables. No rules here. */
let ProfileRepository = class ProfileRepository {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    /** Every person, without the nine items of personal data: a list needs only how many of them are filled. */
    list(tx) {
        return (tx ?? this.prisma).profilePerson.findMany({ omit: { personal: true }, orderBy: [{ sort: "asc" }, { id: "asc" }] });
    }
    find(id, tx) {
        return (tx ?? this.prisma).profilePerson.findUnique({ where: { id }, include: { ledger: { orderBy: { at: "desc" } } } });
    }
    /** The person whose finished e-record carries this verification code. */
    findByVerifyCode(code, tx) {
        return (tx ?? this.prisma).profilePerson.findFirst({ where: { record: { path: ["verify", "code"], equals: code } }, omit: { personal: true } });
    }
    /** Whoever already has this national id: in a record brought in with the old data, or typed when an account was made. */
    async holderOfNationalId(nationalId, tx) {
        const db = tx ?? this.prisma;
        const old = await db.profilePerson.findFirst({ where: { personal: { path: ["nationalId"], equals: nationalId } }, select: { id: true, name: true } });
        if (old)
            return old;
        const made = await db.profilePerson.findMany({ where: { record: { not: client_1.Prisma.DbNull } }, select: { id: true, name: true, record: true } });
        return made.find((p) => (p.record?.log ?? []).some((e) => e.step === "02" && e.data?.nationalId === nationalId)) ?? null;
    }
    findMany(ids, tx) {
        return (tx ?? this.prisma).profilePerson.findMany({ where: { id: { in: ids } }, omit: { personal: true } });
    }
    /** People whose e-record is being made, or was made, in this system. */
    withRecord(tx) {
        return (tx ?? this.prisma).profilePerson.findMany({ where: { record: { not: client_1.Prisma.DbNull } }, omit: { personal: true }, orderBy: [{ sort: "asc" }, { id: "asc" }] });
    }
    count(tx) {
        return (tx ?? this.prisma).profilePerson.count();
    }
    create(data, tx) {
        return (tx ?? this.prisma).profilePerson.create({ data: toRow(data) });
    }
    /** Seed: every row in one statement, so a reset over a slow link stays short. */
    createMany(rows, tx) {
        return (tx ?? this.prisma).profilePerson.createMany({ data: rows.map(toRow) });
    }
    setStatus(id, status, tx) {
        return (tx ?? this.prisma).profilePerson.update({ where: { id }, data: { status } });
    }
    setPersonal(id, data, tx) {
        return (tx ?? this.prisma).profilePerson.update({ where: { id }, data: { ...data, personal: data.personal } });
    }
    /**
     * Move a record on. The write is conditional on the step still being the one that was read: when someone else
     * moved it meanwhile, nothing is written and false comes back.
     */
    async moveRecord(id, fromStep, record, tx) {
        const done = await (tx ?? this.prisma).profilePerson.updateMany({ where: { id, record: { path: ["step"], equals: fromStep } }, data: { record: record } });
        return done.count === 1;
    }
    /** Move the profile's own steps on (M1A-PF), only if it still waits at the box that was read. */
    async moveSetup(id, fromStep, record, tx) {
        const done = await (tx ?? this.prisma).profilePerson.updateMany({ where: { id, record: { path: ["pf", "step"], equals: fromStep } }, data: { record: record } });
        return done.count === 1;
    }
    /** Bring a profile back into use for someone who returns: the row stays, with its history (M1A-PF box P05). */
    relink(id, data, tx) {
        return (tx ?? this.prisma).profilePerson.update({ where: { id }, data: { ...data, record: data.record } });
    }
    addLedger(personId, entry, tx) {
        return (tx ?? this.prisma).profileLedgerEntry.create({ data: { personId, ...entry } });
    }
    addLedgerMany(rows, tx) {
        return (tx ?? this.prisma).profileLedgerEntry.createMany({ data: rows });
    }
    // ── work on a record after it was made (M1B) ──
    /** People with the nine items of personal data, for a list that prints them (the retirement list). */
    findManyFull(ids, tx) {
        return (tx ?? this.prisma).profilePerson.findMany({ where: { id: { in: ids } } });
    }
    upkeeps(tx) {
        return (tx ?? this.prisma).profileUpkeep.findMany({ orderBy: [{ sort: "asc" }, { no: "asc" }] });
    }
    upkeepsOf(personId, tx) {
        return (tx ?? this.prisma).profileUpkeep.findMany({ where: { personId }, orderBy: [{ sort: "asc" }, { no: "asc" }] });
    }
    upkeep(no, tx) {
        return (tx ?? this.prisma).profileUpkeep.findUnique({ where: { no } });
    }
    createUpkeep(data, tx) {
        return (tx ?? this.prisma).profileUpkeep.create({ data: { ...data, data: data.data } });
    }
    /** Move an item on, only if it still waits at the step that was read: false when someone else moved it meanwhile. */
    async moveUpkeep(no, fromStep, next, tx) {
        const done = await (tx ?? this.prisma).profileUpkeep.updateMany({ where: { no, step: fromStep }, data: { status: next.status, step: next.step, data: next.data } });
        return done.count === 1;
    }
    // ── user accounts ──
    accounts(tx) {
        return (tx ?? this.prisma).profileAccount.findMany({ orderBy: [{ sort: "asc" }, { username: "asc" }] });
    }
    accountOf(personId, tx) {
        return (tx ?? this.prisma).profileAccount.findUnique({ where: { personId } });
    }
    createAccount(data, tx) {
        return (tx ?? this.prisma).profileAccount.create({ data });
    }
    createAccounts(rows, tx) {
        return (tx ?? this.prisma).profileAccount.createMany({ data: rows });
    }
    setAccountStatus(personId, status, tx) {
        return (tx ?? this.prisma).profileAccount.updateMany({ where: { personId }, data: { status } });
    }
    async setting(key, tx) {
        const row = await (tx ?? this.prisma).profileSetting.findUnique({ where: { key } });
        return row ? row.value : null;
    }
    setSetting(key, value, tx) {
        return (tx ?? this.prisma).profileSetting.upsert({ where: { key }, create: { key, value: value }, update: { value: value } });
    }
    /** The next running number of a series, taken under a row lock so two requests never share one. */
    async nextNumber(key, tx) {
        await tx.$executeRaw `INSERT INTO number_series (key, next) VALUES (${key}, 1) ON CONFLICT (key) DO NOTHING`;
        const rows = await tx.$queryRaw `SELECT next FROM number_series WHERE key = ${key} FOR UPDATE`;
        const next = rows[0].next;
        await tx.numberSeries.update({ where: { key }, data: { next: next + 1 } });
        return next;
    }
    setNumber(key, next, tx) {
        return tx.numberSeries.upsert({ where: { key }, create: { key, next }, update: { next } });
    }
    async clear(tx) {
        const db = tx ?? this.prisma;
        await db.profileUpkeep.deleteMany();
        await db.profileAccount.deleteMany();
        await db.profileSetting.deleteMany();
        await db.profileLedgerEntry.deleteMany();
        await db.profilePerson.deleteMany();
    }
    transaction(work) {
        return this.prisma.$transaction(work, { timeout: 60_000, maxWait: 20_000 });
    }
};
exports.ProfileRepository = ProfileRepository;
exports.ProfileRepository = ProfileRepository = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ProfileRepository);
/** A JSON column left out is NULL in the database; an object is stored as it is. */
function toRow(d) {
    const { personal, record, ...rest } = d;
    return { ...rest, ...(personal ? { personal: personal } : {}), ...(record ? { record: record } : {}) };
}
//# sourceMappingURL=profile.repository.js.map