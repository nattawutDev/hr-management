"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newCase = newCase;
exports.current = current;
exports.hasNext = hasNext;
exports.choicesOf = choicesOf;
exports.choiceBlocked = choiceBlocked;
exports.complete = complete;
exports.settle = settle;
exports.autoStep = autoStep;
// Demo data: fifteen invented names (five times one vacancy, at least fifteen) and invented scores.
const FIRST = ["กฤษณะ", "ขวัญใจ", "จิรายุ", "ชุติมา", "ณัฐวุฒิ", "ดารุณี", "ทศพล", "นันทนา", "บุญญฤทธิ์", "ปวีณา", "พงศกร", "มนัสนันท์", "ยศวริศ", "รวิสรา", "ศุภณัฐ"];
const LAST = ["สุขสำราญกิจ", "ธนพิทักษ์วงศ์", "เรืองศรีสกุล", "วัฒนไพศาล", "อุดมทรัพย์เจริญ", "ประเสริฐแก้ว", "ศิริมงคลชัย", "พูนผลอนันต์", "จิตต์สว่าง", "บวรธรรมรัตน์", "เกษมสันติ", "รุ่งโรจน์วณิช", "ทวีศักดิ์ชัย", "ลิ้มสกุลไทย", "หิรัญวัฒนา"];
const SCORES = [88, 74, 91, 66, 58, 79, 83, 61, 70];
const FAIL_SCORE = 58;
function newCase(no, positionNo, openedAt, lists) {
    return { no, positionNo, status: "open", outcome: null, tokens: ["A01"], lists, listIdx: null, ptr: null, personId: null, openedAt, cands: [], log: [] };
}
/** The candidate currently being called to report, if the ranked list exists. */
function current(k) {
    return k.ptr === null ? null : (k.cands.find((c) => c.rank === k.ptr + 1) ?? null);
}
function hasNext(k) {
    return k.cands.some((c) => c.rank === (k.ptr ?? 0) + 2);
}
function choicesOf(flow, box) {
    const s = flow.byId.get(box);
    if (s.kind !== "dec")
        return null;
    return s.main.map((m, index) => ({ index, label: m.label || m.to, to: m.to, note: m.note, inScope: flow.byId.has(m.to) }));
}
/** Why a choice cannot be taken right now, or null when it can. */
function choiceBlocked(flow, k, box, index) {
    const c = choicesOf(flow, box)?.[index];
    if (!c)
        return "ไม่มีตัวเลือกนี้";
    if (!c.inScope)
        return "ไม่อยู่ใน POC";
    if (box === "B11" && index === 0 && !hasNext(k))
        return "เรียกครบทุกลำดับแล้ว";
    if (box === "B11" && index === 1 && hasNext(k))
        return "ยังมีลำดับถัดไป";
    if (box === "A15" && index === 0 && k.listIdx !== null && k.listIdx >= k.lists.length - 1)
        return "ไม่มีบัญชีอื่นแล้ว";
    return null;
}
/** Complete one waiting box, then pass through any start/end connector boxes it leads to. */
function complete(flow, k, box, choice, at, data = null) {
    const effects = step(flow, k, box, choice, at, false, data);
    return effects.concat(settle(flow, k, at));
}
/** Start and end boxes are states, not tasks: nobody is asked to click them. */
function settle(flow, k, at) {
    const effects = [];
    for (let i = 0; i < 20; i += 1) {
        const box = k.tokens.find((t) => ["start", "end"].includes(flow.byId.get(t).kind));
        if (!box)
            break;
        effects.push(...step(flow, k, box, null, at, true));
    }
    return effects;
}
function step(flow, k, box, choice, at, auto, data = null) {
    const at0 = k.tokens.indexOf(box);
    if (at0 < 0)
        throw new Error(`box ${box} is not waiting in case ${k.no}`);
    const s = flow.byId.get(box);
    const options = choicesOf(flow, box);
    let targets;
    let label = null;
    if (options) {
        if (choice === null || !options[choice])
            throw new Error(`box ${box} needs a choice`);
        const blocked = choiceBlocked(flow, k, box, choice);
        if (blocked)
            throw new Error(`choice not allowed at ${box}: ${blocked}`);
        targets = [options[choice].to];
        label = options[choice].label;
    }
    else {
        targets = s.main.map((m) => m.to).filter((t) => flow.byId.has(t));
    }
    const cur = current(k);
    k.tokens.splice(at0, 1);
    k.log.push({ box, by: auto ? "auto" : s.lk, at, choice: label, side: s.side.map((x) => x.to), data });
    // B26: the appointee is ordered to leave, which ends every parallel branch.
    if (box === "B26")
        k.tokens = [];
    for (const t of targets)
        if (!k.tokens.includes(t))
            k.tokens.push(t);
    if (!targets.length)
        k.outcome = box;
    if (!k.tokens.length)
        k.status = "closed";
    const effects = [];
    switch (box) {
        case "A04":
            effects.push({ type: "block", note: `ตำแหน่งว่างไม่มีงบประมาณจ้าง (งานสรรหา ${k.no})` });
            break;
        case "A09":
            k.listIdx ??= 0;
            break;
        case "A15":
            if (choice === 0)
                k.listIdx = (k.listIdx ?? 0) + 1;
            break;
        case "A17":
            k.cands = FIRST.map((f, i) => ({ no: i + 1, name: `${i % 2 ? "นางสาว" : "นาย"}${f} ${LAST[i]}`, status: "ได้รับรายชื่อ", score: null, rank: null }));
            k.ptr = null;
            break;
        case "B03":
            k.cands.forEach((c, i) => (c.status = i < SCORES.length ? "สมัครแล้ว" : "ไม่สมัคร"));
            break;
        case "B05":
            k.cands.forEach((c, i) => {
                if (i >= SCORES.length)
                    return;
                c.score = SCORES[i];
                c.status = c.score === FAIL_SCORE ? "ไม่ผ่านเกณฑ์" : "ผ่านเกณฑ์";
            });
            break;
        case "B06":
            k.cands.filter((c) => c.status === "ผ่านเกณฑ์").sort((a, b) => b.score - a.score).forEach((c, i) => {
                c.rank = i + 1;
                c.status = "ขึ้นบัญชี";
            });
            k.ptr = 0;
            break;
        case "B10":
        case "B13":
        case "B16":
            if (choice === 1 && cur)
                cur.status = "หมดสิทธิ";
            break;
        case "B11":
            if (choice === 0)
                k.ptr = (k.ptr ?? 0) + 1;
            break;
        case "B12":
            if (cur)
                cur.status = "เรียกรายงานตัว";
            break;
        case "B14":
            if (cur)
                cur.status = "รายงานตัวแล้ว";
            break;
        case "B21":
            if (cur) {
                cur.status = "บรรจุแล้ว";
                effects.push({ type: "appoint", name: cur.name, at });
            }
            break;
        case "B31":
            effects.push({ type: "status", status: "active", ledgerType: "พ้นทดลองงาน", ledgerText: "มีคำสั่งให้รับราชการต่อไป", at, vacate: false });
            break;
        case "B26":
            effects.push({ type: "status", status: "left", ledgerType: "ออกจากราชการ", ledgerText: "สั่งให้ออกตาม ม.67 (ไม่ผ่านการตรวจสอบคุณสมบัติ)", at, vacate: true });
            break;
        case "B33":
            effects.push({ type: "status", status: "left", ledgerType: "ออกจากราชการ", ledgerText: "สั่งให้ออก (ไม่ผ่านทดลองปฏิบัติหน้าที่ราชการ)", at, vacate: true });
            break;
    }
    return effects;
}
/** Presenter's shortcut: complete the first waiting box along the first choice that is allowed. */
function autoStep(flow, k, at) {
    const box = k.tokens[0];
    if (!box)
        return null;
    let choice = null;
    const options = choicesOf(flow, box);
    if (options) {
        choice = options.findIndex((_, i) => !choiceBlocked(flow, k, box, i));
        if (choice < 0)
            return null;
    }
    return { box, effects: complete(flow, k, box, choice, at) };
}
//# sourceMappingURL=machine.js.map