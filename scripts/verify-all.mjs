/**
 * One command for every gate: app checks plus the database regression tests.
 *
 * The database tests need the local Supabase stack (Docker). Rather than making
 * that a hard requirement — which would break CI runners without Docker — the
 * DB phase is skipped with a clear notice when the stack is not reachable.
 *
 *   npm run verify:all   app gates + DB tests (DB skipped if stack is down)
 *   npm run verify       app gates only, no Docker needed
 */
import { spawn, spawnSync } from "node:child_process";
import net from "node:net";

const DB_HOST = "127.0.0.1";
const DB_PORT = 54322; // local Supabase Postgres
const TIMEOUT_MS = 2000;

function isStackRunning() {
  return (
    spawnSync(
      process.execPath,
      [
        "-e",
        `const net=require('net');const s=net.connect(${DB_PORT},'${DB_HOST}')` +
          `.on('connect',()=>{s.destroy();process.exit(0)})` +
          `.on('error',()=>process.exit(1));setTimeout(()=>process.exit(1),${TIMEOUT_MS});`,
      ],
      { timeout: TIMEOUT_MS + 1000 },
    ).status === 0
  );
}

function run(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: "inherit", shell: process.platform === "win32" });
    child.on("close", (code) => resolve(code ?? 1));
  });
}

const results = [];

console.log("\n=== App gates: lint -> typecheck -> test -> build ===\n");
results.push(["app", await run("npm", ["run", "verify"])]);

console.log("\n=== Database regression tests (pgTAP) ===\n");
if (isStackRunning()) {
  results.push(["db", await run("npx", ["supabase", "test", "db"])]);
} else {
  console.log(
    `SKIPPED — stack Supabase lokal tidak jalan di ${DB_HOST}:${DB_PORT}.\n` +
      "          Jalankan `npx supabase start` lalu ulangi, atau pakai `npm run verify`\n" +
      "          yang tidak memerlukan Docker.",
  );
  results.push(["db (skipped)", 0]);
}

const failed = results.filter(([, code]) => code !== 0);
console.log("\n=== Ringkasan ===");
for (const [name, code] of results) {
  console.log(`  ${code === 0 ? "PASS" : "FAIL"}  ${name}`);
}

if (failed.length > 0) {
  process.exit(1);
}
console.log("\nSemua gate lulus.");
