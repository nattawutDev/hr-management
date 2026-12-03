"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STATUS = exports.ProfileService = exports.ProfileModule = void 0;
// Public surface of the profile module. Other modules import from here and nowhere deeper.
var profile_module_1 = require("./profile.module");
Object.defineProperty(exports, "ProfileModule", { enumerable: true, get: function () { return profile_module_1.ProfileModule; } });
var profile_service_1 = require("./profile.service");
Object.defineProperty(exports, "ProfileService", { enumerable: true, get: function () { return profile_service_1.ProfileService; } });
Object.defineProperty(exports, "STATUS", { enumerable: true, get: function () { return profile_service_1.STATUS; } });
//# sourceMappingURL=index.js.map