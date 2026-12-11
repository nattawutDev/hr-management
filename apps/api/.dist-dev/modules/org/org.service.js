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
exports.OrgService = void 0;
exports.fullTitle = fullTitle;
const common_1 = require("@nestjs/common");
const contracts_1 = require("@mofhr/contracts");
const dates_1 = require("../../shared/dates");
const domain_error_1 = require("../../shared/http/domain-error");
const profile_1 = require("../profile");
const change_1 = require("./change/change");
const org_repository_1 = require("./org.repository");
const org_seed_1 = require("./org.seed");
/** Operational grades are written joined to the title ("นิติกรปฏิบัติการ"); management titles stand alone. */
function fullTitle(title, level) {
    return /^(ปฏิบัติ|ชำนาญ|เชี่ยวชาญ|ทรงคุณวุฒิ|อาวุโส|ทักษะพิเศษ)/.test(level) ? `${title}${level}` : title;
}
/** The levels a request may ask a post to be set at, by the ladder the post is on. */
const LADDERS = [
    ["ปฏิบัติการ", "ชำนาญการ", "ชำนาญการพิเศษ", "เชี่ยวชาญ", "ทรงคุณวุฒิ"],
    ["ปฏิบัติงาน", "ชำนาญงาน", "อาวุโส", "ทักษะพิเศษ"],
];
/** Who records that a vacant post has its budget (the lane of the SA's box A03). */
const MAY_FUND = ["hr"];
const STATUS_LABEL = { open: "อยู่ระหว่างดำเนินการ", done: "มีผลแล้ว", rejected: "ไม่อนุมัติ" };
let OrgService = class OrgService {
    repo;
    profile;
    constructor(repo, profile) {
        this.repo = repo;
        this.profile = profile;
    }
    /** Every position with its unit and holder. The base of the chart and of every lookup below. */
    async positions(tx) {
        // three reads side by side: one round trip to the database instead of two
        // (the requests ride along: a post given up by one that went through is closed for good, see `givenUp`)
        const [units, rows, people, changes] = await Promise.all([this.repo.units(tx), this.repo.positions(tx), this.profile.summaries("all", tx), this.repo.changes(tx)]);
        const unitName = new Map(units.map((u) => [u.id, u.name]));
        const gone = givenUp(changes);
        return rows.map((r) => toDto(r, unitName.get(r.unitId) ?? "", r.occupantId ? (people.get(r.occupantId) ?? null) : null, gone));
    }
    async position(no, tx) {
        const found = (await this.positions(tx)).find((p) => p.no === no);
        if (!found)
            throw (0, domain_error_1.notFound)("ตำแหน่ง");
        return found;
    }
    /**
     * The chart as it stands on `at` (today when left out). The posts are today's rows with every change that takes
     * effect after `at` undone, for the changes whose "before" is known exactly; holders are always today's.
     */
    async chart(at) {
        const day = (0, dates_1.today)();
        const asOf = at && at < day ? at : day;
        const [units, rows, people, changes] = await Promise.all([this.repo.units(), this.repo.positions(), this.profile.summaries("all"), this.repo.changes()]);
        const unitName = new Map(units.map((u) => [u.id, u.name]));
        const inForce = changes.filter((c) => c.effectiveAt).sort((a, b) => (0, dates_1.iso)(b.effectiveAt).localeCompare((0, dates_1.iso)(a.effectiveAt)) || b.no.localeCompare(a.no));
        const then = new Map(rows.map((r) => [r.no, { ...r }]));
        const gone = givenUp(changes);
        for (const c of inForce) {
            const before = beforeOf(c);
            if ((0, dates_1.iso)(c.effectiveAt) <= asOf || !before || !c.positionNo)
                continue;
            const p = then.get(c.positionNo);
            if (p)
                Object.assign(p, before);
        }
        const positions = rows.map((r) => {
            const p = then.get(r.no);
            return toDto(p, unitName.get(p.unitId) ?? "", p.occupantId ? (people.get(p.occupantId) ?? null) : null, gone);
        });
        const own = new Map();
        for (const p of positions)
            own.set(p.unitId, [...(own.get(p.unitId) ?? []), p]);
        const kids = new Map();
        for (const u of units)
            if (u.parentId)
                kids.set(u.parentId, [...(kids.get(u.parentId) ?? []), u.id]);
        // counts roll up: a unit's figures cover itself and everything below it
        const rollup = (id) => [...(own.get(id) ?? []), ...(kids.get(id) ?? []).flatMap(rollup)];
        const count = (list, state) => list.filter((p) => p.vacancy === state).length;
        const dto = units.map((u) => {
            const all = rollup(u.id);
            const head = u.headPosNo ? positions.find((p) => p.no === u.headPosNo) : undefined;
            return {
                id: u.id, parentId: u.parentId, name: u.name, kind: u.kind, headTitle: u.headTitle, headName: head?.occupant?.name ?? null, headAvatarUrl: head?.occupant?.avatarUrl ?? null, positions: own.get(u.id) ?? [],
                total: all.length, filled: all.filter((p) => p.occupant).length, vacant: all.filter((p) => !p.occupant).length, ready: count(all, "ready"), recruiting: count(all, "recruiting"), blocked: count(all, "blocked"),
                staff: staffOf(u),
            };
        });
        const vacant = positions.filter((p) => !p.occupant);
        const root = units.find((u) => !u.parentId);
        const orders = inForce.map((c) => orderDto(c, unitName));
        return {
            asOf, today: day, frame: org_seed_1.CHART_SOURCE, basis: orders.find((o) => o.effectiveAt <= asOf) ?? null, orders, units: dto,
            totals: {
                total: positions.length, filled: positions.length - vacant.length, vacant: vacant.length, recruiting: count(vacant, "recruiting"), ready: count(vacant, "ready"), blocked: count(vacant, "blocked"),
                emp: root?.frameEmp ?? 0, perm: root?.framePerm ?? 0, temp: root?.frameTemp ?? 0,
            },
            openChanges: changes.filter((c) => c.status === "open").length, mock: true,
        };
    }
    /** A post can carry one open recruitment case at a time. */
    async attachCase(no, caseNo, tx) {
        await this.repo.update(no, { caseNo }, tx);
    }
    async detachCase(no, tx) {
        await this.repo.update(no, { caseNo: null }, tx);
    }
    async setOccupant(no, personId, tx) {
        await this.repo.update(no, { occupantId: personId }, tx);
    }
    /** Mark a vacant post as not open to recruitment, with the reason; null opens it again. */
    async setBlock(no, note, tx) {
        await this.repo.update(no, { blockNote: note }, tx);
    }
    /** The personnel division records that a vacant post now has its budget: it is open to recruitment again. */
    async fund(no, role) {
        if (!MAY_FUND.includes(role))
            throw new domain_error_1.DomainError("role_mismatch", 403, "บันทึกว่าตำแหน่งมีงบประมาณแล้วได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.)");
        const p = await this.raw(no);
        if (p.occupantId)
            throw new domain_error_1.DomainError("position_filled", 409, "ตำแหน่งนี้มีผู้ครองแล้ว");
        if (!p.blockNote)
            throw new domain_error_1.DomainError("not_blocked", 409, "ตำแหน่งนี้ไม่ได้ติดเรื่องงบประมาณ");
        // A post given up to pay for another post's change is closed by a resolution, not for want of money: recording a
        // budget must not open it again (found on 11 Dec 2026: the button did).
        const by = givenUp(await this.repo.changes()).get(no);
        if (by)
            throw new domain_error_1.DomainError("post_abolished", 409, `ตำแหน่งนี้ถูกนำไปยุบเลิกตามคำขอ ${by} แล้ว จึงเปิดสรรหาอีกไม่ได้`);
        await this.repo.update(no, { blockNote: null });
    }
    async raw(no, tx) {
        const row = await this.repo.position(no, tx);
        if (!row)
            throw (0, domain_error_1.notFound)("ตำแหน่ง");
        return row;
    }
    async isEmpty() {
        return (await this.repo.countUnits()) === 0;
    }
    // ── requests to change a post (M2B) ──────────────────────────────────────────────────────────
    async changeForm(role) {
        const [positions, units] = await Promise.all([this.positions(), this.repo.units()]);
        return {
            posts: positions.map((p) => ({ position: p, blocked: cannotChange(p) })),
            units: units.filter((u) => u.parentId).map((u) => ({ id: u.id, name: u.name })),
            titles: [...new Set(positions.filter((p) => ladderOf(p.level)).map((p) => p.title))].sort((a, b) => a.localeCompare(b, "th")),
            levels: LADDERS.flat(),
            canCreate: change_1.MAY_REQUEST.includes(role),
        };
    }
    async changes(role) {
        const [rows, positions] = await Promise.all([this.repo.changes(), this.positions()]);
        return { requests: rows.filter((c) => c.no.startsWith("C")).map((c) => summaryOf(toState(c), c, positions)), canCreate: change_1.MAY_REQUEST.includes(role) };
    }
    async change(no, role) {
        const [row, positions] = await Promise.all([this.repo.change(no), this.positions()]);
        if (!row || !row.no.startsWith("C"))
            throw (0, domain_error_1.notFound)("คำขอเปลี่ยนตำแหน่ง");
        const k = toState(row);
        const d = k.data;
        return {
            ...summaryOf(k, row, positions), reason: d.reason, duty: d.duty, costMore: d.costMore, offsetNo: d.offsetNo, resolution: d.resolution, order: d.order,
            task: k.step ? taskOf(k.step, role, positions, row.positionNo) : null, stages: (0, change_1.stagesOf)(k),
            log: [...d.log].reverse().map((e) => ({ step: e.step, title: (0, change_1.historyLine)(e.step), text: change_1.M2B.text(e.step), by: e.by === "sys" ? "sys" : e.by, byName: e.by === "sys" ? "ระบบ" : change_1.M2B.laneOfBox(e.step), at: e.at, note: e.note })),
        };
    }
    /** Boxes 01–02: the unit writes the request. The post is held from now on: it is not recruited while it may change. */
    async createChange(input, role) {
        if (!change_1.MAY_REQUEST.includes(role))
            throw new domain_error_1.DomainError("role_mismatch", 403, "ขอเปลี่ยนตำแหน่งได้เฉพาะหน่วยงานเจ้าของตำแหน่ง (กอง / สำนัก)");
        const [positions, units] = await Promise.all([this.positions(), this.repo.units()]);
        const p = positions.find((x) => x.no === input.positionNo);
        if (!p)
            throw (0, domain_error_1.notFound)("ตำแหน่ง");
        const blocked = cannotChange(p);
        if (blocked)
            throw new domain_error_1.DomainError("post_blocked", 409, blocked);
        const from = { title: p.title, level: p.level, unitId: p.unitId, unitName: p.unitName };
        const to = { ...from };
        if (input.kind === "improve") {
            const ladder = ladderOf(p.level);
            if (!input.toLevel || !ladder?.includes(input.toLevel))
                throw new domain_error_1.DomainError("invalid_target", 422, "เลือกระดับที่ขอ ในประเภทตำแหน่งเดียวกับตำแหน่งเดิม");
            to.level = input.toLevel;
        }
        else if (input.kind === "retitle") {
            if (!input.toTitle?.trim())
                throw new domain_error_1.DomainError("invalid_target", 422, "ระบุชื่อตำแหน่งในสายงานที่ขอเปลี่ยนเป็น");
            to.title = input.toTitle.trim();
            if (input.toLevel) {
                if (!LADDERS.flat().includes(input.toLevel))
                    throw new domain_error_1.DomainError("invalid_target", 422, "ระดับที่ขอไม่ถูกต้อง");
                to.level = input.toLevel;
            }
        }
        else {
            const unit = units.find((u) => u.id === input.toUnitId && u.parentId);
            if (!unit)
                throw new domain_error_1.DomainError("invalid_target", 422, "เลือกหน่วยงานที่จะย้ายตำแหน่งไป");
            to.unitId = unit.id;
            to.unitName = unit.name;
        }
        if (to.title === from.title && to.level === from.level && to.unitId === from.unitId)
            throw new domain_error_1.DomainError("no_change", 422, "ตำแหน่งที่ขอเหมือนตำแหน่งเดิม ไม่มีอะไรเปลี่ยน");
        const day = (0, dates_1.today)();
        return this.repo.transaction(async (tx) => {
            const no = `C${String(await this.repo.nextNumber("org_change", tx)).padStart(3, "0")}`;
            if (!(await this.repo.holdForChange(p.no, no, tx)))
                throw new domain_error_1.DomainError("post_blocked", 409, "ตำแหน่งนี้เพิ่งถูกเปิดสรรหาหรือมีคำขออื่นเข้ามา โหลดหน้าใหม่แล้วลองอีกครั้ง");
            const k = (0, change_1.newChange)(no, { reason: input.reason, duty: input.duty, from, to }, day);
            await this.repo.createChange({ no, kind: input.kind, positionNo: p.no, unitId: p.unitId, status: k.status, step: k.step, data: k.data, effectiveAt: null, createdAt: (0, dates_1.toDate)(day), sort: -Math.floor(Date.now() / 1000) }, tx);
            return { no };
        });
    }
    /** Complete the waiting box of a request. Each box belongs to one lane of the SA's drawing. */
    async changeAct(no, input, role) {
        const [row, positions] = await Promise.all([this.repo.change(no), this.positions()]);
        if (!row || !row.no.startsWith("C"))
            throw (0, domain_error_1.notFound)("คำขอเปลี่ยนตำแหน่ง");
        const k = toState(row);
        if (!k.step)
            throw new domain_error_1.DomainError("step_not_waiting", 409, "คำขอนี้สิ้นสุดแล้ว");
        const from = k.step;
        if (change_1.STEP_ROLE[from] !== role)
            throw new domain_error_1.DomainError("role_mismatch", 403, `ขั้นตอนนี้เป็นงานของ ${change_1.M2B.laneOfBox(from)}`);
        const day = (0, dates_1.today)();
        let effects;
        try {
            effects = (0, change_1.act)(k, input.step, input.choice, input.fields, day, offsetsFor(positions, row.positionNo).map((p) => p.no));
        }
        catch (e) {
            if (e instanceof change_1.ChangeError)
                throw new domain_error_1.DomainError(e.code, e.status, e.message);
            throw e;
        }
        await this.repo.transaction(async (tx) => {
            if (!(await this.repo.moveChange(no, from, { status: k.status, step: k.step, data: k.data, effectiveAt: k.effectiveAt ? (0, dates_1.toDate)(k.effectiveAt) : null }, tx)))
                throw new domain_error_1.DomainError("step_not_waiting", 409, "มีผู้ดำเนินการขั้นตอนนี้ไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง");
            for (const e of effects) {
                if (e.type === "hold") {
                    if (!(await this.repo.holdForChange(e.no, no, tx)))
                        throw new domain_error_1.DomainError("post_blocked", 409, `ตำแหน่งเลขที่ ${e.no} ถูกใช้ไปแล้ว เลือกตำแหน่งอื่น`);
                }
                else if (e.type === "release") {
                    await this.repo.releaseChange(no, tx);
                }
                else if (row.positionNo) {
                    // box 12: the system changes the post at once; the request stops holding it
                    const d = k.data;
                    await this.repo.update(row.positionNo, { title: d.to.title, level: d.to.level, unitId: d.to.unitId, changeNo: null }, tx);
                    // the post given up stays on the chart, closed to recruitment: removing a post from the establishment is not built
                    if (d.offsetNo)
                        await this.repo.update(d.offsetNo, { changeNo: null, blockNote: `ยุบเลิกเพื่อชดเชยค่าใช้จ่าย ตาม${d.order} (คำขอ ${no})` }, tx);
                }
            }
        });
    }
    /** What waits on the requests, as tasks: each one names the screen it is done on. */
    async changeTasks(role) {
        const rows = await this.repo.changes();
        return rows.flatMap((c) => {
            const k = toState(c);
            if (!c.no.startsWith("C") || !k.step)
                return [];
            const lane = change_1.STEP_ROLE[k.step];
            return [{
                    kind: "change", caseNo: c.no, title: change_1.CHANGE_TASKS[k.step].title, href: `/org/changes/${c.no}`, screen: `คำขอเปลี่ยนตำแหน่ง ${c.no}`,
                    positionTitle: `${fullTitle(k.data.from.title, k.data.from.level)}${c.positionNo ? ` เลขที่ ${c.positionNo}` : ""}`, step: { id: `M2B-${k.step}`, text: change_1.M2B.text(k.step), lane, laneName: change_1.M2B.laneOfBox(k.step) }, mine: lane === role,
                }];
        });
    }
    // ── demo data ────────────────────────────────────────────────────────────────────────────────
    /** The posts whose holders the profile module is to invent. */
    staffSlots() {
        return org_seed_1.STAFF_SLOTS;
    }
    /** The office's chart, the changes it notes, and one request under way so the screens open mid-story. */
    async seed(tx) {
        await this.repo.createUnits(org_seed_1.UNITS_SEED.map((u, i) => ({ id: u.id, parentId: u.parentId, name: u.name, kind: u.kind, headTitle: u.headTitle, headPosNo: u.headPosNo, frameEmp: u.staff?.emp ?? null, framePerm: u.staff?.perm ?? null, frameTemp: u.staff?.temp ?? null, sort: i + 1 })), tx);
        await this.repo.createPositions(org_seed_1.POSTS_SEED.map((p, i) => ({ no: p.no, title: p.title, level: p.level, unitId: p.unitId, occupantId: p.occupantId, roleTitle: p.roleTitle, blockNote: p.blockNote, sort: i + 1 })), tx);
        const unitName = new Map(org_seed_1.UNITS_SEED.map((u) => [u.id, u.name]));
        const shape = (no) => {
            const p = org_seed_1.POSTS_SEED.find((x) => x.no === no);
            return { title: p.title, level: p.level, unitId: p.unitId, unitName: unitName.get(p.unitId) };
        };
        await this.repo.createChanges(org_seed_1.CHANGES_SEED.map((c, i) => {
            const now = c.positionNo ? shape(c.positionNo) : { title: "", level: "", unitId: c.unitId, unitName: unitName.get(c.unitId) };
            const was = c.before ? { ...now, ...c.before, unitName: unitName.get(c.before.unitId ?? now.unitId) } : now;
            const data = { reason: "", duty: "", from: was, to: now, costMore: null, offsetNo: null, score: null, meeting: null, resolvedAt: null, resolution: c.resolution, order: c.order, log: [], subject: c.subject, before: c.before };
            return { no: c.no, kind: c.kind, positionNo: c.positionNo, unitId: c.unitId, status: "done", step: null, data, effectiveAt: (0, dates_1.toDate)(c.effectiveAt), createdAt: (0, dates_1.toDate)(c.effectiveAt), sort: 1000 + i };
        }), tx);
        // [mock] one request already with the committee: the planning analyst post of สตป. asked to move to สนย.
        const day = (0, dates_1.today)();
        const post = org_seed_1.POSTS_SEED.find((p) => p.unitId === "stp3" && !p.occupantId);
        if (!post)
            return;
        const no = `C${String(await this.repo.nextNumber("org_change", tx)).padStart(3, "0")}`;
        const k = (0, change_1.newChange)(no, { reason: "ภารกิจจัดทำยุทธศาสตร์ระดับกรมเพิ่มขึ้นตามแผนปฏิบัติราชการปี 2570 ขณะที่งานแผนและประเมินผลลดลงหลังรวมระบบรายงาน", duty: "วิเคราะห์และจัดทำยุทธศาสตร์ระดับกรม ติดตามตัวชี้วัด และจัดทำรายงานผลต่อผู้บริหาร", from: shape(post.no), to: { ...shape(post.no), unitId: "sny1", unitName: unitName.get("sny1") } }, (0, dates_1.addDays)(day, -12));
        (0, change_1.act)(k, "03", 0, { score: "อยู่ในเกณฑ์ระดับปฏิบัติการ ไม่เปลี่ยนประเภทและระดับ" }, (0, dates_1.addDays)(day, -9), []);
        (0, change_1.act)(k, "04", 1, {}, (0, dates_1.addDays)(day, -9), []);
        await this.repo.createChange({ no, kind: "move", positionNo: post.no, unitId: post.unitId, status: k.status, step: k.step, data: k.data, effectiveAt: null, createdAt: (0, dates_1.toDate)((0, dates_1.addDays)(day, -12)), sort: 1 }, tx);
        await this.repo.update(post.no, { changeNo: no }, tx);
    }
    clear(tx) {
        return this.repo.clear(tx);
    }
};
exports.OrgService = OrgService;
exports.OrgService = OrgService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [org_repository_1.OrgRepository,
        profile_1.ProfileService])
], OrgService);
/**
 * The posts given up for good, each with the request that gave it up: the offset (M2B box 05) of a request whose
 * resolution has been carried out. That happens at box 09, when the day it takes effect is set, while the request
 * still waits for the central agencies' copy; a refused request never gets that day. The request is the record of
 * it; the post's `blockNote` only says so in words.
 */
