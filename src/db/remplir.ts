import { slugifier } from "@/lib/recherche";
import { REGLAGES_PAR_DEFAUT } from "@/lib/reglages";
import type { Db } from "./index";
import { PRODUITS_DEMO, RAYONS_DEMO } from "./demo";
import { produits, rayons, reglages } from "./schema";

/** Ajoute le catalogue de démonstration, uniquement si la base est vide. */
export async function remplir(db: Db): Promise<boolean> {
  const existant = await db.select({ id: rayons.id }).from(rayons).limit(1);
  if (existant.length > 0) return false;
  const crees = await db
    .insert(rayons)
    .values(RAYONS_DEMO.map((r, position) => ({ ...r, position })))
    .returning({ id: rayons.id, slug: rayons.slug });
  const idParSlug = new Map(crees.map((r) => [r.slug, r.id]));
  await db.insert(produits).values(
    PRODUITS_DEMO.map(({ rayon, ...p }) => ({
      ...p,
      slug: slugifier(`${p.marque} ${p.nom} ${p.contenance}`),
      rayonId: idParSlug.get(rayon)!,
    })),
  );
  await db.insert(reglages).values({ id: 1, valeurs: REGLAGES_PAR_DEFAUT }).onConflictDoNothing();
  return true;
}
