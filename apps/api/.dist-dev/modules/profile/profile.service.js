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
exports.ProfileService = exports.STATUS = void 0;
const common_1 = require("@nestjs/common");
const contracts_1 = require("@mofhr/contracts");
const dates_1 = require("../../shared/dates");
const domain_error_1 = require("../../shared/http/domain-error");
const profile_repository_1 = require("./profile.repository");
const profile_seed_1 = require("./profile.seed");
exports.STATUS = { active: "รับราชการ", probation: "ทดลองปฏิบัติหน้าที่ราชการ", left: "ออกจากราชการ" };
let ProfileService = class ProfileService {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async list() {
        return (await this.repo.list()).map(toDto);
    }
    async detail(id) {
        const row = await this.repo.find(id);
        if (!row)
            throw (0, domain_error_1.notFound)("บุคลากร");
        const filled = [row.name, row.education, row.skills.length ? "x" : "", row.startedAt, row.bornBe, row.ledger.length ? "x" : ""].filter(Boolean).length;
        return { ...toDto(row), ledger: row.ledger.map((e) => ({ at: (0, dates_1.iso)(e.at), type: e.type, text: e.text })), completeness: Math.round((filled / 6) * 100) };
    }
    /** Names and statuses for the people other modules point at by id. */
    async summaries(ids, tx) {
        const rows = ids === "all" ? await this.repo.list(tx) : ids.length ? await this.repo.findMany(ids, tx) : [];
        return new Map(rows.map((r) => [r.id, { id: r.id, name: r.name, status: r.status, avatarUrl: r.avatarUrl }]));
    }
    /** A new member of staff, created by an appointment order. Starts on probation. */
    async createFromAppointment(input, tx) {
        // newest first in the staff list, without a count query: the sort key is the negated time of creation
        const sort = Math.floor(Date.now() / 1000);
        await this.repo.create({
            id: input.id, name: input.name, bornBe: input.bornBe ?? 2542, startedAt: (0, dates_1.toDate)(input.at), education: input.education ?? "ตามหลักฐานการสมัคร (สมมติ)",
            skills: input.skills ?? ["ผ่านการประเมินความเหมาะสมกับตำแหน่ง"], otherDept: null, status: exports.STATUS.probation, viaCaseNo: input.caseNo, avatarUrl: newcomerAvatar(input.name, input.id), sort: -sort,
        }, tx);
        await this.repo.addLedger(input.id, { at: (0, dates_1.toDate)(input.at), type: "บรรจุ", text: input.orderText }, tx);
    }
    /**
     * A civil servant brought in by transfer from another department: their record comes with them, and they hold the
     * post at once (no probation). Two ledger lines: where they were first appointed, and the transfer.
     */
    async createFromTransfer(input, tx) {
        const sort = Math.floor(Date.now() / 1000);
        await this.repo.create({ id: input.id, name: input.name, bornBe: input.bornBe, startedAt: (0, dates_1.toDate)(input.startedAt), education: input.education, skills: input.skills, otherDept: input.otherDept, status: exports.STATUS.active, viaCaseNo: null, avatarUrl: input.avatarUrl, sort: -sort }, tx);
        await this.repo.addLedger(input.id, { at: (0, dates_1.toDate)(input.startedAt), type: "บรรจุ", text: `บรรจุและแต่งตั้งเข้ารับราชการ ที่${input.fromDept}` }, tx);
        await this.repo.addLedger(input.id, { at: (0, dates_1.toDate)(input.at), type: "รับโอน", text: input.text }, tx);
    }
    /** A change of status always leaves a line in the career ledger. */
    async changeStatus(id, status, entry, tx) {
        await this.repo.setStatus(id, status, tx);
        await this.repo.addLedger(id, { at: (0, dates_1.toDate)(entry.at), type: entry.type, text: entry.text }, tx);
    }
    async seed(tx) {
        let sort = 0;
        for (const p of profile_seed_1.PEOPLE_SEED) {
            sort += 1;
            const dept = p.otherDept ? contracts_1.OTHER_DEPTS[p.otherDept]?.name : null;
            await this.repo.create({ id: p.id, name: p.name, bornBe: p.bornBe, startedAt: (0, dates_1.toDate)(p.startedAt), education: p.education, skills: p.skills, otherDept: p.otherDept, status: exports.STATUS.active, viaCaseNo: null, avatarUrl: `/avatars/pool/${p.avatar}.jpg`, sort }, tx);
            await this.repo.addLedger(p.id, { at: (0, dates_1.toDate)(p.startedAt), type: "บรรจุ", text: `บรรจุและแต่งตั้งเข้ารับราชการ ที่${dept ?? " สป.กค."}` }, tx);
            if (dept)
                await this.repo.addLedger(p.id, { at: (0, dates_1.toDate)((0, dates_1.addDays)(p.startedAt, 2200)), type: "ย้าย", text: `รับโอนจาก${dept} มาสังกัด สป.กค.` }, tx);
            if (p.promotedTo)
                await this.repo.addLedger(p.id, { at: (0, dates_1.toDate)((0, dates_1.addDays)(p.startedAt, 3300)), type: "เลื่อนระดับ", text: `เลื่อนเป็นระดับ${p.promotedTo}` }, tx);
        }
    }
    clear(tx) {
        return this.repo.clear(tx);
    }
};
exports.ProfileService = ProfileService;
exports.ProfileService = ProfileService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [profile_repository_1.ProfileRepository])
], ProfileService);
/** [mock] A portrait for a newly appointed person, picked from the pool by the title in the name. */
function newcomerAvatar(name, id) {
    const pool = /^(นางสาว|นาง)/.test(name) ? ["it-f-3", "prof-f-1", "it-f-1"] : ["it-m-3", "prof-m-1", "it-m-1"];
    const n = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    return `/avatars/pool/${pool[n % pool.length]}.jpg`;
}
function toDto(r) {
    return { avatarUrl: r.avatarUrl, id: r.id, name: r.name, bornBe: r.bornBe, startedAt: (0, dates_1.iso)(r.startedAt), education: r.education, skills: r.skills, otherDept: r.otherDept, status: r.status, viaCaseNo: r.viaCaseNo };
}
//# sourceMappingURL=profile.service.js.map