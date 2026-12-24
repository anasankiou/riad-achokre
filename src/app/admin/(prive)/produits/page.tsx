import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { produits, rayons } from "@/db/schema";
import { exigerAdmin } from "@/lib/session";
import { ListeProduits } from "./liste-produits";

export const metadata: Metadata = { title: "Produits" };

export default async function Page() {
  await exigerAdmin();
  const db = await getDb();
  const liste = await db
    .select({
      id: produits.id, nom: produits.nom, marque: produits.marque, contenance: produits.contenance, rayon: rayons.nom,
      prix: produits.prix, ancienPrix: produits.ancienPrix, disponible: produits.disponible, publie: produits.publie,
      forme: produits.forme, teinte: produits.teinte, imageId: produits.imageId,
    })
    .from(produits)
    .innerJoin(rayons, eq(rayons.id, produits.rayonId))
    .orderBy(asc(produits.marque), asc(produits.nom));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl">Produits</h1>
        <Link href="/admin/produits/nouveau" className="bouton">Ajouter un produit</Link>
      </div>
      <ListeProduits produits={liste} />
    </>
  );
}
