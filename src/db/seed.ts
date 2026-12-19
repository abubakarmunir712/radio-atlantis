import { count } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { hashPassword } from "@/lib/auth/password";
import { env } from "@/lib/env";
import * as schema from "./schema";

/** Idempotent first-run seed: admin account from env and a starter About page. */
export function seed(db: BetterSQLite3Database<typeof schema>) {
  const [{ n: userCount }] = db.select({ n: count() }).from(schema.users).all();
  if (userCount === 0) {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = env();
    if (ADMIN_EMAIL && ADMIN_PASSWORD) {
      if (ADMIN_PASSWORD.length < 10) {
        console.warn("[seed] ADMIN_PASSWORD must be at least 10 characters; admin not created.");
      } else {
        db.insert(schema.users)
          .values({ email: ADMIN_EMAIL.trim().toLowerCase(), passwordHash: hashPassword(ADMIN_PASSWORD) })
          .run();
        console.info(`[seed] Created admin account ${ADMIN_EMAIL}`);
      }
    } else {
      console.warn("[seed] No admin exists. Set ADMIN_EMAIL and ADMIN_PASSWORD and restart.");
    }
  }

  const [{ n: pageCount }] = db.select({ n: count() }).from(schema.pages).all();
  if (pageCount === 0) {
    db.insert(schema.pages)
      .values({
        slug: "about",
        title: "About us",
        contentHtml:
          "<p>Tell your listeners who you are. Edit this page in the admin panel under <strong>Pages</strong>.</p>",
        showInNav: true,
      })
      .run();
  }
}
