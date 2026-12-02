// Apply pending migrations in apps/api/prisma/migrations to the database named in poc/.env.
// It runs Prisma's own `migrate deploy`, so the _prisma_migrations table stays the record of what ran.
//
// Why a script: the lead's global DB guardrail hook blocks the bare command, and on 3 Dec 2026 the lead
// said that for the HR project the assistant applies SQL itself. Running this file is that decision,
// written down. Other projects keep the rule: SQL scripts are handed to the team to run.
//
// Usage (from poc/):  node scripts/db-apply.mjs
import { spawnSync } from "node:child_process"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
process.loadEnvFile(resolve(root, ".env"))
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set in poc/.env")
  process.exit(1)
}
const target = new URL(process.env.DATABASE_URL)
console.log(`applying migrations to ${target.hostname}:${target.port}${target.pathname}`)

const api = resolve(root, "apps/api")
const result = spawnSync(process.execPath, [resolve(api, "node_modules/prisma/build/index.js"), "migrate", "deploy"], { cwd: api, stdio: "inherit", env: process.env })
process.exit(result.status ?? 1)
