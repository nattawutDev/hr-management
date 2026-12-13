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
exports.stamp = exports.signName = exports.count = exports.ProfileService = exports.SEES_ID = exports.STATUS = void 0;
exports.clock = clock;
exports.maskId = maskId;
exports.personalOf = personalOf;
exports.pictureOf = pictureOf;
exports.toDto = toDto;
const node_crypto_1 = require("node:crypto");
const common_1 = require("@nestjs/common");
const contracts_1 = require("@mofhr/contracts");
const dates_1 = require("../../shared/dates");
const domain_error_1 = require("../../shared/http/domain-error");
const profile_repository_1 = require("./profile.repository");
const profile_seed_1 = require("./profile.seed");
const profile_setup_1 = require("./record/profile-setup");
const record_1 = require("./record/record");
exports.STATUS = { active: "รับราชการ", probation: "ทดลองปฏิบัติหน้าที่ราชการ", left: "ออกจากราชการ" };
/** The registrar's lane makes the accounts (the SA's M1A box 02); the setting can add roles, never take this one away. */
const REGISTRAR = "hr";
const CREATORS_KEY = "user_creators";
/** Roles the right to make accounts may be given to: the office's own side. Outside agencies and applicants never. */
const CREATOR_OPTIONS = ["hr", "div", "head"];
/** Roles that see a national id in full: the registrar who checks it against the papers, and the owner. */
exports.SEES_ID = ["hr", "cand"];
const ACCOUNT_STATUS = { invited: "รอยืนยันตัวตน", active: "ใช้งานอยู่", closed: "ปิดการใช้งาน" };
const ITEM_LABEL = Object.fromEntries(contracts_1.PERSONAL_ITEMS.map((i) => [i.key, i.label]));
/** The office the records of this prototype belong to, as the certified form prints it. */
const AGENCY = { ministry: "กระทรวงการคลัง", name: "สำนักงานปลัดกระทรวงการคลัง" };
const RECORD_DOC = "ทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ 1/2 แบบรับรองทะเบียนประวัติข้าราชการพลเรือน";
let ProfileService = class ProfileService {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async list() {
        return (await this.repo.list()).map(toDto);
    }
    async detail(id, role) {
        const [row, account] = await Promise.all([this.repo.find(id), this.repo.accountOf(id)]);
        if (!row)
            throw (0, domain_error_1.notFound)("บุคลากร");
        const seesId = !!role && exports.SEES_ID.includes(role);
        const personal = personalOf(row, seesId);
        const items = (0, contracts_1.personalDone)(personal);
        return {
            ...toDto(row), ledger: row.ledger.map((e) => ({ at: (0, dates_1.iso)(e.at), type: e.type, text: e.text })),
            completeness: Math.round((Object.values(items).filter(Boolean).length / contracts_1.PERSONAL_ITEMS.length) * 100),
            personal, items, account: account ? accountDto(account, row.name, row) : null, seesId,
            recordVerify: verifyRef(row.record),
            profile: setupOf(row) ? { step: setupOf(row).step, active: !setupOf(row).step } : null,
        };
    }
    /** Names and statuses for the people other modules point at by id. */
    async summaries(ids, tx) {
        const rows = ids === "all" ? await this.repo.list(tx) : ids.length ? await this.repo.findMany(ids, tx) : [];
        return new Map(rows.map((r) => [r.id, { id: r.id, name: r.name, status: r.status, avatarUrl: pictureOf(r) }]));
    }
    /**
     * A new member of staff, created by an appointment order. Starts on probation, and their e-record begins (M1A box
     * 01): the registrar's first task is to make their user account.
     */
    async createFromAppointment(input, tx) {
        // newest first in the staff list, without a count query: the sort key is the negated time of creation
        const sort = Math.floor(Date.now() / 1000);
        await this.repo.create({
            id: input.id, name: input.name, bornBe: input.bornBe ?? 2542, bornAt: null, startedAt: (0, dates_1.toDate)(input.at), education: input.education ?? "ตามหลักฐานการสมัคร (สมมติ)",
            skills: input.skills ?? ["ผ่านการประเมินความเหมาะสมกับตำแหน่ง"], otherDept: null, status: exports.STATUS.probation, viaCaseNo: input.caseNo, avatarUrl: newcomerAvatar(input.name, input.id), sort: -sort,
            record: (0, record_1.newRecord)(input.at),
        }, tx);
        await this.repo.addLedger(input.id, { at: (0, dates_1.toDate)(input.at), type: "บรรจุ", text: input.orderText }, tx);
    }
    /**
     * A civil servant brought in by transfer from another department: they hold the post at once (no probation). Two
     * ledger lines: where they were first appointed, and the transfer. A transfer also begins an e-record here (M1A).
     */
    async createFromTransfer(input, tx) {
        const sort = Math.floor(Date.now() / 1000);
        await this.repo.create({ id: input.id, name: input.name, bornBe: input.bornBe, bornAt: null, startedAt: (0, dates_1.toDate)(input.startedAt), education: input.education, skills: input.skills, otherDept: input.otherDept, status: exports.STATUS.active, viaCaseNo: null, avatarUrl: input.avatarUrl, sort: -sort, record: (0, record_1.newRecord)(input.at) }, tx);
        await this.repo.addLedger(input.id, { at: (0, dates_1.toDate)(input.startedAt), type: "บรรจุ", text: `บรรจุและแต่งตั้งเข้ารับราชการ ที่${input.fromDept}` }, tx);
        await this.repo.addLedger(input.id, { at: (0, dates_1.toDate)(input.at), type: "รับโอน", text: input.text }, tx);
    }
    /** A change of status always leaves a line in the career ledger. */
    async changeStatus(id, status, entry, tx) {
        await this.repo.setStatus(id, status, tx);
        await this.repo.addLedger(id, { at: (0, dates_1.toDate)(entry.at), type: entry.type, text: entry.text }, tx);
    }
    async addLedger(id, entry, tx) {
        await this.repo.addLedger(id, { at: (0, dates_1.toDate)(entry.at), type: entry.type, text: entry.text }, tx);
    }
    // ── the e-record (M1A) ───────────────────────────────────────────────────────────────────────
    /** Every record made in this system, the ones still under way first. */
    async records(role) {
        const [rows, creators] = await Promise.all([this.repo.withRecord(), this.creators()]);
        return rows
            .map((r) => {
            const k = r.record;
            // once part 1 is complete the profile may still wait for its owner or for the registrar (M1A-PF)
            const pf = k.pf?.step ?? null;
            return {
                person: toDto(r), step: k.step, profileStep: pf, taskTitle: k.step ? record_1.RECORD_TASKS[k.step].title : pf ? profile_setup_1.SETUP_TASKS[pf].title : null, laneName: k.step ? (0, record_1.laneLabel)((0, record_1.laneOf)(k.step)) : pf ? (0, record_1.laneLabel)(profile_setup_1.SETUP_LANE[pf]) : null,
                mine: k.step ? mayAct(k.step, role, creators) : !!pf && profile_setup_1.SETUP_LANE[pf] === role, done: !k.step, startedAt: k.startedAt,
            };
        })
            .sort((a, b) => Number(a.done) - Number(b.done));
    }
    async record(id, role, positions) {
        const [row, account, creators] = await Promise.all([this.repo.find(id), this.repo.accountOf(id), this.creators()]);
        if (!row)
            throw (0, domain_error_1.notFound)("บุคลากร");
        if (!row.record)
            throw new domain_error_1.DomainError("no_record", 404, "ทะเบียนประวัติของบุคคลนี้จัดทำไว้ก่อนมีระบบนี้ ไม่มีขั้นตอนให้ดำเนินการ");
        const k = row.record;
        const seesId = exports.SEES_ID.includes(role);
        const personal = personalOf(row, seesId);
        return {
            person: toDto(row), positionTitle: positions?.title ?? null, unitName: positions?.unit ?? null,
            task: k.step ? taskOf(k, role, creators, row) : null, done: !k.step, stages: (0, record_1.stagesOf)(k),
            log: [...k.log].reverse().map((e) => ({ step: e.step, ...(0, record_1.logLine)(e), text: record_1.M1A.text(e.step), byName: (0, record_1.laneLabel)(e.by), at: e.at, data: dataOf(e, seesId) })),
            account: account ? accountDto(account, row.name, row) : null, returned: k.returned, personal, items: (0, contracts_1.personalDone)(personal),
            // the owner fills the nine items in at box 05; nobody else types into them
            canEdit: k.step === "05" && role === "cand", appointedAt: (0, dates_1.iso)(row.startedAt),
            order: orderOf(k), signatures: signaturesOf(k, row.name), verify: verifyRef(k), profile: setupDto(k.pf, role), linked: !!k.linked,
        };
    }
    /**
     * What the QR code of a finished record leads to (box 11). An unknown code is answered, not refused: the page
     * says the document was not found. [mock] The real check belongs to the SEIS of the OCSC.
     */
    async verify(code) {
        const clean = code.trim().toUpperCase();
        const row = /^[0-9A-Z]{4}(-[0-9A-Z]{4}){2}$/.test(clean) ? await this.repo.findByVerifyCode(clean) : null;
        const k = (row?.record ?? null);
        if (!row || !k?.verify) {
            return { valid: false, code: clean.slice(0, 20), docName: RECORD_DOC, ownerId: null, ownerName: "", agency: AGENCY.name, ministry: AGENCY.ministry, appointedAt: null, issuedAt: null, orderNo: null, signatures: [], mock: true };
        }
        return {
            valid: true, code: k.verify.code, docName: RECORD_DOC, ownerId: row.id, ownerName: row.name, agency: AGENCY.name, ministry: AGENCY.ministry,
            appointedAt: (0, dates_1.iso)(row.startedAt), issuedAt: (0, exports.stamp)(k.verify.at, k.verify.time), orderNo: orderOf(k)?.no ?? null, signatures: signaturesOf(k, row.name), mock: true,
        };
    }
    /**
     * Begin an e-record for someone whose order was not made through this system's own recruitment work, and make
     * their user account in the same step (M1A boxes 01 and 02): the "create user" button of the records screen, asked
     * for by the reviewers on 10 Dec 2569. The person holds no post here; a post is given where posts are kept.
     */
    async createRecord(input, role) {
        if (!(await this.creators()).includes(role))
            throw new domain_error_1.DomainError("role_mismatch", 403, "บทบาทนี้ไม่มีสิทธิ์สร้างผู้ใช้งาน");
        const day = (0, dates_1.today)();
        if (input.startedAt > (0, dates_1.addDays)(day, 60))
            throw new domain_error_1.DomainError("date_invalid", 422, "วันที่คำสั่งมีผลอยู่ไกลเกินไป ตรวจวันที่อีกครั้ง");
        const k = (0, record_1.newRecord)(input.startedAt);
        try {
            (0, record_1.act)(k, "02", 0, "", day, [], input.fields);
        }
        catch (e) {
            if (e instanceof record_1.RecordError)
                throw new domain_error_1.DomainError(e.code, e.status, e.message);
            throw e;
        }
        const made = k.log.find((e) => e.step === "02");
        // M1A-PF boxes P03 and P05: someone who left and now returns keeps the profile they had, with its history; a
        // national id that signs in someone still in service cannot begin a second record
        const holder = await this.repo.holderOfNationalId(made.data.nationalId);
        const old = holder ? await this.repo.find(holder.id) : null;
        if (holder && old?.status !== exports.STATUS.left)
            throw new domain_error_1.DomainError("national_id_taken", 409, `เลขประจำตัวประชาชนนี้เป็นของ ${holder.name} ซึ่งมีทะเบียนประวัติในระบบแล้ว หนึ่งคนมีได้หนึ่งบัญชี`);
        const by = contracts_1.ROLES.find((r) => r.key === role);
        made.time = clock();
        made.byName = (0, exports.signName)(by.persona);
        const name = `${input.prefix}${input.firstName} ${input.lastName}`;
        if (old) {
            ;
            k.linked = true;
            return this.repo.transaction(async (tx) => {
                await this.repo.relink(old.id, { name, status: input.kind === "บรรจุ" ? exports.STATUS.probation : exports.STATUS.active, startedAt: (0, dates_1.toDate)(input.startedAt), record: k }, tx);
                await this.repo.addLedger(old.id, { at: (0, dates_1.toDate)(input.startedAt), type: input.kind, text: `${input.kind}เป็นข้าราชการพลเรือนสามัญ ที่ สป.กค. (ผูกกับโปรไฟล์เดิมของบุคคลนี้ ประวัติเดิมยังอยู่ครบ)` }, tx);
                if (await this.repo.accountOf(old.id, tx))
                    await this.repo.setAccountStatus(old.id, "invited", tx);
                else
                    await this.repo.createAccount({ personId: old.id, username: username(await this.repo.nextNumber("profile_account", tx)), status: "invited", createdBy: role, createdByName: `${by.persona} · ${by.name}`, createdAt: (0, dates_1.toDate)(day), sort: -Math.floor(Date.now() / 1000) }, tx);
                return { id: old.id };
            });
        }
        return this.repo.transaction(async (tx) => {
            const id = `nU${String(await this.repo.nextNumber("profile_new_record", tx)).padStart(3, "0")}`;
            await this.repo.create({
                id, name, bornBe: 2542, bornAt: null, startedAt: (0, dates_1.toDate)(input.startedAt), education: "ตามหลักฐานการสมัคร (สมมติ)", skills: [], otherDept: null,
                status: input.kind === "บรรจุ" ? exports.STATUS.probation : exports.STATUS.active, viaCaseNo: null, avatarUrl: newcomerAvatar(name, id), sort: -Math.floor(Date.now() / 1000), record: k,
            }, tx);
            await this.repo.addLedger(id, { at: (0, dates_1.toDate)(input.startedAt), type: input.kind, text: `${input.kind}เป็นข้าราชการพลเรือนสามัญ ที่ สป.กค. (เริ่มทะเบียนประวัติจากหน้าสร้างผู้ใช้งาน)` }, tx);
            const n = await this.repo.nextNumber("profile_account", tx);
            await this.repo.createAccount({ personId: id, username: username(n), status: "invited", createdBy: role, createdByName: `${by.persona} · ${by.name}`, createdAt: (0, dates_1.toDate)(day), sort: -Math.floor(Date.now() / 1000) }, tx);
            return { id };
        });
    }
    /** One person, one account: a national id that already signs someone in cannot be given to another. */
    async oneAccountPerId(nationalId, except) {
        const holder = await this.repo.holderOfNationalId(nationalId);
        if (holder && holder.id !== except)
            throw new domain_error_1.DomainError("national_id_taken", 409, `เลขประจำตัวประชาชนนี้เป็นของ ${holder.name} ซึ่งมีทะเบียนประวัติในระบบแล้ว หนึ่งคนมีได้หนึ่งบัญชี`);
    }
    /** The owner saves the nine items (box 05). What the civil registry gave at box 04 stays as it came. */
    async savePersonal(id, input, role) {
        const row = await this.repo.find(id);
        if (!row)
            throw (0, domain_error_1.notFound)("บุคลากร");
        const k = row.record;
        if (!k || k.step !== "05")
            throw new domain_error_1.DomainError("not_editable", 409, "แก้ไขข้อมูลส่วนบุคคลได้เฉพาะในขั้นบันทึกข้อมูล 9 รายการ");
        if (role !== "cand")
            throw new domain_error_1.DomainError("role_mismatch", 403, "ข้อมูลส่วนบุคคล 9 รายการ เจ้าของประวัติเป็นผู้บันทึกเอง");
        const was = (0, contracts_1.readPersonal)(row.personal);
        if (!was)
            throw new domain_error_1.DomainError("not_verified", 409, "ต้องยืนยันตัวตนก่อน ระบบจึงจะดึงข้อมูลจากทะเบียนราษฎรมาให้");
        // items 1–3 and the registered address come from the civil registry; only a middle name may be added to them
        const next = { ...input, prefix: was.prefix, firstName: was.firstName, lastName: was.lastName, nationalId: was.nationalId, bornAt: was.bornAt, homeAddress: was.homeAddress };
        await this.repo.setPersonal(id, { personal: next, personalDone: (0, exports.count)(next), avatarUrl: next.photo?.url || row.avatarUrl });
    }
    /** Complete the waiting box of someone's record. Each box belongs to one lane; box 02 to whoever may make accounts. */
    async recordAct(id, input, role) {
        const [row, creators] = await Promise.all([this.repo.find(id), this.creators()]);
        if (!row)
            throw (0, domain_error_1.notFound)("บุคลากร");
        const k = row.record;
        if (!k?.step)
            throw new domain_error_1.DomainError("step_not_waiting", 409, "ทะเบียนประวัตินี้ไม่มีขั้นตอนที่รออยู่");
        const from = k.step;
        if (!mayAct(from, role, creators))
            throw new domain_error_1.DomainError("role_mismatch", 403, from === "02" ? "บทบาทนี้ไม่มีสิทธิ์สร้างผู้ใช้งาน" : `ขั้นตอนนี้เป็นงานของ${(0, record_1.laneLabel)((0, record_1.laneOf)(from))}`);
        const personal = (0, contracts_1.readPersonal)(row.personal);
        const items = (0, contracts_1.personalDone)(personal);
        // item 6 says which name is still wanting, since it now asks four parts of each
        const family = personal ? (0, contracts_1.familyProblem)(personal) : null;
        const missing = Object.entries(items).filter(([, ok]) => !ok).map(([key]) => (key === "family" && family ? `${ITEM_LABEL[key]} (${family})` : ITEM_LABEL[key]));
        const day = (0, dates_1.today)();
        const before = k.log.length;
        let effects;
        try {
            effects = (0, record_1.act)(k, input.step, input.choice, input.note, day, missing, input.fields);
        }
        catch (e) {
            if (e instanceof record_1.RecordError)
                throw new domain_error_1.DomainError(e.code, e.status, e.message);
            throw e;
        }
        if (from === "02")
            await this.oneAccountPerId(k.log.at(-1).data.nationalId, id);
        const by = contracts_1.ROLES.find((r) => r.key === role);
        // who did it and when, for the electronic signatures on the certified form
        const time = clock();
        for (const e of k.log.slice(before)) {
            e.time = time;
            if (e.by !== "sys")
                e.byName = e.by === "cand" ? row.name : (0, exports.signName)(by.persona);
        }
        // box 11: the finished record gets the code its QR carries, and the profile begins to be made ready (M1A-PF)
        if (effects.includes("complete")) {
            k.verify = { code: verifyCode(), at: day, time };
            const pf = (0, profile_setup_1.newSetup)(day, !!k.linked);
            for (const e of pf.log)
                e.time = time;
            k.pf = pf;
        }
        await this.repo.transaction(async (tx) => {
            if (!(await this.repo.moveRecord(id, from, k, tx)))
                throw new domain_error_1.DomainError("step_not_waiting", 409, "มีผู้ดำเนินการขั้นตอนนี้ไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง");
            for (const e of effects) {
                if (e === "account") {
                    const n = await this.repo.nextNumber("profile_account", tx);
                    await this.repo.createAccount({ personId: id, username: username(n), status: "invited", createdBy: role, createdByName: `${by.persona} · ${by.name}`, createdAt: (0, dates_1.toDate)(day), sort: -Math.floor(Date.now() / 1000) }, tx);
                }
                else if (e === "activate") {
                    await this.repo.setAccountStatus(id, "active", tx);
                }
                else if (e === "prefill" && k.linked && row.personal) {
                    // a profile joined to the one the person already had keeps its nine items: the owner goes over them at box 05
                }
                else if (e === "prefill") {
                    // [mock] box 04: what the civil registry would return for this person
                    const first = registryData(row);
                    // the registrar typed the national id when making the account (box 02): the registry is asked about that one
                    first.nationalId = k.log.find((e) => e.step === "02")?.data?.nationalId ?? first.nationalId;
                    await this.repo.setPersonal(id, { personal: first, personalDone: (0, exports.count)(first), bornAt: (0, dates_1.toDate)(first.bornAt), bornBe: Number(first.bornAt.slice(0, 4)) + 543 }, tx);
                }
                else {
                    await this.repo.addLedger(id, { at: (0, dates_1.toDate)(day), type: "ทะเบียนประวัติ", text: "ทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ 1 สมบูรณ์ เจ้าของประวัติ ผู้จัดทำ และผู้ควบคุมทะเบียนประวัติลงนามครบ" }, tx);
                }
            }
        });
    }
    /**
     * Complete the waiting box of someone's profile, after their record is complete (M1A-PF): the owner says its data is
     * right (P09) or goes to ask for a change, and the registrar opens it for use (P10). Returns where to go next.
     */
    async profileAct(id, input, role) {
        const row = await this.repo.find(id);
        if (!row)
            throw (0, domain_error_1.notFound)("บุคลากร");
        const k = row.record;
        const pf = k?.pf;
        if (!k || !pf?.step)
            throw new domain_error_1.DomainError("step_not_waiting", 409, "โปรไฟล์นี้ไม่มีขั้นตอนที่รออยู่");
        const from = pf.step;
        if (from !== input.step)
            throw new domain_error_1.DomainError("step_not_waiting", 409, "ขั้นตอนนี้ไม่ได้รออยู่ หรือมีผู้ดำเนินการไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง");
        if (profile_setup_1.SETUP_LANE[from] !== role)
            throw new domain_error_1.DomainError("role_mismatch", 403, `ขั้นตอนนี้เป็นงานของ${(0, record_1.laneLabel)(profile_setup_1.SETUP_LANE[from])}`);
        const before = pf.log.length;
        let next;
        try {
            next = (0, profile_setup_1.actSetup)(pf, input.step, input.choice, (0, dates_1.today)());
        }
        catch {
            throw new domain_error_1.DomainError("choice_required", 400, "ไม่มีตัวเลือกนี้ในขั้นตอนนี้");
        }
        const time = clock();
        const by = contracts_1.ROLES.find((r) => r.key === role);
        for (const e of pf.log.slice(before)) {
            e.time = time;
            if (e.by !== "sys")
                e.byName = e.by === "cand" ? row.name : (0, exports.signName)(by.persona);
        }
        if (!(await this.repo.moveSetup(id, from, k)))
            throw new domain_error_1.DomainError("step_not_waiting", 409, "มีผู้ดำเนินการขั้นตอนนี้ไปแล้ว โหลดหน้าใหม่แล้วลองอีกครั้ง");
        return { next };
    }
    /** What waits on the records, as tasks: each one names the screen it is done on. */
    async recordTasks(role) {
        const [rows, creators] = await Promise.all([this.repo.withRecord(), this.creators()]);
        return rows.flatMap((r) => {
            const k = r.record;
            const pf = k.pf?.step;
            if (!k.step && pf)
                return [{ kind: "record", caseNo: r.id, title: profile_setup_1.SETUP_TASKS[pf].title, href: `/records/${r.id}`, screen: "จัดทำทะเบียนประวัติ", positionTitle: r.name, step: { id: `M1A-PF-${pf}`, text: profile_setup_1.PF.text(pf), lane: profile_setup_1.SETUP_LANE[pf], laneName: (0, record_1.laneLabel)(profile_setup_1.SETUP_LANE[pf]) }, mine: profile_setup_1.SETUP_LANE[pf] === role }];
            if (!k.step)
                return [];
            const lane = (0, record_1.laneOf)(k.step);
            return [{ kind: "record", caseNo: r.id, title: record_1.RECORD_TASKS[k.step].title, href: `/records/${r.id}`, screen: "จัดทำทะเบียนประวัติ", positionTitle: r.name, step: { id: `M1A-${k.step}`, text: record_1.M1A.text(k.step), lane, laneName: (0, record_1.laneLabel)(lane) }, mine: mayAct(k.step, role, creators) }];
        });
    }
    // ── user accounts ────────────────────────────────────────────────────────────────────────────
    async accounts(role) {
        const [rows, people, creators] = await Promise.all([this.repo.accounts(), this.repo.list(), this.creators()]);
        const name = new Map(people.map((p) => [p.id, p.name]));
        const byId = new Map(people.map((p) => [p.id, p]));
        const has = new Set(rows.map((a) => a.personId));
        return {
            accounts: rows.map((a) => accountDto(a, name.get(a.personId) ?? "—", byId.get(a.personId))),
            waiting: people.filter((p) => !has.has(p.id) && p.status !== exports.STATUS.left).map((p) => ({ person: toDto(p), recordStep: p.record?.step ?? null })),
            creators,
            options: CREATOR_OPTIONS.map((r) => ({
                role: r, name: contracts_1.ROLES.find((x) => x.key === r).name, fixed: r === REGISTRAR,
                note: r === REGISTRAR ? "ผู้จัดทำทะเบียนประวัติ เป็นผู้สร้างผู้ใช้งานตามขั้นตอนจัดทำทะเบียนประวัติ สิทธิ์นี้ปิดไม่ได้" : r === "div" ? "ให้กอง / สำนักสร้างผู้ใช้งานให้คนในหน่วยงานของตนได้" : "ให้ผู้บริหารสร้างผู้ใช้งานได้",
            })),
            canCreate: creators.includes(role), canSetPolicy: role === REGISTRAR, mock: true,
        };
    }
    /** Who may make user accounts. [mock] In the real system only the system administrator sets this. */
    async setPolicy(input, role) {
        if (role !== REGISTRAR)
            throw new domain_error_1.DomainError("role_mismatch", 403, "กำหนดสิทธิ์การสร้างผู้ใช้งานได้เฉพาะ ส่วนบริหารงานบุคคล (สบค.)");
        const creators = [...new Set([REGISTRAR, ...input.creators.filter((r) => CREATOR_OPTIONS.includes(r))])];
        await this.repo.setSetting(CREATORS_KEY, { roles: creators });
    }
    async creators() {
        return (await this.repo.setting(CREATORS_KEY))?.roles ?? [REGISTRAR];
    }
    // ── demo data ────────────────────────────────────────────────────────────────────────────────
    /** The hand-written staff, then one generated person per held post of the chart. `slots` comes from the org seed. */
    async seed(tx, slots = []) {
        const all = [...profile_seed_1.PEOPLE_SEED, ...(0, profile_seed_1.generatedStaff)(slots)];
        const day = (0, dates_1.today)();
        const rows = [];
        const ledger = [];
        all.forEach((p, i) => {
            const personal = (0, profile_seed_1.mockPersonal)(p, i);
            rows.push({
                id: p.id, name: p.name, bornBe: Number(p.bornAt.slice(0, 4)) + 543, bornAt: (0, dates_1.toDate)(p.bornAt), startedAt: (0, dates_1.toDate)(p.startedAt), education: p.education, skills: p.skills, otherDept: p.otherDept,
                status: exports.STATUS.active, viaCaseNo: null, avatarUrl: p.avatar ? `/avatars/pool/${p.avatar}.jpg` : null, sort: i + 1, personal, personalDone: (0, exports.count)(personal),
            });
            const dept = p.otherDept ? contracts_1.OTHER_DEPTS[p.otherDept]?.name : null;
            ledger.push({ personId: p.id, at: (0, dates_1.toDate)(p.startedAt), type: "บรรจุ", text: `บรรจุและแต่งตั้งเข้ารับราชการ ที่${dept ?? " สป.กค."}` });
            if (dept)
                ledger.push({ personId: p.id, at: (0, dates_1.toDate)((0, dates_1.addDays)(p.startedAt, 2200)), type: "ย้าย", text: `รับโอนจาก${dept} มาสังกัด สป.กค.` });
            // a promotion never dated after today: a young officer promoted early keeps the entry on the day before
            if (p.promotedTo)
                ledger.push({ personId: p.id, at: (0, dates_1.toDate)(min((0, dates_1.addDays)(p.startedAt, 3300), (0, dates_1.addDays)(day, -30))), type: "เลื่อนระดับ", text: `เลื่อนเป็นระดับ${p.promotedTo}` });
        });
        await this.repo.createMany(rows, tx);
        await this.repo.addLedgerMany(ledger, tx);
        // [mock] staff whose record predates the system already have their account
        await this.repo.createAccounts(all.map((p, i) => ({ personId: p.id, username: username(i + 1), status: "active", createdBy: "import", createdByName: "นำเข้าพร้อมทะเบียนประวัติเดิม", createdAt: (0, dates_1.toDate)(p.startedAt), sort: i + 1 })), tx);
        await this.repo.setNumber("profile_account", all.length + 1, tx);
        await this.repo.setSetting(CREATORS_KEY, { roles: [REGISTRAR] }, tx);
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
const min = (a, b) => (a < b ? a : b);
const setupOf = (row) => row.record?.pf ?? null;
/** The profile being made ready, for the screen: the task that waits, and its history newest first. */
function setupDto(pf, role) {
    if (!pf)
        return null;
    const lane = pf.step ? profile_setup_1.SETUP_LANE[pf.step] : null;
    return {
        step: pf.step, active: !pf.step, activeAt: pf.activeAt ?? null, linked: pf.linked,
        task: pf.step && lane ? { step: pf.step, title: profile_setup_1.SETUP_TASKS[pf.step].title, todo: profile_setup_1.SETUP_TASKS[pf.step].todo, lane, laneName: (0, record_1.laneLabel)(lane), canAct: lane === role, choices: profile_setup_1.SETUP_TASKS[pf.step].choices.map((c, index) => ({ index, ...c })) } : null,
        log: [...pf.log].reverse().map((e) => ({ step: e.step, ...(0, profile_setup_1.setupLine)(e), text: profile_setup_1.PF.text(e.step), byName: (0, record_1.laneLabel)(e.by), at: e.at, data: [] })),
    };
}
const count = (p) => Object.values((0, contracts_1.personalDone)(p)).filter(Boolean).length;
exports.count = count;
/** [mock] A staff code as the user name; the real system signs people in with Digital ID. */
const username = (n) => `sp${String(n).padStart(5, "0")}`;
function mayAct(step, role, creators) {
    return step === "02" ? creators.includes(role) : (0, record_1.laneOf)(step) === role;
}
function taskOf(k, role, creators, row) {
    const step = k.step;
    const def = record_1.RECORD_TASKS[step];
    const lane = (0, record_1.laneOf)(step);
    const canAct = mayAct(step, role, creators);
    // [mock] the demo offers a value for each field; only the person whose task it is gets them (one is a national id)
    const sample = canAct ? samples(row, k) : {};
    return {
        step, title: def.title, todo: def.todo, lane, laneName: (0, record_1.laneLabel)(lane), canAct, dueAt: def.days ? (0, dates_1.addWorkingDays)(k.since, def.days) : null, choices: def.choices.map((c, index) => ({ index, ...c })),
        fields: (def.fields ?? []).map((f) => ({ key: f.key, label: f.label, kind: f.kind, options: f.options ?? [], hint: f.hint ?? null, required: !!f.required, sample: sample[f.key] ?? "" })),
    };
}
const hash = (s) => [...s].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
/** [mock] What the demo fills a box's fields with: the id the civil registry holds, a made-up address and number. */
function samples(row, k) {
    const n = hash(row.id);
    return {
        nationalId: dashed(registryData(row).nationalId),
        email: `${row.id.toLowerCase()}@mof.example`,
        phone: `081-555-${String(1000 + (n % 9000))}`,
        notify: "อีเมล",
        orderNo: `สป.กค. ที่ ${120 + (n % 380)}/${(0, dates_1.beYear)(k.startedAt)}`,
        orderDate: k.startedAt,
    };
}
/** [mock] A persona of the demo as a name is written under a signature: with its title. */
const PERSONA_TITLE = { "อรุณี มีสุข": "นางสาว", "สมชาย ใจดี": "นาย", "ธนพล ศรีสุข": "นาย", "วิชัย ปัญญาดี": "นาย" };
const signName = (persona) => `${PERSONA_TITLE[persona] ?? ""}${persona}`;
exports.signName = signName;
/** "1103701234567" → "1-1037-01234-56-7", as a national id is written and read. */
const dashed = (id) => (/^\d{13}$/.test(id) ? `${id[0]}-${id.slice(1, 5)}-${id.slice(5, 10)}-${id.slice(10, 12)}-${id[12]}` : id);
/** HH:MM in Thailand, for the time printed beside an electronic signature. */
function clock() {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
}
const stamp = (day, time) => (time ? `${day}T${time}` : day);
exports.stamp = stamp;
/** Twelve characters that are hard to misread (no I, L, O or U), in three groups: "K7QF-2M9X-4TPA". */
function verifyCode() {
    const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    const chars = [...(0, node_crypto_1.randomBytes)(12)].map((b) => alphabet[b % 32]);
    return [chars.slice(0, 4), chars.slice(4, 8), chars.slice(8)].map((g) => g.join("")).join("-");
}
function verifyRef(k) {
    return k?.verify ? { code: k.verify.code, issuedAt: (0, exports.stamp)(k.verify.at, k.verify.time) } : null;
}
/** The order recorded at box 09, as the foot of the certified form prints it. */
function orderOf(k) {
    const d = [...k.log].reverse().find((e) => e.step === "09")?.data;
    return d?.orderNo ? { no: d.orderNo, date: d.orderDate ?? k.startedAt } : null;
}
/** The three electronic signatures of a record: the owner (08), the registrar (09) and the controller (10). */
function signaturesOf(k, ownerName) {
    const roles = [["08", "เจ้าของประวัติ"], ["09", "ผู้จัดทำทะเบียนประวัติ"], ["10", "หัวหน้าส่วนราชการหรือผู้ที่ได้รับมอบหมาย"]];
    return roles.flatMap(([box, role]) => {
        const e = [...k.log].reverse().find((x) => x.step === box);
        return e ? [{ box, role, name: e.byName ?? (box === "08" ? ownerName : (0, record_1.laneLabel)(e.by)), at: (0, exports.stamp)(e.at, e.time) }] : [];
    });
}
/** What was recorded at a box, labelled. A national id is masked for a caller who may not see it in full. */
function dataOf(e, seesId) {
    const defs = record_1.RECORD_TASKS[e.step]?.fields ?? [];
    return defs.flatMap((f) => {
        const v = e.data?.[f.key];
        if (!v)
            return [];
        return [{ label: f.label, value: f.key === "nationalId" ? (seesId ? v : maskId(v)) : f.kind === "date" ? (0, dates_1.thDate)(v) : v }];
    });
}
/** "1-1037-0XXXX-XX-X": enough to tell two people apart, not enough to use. */
function maskId(id) {
    return /^\d{13}$/.test(id) ? `${id[0]}-${id.slice(1, 5)}-${id[5]}XXXX-XX-X` : id;
}
function personalOf(row, seesId) {
    // read through `readPersonal`: a record saved before 13 Dec 2026 keeps its family's names as one string each
    const p = (0, contracts_1.readPersonal)(row.personal);
    return p ? { ...p, nationalId: seesId ? p.nationalId : maskId(p.nationalId) } : null;
}
/** [mock] Box 04: name, national id, date of birth and registered address as the civil registry would give them. */
function registryData(row) {
    const seed = { id: row.id, name: row.name, bornAt: row.bornAt ? (0, dates_1.iso)(row.bornAt) : `${row.bornBe - 543}-06-15`, startedAt: (0, dates_1.iso)(row.startedAt), education: row.education, skills: row.skills, otherDept: null, promotedTo: null, avatar: null };
    const full = (0, profile_seed_1.mockPersonal)(seed, [...row.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0));
    const blank = { line: "", subdistrict: "", district: "", province: "", postcode: "" };
    return { ...full, currentAddress: blank, photo: null, father: { ...contracts_1.EMPTY_NAME }, mother: { ...contracts_1.EMPTY_NAME }, spouse: { ...contracts_1.EMPTY_NAME }, children: [], disability: "", education: [], licences: [] };
}
/**
 * An account with what its owner signs in with. An account made in this system (box 02) carries what the registrar
 * typed; one brought in with an old record shows the id of that record. The id is always masked here.
 */
function accountDto(a, personName, row) {
    const made = row?.record?.log.find((e) => e.step === "02")?.data;
    const id = made?.nationalId ?? row?.personal?.nationalId ?? null;
    return {
        id: a.id, personId: a.personId, personName, username: a.username, loginId: id ? maskId(id) : null, email: made?.email ?? null, phone: made?.phone ?? null, notifiedVia: made?.notify ?? null,
        status: a.status, statusLabel: ACCOUNT_STATUS[a.status] ?? a.status, createdByName: a.createdByName, createdAt: (0, dates_1.iso)(a.createdAt),
    };
}
/** [mock] A portrait for a newly appointed person, picked from the pool by the title in the name. */
function newcomerAvatar(name, id) {
    const pool = /^(นางสาว|นาง)/.test(name) ? ["it-f-3", "prof-f-1", "it-f-1"] : ["it-m-3", "prof-m-1", "it-m-1"];
    const n = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    return `/avatars/pool/${pool[n % pool.length]}.jpg`;
}
/** Every person has a picture: their own, or the pool portrait an invented person stands for. [mock] */
function pictureOf(r) {
    return r.avatarUrl ?? `/avatars/pool/${(0, profile_seed_1.portraitOf)(r.id, r.name, r.bornBe)}.jpg`;
}
function toDto(r) {
    const bornAt = r.bornAt ? (0, dates_1.iso)(r.bornAt) : null;
    return {
        avatarUrl: pictureOf(r), id: r.id, name: r.name, bornBe: r.bornBe, bornAt,
        // without a date of birth only the year is known: the end of the fiscal year the person turns 60 in
        retireAt: bornAt ? (0, contracts_1.retireDate)(bornAt) : `${r.bornBe - 543 + 60}-09-30`,
        startedAt: (0, dates_1.iso)(r.startedAt), education: r.education, skills: r.skills, otherDept: r.otherDept, status: r.status, viaCaseNo: r.viaCaseNo,
        personalDone: r.personalDone, recordStep: r.record?.step ?? null,
    };
}
//# sourceMappingURL=profile.service.js.map