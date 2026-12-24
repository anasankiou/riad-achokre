import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const memoire = globalThis as unknown as { baseRiad?: Promise<Db> };

/** En ligne : Neon (DATABASE_URL). En local sans configuration : Postgres embarqué dans .data/. */
export function getDb(): Promise<Db> {
  if (!memoire.baseRiad) {
    memoire.baseRiad = ouvrir().catch((erreur) => {
      memoire.baseRiad = undefined;
      throw erreur;
    });
  }
  return memoire.baseRiad;
}

async function ouvrir(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const [{ neon }, { drizzle }] = await Promise.all([
      import("@neondatabase/serverless"),
      import("drizzle-orm/neon-http"),
    ]);
    return drizzle(neon(url), { schema }) as unknown as Db;
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL est absente : ajoutez l'adresse de la base Postgres dans les variables du projet.");
  }
  const { ouvrirBaseLocale } = await import("./locale");
  return ouvrirBaseLocale();
}
