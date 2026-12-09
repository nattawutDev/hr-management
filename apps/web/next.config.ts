import path from "node:path"
import type { NextConfig } from "next"

// The pnpm workspace root: without it Turbopack takes apps/web as the project root and misses
// packages hoisted to the monorepo's node_modules.
const monorepoRoot = path.join(__dirname, "../..")

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // A check build can go to another folder (NEXT_DIST_DIR=.next-check), so it never swaps the files under a live
  // `pnpm serve` (which serves .next). Unset, the output stays in .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The Docker image runs the standalone server (apps/web/Dockerfile sets this). `pnpm serve` on a
  // workstation keeps the normal output, because `next start` does not serve a standalone build.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
  images: { unoptimized: true },
  devIndicators: false,
}

export default nextConfig
