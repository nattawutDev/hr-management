"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fullTitle = exports.OrgService = exports.OrgModule = void 0;
// Public surface of the org module. Other modules import from here and nowhere deeper.
var org_module_1 = require("./org.module");
Object.defineProperty(exports, "OrgModule", { enumerable: true, get: function () { return org_module_1.OrgModule; } });
var org_service_1 = require("./org.service");
Object.defineProperty(exports, "OrgService", { enumerable: true, get: function () { return org_service_1.OrgService; } });
Object.defineProperty(exports, "fullTitle", { enumerable: true, get: function () { return org_service_1.fullTitle; } });
//# sourceMappingURL=index.js.map