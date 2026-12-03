"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Bootstrap only. Everything else is wired in app.module.ts.
require("reflect-metadata");
const node_path_1 = require("node:path");
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
const problem_filter_1 = require("./shared/http/problem.filter");
// One .env at the repo root serves the API, the web and compose.
try {
    process.loadEnvFile((0, node_path_1.resolve)(__dirname, "../../../.env"));
}
catch {
    // No .env: the defaults below and in prisma.config.ts point at the compose database.
}
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.disable("x-powered-by");
    app.setGlobalPrefix("api/v1");
    app.useGlobalFilters(new problem_filter_1.ProblemFilter());
    app.enableShutdownHooks();
    // A container platform gives the port as PORT and needs every interface (API_HOST is set in the Dockerfile).
    // On a workstation the API stays on loopback.
    const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3201);
    const host = process.env.API_HOST ?? "127.0.0.1";
    await app.listen(port, host);
    new common_1.Logger("bootstrap").log(`MOF-HR API listening on ${host} port ${port}, prefix /api/v1`);
}
bootstrap().catch((error) => {
    console.error("API failed to start", error);
    process.exit(1);
});
//# sourceMappingURL=main.js.map