/** Crée les tables sur Neon et ajoute le catalogue de démonstration si la base est vide. */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";
import type { Db } from "../src/db";
import { remplir } from "../src/db/remplir";
import * as schema from "../src/db/schema";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL est absente. Ajoutez-la dans .env.local.");
  const db = drizzle(neon(url), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  const ajoute = await remplir(db as unknown as Db);
  console.log(ajoute ? "Tables créées et catalogue de démonstration ajouté." : "Tables à jour, données existantes conservées.");
}

main().catch((erreur) => {
  console.error(erreur);
  process.exit(1);
});
