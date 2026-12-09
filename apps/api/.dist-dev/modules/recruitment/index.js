"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpecialService = exports.ExamService = exports.RecruitmentService = exports.RecruitmentModule = void 0;
// Public surface of the recruitment module. Other modules import from here and nowhere deeper.
var recruitment_module_1 = require("./recruitment.module");
Object.defineProperty(exports, "RecruitmentModule", { enumerable: true, get: function () { return recruitment_module_1.RecruitmentModule; } });
var recruitment_service_1 = require("./recruitment.service");
Object.defineProperty(exports, "RecruitmentService", { enumerable: true, get: function () { return recruitment_service_1.RecruitmentService; } });
var exam_service_1 = require("./channels/exam.service");
Object.defineProperty(exports, "ExamService", { enumerable: true, get: function () { return exam_service_1.ExamService; } });
var special_service_1 = require("./channels/special.service");
Object.defineProperty(exports, "SpecialService", { enumerable: true, get: function () { return special_service_1.SpecialService; } });
//# sourceMappingURL=index.js.map