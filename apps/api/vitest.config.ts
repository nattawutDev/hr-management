// Unit tests sit beside the code (*.spec.ts). SWC keeps decorator metadata so Nest DI works in tests.
import swc from "unplugin-swc"
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: { include: ["src/**/*.spec.ts"], environment: "node" },
  plugins: [
    swc.vite({
      module: { type: "es6" },
      jsc: { target: "es2022", parser: { syntax: "typescript", decorators: true }, transform: { legacyDecorator: true, decoratorMetadata: true } },
    }),
  ],
})
