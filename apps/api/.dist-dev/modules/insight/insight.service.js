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
exports.InsightService = void 0;
const common_1 = require("@nestjs/common");
const contracts_1 = require("@mofhr/contracts");
const dates_1 = require("../../shared/dates");
const domain_error_1 = require("../../shared/http/domain-error");
const org_1 = require("../org");
const profile_1 = require("../profile");
const recruitment_1 = require("../recruitment");
const insight_repository_1 = require("./insight.repository");
const rules_1 = require("./matching/rules");
const talent_mock_1 = require("./talent.mock");
/** Only the office's personnel division puts people forward and imports them (the SANHA guide's คัดสรร). */
const MAY_NOMINATE = ["hr"];
/** A nomination still holding the post's one seat. */
const LIVE = ["consent", "approved"];
/**
 * Concept pages from the ideation deck (executive dashboard, position matching).
 * They are not in the SA's flow. Figures are counted from demo data; match scores come from open rules over it.
 */
let InsightService = class InsightService {
    org;
    profile;
    recruitment;
    repo;
    exams;
    special;
    constructor(org, profile, recruitment, repo, exams, special) {
        this.org = org;
        this.profile = profile;
        this.recruitment = recruitment;
        this.repo = repo;
        this.exams = exams;
        this.special = special;
    }
    /**
     * The hub of the recruitment menu (the SANHA guide's screen 00): every vacant post with what is under way on it,
     * a pair of figures per channel, and what happened last. Counted from what the other modules hold; nothing is kept.
     */
    async recruiting(role) {
        const [chart, people, nominations] = await Promise.all([this.org.chart(), this.profile.list(), this.repo.nominations()]);
        const positions = chart.units.flatMap((u) => u.positions);
        const [cases, exams, special] = await Promise.all([this.recruitment.overview(positions), this.exams.summaries(positions), this.special.summary(chart)]);
        const { ranked, crossDept } = rankVacancies(positions, people, nominations, role);
        const ops = talent_mock_1.MOF_DEPTS[0].key;
        const poolIn = new Set();
        const poolOut = new Set();
        const vacancies = ranked.map(({ v, r }) => {
            // a score under 50 is "not recommended yet": listed by the matching, but not counted as someone to bring in
            const worth = r.candidates.filter((c) => c.tier !== "weak");
            for (const c of worth)
                (c.inOrg ? poolIn : poolOut).add(c.key);
            const counts = { poolIn: worth.filter((c) => c.inOrg).length, poolOut: worth.filter((c) => !c.inOrg).length };
            const live = liveFor(nominations, v.no);
            if (v.caseNo) {
                const kind = (0, contracts_1.holdKind)(v.caseNo);
                const k = cases.cases.find((c) => c.no === v.caseNo);
                const e = exams.exams.find((x) => x.no === v.caseNo);
                const s = special.holds.find((h) => h.no === v.caseNo);
                // a case says what is to be done now and by whom, not which box it stands on
                const detail = kind === "case" ? (k ? `รอ ${k.waitingFor.join(" · ")}: ${k.nextTask ?? k.stageName}` : "") : kind === "exam" ? (e?.statusLabel ?? "") : (s?.detail ?? "");
                const progress = kind === "case" ? (k ? { at: k.stageAt, of: k.stageCount, label: k.stageName } : null)
                    : kind === "exam" ? (e ? { at: Math.min(e.step + 1, contracts_1.EXAM_STEPS.length), of: contracts_1.EXAM_STEPS.length, label: contracts_1.EXAM_STEPS[Math.min(e.step, contracts_1.EXAM_STEPS.length - 1)] } : null)
                        : (s?.progress ?? null);
                return { position: v, channel: kind === "case" ? "list" : kind, ref: { kind, no: v.caseNo }, detail, progress, blocked: null, ...counts };
            }
            // closed to recruitment for now (no budget, or the post is being changed): nothing can be started on it
            const closed = (0, contracts_1.postBlock)(v);
            if (closed)
                return { position: v, channel: null, ref: null, detail: closed, progress: null, blocked: closed, ...counts };
            if (live) {
                const consent = live.status === "consent";
                const where = consent ? `รอความยินยอมจาก${live.deptName}` : "ต้นสังกัดยินยอมแล้ว รอนำเข้า";
                // the three steps of a nomination: consent asked, consent given, imported
                return { position: v, channel: live.deptKey === ops ? "select" : "transfer", ref: { kind: "match", no: v.no }, detail: `${live.personName} · ${where}`, progress: { at: consent ? 1 : 2, of: 3, label: consent ? "ขอความยินยอมจากต้นสังกัด" : "ต้นสังกัดยินยอมแล้ว รอนำเข้า" }, blocked: null, ...counts };
            }
            return { position: v, channel: null, ref: null, detail: "ยังไม่เริ่มสรรหา", progress: null, blocked: null, ...counts };
        });
        const openCases = cases.cases.filter((c) => c.status === "open");
        const openExams = exams.exams.filter((e) => e.status === "open");
        const liveOut = nominations.filter((n) => LIVE.includes(n.status) && n.deptKey !== ops);
        const closed = vacancies.filter((x) => x.blocked);
        const idle = vacancies.filter((x) => !x.channel && !x.blocked);
        const title = (no) => positions.find((p) => p.no === no)?.fullTitle ?? `เลขที่ ${no}`;
        const activity = [
            ...cases.events.map((e) => ({ at: e.at, channel: "list", title: `${e.no} · ${e.title}`, text: e.text, flow: true, ref: { kind: "case", no: e.no } })),
            ...[...exams.events].reverse().map((e) => ({ at: e.at, channel: "exam", title: `${e.no} · ${e.title}`, text: e.text, flow: false, ref: { kind: "exam", no: e.no } })),
            ...[...special.events].reverse().map((e) => ({ at: e.at, channel: "special", title: `${e.no} · ${e.title}`, text: e.text, flow: false, ref: { kind: "special", no: e.no } })),
            ...nominations.flatMap((n) => {
                const base = { channel: (n.deptKey === ops ? "select" : "transfer"), title: `เลขที่ ${n.positionNo} · ${title(n.positionNo)}`, flow: false, ref: { kind: "match", no: n.positionNo } };
                const out = [{ ...base, at: (0, dates_1.iso)(n.createdAt), text: `เสนอ ${n.personName} เข้าตำแหน่ง ขอความยินยอมจาก${n.deptName}` }];
                if (n.decidedAt)
                    out.unshift({ ...base, at: (0, dates_1.iso)(n.decidedAt), text: `${n.deptName}${n.status === "declined" ? "ไม่ยินยอม" : "ยินยอม"}ให้ ${n.personName} มาดำรงตำแหน่ง` });
                if (n.importedAt)
                    out.unshift({ ...base, at: (0, dates_1.iso)(n.importedAt), text: `นำ ${n.personName} เข้าตำแหน่งแล้ว` });
                return out;
            }),
        ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
        return {
            asOf: (0, dates_1.today)(),
            totals: {
                vacant: vacancies.length, units: new Set(vacancies.map((x) => x.position.unitId)).size, recruiting: vacancies.length - idle.length - closed.length,
                channelsInUse: new Set(vacancies.flatMap((x) => (x.channel ? [x.channel] : []))).size, idle: idle.length, blocked: closed.length,
                appointed: people.filter((p) => p.viaCaseNo && p.status !== profile_1.STATUS.left).length + nominations.filter((n) => n.status === "imported").length,
            },
            channels: [
                { key: "select", a: { label: "รอเลือกช่องทาง", value: idle.length }, b: { label: "ผู้เหมาะสม", value: poolIn.size } },
                { key: "list", a: { label: "งานที่เปิดอยู่", value: openCases.length }, b: { label: "รายชื่อในบัญชี", value: openCases.reduce((sum, c) => sum + c.candidateCount, 0) } },
                { key: "exam", a: { label: "กำลังดำเนินการ", value: openExams.length }, b: { label: "ผู้สมัคร", value: openExams.reduce((sum, e) => sum + e.applicants, 0) } },
                { key: "special", a: { label: "ตำแหน่งที่เปิด", value: special.openPosts }, b: { label: "รอคัดเลือก", value: special.people } },
                { key: "transfer", a: { label: "คำขอเดินอยู่", value: liveOut.length }, b: { label: "ผู้เหมาะสม", value: crossDept ? poolOut.size : 0 } },
            ],
            vacancies, activity, canStart: ["div", "hr"].includes(role), canManage: MAY_NOMINATE.includes(role), mock: true,
        };
    }
    async dashboard() {
        const [chart, people, cases] = await Promise.all([this.org.chart(), this.profile.list(), this.recruitment.list()]);
        const positions = chart.units.flatMap((u) => u.positions);
        const active = people.filter((p) => p.status !== profile_1.STATUS.left);
        const horizon = (0, dates_1.beYear)((0, dates_1.today)()) + 2;
        // the year a person leaves is the fiscal year their 60th year is complete in (contracts retireDate), not simply birth + 60
        const retiring = active.filter((p) => (0, dates_1.beYear)(p.retireAt) <= horizon).map((p) => ({ id: p.id, name: p.name, title: positions.find((x) => x.occupant?.id === p.id)?.fullTitle ?? "—", yearBe: (0, dates_1.beYear)(p.retireAt), retireAt: p.retireAt }));
        return {
            people: active.length, vacant: chart.totals.vacant, openCases: cases.filter((c) => c.status === "open").length,
            retiringWithinBe: horizon, retiring: retiring.sort((a, b) => a.retireAt.localeCompare(b.retireAt) || a.name.localeCompare(b.name, "th")),
            byUnit: chart.units.filter((u) => u.parentId && !chart.units.find((x) => x.id === u.parentId)?.parentId).map((u) => ({ unitName: u.name, filled: u.filled, vacant: u.vacant })),
            cases: cases.filter((c) => c.status === "open"), mock: true,
        };
    }
    /**
     * People by skill, in สป.กค. only or across the ministry. Picked skills must all be held; free text matches
     * a skill, a name or a title. [mock] People of other departments come from talent.mock.ts.
     */
    async talent(input) {
        const [positions, people] = await Promise.all([this.org.positions(), this.profile.list()]);
        const now = (0, dates_1.today)();
        const ops = talent_mock_1.MOF_DEPTS[0];
        const own = people
            .filter((p) => p.status !== profile_1.STATUS.left)
            .map((p) => {
            const pos = positions.find((x) => x.occupant?.id === p.id);
            return { personId: p.id, name: p.name, avatarUrl: p.avatarUrl, title: pos?.fullTitle ?? "—", unitName: pos?.unitName ?? "—", deptKey: ops.key, deptName: ops.name, inOrg: true, skills: p.skills, years: Math.max(0, (0, dates_1.beYear)(now) - (0, dates_1.beYear)(p.startedAt)) };
        });
        const others = input.scope === "mof"
            ? talent_mock_1.OTHER_DEPT_STAFF.map((m) => ({ personId: null, name: m.name, avatarUrl: `/avatars/pool/${m.avatar}.jpg`, title: m.title, unitName: m.unitName, deptKey: m.dept, deptName: talent_mock_1.MOF_DEPTS.find((d) => d.key === m.dept)?.name ?? m.dept, inOrg: false, skills: m.skills, years: m.years }))
            : [];
        const pool = [...own, ...others];
        const counts = new Map();
        for (const p of pool)
            for (const k of p.skills)
                counts.set(k, (counts.get(k) ?? 0) + 1);
        const skillCounts = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "th"));
        const q = input.q.trim().toLowerCase();
        const hits = [];
        for (const p of pool) {
            if (!input.skills.every((k) => p.skills.includes(k)))
                continue;
            const bySkill = q ? p.skills.filter((k) => k.toLowerCase().includes(q)) : [];
            if (q && !bySkill.length && !`${p.name} ${p.title} ${p.unitName}`.toLowerCase().includes(q))
                continue;
            hits.push({ ...p, matched: [...new Set([...input.skills, ...bySkill])] });
        }
        hits.sort((a, b) => b.matched.length - a.matched.length || Number(b.inOrg) - Number(a.inOrg) || b.years - a.years);
        const depts = talent_mock_1.MOF_DEPTS.filter((d) => input.scope === "mof" || d.key === ops.key).map((d) => ({ key: d.key, name: d.name, count: hits.filter((h) => h.deptKey === d.key).length }));
        const shown = input.dept ? hits.filter((h) => h.deptKey === input.dept) : hits;
        return { q: input.q, skills: input.skills, scope: input.scope, dept: input.dept, hits: shown, skillCounts, depts, mock: true };
    }
    /**
     * Who could fill a vacant post, ranked by open rules (matching/rules.ts), with the reasons, the gaps, the ก.พ. checks
     * this system can make, the way to fill it, and where each person stands if they were put forward.
     * [mock] The post profiles and the other departments' staff are invented; the rules are not a model.
     */
    async match(positionNo, pickKey, role) {
        const ctx = await this.context(positionNo, role);
        const canNominate = MAY_NOMINATE.includes(role);
        const vacancies = ctx.ranked.map(({ v, r }) => ({ ...v, best: r.candidates[0]?.score ?? null, bestName: r.candidates[0]?.name ?? null, fits: r.candidates.filter((c) => c.score >= rules_1.FIT).length, others: r.candidates.filter((c) => !c.inOrg && c.tier !== "weak").length }));
        if (!ctx.at)
            return { position: null, vacancies: [], need: null, candidates: [], pick: null, excluded: [], channels: [], ladder: [], crossDept: ctx.crossDept, weights: rules_1.WEIGHTS, canNominate, blocked: null, active: null, transferred: [], mock: true };
        const { v, r } = ctx.at;
        const candidates = withNominations(r.candidates, ctx.nominations, v.no);
        const active = liveFor(ctx.nominations, v.no);
        return {
            position: v,
            vacancies,
            need: (0, rules_1.needDto)(seatOf(v), r.need),
            candidates,
            pick: candidates.find((c) => c.key === pickKey) ?? candidates[0] ?? null,
            excluded: r.excluded,
            channels: (0, rules_1.channels)(candidates, this.recruitment.flowInfo().channels, ctx.crossDept),
            ladder: rules_1.LADDERS[(0, rules_1.kindOf)(v.level).kind],
            crossDept: ctx.crossDept,
            weights: rules_1.WEIGHTS,
            canNominate,
            blocked: blockedReason(v, active),
            active: active ? toNomination(active) : null,
            transferred: ctx.nominations.filter((n) => n.status === "imported" && n.deptKey !== talent_mock_1.MOF_DEPTS[0].key).map(toNomination),
            mock: true,
        };
    }
    /** One person against one vacant post, in depth: the SANHA guide's screen 01c. */
    async person(positionNo, key, role) {
        const ctx = await this.context(positionNo, role);
        if (!ctx.at || ctx.at.v.no !== positionNo)
            throw (0, domain_error_1.notFound)("ตำแหน่งว่างนี้");
        const { v, r } = ctx.at;
        const candidates = withNominations(r.candidates, ctx.nominations, v.no);
        const i = candidates.findIndex((c) => c.key === key);
        if (i < 0)
            throw (0, domain_error_1.notFound)("บุคคลนี้ในผู้เข้าเกณฑ์ของตำแหน่งนี้");
        const c = candidates[i];
        const active = liveFor(ctx.nominations, v.no);
        let profile = null;
        if (c.personId) {
            const d = await this.profile.detail(c.personId);
            // The ledger is newest first: the first promotion found is the latest. Entry levels count from the start.
            const promoted = d.ledger.find((e) => e.type === "เลื่อนระดับ");
            const entryLevel = (0, rules_1.kindOf)(c.level).rank === 0;
            profile = {
                positionNo: ctx.positions.find((p) => p.occupant?.id === c.personId)?.no ?? null,
                bornBe: d.bornBe, startedAt: d.startedAt, education: d.education, status: d.status,
                levelSince: promoted?.at ?? (entryLevel ? d.startedAt : null), ledger: d.ledger,
            };
        }
        return {
            position: v, need: (0, rules_1.needDto)(seatOf(v), r.need), candidate: c, rank: i + 1, total: candidates.length,
            ladder: rules_1.LADDERS[(0, rules_1.kindOf)(v.level).kind], weights: rules_1.WEIGHTS, canNominate: MAY_NOMINATE.includes(role),
            blocked: blockedReason(v, active), active: active ? toNomination(active) : null, profile, mock: true,
        };
    }
    /**
     * Put one person forward for a vacant post: the first step after choosing (the SANHA guide's "นำเข้าตำแหน่งว่าง").
     * The post has one seat, so one live nomination at a time; a person is put forward for one post at a time.
     */
    async nominate(input, role) {
        this.mayNominate(role);
        const ctx = await this.context(input.positionNo, role);
        if (!ctx.at || ctx.at.v.no !== input.positionNo)
            throw (0, domain_error_1.notFound)("ตำแหน่งว่างนี้");
        const { v, r } = ctx.at;
        const blocked = blockedReason(v, liveFor(ctx.nominations, v.no));
        if (blocked)
            throw new domain_error_1.DomainError("post_blocked", 409, blocked);
        const c = r.candidates.find((x) => x.key === input.key);
        if (!c)
            throw new domain_error_1.DomainError("not_a_candidate", 422, "บุคคลนี้ไม่อยู่ในผู้เข้าเกณฑ์ของตำแหน่งนี้");
        const failed = c.checks.filter((x) => x.state === "fail");
        if (failed.length)
            throw new domain_error_1.DomainError("checks_failed", 422, `ยังไม่ผ่านคุณสมบัติตามหลักเกณฑ์ ก.พ.: ${failed.map((x) => x.label).join(", ")}`);
        const busy = ctx.nominations.find((n) => n.personKey === c.key && LIVE.includes(n.status));
        if (busy)
            throw new domain_error_1.DomainError("person_busy", 409, `${c.name} อยู่ระหว่างนำเข้าตำแหน่งเลขที่ ${busy.positionNo}`);
        const row = await this.repo.create({
            positionNo: v.no, personKey: c.key, personName: c.name, deptKey: c.deptKey, deptName: c.deptName, score: c.score,
            status: "consent", byRole: role, createdAt: (0, dates_1.toDate)((0, dates_1.today)()), sort: -Math.floor(Date.now() / 1000),
        });
        return { id: row.id };
    }
    /** [mock] The home agency's answer to the consent request. The real system would receive it through the Integration Hub. */
    async reply(id, agree, role) {
        this.mayNominate(role);
        const ok = await this.repo.advance(id, ["consent"], { status: agree ? "approved" : "declined", decidedAt: (0, dates_1.toDate)((0, dates_1.today)()) });
        if (!ok)
            throw await this.stateError(id, "ตอบคำขอนี้ไปแล้ว");
    }
    /** Take back a nomination that is still live, so the seat can go to someone else. */
    async withdraw(id, role) {
        this.mayNominate(role);
        const ok = await this.repo.advance(id, LIVE, { status: "withdrawn" });
        if (!ok)
            throw await this.stateError(id, "รายการนี้ยกเลิกไม่ได้แล้ว");
    }
    /**
     * After consent: put the person in the post. Staff of สป.กค. move (their old post falls vacant, the move goes on
     * their ledger); [mock] staff of another department get a new profile by transfer. Not done while a case is open.
     */
    async importNomination(id, role) {
        this.mayNominate(role);
        const n = await this.repo.nomination(id);
        if (!n)
            throw (0, domain_error_1.notFound)("รายการนำเข้า");
        if (n.status !== "approved")
            throw new domain_error_1.DomainError("nomination_state", 409, n.status === "consent" ? "ยังรอความยินยอมจากต้นสังกัด" : "รายการนี้นำเข้าไม่ได้");
        const ctx = await this.context(n.positionNo, role);
        if (!ctx.at || ctx.at.v.no !== n.positionNo)
            throw new domain_error_1.DomainError("post_filled", 409, "ตำแหน่งนี้ไม่ว่างแล้ว");
        const v = ctx.at.v;
        if (v.caseNo || (0, contracts_1.postBlock)(v))
            throw new domain_error_1.DomainError("post_blocked", 409, blockedReason(v, undefined));
        const c = ctx.at.r.candidates.find((x) => x.key === n.personKey);
        if (!c)
            throw new domain_error_1.DomainError("not_a_candidate", 409, `${n.personName} ไม่อยู่ในผู้เข้าเกณฑ์ของตำแหน่งนี้แล้ว`);
        const day = (0, dates_1.today)();
        const note = "(คัดสรรผ่านระบบจับคู่ตำแหน่งว่าง)";
        if (c.inOrg && c.personId) {
            const personId = c.personId;
            const from = ctx.positions.find((p) => p.occupant?.id === personId);
            if (!from)
                throw new domain_error_1.DomainError("no_current_post", 409, `ไม่พบตำแหน่งปัจจุบันของ ${c.name}`);
            await this.repo.transaction(async (tx) => {
                if (!(await this.repo.advance(n.id, ["approved"], { status: "imported", importedAt: (0, dates_1.toDate)(day), personId }, tx)))
                    throw new domain_error_1.DomainError("nomination_state", 409, "รายการนี้ถูกดำเนินการไปแล้ว");
                await this.org.setOccupant(from.no, null, tx);
                await this.org.setOccupant(v.no, personId, tx);
                await this.profile.changeStatus(personId, profile_1.STATUS.active, { at: day, type: "ย้าย", text: `ย้ายจาก${from.fullTitle} ${from.unitName} มาดำรงตำแหน่ง${v.fullTitle} ${v.unitName} ${note}` }, tx);
            });
            return { personId };
        }
        const m = talent_mock_1.OTHER_DEPT_STAFF.find((x) => x.id === n.personKey);
        if (!m)
            throw new domain_error_1.DomainError("not_a_candidate", 409, `ไม่พบข้อมูลของ ${n.personName}`);
        const dept = talent_mock_1.MOF_DEPTS.find((d) => d.key === m.dept)?.name ?? m.dept;
        const personId = `t${v.no}${m.id}`;
        await this.repo.transaction(async (tx) => {
            if (!(await this.repo.advance(n.id, ["approved"], { status: "imported", importedAt: (0, dates_1.toDate)(day), personId }, tx)))
                throw new domain_error_1.DomainError("nomination_state", 409, "รายการนี้ถูกดำเนินการไปแล้ว");
            await this.profile.createFromTransfer({
                id: personId, name: m.name, bornBe: m.bornBe, startedAt: `${Number(day.slice(0, 4)) - m.years}-10-01`, education: m.education, skills: m.skills,
                avatarUrl: `/avatars/pool/${m.avatar}.jpg`, otherDept: contracts_1.OTHER_DEPTS[m.dept] ? m.dept : null, fromDept: dept, at: day,
                text: `รับโอนจาก${dept} มาดำรงตำแหน่ง${v.fullTitle} ${v.unitName} สป.กค. ${note}`,
            }, tx);
            await this.org.setOccupant(v.no, personId, tx);
        });
        return { personId };
    }
    clear(tx) {
        return this.repo.clear(tx);
    }
    /** Every read the matching needs, side by side: one round trip to the database. */
    async context(positionNo, role) {
        const [positions, people, nominations] = await Promise.all([this.org.positions(), this.profile.list(), this.repo.nominations()]);
        const { ranked, crossDept } = rankVacancies(positions, people, nominations, role);
        const free = (v) => !v.caseNo && !(0, contracts_1.postBlock)(v) && !liveFor(nominations, v.no);
        const at = ranked.find((x) => x.v.no === positionNo) ?? ranked.find((x) => free(x.v)) ?? ranked[0];
        return { positions, nominations, crossDept, ranked, at };
    }
    mayNominate(role) {
        if (!MAY_NOMINATE.includes(role))
            throw new domain_error_1.DomainError("role_not_allowed", 403, "เสนอชื่อและนำเข้าตำแหน่งว่างได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.)");
    }
    async stateError(id, message) {
        return (await this.repo.nomination(id)) ? new domain_error_1.DomainError("nomination_state", 409, message) : (0, domain_error_1.notFound)("รายการนำเข้า");
    }
};
exports.InsightService = InsightService;
exports.InsightService = InsightService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [org_1.OrgService,
        profile_1.ProfileService,
        recruitment_1.RecruitmentService,
        insight_repository_1.InsightRepository,
        recruitment_1.ExamService,
        recruitment_1.SpecialService])
], InsightService);
/** Every vacant post with the people who could fill it, best first. */
function rankVacancies(positions, people, nominations, role) {
    const nowBe = (0, dates_1.beYear)((0, dates_1.today)());
    const crossDept = contracts_1.TALENT_ROLES.includes(role);
    // [mock] Staff of other departments already brought in by transfer are staff of สป.กค. now.
    const transferred = new Set(nominations.filter((n) => n.status === "imported" && n.deptKey !== talent_mock_1.MOF_DEPTS[0].key).map((n) => n.personKey));
    const pool = matchPool(positions, people, crossDept, nowBe, transferred);
    return { ranked: positions.filter((p) => !p.occupant).map((v) => ({ v, r: (0, rules_1.rank)(seatOf(v), pool, nowBe) })), crossDept };
}
function seatOf(p) {
    return { no: p.no, title: p.title, level: p.level, fullTitle: p.fullTitle, unitId: p.unitId };
}
/** Why no one can be put forward for this post now, or null. */
function blockedReason(v, live) {
    if (v.caseNo)
        return `ตำแหน่งนี้มี${(0, contracts_1.holdLabel)(v.caseNo)} เปิดอยู่ หนึ่งตำแหน่งดำเนินการได้ทีละช่องทาง`;
    const closed = (0, contracts_1.postBlock)(v);
    if (closed)
        return `ตำแหน่งนี้ยังสรรหาไม่ได้: ${closed}`;
    if (live)
        return `อยู่ระหว่างนำเข้า ${live.personName} (${live.status === "consent" ? "รอความยินยอมจากต้นสังกัด" : "ต้นสังกัดยินยอมแล้ว รอนำเข้า"})`;
    return null;
}
function liveFor(nominations, positionNo) {
    return nominations.find((n) => n.positionNo === positionNo && LIVE.includes(n.status));
}
/** Each candidate with their latest nomination for this post (a withdrawn one no longer counts). */
function withNominations(candidates, nominations, positionNo) {
    return candidates.map((c) => {
        const n = nominations.find((x) => x.positionNo === positionNo && x.personKey === c.key && x.status !== "withdrawn");
        return n ? { ...c, nomination: toNomination(n) } : c;
    });
}
function toNomination(n) {
    const by = contracts_1.ROLES.find((r) => r.key === n.byRole);
    return {
        id: n.id, positionNo: n.positionNo, key: n.personKey, name: n.personName, deptName: n.deptName, score: n.score, status: n.status,
        createdAt: (0, dates_1.iso)(n.createdAt), byName: by ? `${by.persona} · ${by.name}` : n.byRole, decidedAt: n.decidedAt ? (0, dates_1.iso)(n.decidedAt) : null,
        importedAt: n.importedAt ? (0, dates_1.iso)(n.importedAt) : null, personId: n.personId,
    };
}
/** สป.กค. staff in post, and [mock] other departments' staff when the role may see them. */
function matchPool(positions, people, crossDept, nowBe, transferred) {
    const byId = new Map(people.map((p) => [p.id, p]));
    const vacant = new Map();
    for (const p of positions)
        if (!p.occupant)
            vacant.set(p.unitId, (vacant.get(p.unitId) ?? 0) + 1);
    const ops = talent_mock_1.MOF_DEPTS[0];
    const own = positions.flatMap((pos) => {
        const person = pos.occupant ? byId.get(pos.occupant.id) : undefined;
        if (!person || person.status === profile_1.STATUS.left)
            return [];
        return [{
                key: person.id, personId: person.id, name: person.name, avatarUrl: person.avatarUrl, title: pos.title, level: pos.level, fullTitle: pos.fullTitle,
                unitId: pos.unitId, unitName: pos.unitName, deptKey: ops.key, deptName: ops.name, inOrg: true, skills: person.skills, education: person.education,
                years: Math.max(0, nowBe - (0, dates_1.beYear)(person.startedAt)), bornBe: person.bornBe, retireBe: (0, dates_1.beYear)(person.retireAt), onProbation: person.status === profile_1.STATUS.probation, vacantInUnit: vacant.get(pos.unitId) ?? 0,
            }];
    });
    if (!crossDept)
        return own;
    const others = talent_mock_1.OTHER_DEPT_STAFF.filter((m) => !transferred.has(m.id)).map((m) => {
        const t = (0, rules_1.splitTitle)(m.title);
        return {
            key: m.id, personId: null, name: m.name, avatarUrl: `/avatars/pool/${m.avatar}.jpg`, title: t.title, level: t.level, fullTitle: m.title,
            unitId: null, unitName: m.unitName, deptKey: m.dept, deptName: talent_mock_1.MOF_DEPTS.find((d) => d.key === m.dept)?.name ?? m.dept, inOrg: false,
            skills: m.skills, education: m.education, years: m.years, bornBe: m.bornBe, retireBe: m.bornBe + 60, onProbation: false, vacantInUnit: 0,
        };
    });
    return [...own, ...others];
}
//# sourceMappingURL=insight.service.js.map