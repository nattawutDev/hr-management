import { Injectable, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient, type Prisma } from "../../generated/prisma/client"

/** A transaction handle. Services pass it down so one request's writes commit or roll back together. */
export type Tx = Prisma.TransactionClient

/** The only place a Prisma client is created. Repositories are the only callers. */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // The database may be a long round trip away (Railway: ~200 ms per query, ~800 ms to open a connection),
    // so connections stay open between requests instead of closing after the default ten idle seconds.
    super({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "postgresql://mofhr:mofhr_dev_only@localhost:5434/mofhr", max: 10, idleTimeoutMillis: 30 * 60_000, keepAlive: true }),
    })
  }
  async onModuleInit(): Promise<void> {
    await this.$connect()
    // Open a handful of connections now, so the first page does not pay for them.
    await Promise.all(Array.from({ length: 6 }, () => this.$queryRaw`SELECT 1`))
  }
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect()
  }
}
