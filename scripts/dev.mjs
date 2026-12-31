// Local copy with its own database: node scripts/dev.mjs [port]. The key is "dev".
import { spawn, spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";

const port = process.argv[2] || "4410";
if (!existsSync("target/edge.wasm") || !existsSync("dist/panel/index.html")) spawnSync("bash", ["scripts/build.sh"], { stdio: "inherit" });
if (!existsSync(".dev.vars")) writeFileSync(".dev.vars", "PULSO_KEY=dev\n");
const run = (f, args) => f(`pnpm exec wrangler ${args}`, { stdio: "inherit", shell: true });
if (run(spawnSync, "d1 migrations apply DB --local").status) process.exit(1);
run(spawn, `dev --port ${port} --var CANONICAL_HOST:127.0.0.1`).on("exit", (c) => process.exit(c ?? 0));
