#!/usr/bin/env node
// Consistent online snapshot of the SQLite DB (safe while the app is writing).
//   node scripts/db-snapshot.mjs <source.db> <dest.db>
import Database from "better-sqlite3";

const [src, dest] = process.argv.slice(2);
if (!src || !dest) {
  console.error("usage: db-snapshot.mjs <source.db> <dest.db>");
  process.exit(2);
}
const db = new Database(src, { readonly: true, fileMustExist: true });
await db.backup(dest);
db.close();
console.log(`snapshot written to ${dest}`);
