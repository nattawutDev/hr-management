"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.STAGES = exports.EXAM_STAGES = exports.isExamBox = exports.FLOW = void 0;
exports.parseNext = parseNext;
exports.buildFlow = buildFlow;
exports.stageOf = stageOf;
const sa_flow_json_1 = __importDefault(require("./sa-flow.json"));
/** "มี → A05 · ไม่มี → A04" → two labelled links · "A22 · A24 (เส้นประ)" → one main, one dashed. */
function parseNext(next) {
    if (!next || next === "—")
        return [];
    const links = [];
    for (const part of next.split(" · ")) {
        const found = part.match(/\b[AB]\d{2}\b/g);
        if (!found)
            continue;
        const to = found[found.length - 1];
        const arrow = part.indexOf("→");
        const note = part.slice(part.lastIndexOf(to) + to.length).replace("(เส้นประ)", "").trim().replace(/^\(|\)$/g, "");
        links.push({ to, label: arrow > 0 ? part.slice(0, arrow).trim() : "", note, dashed: part.includes("เส้นประ") });
    }
    return links;
}
function buildFlow(data) {
    const steps = data.steps.map((s) => {
        const links = parseNext(s.next);
        // an end box that says in its own text where the flow goes on ("→ M3B B38"), with nothing in its route column:
        // the text is followed (A34, the end of Phase A of the competitive exam)
        const on = s.kind === "end" && !links.length ? /→ M3B (B\d{2})/.exec(s.text)?.[1] : undefined;
        if (on)
            links.push({ to: on, label: "", note: "", dashed: false });
        return { ...s, main: links.filter((l) => !l.dashed), side: links.filter((l) => l.dashed) };
    });
    return { byId: new Map(steps.map((s) => [s.id, s])), steps, channels: data.channels, source: data.source };
}
exports.FLOW = buildFlow(sa_flow_json_1.default);
/** Boxes of the competitive exam before the appointment: A25–A34 and B38–B42. */
const isExamBox = (box) => {
    const n = Number(box.slice(1));
    return box.startsWith("A") ? n >= 25 && n <= 34 : n >= 38;
};
exports.isExamBox = isExamBox;
/** The six stages of a case that runs the competitive exam: the same bar, with the middle two in that channel's words. */
exports.EXAM_STAGES = [
    { name: "ตำแหน่งว่าง", note: "ขั้นตอนที่ 1" },
    { name: "เลือกช่องทางสรรหา", note: "ผู้บริหารเลือก" },
    { name: "ตั้งกรรมการ รับสมัคร สอบแข่งขัน", note: "ภาค ข และภาค ค" },
    { name: "ขึ้นบัญชี เรียกรายงานตัว", note: "รายงานผลต่อ ก.พ." },
    { name: "สั่งบรรจุ", note: "ขั้นตอนที่ 17" },
    { name: "หลังสั่งบรรจุ 3 แขนง", note: "ขั้นตอนที่ 18 · ทะเบียนประวัติ · ทดลองงาน" },
];
/** Six stages the boxes of channel (ก) fall into, for the progress bar at the top of a case. */
exports.STAGES = [
    { name: "ตำแหน่งว่าง", note: "ขั้นตอนที่ 1" },
    { name: "เลือกช่องทางสรรหา", note: "ผู้บริหารเลือก" },
    { name: "ขอใช้บัญชี ตั้งคณะกรรมการ", note: "ขั้นตอนที่ 2–6" },
    { name: "รับสมัคร ประเมิน เรียกรายงานตัว", note: "ขั้นตอนที่ 7–16" },
    { name: "สั่งบรรจุ", note: "ขั้นตอนที่ 17" },
    { name: "หลังสั่งบรรจุ 3 แขนง", note: "ขั้นตอนที่ 18 · ทะเบียนประวัติ · ทดลองงาน" },
];
function stageOf(box) {
    const n = Number(box.slice(1));
    // the competitive exam: committee, applications and the exam, then the list and the call to report. A31, the end
    // for those who are not listed, belongs to the exam: a case that ends there never reached the stage of the list
    if ((0, exports.isExamBox)(box))
        return box.startsWith("A") && (n <= 29 || n === 31) ? 2 : 3;
    if (box.startsWith("A"))
        return n <= 4 ? 0 : n <= 6 ? 1 : 2;
    if (n === 21)
        return 4;
    return n <= 20 || n === 34 || n === 35 ? 3 : 5;
}
//# sourceMappingURL=flow.js.map