"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POSITIONS_SEED = exports.UNITS_SEED = void 0;
// Fictional structure for the demo. Unit names below the office itself are invented; the real
// structure of สป.กค. is not in the SA's files.
exports.UNITS_SEED = [
    { id: "u0", parentId: null, name: "สำนักงานปลัดกระทรวงการคลัง", headTitle: "ปลัดกระทรวงการคลัง", headPosNo: null },
    { id: "u1", parentId: "u0", name: "ส่วนบริหารงานบุคคล", headTitle: "ผู้อำนวยการส่วน", headPosNo: "101" },
    { id: "u2", parentId: "u0", name: "กองกลาง", headTitle: "ผู้อำนวยการกอง", headPosNo: "201" },
    { id: "u2a", parentId: "u2", name: "ฝ่ายสารบรรณ", headTitle: "หัวหน้าฝ่าย", headPosNo: "211" },
    { id: "u2b", parentId: "u2", name: "ฝ่ายพัสดุ", headTitle: "หัวหน้าฝ่าย", headPosNo: "221" },
    { id: "u3", parentId: "u0", name: "กองยุทธศาสตร์และแผนงาน", headTitle: "ผู้อำนวยการกอง", headPosNo: "301" },
    { id: "u4", parentId: "u0", name: "ศูนย์เทคโนโลยีสารสนเทศ", headTitle: "ผู้อำนวยการศูนย์", headPosNo: "401" },
    { id: "u4a", parentId: "u4", name: "กลุ่มงานพัฒนาระบบ", headTitle: "หัวหน้ากลุ่มงาน", headPosNo: "411" },
    { id: "u4b", parentId: "u4", name: "กลุ่มงานโครงสร้างพื้นฐาน", headTitle: "หัวหน้ากลุ่มงาน", headPosNo: "421" },
    { id: "u5", parentId: "u0", name: "กลุ่มกฎหมาย", headTitle: "หัวหน้ากลุ่ม", headPosNo: "501" },
];
// [position no, title, level, unit, occupant person id]
// 202 and 402 were added on 9 Dec 2026 as the posts of the seeded exam (ข) and the seeded selection of an expert (ค).
exports.POSITIONS_SEED = [
    ["101", "ผู้อำนวยการส่วนบริหารงานบุคคล", "อำนวยการ ระดับต้น", "u1", "p01"],
    ["102", "นักทรัพยากรบุคคล", "ชำนาญการพิเศษ", "u1", "p02"],
    ["103", "นักทรัพยากรบุคคล", "ชำนาญการ", "u1", "p03"],
    ["104", "นักทรัพยากรบุคคล", "ปฏิบัติการ", "u1", null],
    ["201", "ผู้อำนวยการกองกลาง", "อำนวยการ ระดับต้น", "u2", "p04"],
    ["202", "นักจัดการงานทั่วไป", "ปฏิบัติการ", "u2", null],
    ["211", "เจ้าพนักงานธุรการ", "ชำนาญงาน", "u2a", "p05"],
    ["212", "เจ้าพนักงานธุรการ", "ปฏิบัติงาน", "u2a", null],
    ["221", "นักวิชาการพัสดุ", "ชำนาญการ", "u2b", "p12"],
    ["222", "นักวิชาการพัสดุ", "ปฏิบัติการ", "u2b", "p13"],
    ["301", "ผู้อำนวยการกองยุทธศาสตร์และแผนงาน", "อำนวยการ ระดับต้น", "u3", "p14"],
    ["302", "นักวิเคราะห์นโยบายและแผน", "ชำนาญการพิเศษ", "u3", "p06"],
    ["303", "นักวิเคราะห์นโยบายและแผน", "ปฏิบัติการ", "u3", "p07"],
    ["401", "ผู้อำนวยการศูนย์เทคโนโลยีสารสนเทศ", "อำนวยการ ระดับต้น", "u4", "p15"],
    ["402", "นักวิชาการคอมพิวเตอร์", "เชี่ยวชาญ", "u4", null],
    ["411", "นักวิชาการคอมพิวเตอร์", "ชำนาญการ", "u4a", "p08"],
    ["412", "นักวิชาการคอมพิวเตอร์", "ปฏิบัติการ", "u4a", null],
    ["413", "นักวิชาการคอมพิวเตอร์", "ปฏิบัติการ", "u4a", "p09"],
    ["421", "นักวิชาการคอมพิวเตอร์", "ชำนาญการ", "u4b", "p16"],
    ["422", "นักวิชาการคอมพิวเตอร์", "ปฏิบัติการ", "u4b", null],
    ["501", "นิติกร", "ชำนาญการพิเศษ", "u5", "p10"],
    ["502", "นิติกร", "ปฏิบัติการ", "u5", null],
    ["503", "นิติกร", "ปฏิบัติการ", "u5", "p11"],
];
//# sourceMappingURL=org.seed.js.map