function givenUp(changes) {
    const gone = new Map();
    for (const c of changes) {
        const offset = c.data?.offsetNo;
        if (c.status !== "rejected" && c.effectiveAt && offset)
            gone.set(offset, c.no);
    }
    return gone;
}
function toDto(r, unitName, occupant, gone) {
    const abolishedBy = gone.get(r.no) ?? null;
    const vacancy = occupant ? null : r.caseNo ? "recruiting" : r.changeNo || r.blockNote || abolishedBy ? "blocked" : "ready";
    const blockKind = vacancy !== "blocked" ? null : r.changeNo ? "change" : abolishedBy ? "abolished" : "budget";
    return { no: r.no, title: r.title, level: r.level, fullTitle: fullTitle(r.title, r.level), roleTitle: r.roleTitle, unitId: r.unitId, unitName, occupant, caseNo: r.caseNo, blockNote: r.blockNote, changeNo: r.changeNo, vacancy, blockKind, abolishedBy: blockKind === "abolished" ? abolishedBy : null };
}
function staffOf(u) {
    return u.frameEmp === null && u.framePerm === null && u.frameTemp === null ? null : { emp: u.frameEmp ?? 0, perm: u.framePerm ?? 0, temp: u.frameTemp ?? 0 };
}
function toState(c) {
    return { no: c.no, status: c.status, step: c.step, effectiveAt: c.effectiveAt ? (0, dates_1.iso)(c.effectiveAt) : null, data: c.data };
}
/** What the post was before the change: the chart's note for a history row, the request's own "from" otherwise. */
function beforeOf(c) {
    const d = c.data;
    if (c.no.startsWith("H"))
        return d.before ?? null;
    return { unitId: d.from.unitId, title: d.from.title, level: d.from.level };
}
function orderDto(c, unitName) {
    const d = c.data;
    const request = c.no.startsWith("C");
    const subject = d.subject ?? `${(0, contracts_1.orgChangeLabel)(c.kind)}: ${fullTitle(d.from.title, d.from.level)}${c.positionNo ? ` ตำแหน่งเลขที่ ${c.positionNo}` : ""} ${describe(d)}`;
    return {
        no: c.no, kind: c.kind, kindLabel: (0, contracts_1.orgChangeLabel)(c.kind), subject, unitId: c.unitId, unitName: unitName.get(c.unitId) ?? "", positionNo: c.positionNo,
        resolution: d.resolution ?? "", order: d.order ?? "", effectiveAt: (0, dates_1.iso)(c.effectiveAt), source: request ? "request" : "chart", reversible: !!beforeOf(c) && !!c.positionNo,
    };
}
/** "จากส่วน ก ไปส่วน ข" · "เป็นนักจัดการงานทั่วไปปฏิบัติการ" */
function describe(d) {
    if (d.from.unitId !== d.to.unitId)
        return `จาก${d.from.unitName} ไป${d.to.unitName}`;
    return `เป็น${fullTitle(d.to.title, d.to.level)}`;
}
function ladderOf(level) {
    return LADDERS.find((l) => l.includes(level));
}
/** Why a request cannot be made on this post now, or null. */
function cannotChange(p) {
    if (p.changeNo)
        return `มีคำขอเปลี่ยนตำแหน่ง ${p.changeNo} อยู่แล้ว`;
    if (p.caseNo)
        return `มี${(0, contracts_1.holdLabel)(p.caseNo)} เปิดอยู่ ต้องรอให้การสรรหาสิ้นสุดก่อน`;
    if (!ladderOf(p.level))
        return "ตำแหน่งประเภทบริหารและอำนวยการ ขอเปลี่ยนผ่านหน้านี้ไม่ได้";
    return null;
}
/** Vacant posts with money that nothing is under way on: what may be given up at box 05. */
function offsetsFor(positions, own) {
    return positions.filter((p) => p.vacancy === "ready" && p.no !== own);
}
function taskOf(step, role, positions, own) {
    const def = change_1.CHANGE_TASKS[step];
    const lane = change_1.STEP_ROLE[step];
    const persona = contracts_1.ROLES.find((r) => r.key === lane);
    return {
        step, title: def.title, todo: def.todo, lane, laneName: `${change_1.M2B.laneOfBox(step)} · ในต้นแบบใช้บทบาท ${persona.name}`, canAct: lane === role,
        choices: def.choices.map((c, index) => ({ index, label: c.label, tone: c.tone })), fields: def.fields,
        offsets: step === "05" ? offsetsFor(positions, own).map((p) => ({ no: p.no, label: `เลขที่ ${p.no} · ${p.fullTitle} · ${p.unitName}` })) : [],
    };
}
function summaryOf(k, c, positions) {
    const d = k.data;
    return {
        no: k.no, kind: c.kind, kindLabel: (0, contracts_1.orgChangeLabel)(c.kind), status: k.status, statusLabel: k.status === "done" && k.effectiveAt ? `มีผลแล้ว ${(0, dates_1.thDate)(k.effectiveAt)}` : STATUS_LABEL[k.status],
        position: positions.find((p) => p.no === c.positionNo) ?? null, unitId: c.unitId, unitName: d.from.unitName, from: d.from, to: d.to, createdAt: (0, dates_1.iso)(c.createdAt), effectiveAt: k.effectiveAt,
        waitingFor: k.step ? change_1.M2B.laneOfBox(k.step) : null, stepAt: Math.min((0, change_1.stageAt)(k) + 1, change_1.STAGE_COUNT), stepCount: change_1.STAGE_COUNT,
    };
}
//# sourceMappingURL=org.service.js.map