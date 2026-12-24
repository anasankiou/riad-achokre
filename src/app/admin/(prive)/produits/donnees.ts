import "server-only";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { produits, rayons } from "@/db/schema";

export async function choixFormulaire() {
  const db = await getDb();
  const [listeRayons, marques] = await Promise.all([
    db.select({ id: rayons.id, nom: rayons.nom, sousRayons: rayons.sousRayons }).from(rayons).orderBy(asc(rayons.position), asc(rayons.id)),
    db.selectDistinct({ marque: produits.marque }).from(produits).orderBy(asc(produits.marque)),
  ]);
  return { rayons: listeRayons, marques: marques.map((m) => m.marque) };
}
