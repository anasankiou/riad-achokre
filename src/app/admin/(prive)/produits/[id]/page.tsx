import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { produits } from "@/db/schema";
import { exigerAdmin } from "@/lib/session";
import { choixFormulaire } from "../donnees";
import { FormulaireProduit } from "../formulaire";

const colonnes = {
  id: produits.id, slug: produits.slug, nom: produits.nom, marque: produits.marque, contenance: produits.contenance,
  rayonId: produits.rayonId, sousRayon: produits.sousRayon, besoins: produits.besoins, prix: produits.prix,
  ancienPrix: produits.ancienPrix, disponible: produits.disponible, publie: produits.publie, vedette: produits.vedette,
  resume: produits.resume, description: produits.description, utilisation: produits.utilisation,
  forme: produits.forme, teinte: produits.teinte, imageId: produits.imageId,
};

export const metadata: Metadata = { title: "Modifier un produit" };

export default async function Page({ params }: PageProps<"/admin/produits/[id]">) {
  await exigerAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  const db = await getDb();
  const [[produit], choix] = await Promise.all([db.select(colonnes).from(produits).where(eq(produits.id, id)), choixFormulaire()]);
  if (!produit) notFound();
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-2xl">{produit.nom}</h1>
        {produit.publie && <a href={`/produit/${produit.slug}`} target="_blank" className="lien">Voir la fiche sur le site</a>}
      </div>
      <FormulaireProduit key={produit.id} produit={produit} {...choix} />
    </>
  );
}
