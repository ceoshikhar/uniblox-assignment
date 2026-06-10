import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Project root, resolved from this config file's location (ESM has no __dirname).
const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    resolve: {
        // Mirror the `@/*` -> `./*` alias from tsconfig.json so tests can import
        // domain code the same way the app does (e.g. `@/lib/money`).
        alias: { "@": root },
    },
    test: {
        // Core logic is pure and framework-agnostic, so a plain Node environment
        // (no DOM) is all we need.
        environment: "node",
    },
});
