import "server-only";
import path from "node:path";
import * as schema from "./schema";
import type { DB } from "./types";

let dbPromise: Promise<DB> | null = null;

/**
 * DATABASE_URL set  -> Neon serverless Postgres (production / Vercel).
 * DATABASE_URL unset -> PGlite persisted to ./.pglite (local dev, zero setup).
 * Migrations are applied on first use in both cases.
 */
export function getDb(): Promise<DB> {
  // Forget a failed init (e.g. a cold-start network blip) so the next request retries.
  dbPromise ??= createDb().catch((err) => {
    dbPromise = null;
    throw err;
  });
  return dbPromise;
}

async function createDb(): Promise<DB> {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  if (process.env.DATABASE_URL) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    const { migrate } = await import("drizzle-orm/neon-http/migrator");
    const db = drizzle(neon(process.env.DATABASE_URL), { schema });
    await migrate(db, { migrationsFolder });
    const { seed } = await import("./seed");
    await seed(db as unknown as DB);
    return db as unknown as DB;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = drizzle(new PGlite(path.join(process.cwd(), ".pglite")), { schema });
  await migrate(db, { migrationsFolder });
  const { seed } = await import("./seed");
  await seed(db as unknown as DB);
  return db as unknown as DB;
}
