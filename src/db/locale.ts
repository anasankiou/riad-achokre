import { mkdirSync } from "node:fs";
import type { Db } from "./index";
import { remplir } from "./remplir";
import * as schema from "./schema";

/**
 * Postgres embarqué pour le développement. Pendant « next build », plusieurs
 * processus travaillent en parallèle : chacun reçoit alors sa base en mémoire.
 */
export async function ouvrirBaseLocale(): Promise<Db> {
  const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("drizzle-orm/pglite"),
    import("drizzle-orm/pglite/migrator"),
  ]);
  const enMemoire = process.env.NEXT_PHASE === "phase-production-build" || process.env.BASE_EN_MEMOIRE === "1";
  if (!enMemoire) mkdirSync(".data", { recursive: true });
  const db = drizzle(new PGlite(enMemoire ? undefined : ".data/pg"), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  const base = db as unknown as Db;
  await remplir(base);
  return base;
}
