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
const org_1 = require("../org");
const profile_1 = require("../profile");
const recruitment_1 = require("../recruitment");
const rules_1 = require("./matching/rules");
const talent_mock_1 = require("./talent.mock");
/**
 * Concept pages from the ideation deck (executive dashboard, position matching).
 * They are not in the SA's flow. Figures are counted from demo data; match scores come from open rules over it.
 */
let InsightService = class InsightService {
    org;
    profile;
    recruitment;
    constructor(org, profile, recruitment) {
        this.org = org;
        this.profile = profile;
        this.recruitment = recruitment;
    }
    async dashboard() {
        const [chart, people, cases] = await Promise.all([this.org.chart(), this.profile.list(), this.recruitment.list()]);
        const positions = chart.units.flatMap((u) => u.positions);
        const active = people.filter((p) => p.status !== profile_1.STATUS.left);
        const horizon = (0, dates_1.beYear)((0, dates_1.today)()) + 2;
        const retiring = active.filter((p) => p.bornBe + 60 <= horizon).map((p) => ({ id: p.id, name: p.name, title: positions.find((x) => x.occupant?.id === p.id)?.fullTitle ?? "—", yearBe: p.bornBe + 60 }));
        return {
            people: active.length, vacant: chart.totals.vacant, openCases: cases.filter((c) => c.status === "open").length,
            retiringWithinBe: horizon, retiring: retiring.sort((a, b) => a.yearBe - b.yearBe),
            byUnit: chart.units.filter((u) => u.parentId === "u0").map((u) => ({ unitName: u.name, filled: u.filled, vacant: u.vacant })),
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
     * Who could fill a vacant post, ranked by open rules (matching/rules.ts), with the reasons, the gaps and the
     * way to fill it. [mock] The post profiles and the other departments' staff are invented; the rules are not a model.
     */
    async match(positionNo, pickKey, role) {
        const [positions, people] = await Promise.all([this.org.positions(), this.profile.list()]);
        const nowBe = (0, dates_1.beYear)((0, dates_1.today)());
        const vacancies = positions.filter((p) => !p.occupant);
        const crossDept = contracts_1.TALENT_ROLES.includes(role);
        const pool = matchPool(positions, people, crossDept, nowBe);
        const ranked = vacancies.map((v) => ({ v, r: (0, rules_1.rank)(seatOf(v), pool, nowBe) }));
        const at = ranked.find((x) => x.v.no === positionNo) ?? ranked[0];
        const vacancyDtos = ranked.map(({ v, r }) => ({ ...v, best: r.candidates[0]?.score ?? null, bestName: r.candidates[0]?.name ?? null, fits: r.candidates.filter((c) => c.score >= rules_1.FIT).length }));
        if (!at)
            return { position: null, vacancies: [], need: null, candidates: [], pick: null, excluded: [], channels: [], ladder: [], crossDept, weights: rules_1.WEIGHTS, mock: true };
        const { candidates, excluded, need } = at.r;
        return {
            position: at.v,
            vacancies: vacancyDtos,
            need: (0, rules_1.needDto)(seatOf(at.v), need),
            candidates,
            pick: candidates.find((c) => c.key === pickKey) ?? candidates[0] ?? null,
            excluded,
            channels: (0, rules_1.channels)(candidates, this.recruitment.flowInfo().channels, crossDept),
            ladder: rules_1.LADDERS[(0, rules_1.kindOf)(at.v.level).kind],
            crossDept,
            weights: rules_1.WEIGHTS,
            mock: true,
        };
    }
};
exports.InsightService = InsightService;
exports.InsightService = InsightService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [org_1.OrgService,
        profile_1.ProfileService,
        recruitment_1.RecruitmentService])
], InsightService);
function seatOf(p) {
    return { no: p.no, title: p.title, level: p.level, fullTitle: p.fullTitle, unitId: p.unitId };
}
/** สป.กค. staff in post, and [mock] other departments' staff when the role may see them. */
function matchPool(positions, people, crossDept, nowBe) {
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
                years: Math.max(0, nowBe - (0, dates_1.beYear)(person.startedAt)), retireBe: person.bornBe + 60, onProbation: person.status === profile_1.STATUS.probation, vacantInUnit: vacant.get(pos.unitId) ?? 0,
            }];
    });
    if (!crossDept)
        return own;
    const others = talent_mock_1.OTHER_DEPT_STAFF.map((m) => {
        const t = (0, rules_1.splitTitle)(m.title);
        return {
            key: m.id, personId: null, name: m.name, avatarUrl: `/avatars/pool/${m.avatar}.jpg`, title: t.title, level: t.level, fullTitle: m.title,
            unitId: null, unitName: m.unitName, deptKey: m.dept, deptName: talent_mock_1.MOF_DEPTS.find((d) => d.key === m.dept)?.name ?? m.dept, inOrg: false,
            skills: m.skills, education: m.education, years: m.years, retireBe: null, onProbation: false, vacantInUnit: 0,
        };
    });
    return [...own, ...others];
}
//# sourceMappingURL=insight.service.js.map