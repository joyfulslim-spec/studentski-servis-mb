/* Isti testi API na pravem PostgreSQL (kot na Renderju): zažene začasno bazo, požene vitest in bazo pobriše.
   Uporaba: npm run test:pg */
import EmbeddedPostgres from "embedded-postgres";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "ssmb-pg-"));
const port = 54329;
const pg = new EmbeddedPostgres({ databaseDir: dir, port, user: "test", password: "test", persistent: false, onLog: () => {} });
let koda = 1;
try {
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("ssmb");
  const r = spawnSync("npx vitest run tests/api", {
    stdio: "inherit", shell: true,
    env: { ...process.env, TEST_DATABASE_URL: `postgres://test:test@localhost:${port}/ssmb`, PGSSL: "off" },
  });
  koda = r.status ?? 1;
} finally {
  await pg.stop().catch(() => {});
  rmSync(dir, { recursive: true, force: true });
}
process.exit(koda);
