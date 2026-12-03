"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.iso = iso;
exports.toDate = toDate;
exports.addDays = addDays;
exports.today = today;
exports.beYear = beYear;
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
/** Buddhist-era year of an ISO date. */
function beYear(s) {
    return Number(s.slice(0, 4)) + 543;
}
//# sourceMappingURL=dates.js.map