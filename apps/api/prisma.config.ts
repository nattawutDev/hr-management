// Prisma 7: the datasource url lives here, not in schema.prisma.
// The fallback is the compose database, so generating the client never fails on a missing env var.
import { defineConfig } from "prisma/config"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? "postgresql://mofhr:mofhr_dev_only@localhost:5434/mofhr" },
})
