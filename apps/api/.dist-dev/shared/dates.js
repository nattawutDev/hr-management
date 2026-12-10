"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.iso = iso;
exports.toDate = toDate;
exports.addDays = addDays;
exports.today = today;
exports.daysBetween = daysBetween;
exports.thDate = thDate;
exports.beYear = beYear;
exports.addWorkingDays = addWorkingDays;
// Dates travel as ISO strings (YYYY-MM-DD) in the domain and the DTOs, and as DATE columns in the database.
function iso(d) {
    return d.toISOString().slice(0, 10);
}
function toDate(s) {
    return new Date(`${s}T00:00:00.000Z`);
}
function addDays(s, n) {
    const d = toDate(s);
    d.setUTCDate(d.getUTCDate() + n);
    return iso(d);
}
/** Today in the server's own time zone. */
function today() {
    const now = new Date();
    return iso(new Date(now.getTime() - now.getTimezoneOffset() * 60_000));
}
/** Whole days from `a` to `b` (negative when b is earlier). */
function daysBetween(a, b) {
    return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000);
}
const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
/** "2026-12-03" → "3 ธ.ค. 2569", for sentences the API writes (status lines, event logs). */
function thDate(s) {
    const [y, m, d] = s.split("-").map(Number);
    return `${d} ${MONTHS[(m ?? 1) - 1]} ${(y ?? 0) + 543}`;
}
/** Buddhist-era year of an ISO date. */
function beYear(s) {
    return Number(s.slice(0, 4)) + 543;
}
/** `n` working days after `s`: Saturdays and Sundays are stepped over. [mock] Public holidays are not known here. */
function addWorkingDays(s, n) {
    const d = toDate(s);
    for (let left = n; left > 0;) {
        d.setUTCDate(d.getUTCDate() + 1);
        const day = d.getUTCDay();
        if (day !== 0 && day !== 6)
            left -= 1;
    }
    return iso(d);
}
//# sourceMappingURL=dates.js.map