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
exports.RecruitmentService = void 0;
const common_1 = require("@nestjs/common");
const contracts_1 = require("@mofhr/contracts");
const dates_1 = require("../../shared/dates");
const domain_error_1 = require("../../shared/http/domain-error");
const org_1 = require("../org");
const profile_1 = require("../profile");
const flow_1 = require("./flow/flow");
const deadlines_1 = require("./flow/deadlines");
const machine_1 = require("./flow/machine");
/** The stages of a case, in the words of the channel it runs through. */
const stagesFor = (k) => ((0, machine_1.channelOf)(k) === "exam" ? flow_1.EXAM_STAGES : flow_1.STAGES);
const task_view_1 = require("./flow/task-view");
const exam_service_1 = require("./channels/exam.service");
const opening_repository_1 = require("./channels/opening.repository");
const special_service_1 = require("./channels/special.service");
const recruitment_repository_1 = require("./recruitment.repository");
/** Roles that may open a case from a vacant post: the unit that has the vacancy (A01) and HR (A02). */
const MAY_START = ["div", "hr"];
let RecruitmentService = class RecruitmentService {
    repo;
    org;
    profile;
    openings;
    exams;
    special;
    constructor(repo, org, profile, openings, exams, special) {
        this.repo = repo;
        this.org = org;
        this.profile = profile;
        this.openings = openings;
        this.exams = exams;
        this.special = special;
    }
    flowInfo() {
        return { source: flow_1.FLOW.source, boxes: flow_1.FLOW.steps.length, channels: flow_1.FLOW.channels.map((c) => ({ ...c, inScope: c.name.startsWith("(ก)") })) };
    }
    async list() {
        const [cases, positions] = await Promise.all([this.repo.loadAll(), this.org.positions()]);
        return cases.map((k) => summary(k, positions.find((p) => p.no === k.positionNo)));
    }
    /** For the hub: every case, and the last thing someone did on each. */
    async overview(positions) {
        const cases = await this.repo.loadAll();
        const post = (k) => positions.find((p) => p.no === k.positionNo);
        return {
            cases: cases.flatMap((k) => (post(k) ? [summary(k, post(k))] : [])),
            events: cases.flatMap((k) => {
                const last = [...k.log].reverse().find((e) => e.by !== "auto");
                if (!last || !post(k))
                    return [];
                const title = (0, task_view_1.fill)((0, task_view_1.guideOf)(flow_1.FLOW.byId.get(last.box)).title, contextOf(k, post(k)));
                return [{ no: k.no, title: post(k).fullTitle, at: last.at, text: title + (last.choice ? ` → ${last.choice.replace(/<[^>]+>/g, "")}` : "") }];
            }),
        };
    }
    async tasks(role) {
        const [cases, positions] = await Promise.all([this.repo.loadAll(), this.org.positions()]);
        return cases.flatMap((k) => k.tokens.map((t) => {
            const s = flow_1.FLOW.byId.get(t);
            const position = positions.find((p) => p.no === k.positionNo);
            return {
                kind: "recruit", caseNo: k.no, title: (0, task_view_1.fill)((0, task_view_1.guideOf)(s).title, contextOf(k, position)), href: `/recruitment/${k.no}`, screen: `งานสรรหา ${k.no}`,
                positionTitle: position.fullTitle, step: { id: s.id, text: s.text, lane: s.lk, laneName: (0, contracts_1.laneName)(s.lk) }, mine: s.lk === role,
                // the step's time limit rides with the task, so the list and the bell can say what is late (the SA's box B34)
                due: (0, deadlines_1.dueOf)(k, t, (0, dates_1.today)()),
            };
        }));
    }
    async detail(no, role) {
        const [k, positions] = await Promise.all([this.repo.load(no), this.org.positions()]);
        if (!k)
            throw (0, domain_error_1.notFound)("งานสรรหา");
        const position = positions.find((p) => p.no === k.positionNo);
        // the appointee holds the post, so the positions read already carries the name and status
        const holder = position.occupant?.id === k.personId ? position.occupant : null;
        const people = k.personId && !holder ? await this.profile.summaries([k.personId]) : new Map(holder ? [[holder.id, holder]] : []);
        const reached = k.log.reduce((m, e) => Math.max(m, (0, flow_1.stageOf)(e.box)), 0);
        const now = k.tokens.map(flow_1.stageOf);
        return {
            ...summary(k, position),
            stages: stagesFor(k).map((s, i) => ({ ...s, state: now.includes(i) ? "now" : i <= reached ? "done" : "todo" })),
            active: k.tokens.map((t) => stepView(k, t, role, contextOf(k, position))),
            lists: k.lists,
            listIdx: k.listIdx,
            listsSearched: k.log.some((e) => e.box === "A07"),
            // a case of the competitive exam shows each applicant's two parts beside their sum
            candidates: (0, machine_1.channelOf)(k) === "exam" ? k.cands.map((c) => ({ ...c, b: (0, machine_1.partsOf)(c, k)?.b ?? null, c: (0, machine_1.partsOf)(c, k)?.c ?? null })) : k.cands,
            currentRank: (0, machine_1.current)(k)?.rank ?? null,
            appointee: k.personId ? (people.get(k.personId) ?? null) : null,
            log: [...k.log].reverse().map((e) => {
                const s = flow_1.FLOW.byId.get(e.box);
                return { box: e.box, text: s.text, title: (0, task_view_1.fill)((0, task_view_1.guideOf)(s).title, contextOf(k, position)), by: e.by, byName: (0, contracts_1.laneName)(e.by), at: e.at, choice: e.choice, data: (0, task_view_1.labelled)(s, e.data) };
            }),
        };
    }
    /**
     * What the unit sees before a case exists: the vacant post, and what reporting its vacancy asks for (box A01). The
     * same refusals as opening a case are told here, so the screen can say why a post cannot be started on.
     */
    async startForm(positionNo, role) {
        const pos = await this.org.position(positionNo);
        const blocked = pos.occupant ? "ตำแหน่งนี้มีผู้ครองแล้ว" : pos.caseNo ? `ตำแหน่งนี้มี${(0, contracts_1.holdLabel)(pos.caseNo)} เปิดอยู่แล้ว` : (0, contracts_1.postBlock)(pos) ? `ตำแหน่งนี้ยังสรรหาไม่ได้: ${(0, contracts_1.postBlock)(pos)}` : null;
        const s = flow_1.FLOW.byId.get("A01");
        const c = contextOf((0, machine_1.newCase)("", positionNo, (0, dates_1.today)(), []), pos);
        const g = (0, task_view_1.guideOf)(s);
        return { position: pos, title: (0, task_view_1.fill)(g.title, c), todo: g.todo.map((t) => (0, task_view_1.fill)(t, c)), fields: (0, task_view_1.fieldsOf)(s, c), blocked, canStart: MAY_START.includes(role) };
    }
    /** Open a case for a vacant post. A01 ("the unit has a vacancy") is recorded as done, with what the unit reported. */
    async start(positionNo, role, at = (0, dates_1.today)(), fields) {
        if (!MAY_START.includes(role))
            throw new domain_error_1.DomainError("role_mismatch", 403, "เริ่มงานสรรหาได้เฉพาะ กอง / สำนัก และ สบค.");
        return this.repo.transaction((tx) => this.open(positionNo, at, tx, fields, role));
    }
    async open(positionNo, at, tx, fields, by) {
        const pos = await this.org.position(positionNo, tx);
        if (pos.occupant)
            throw new domain_error_1.DomainError("position_filled", 409, "ตำแหน่งนี้มีผู้ครองแล้ว");
        if (pos.caseNo)
            throw new domain_error_1.DomainError("case_exists", 409, `ตำแหน่งนี้มี${(0, contracts_1.holdLabel)(pos.caseNo)} เปิดอยู่แล้ว`);
        const blocked = (0, contracts_1.postBlock)(pos);
        if (blocked)
            throw new domain_error_1.DomainError("post_blocked", 409, `ตำแหน่งนี้ยังสรรหาไม่ได้: ${blocked}`);
        const no = `R${String(await this.repo.nextNumber("recruit_case", tx)).padStart(3, "0")}`;
        // [mock] Lists found in the OCSC system: invented agencies and figures.
        const k = (0, machine_1.newCase)(no, positionNo, at, [
            { agency: "กรม ก (สมมติ)", title: pos.fullTitle, remain: 42, expires: (0, dates_1.addDays)((0, dates_1.today)(), 300) },
            { agency: "กรม ข (สมมติ)", title: pos.fullTitle, remain: 18, expires: (0, dates_1.addDays)((0, dates_1.today)(), 140) },
        ]);
        (0, machine_1.settle)(flow_1.FLOW, k, at);
        // the vacancy as the unit reported it stays with the first line of the case's history
        const first = k.log.find((e) => e.box === "A01");
        if (first && fields) {
            first.data = (0, task_view_1.cleanFields)(flow_1.FLOW.byId.get("A01"), contextOf(k, pos), fields);
            // reported by a person, so it reads as their work in the history, not as a box the system passed
            if (first.data && by)
                first.by = by;
        }
        await this.repo.create(k, tx);
        await this.org.attachCase(positionNo, no, tx);
        return { no };
    }
    /** Complete one waiting box. Only the lane that owns the box may do it; the system lane is open to all in the demo. */
    async complete(no, box, choice, role, fields) {
        // Read and check before opening the transaction; the conditional write in save() catches a race.
        const k = await this.mustLoad(no);
        const s = flow_1.FLOW.byId.get(box);
        if (!s || !k.tokens.includes(box))
            throw new domain_error_1.DomainError("step_not_waiting", 409, `ขั้นตอน ${box} ไม่ได้รออยู่ในงานสรรหานี้`);
        if (s.lk !== "sys" && s.lk !== role)
            throw new domain_error_1.DomainError("role_mismatch", 403, `ขั้นตอน ${box} เป็นงานของ ${(0, contracts_1.laneName)(s.lk)}`);
        if ((0, machine_1.choicesOf)(flow_1.FLOW, box)) {
            if (choice === null)
                throw new domain_error_1.DomainError("choice_required", 400, `ขั้นตอน ${box} ต้องเลือกทางใดทางหนึ่ง`);
            const blocked = (0, machine_1.choiceBlocked)(flow_1.FLOW, k, box, choice);
            if (blocked)
                throw new domain_error_1.DomainError("choice_blocked", 409, blocked);
        }
        const before = (0, recruitment_repository_1.snapshot)(k);
        // what the person typed into the step's form is kept with the step, in the case's log
        const data = fields ? (0, task_view_1.cleanFields)(s, contextOf(k, await this.org.position(k.positionNo)), fields) : null;
        // the limits the box states for the dates on its form (at least 5 days before, open for 3 working days, …)
        const wrong = (0, deadlines_1.dateProblem)(box, data);
        if (wrong)
            throw new domain_error_1.DomainError("date_rule", 422, wrong);
        const effects = (0, machine_1.complete)(flow_1.FLOW, k, box, choice, (0, dates_1.today)(), data);
        // an appointment order names the post; read it before the transaction opens
        const title = effects.some((e) => e.type === "appoint") ? (await this.org.position(k.positionNo)).fullTitle : undefined;
        await this.repo.transaction(async (tx) => {
            await this.apply(k, effects, tx, title);
            await this.finish(k, before, tx);
        });
    }
    /** [mock] Presenter's shortcut: move the case along the first allowed choice, without the role check. */
    async auto(no, until, at = (0, dates_1.today)(), spreadDays = false) {
        await this.repo.transaction((tx) => this.run(no, (k) => (until === "appoint" ? k.tokens.includes("B21") : false), until === "one" ? 1 : 300, at, spreadDays, tx));
    }
    async run(no, stop, max, at, spreadDays, tx) {
        const k = await this.mustLoad(no, tx);
        const before = (0, recruitment_repository_1.snapshot)(k);
        for (let i = 0; i < max && k.tokens.length && !stop(k); i += 1) {
            const done = (0, machine_1.autoStep)(flow_1.FLOW, k, spreadDays ? (0, dates_1.addDays)(at, Math.floor(i / 2)) : at);
            if (!done)
                break;
            await this.apply(k, done.effects, tx);
        }
        await this.finish(k, before, tx);
    }
    /** Carry out what the completed boxes asked of the org and profile modules. */
    async apply(k, effects, tx, postTitle) {
        for (const e of effects) {
            if (e.type === "appoint") {
                const title = postTitle ?? (await this.org.position(k.positionNo, tx)).fullTitle;
                const id = `n${k.no}`;
                await this.profile.createFromAppointment({ id, name: e.name, at: e.at, caseNo: k.no, orderText: `บรรจุและแต่งตั้ง ตำแหน่ง${title} ที่ สป.กค. จากการคัดเลือกจากบัญชี (งานสรรหา ${k.no})` }, tx);
                await this.org.setOccupant(k.positionNo, id, tx);
                k.personId = id;
            }
            else if (e.type === "block") {
                await this.org.setBlock(k.positionNo, e.note, tx);
            }
            else if (k.personId) {
                await this.profile.changeStatus(k.personId, e.status === "active" ? profile_1.STATUS.active : profile_1.STATUS.left, { at: e.at, type: e.ledgerType, text: e.ledgerText }, tx);
                if (e.vacate)
                    await this.org.setOccupant(k.positionNo, null, tx);
            }
        }
    }
    async finish(k, before, tx) {
        if (!(await this.repo.save(k, before, tx)))
            throw new domain_error_1.DomainError("case_moved", 409, "งานสรรหานี้ถูกดำเนินการไปแล้วโดยผู้อื่น โหลดหน้าใหม่แล้วลองอีกครั้ง");
        if (k.status === "closed")
            await this.org.detachCase(k.positionNo, tx);
    }
    async mustLoad(no, tx) {
        const k = await this.repo.load(no, tx);
        if (!k)
            throw (0, domain_error_1.notFound)("งานสรรหา");
        return k;
    }
    /** Demo data: three cases already under way, so the system opens mid-story. */
    async seed(tx) {
        const t = (0, dates_1.today)();
        // the first one has announced its list (ten days ago) and not yet sent the announcement to the list's owner: the
        // five working days of box B07 ran out one to four working days ago, whatever the weekday, so the demo opens with
        // one task past its limit (the SA's box B34; `deadlines.spec.ts` holds the arithmetic)
        const a = await this.open("104", (0, dates_1.addDays)(t, -22), tx);
        await this.run(a.no, (k) => k.tokens.includes("B07"), 300, (0, dates_1.addDays)(t, -21), true, tx);
        const b = await this.open("412", (0, dates_1.addDays)(t, -9), tx);
        await this.run(b.no, (k) => k.tokens.includes("A09"), 300, (0, dates_1.addDays)(t, -8), true, tx);
        // a third one past the appointment order: its three branches wait, and the appointee's e-record has begun (M1A box 02)
        const c = await this.open("232", (0, dates_1.addDays)(t, -24), tx);
        await this.run(c.no, (k) => !!k.personId, 300, (0, dates_1.addDays)(t, -23), true, tx);
        // channels (ข) and (ค): one exam taking applications, one selection of an expert, this year's scholars
        await this.exams.seed(tx);
        await this.special.seed(tx);
    }
    async clear(tx) {
        await this.openings.clear(tx);
        await this.repo.clear(tx);
    }
};
exports.RecruitmentService = RecruitmentService;
exports.RecruitmentService = RecruitmentService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [recruitment_repository_1.RecruitmentRepository,
        org_1.OrgService,
        profile_1.ProfileService,
        opening_repository_1.OpeningRepository,
        exam_service_1.ExamService,
        special_service_1.SpecialService])
], RecruitmentService);
function summary(k, position) {
    const waiting = [...new Set(k.tokens.map((t) => (0, contracts_1.laneName)(flow_1.FLOW.byId.get(t).lk)))];
    return {
        no: k.no, position, status: k.status, openedAt: k.openedAt, tokens: k.tokens, channel: (0, machine_1.channelOf)(k),
        stageName: k.tokens.length ? stagesFor(k)[(0, flow_1.stageOf)(k.tokens[0])].name : "ปิดแล้ว",
        waitingFor: waiting,
        nextTask: k.tokens.length ? (0, task_view_1.fill)((0, task_view_1.guideOf)(flow_1.FLOW.byId.get(k.tokens[0])).title, contextOf(k, position)) : null,
        outcome: k.outcome && k.status === "closed" ? { box: k.outcome, text: flow_1.FLOW.byId.get(k.outcome).text, ...((0, task_view_1.endNote)(k.outcome) ? { note: (0, task_view_1.endNote)(k.outcome) } : {}) } : null,
        candidateCount: k.cands.length,
        stageAt: k.tokens.length ? (0, flow_1.stageOf)(k.tokens[0]) + 1 : flow_1.STAGES.length,
        stageCount: flow_1.STAGES.length,
    };
}
/** The words a task's sentences are filled in with, from the case as it stands. */
function contextOf(k, position) {
    const cur = (0, machine_1.current)(k);
    const exam = (0, machine_1.channelOf)(k) === "exam";
    // what the unit recorded when it reported the vacancy: the papers the office receives are made from it
    const sent = k.log.find((e) => e.box === "A01")?.data ?? null;
    const notice = sent?.cause && sent.memoNo && /^\d{4}-\d{2}-\d{2}$/.test(sent.memoDate ?? "") ? { cause: sent.cause, memoNo: sent.memoNo, memoDate: (0, task_view_1.longDate)(sent.memoDate) } : null;
    return {
        notice, cause: notice ? (["ลาออก", "ขอโอน"].includes(notice.cause) ? notice.cause : "อื่น ๆ") : "ลาออก", memofile: sent?.memo ?? `หนังสือแจ้งตำแหน่งว่าง-${position.no}.pdf`,
        caseNo: k.no, position: position.fullTitle, no: position.no, unit: position.unitName, agency: k.listIdx !== null ? (k.lists[k.listIdx]?.agency ?? "ส่วนราชการเจ้าของบัญชี") : "ส่วนราชการเจ้าของบัญชี",
        candidate: cur?.name ?? (exam ? "ผู้สอบแข่งขันได้" : "ผู้ได้รับการคัดเลือก"), rank: cur?.rank ? String(cur.rank) : "–", count: String(k.cands.length || (exam ? 12 : 15)), person: k.personId ?? "", today: (0, dates_1.today)(),
        passed: exam ? String(k.cands.filter((c) => (0, machine_1.examPassed)(c, k)).length) : "–", chosen: exam ? "ผู้สอบแข่งขันได้" : "ผู้ได้รับการคัดเลือก",
    };
}
function stepView(k, box, role, ctx) {
    const s = flow_1.FLOW.byId.get(box);
    const options = (0, machine_1.choicesOf)(flow_1.FLOW, box);
    const system = s.lk === "sys";
    return {
        id: s.id, spk: s.spk, text: s.text, source: s.tag, lane: s.lk, laneName: (0, contracts_1.laneName)(s.lk), pending: s.pend,
        condition: s.t1?.cond ?? null, rule: s.t1?.rule ?? null, issues: s.issues,
        side: s.side.flatMap((l) => {
            const o = flow_1.FLOW.byId.get(l.to);
            return o ? [{ id: o.id, text: o.text, lane: o.lk, laneName: (0, contracts_1.laneName)(o.lk) }] : [];
        }),
        canAct: system || s.lk === role, system,
        choices: options ? options.map((c) => ({ index: c.index, label: channelLabel(box, c.label) + (c.note ? ` · ${c.note}` : ""), blocked: (0, machine_1.choiceBlocked)(flow_1.FLOW, k, box, c.index), next: (0, task_view_1.nextText)(flow_1.FLOW, box, c.index, ctx) })) : null,
        fork: options ? 0 : s.main.length,
        task: (0, task_view_1.taskOf)(flow_1.FLOW, s, ctx, !!options),
        due: (0, deadlines_1.dueOf)(k, box, ctx.today),
    };
}
/** At A06 the SA's branch labels are just "(ก)", "(ข)"…; show the channel's full name instead. */
function channelLabel(box, label) {
    if (box !== "A06")
        return label;
    return flow_1.FLOW.channels.find((c) => c.name.startsWith(label))?.name ?? label;
}
//# sourceMappingURL=recruitment.service.js.map