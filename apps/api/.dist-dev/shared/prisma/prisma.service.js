"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrismaService = void 0;
const common_1 = require("@nestjs/common");
const adapter_pg_1 = require("@prisma/adapter-pg");
const client_1 = require("../../generated/prisma/client");
/** The only place a Prisma client is created. Repositories are the only callers. */
let PrismaService = class PrismaService extends client_1.PrismaClient {
    constructor() {
        // The database may be a long round trip away (Railway: ~200 ms per query, ~800 ms to open a connection),
        // so connections stay open between requests instead of closing after the default ten idle seconds.
        super({
            adapter: new adapter_pg_1.PrismaPg({ connectionString: process.env.DATABASE_URL ?? "postgresql://mofhr:mofhr_dev_only@localhost:5434/mofhr", max: 10, idleTimeoutMillis: 30 * 60_000, keepAlive: true }),
        });
    }
    async onModuleInit() {
        await this.$connect();
        // Open a handful of connections now, so the first page does not pay for them.
        await Promise.all(Array.from({ length: 6 }, () => this.$queryRaw `SELECT 1`));
    }
    async onModuleDestroy() {
        await this.$disconnect();
    }
};
exports.PrismaService = PrismaService;
exports.PrismaService = PrismaService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], PrismaService);
//# sourceMappingURL=prisma.service.js.map