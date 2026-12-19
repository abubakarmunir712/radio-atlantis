import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { env } from "@/lib/env";
import * as schema from "./schema";
import { seed } from "./seed";

export type Db = BetterSQLite3Database<typeof schema>;

const globalForDb = globalThis as unknown as { __radioDb?: Db };

function open(): Db {
  const { dataDir, dbPath } = env();
  fs.mkdirSync(dataDir, { recursive: true });
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  sqlite.pragma("synchronous = NORMAL");

  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(/*turbopackIgnore: true*/ process.cwd(), "drizzle") });
  seed(db);
  return db;
}

/** Lazily opened singleton. First call runs migrations and the first-run seed. */
export function db(): Db {
  if (!globalForDb.__radioDb) globalForDb.__radioDb = open();
  return globalForDb.__radioDb;
}

export { schema };
