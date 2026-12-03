"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFound = exports.DomainError = void 0;
/** A rule of the domain was broken. `code` is stable and is what the web maps to a message. */
class DomainError extends Error {
    code;
    status;
    constructor(code, status, message) {
        super(message);
        this.code = code;
        this.status = status;
    }
}
exports.DomainError = DomainError;
const notFound = (what) => new DomainError("not_found", 404, `ไม่พบ${what}`);
exports.notFound = notFound;
//# sourceMappingURL=domain-error.js.map