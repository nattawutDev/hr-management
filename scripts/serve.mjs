// Run the built API and web together for a demo. Stop both with Ctrl+C.
// Build first:  pnpm build        Then:  pnpm serve        Open:  http://localhost:3200
import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
try {
  process.loadEnvFile(resolve(root, ".env"))
} catch {
  console.error("poc/.env not found. Copy .env.example to .env and set DATABASE_URL.")
  process.exit(1)
}
const api = resolve(root, "apps/api")
const web = resolve(root, "apps/web")
if (!existsSync(resolve(api, "dist/main.js")) || !existsSync(resolve(web, ".next"))) {
  console.error("Nothing built yet. Run `pnpm build` in poc/ first.")
  process.exit(1)
}

const webPort = process.env.WEB_PORT ?? "3200"
const children = [
  spawn(process.execPath, ["dist/main"], { cwd: api, stdio: "inherit", env: process.env }),
  spawn(process.execPath, [resolve(web, "node_modules/next/dist/bin/next"), "start", "--port", webPort], { cwd: web, stdio: "inherit", env: process.env }),
]
let stopping = false
function stop(code) {
  if (stopping) return
  stopping = true
  for (const child of children) child.kill("SIGTERM")
  process.exit(code)
}
for (const child of children) child.on("exit", (code) => stop(code ?? 1))
process.on("SIGINT", () => stop(0))
process.on("SIGTERM", () => stop(0))
console.log(`MOF-HR POC: web http://localhost:${webPort}  ·  API http://127.0.0.1:${process.env.API_PORT ?? "3201"}/api/v1`)
