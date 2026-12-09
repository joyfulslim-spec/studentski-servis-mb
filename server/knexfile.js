const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
const migrations = { directory: path.join(__dirname, "migrations") };
const seeds = { directory: path.join(__dirname, "seeds") };
const sqliteFile = process.env.DB_FILE || path.join(__dirname, "..", "data", "dev.sqlite3");
if (!process.env.DATABASE_URL && sqliteFile !== ":memory:")
  require("node:fs").mkdirSync(path.dirname(sqliteFile), { recursive: true });

module.exports = process.env.DATABASE_URL
  ? { client: "pg", migrations, seeds,
      connection: { connectionString: process.env.DATABASE_URL,
                    ssl: process.env.PGSSL === "off" ? false : { rejectUnauthorized: false } } }
  : { client: "better-sqlite3", useNullAsDefault: true, migrations, seeds,
      connection: { filename: sqliteFile },
      // SQLite privzeto ne preverja tujih ključev: brez tega ON DELETE CASCADE ne deluje
      pool: { afterCreate: (conn, done) => { conn.pragma("foreign_keys = ON"); done(); } } };
