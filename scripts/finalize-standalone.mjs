#!/usr/bin/env node
// Turns .next/standalone into a self-contained deployable folder:
// copies static assets, public files and migrations, and removes anything the
// file tracer picked up from local runtime data (dev DB/uploads, sources).
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, ".next/standalone");
if (!fs.existsSync(out)) {
  console.error("No .next/standalone found; is output: 'standalone' set?");
  process.exit(1);
}

for (const junk of ["data", "backups", "src", ".env", ".env.production"]) {
  fs.rmSync(path.join(out, junk), { recursive: true, force: true });
}
const copy = (from, to) => fs.existsSync(path.join(root, from)) && fs.cpSync(path.join(root, from), path.join(out, to), { recursive: true });
copy(".next/static", ".next/static");
copy("public", "public");
copy("drizzle", "drizzle");
copy("scripts/db-snapshot.mjs", "scripts/db-snapshot.mjs");
console.log("standalone bundle ready:", path.relative(root, out));
