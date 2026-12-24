import "server-only";
import { and, asc, desc, eq, gt, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import { produits, rayons, reglages } from "@/db/schema";
import { slugifier } from "./recherche";
import { REGLAGES_PAR_DEFAUT, type Reglages } from "./reglages";

/**
 * Lectures publiques. Tout est mis en cache et rafraîchi quand le gérant
 * enregistre une modification (voir ETIQUETTE dans les actions du backoffice).
 */
export const ETIQUETTE = { catalogue: "catalogue", reglages: "reglages" } as const;

const DUREE = { stale: 300, revalidate: 86_400, expire: 31_536_000 };

const colonnesCarte = {
  id: produits.id,
  slug: produits.slug,
  nom: produits.nom,
  marque: produits.marque,
  contenance: produits.contenance,
  rayon: rayons.nom,
  rayonSlug: rayons.slug,
  sousRayon: produits.sousRayon,
  prix: produits.prix,
  ancienPrix: produits.ancienPrix,
  disponible: produits.disponible,
  forme: produits.forme,
  teinte: produits.teinte,
  imageId: produits.imageId,
};

export type ProduitCarte = {
  id: number;
  slug: string;
  nom: string;
  marque: string;
  contenance: string;
  rayon: string;
  rayonSlug: string;
  sousRayon: string | null;
  prix: number;
  ancienPrix: number | null;
  disponible: boolean;
  forme: string;
  teinte: string;
  imageId: string | null;
};

const enPromotion = and(isNotNull(produits.ancienPrix), gt(produits.ancienPrix, produits.prix));
const ordre = [desc(produits.disponible), desc(produits.vedette), asc(produits.marque), asc(produits.nom)];

export async function getReglages(): Promise<Reglages> {
  "use cache";
  cacheLife(DUREE);
  cacheTag(ETIQUETTE.reglages);
  const db = await getDb();
  const [ligne] = await db.select().from(reglages).where(eq(reglages.id, 1));
  return { ...REGLAGES_PAR_DEFAUT, ...ligne?.valeurs };
}

export async function getRayons() {
  "use cache";
  cacheLife(DUREE);
  cacheTag(ETIQUETTE.catalogue);
  const db = await getDb();
  return db.select().from(rayons).orderBy(asc(rayons.position), asc(rayons.id));
}

type Filtre =
  | { type: "tout" }
  | { type: "vedettes"; limite: number }
  | { type: "promotions"; limite?: number }
  | { type: "rayon"; slug: string }
  | { type: "besoin"; slug: string };

export async function getProduits(filtre: Filtre): Promise<ProduitCarte[]> {
  "use cache";
  cacheLife(DUREE);
  cacheTag(ETIQUETTE.catalogue);
  const db = await getDb();
  const condition =
    filtre.type === "vedettes" ? and(eq(produits.vedette, true), eq(produits.disponible, true))
    : filtre.type === "promotions" ? enPromotion
    : filtre.type === "rayon" ? eq(rayons.slug, filtre.slug)
    : filtre.type === "besoin" ? sql`${filtre.slug} = any(${produits.besoins})`
    : undefined;
  const requete = db
    .select(colonnesCarte)
    .from(produits)
    .innerJoin(rayons, eq(rayons.id, produits.rayonId))
    .where(and(eq(produits.publie, true), condition))
    .orderBy(...ordre)
    .$dynamic();
  return "limite" in filtre && filtre.limite ? requete.limit(filtre.limite) : requete;
}

export async function getProduit(slug: string) {
  "use cache";
  cacheLife(DUREE);
  cacheTag(ETIQUETTE.catalogue);
  const db = await getDb();
  const [produit] = await db
    .select({
      ...colonnesCarte,
      resume: produits.resume,
      description: produits.description,
      utilisation: produits.utilisation,
    })
    .from(produits)
    .innerJoin(rayons, eq(rayons.id, produits.rayonId))
    .where(and(eq(produits.slug, slug), eq(produits.publie, true)));
  return produit ?? null;
}

/** Même sous-rayon d'abord, puis le reste du rayon. */
export async function getProduitsProches(id: number, rayonSlug: string, sousRayon: string | null) {
  "use cache";
  cacheLife(DUREE);
  cacheTag(ETIQUETTE.catalogue);
  const db = await getDb();
  return db
    .select(colonnesCarte)
    .from(produits)
    .innerJoin(rayons, eq(rayons.id, produits.rayonId))
    .where(and(eq(produits.publie, true), eq(produits.disponible, true), eq(rayons.slug, rayonSlug), ne(produits.id, id)))
    .orderBy(desc(sql`${produits.sousRayon} is not distinct from ${sousRayon}`), desc(produits.vedette), asc(produits.nom))
    .limit(4);
}

export async function getMarques() {
  "use cache";
  cacheLife(DUREE);
  cacheTag(ETIQUETTE.catalogue);
  const db = await getDb();
  const lignes = await db
    .select({ nom: produits.marque, total: sql<number>`count(*)::int` })
    .from(produits)
    .where(eq(produits.publie, true))
    .groupBy(produits.marque);
  return lignes
    .map((m) => ({ ...m, slug: slugifier(m.nom) }))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}

export async function getProduitsMarque(slug: string) {
  "use cache";
  cacheLife(DUREE);
  cacheTag(ETIQUETTE.catalogue);
  const noms = (await getMarques()).filter((m) => m.slug === slug).map((m) => m.nom);
  if (noms.length === 0) return null;
  const db = await getDb();
  const liste: ProduitCarte[] = await db
    .select(colonnesCarte)
    .from(produits)
    .innerJoin(rayons, eq(rayons.id, produits.rayonId))
    .where(and(eq(produits.publie, true), inArray(produits.marque, noms)))
    .orderBy(...ordre);
  return { nom: noms[0], produits: liste };
}

export async function getSlugsProduits() {
  "use cache";
  cacheLife(DUREE);
  cacheTag(ETIQUETTE.catalogue);
  const db = await getDb();
  return db
    .select({ slug: produits.slug, modifieLe: produits.modifieLe })
    .from(produits)
    .where(eq(produits.publie, true));
}
