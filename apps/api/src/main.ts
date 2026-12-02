// Bootstrap only. Everything else is wired in app.module.ts.
import "reflect-metadata"
import { resolve } from "node:path"
import { Logger } from "@nestjs/common"
import { NestFactory } from "@nestjs/core"
import type { NestExpressApplication } from "@nestjs/platform-express"
import { AppModule } from "./app.module"
import { ProblemFilter } from "./shared/http/problem.filter"

// One .env at the repo root serves the API, the web and compose.
try {
  process.loadEnvFile(resolve(__dirname, "../../../.env"))
} catch {
  // No .env: the defaults below and in prisma.config.ts point at the compose database.
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)
  app.disable("x-powered-by")
  app.setGlobalPrefix("api/v1")
  app.useGlobalFilters(new ProblemFilter())
  app.enableShutdownHooks()
  // A container platform gives the port as PORT and needs every interface (API_HOST is set in the Dockerfile).
  // On a workstation the API stays on loopback.
  const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3201)
  const host = process.env.API_HOST ?? "127.0.0.1"
  await app.listen(port, host)
  new Logger("bootstrap").log(`MOF-HR API listening on ${host} port ${port}, prefix /api/v1`)
}

bootstrap().catch((error: unknown) => {
  console.error("API failed to start", error)
  process.exit(1)
})
