"use server";

import { createHash } from "node:crypto";
import { and, asc, eq, like, notInArray } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, type Db } from "@/db";
import { commandes, images, produits, rayons, reglages } from "@/db/schema";
import { ETIQUETTE } from "@/lib/catalogue";
import { STATUTS, type Statut } from "@/lib/commande";
import { lirePrix } from "@/lib/prix";
import { schemaProduit, type SaisieProduit } from "@/lib/produit-form";
import { lireSousRayons, renommages } from "@/lib/rayons";
import { slugifier } from "@/lib/recherche";
import type { Reglages } from "@/lib/reglages";
import { exigerAdmin } from "@/lib/session";
import { normaliserTelephone } from "@/lib/whatsapp";

export type Reponse = { ok: true } | { ok: false; erreurs: Record<string, string> };

const refus = (champ: string, message: string): Reponse => ({ ok: false, erreurs: { [champ]: message } });

function erreursDe(erreur: z.ZodError): Reponse {
  const erreurs: Record<string, string> = {};
  for (const { path, message } of erreur.issues) erreurs[String(path[0])] ??= message;
  return { ok: false, erreurs };
}

const entier = (v: unknown) => z.number().int().positive().parse(v);

// ---------- Commandes

export async function changerStatut(id: number, statut: Statut) {
  await exigerAdmin();
  const db = await getDb();
  await db.update(commandes).set({ statut: z.enum(STATUTS).parse(statut) }).where(eq(commandes.id, entier(id)));
  refresh();
}

export async function supprimerCommande(id: number) {
  await exigerAdmin();
  const db = await getDb();
  await db.delete(commandes).where(eq(commandes.id, entier(id)));
  refresh();
}

// ---------- Produits

/** Réglages rapides depuis la liste : prix, stock, visibilité. */
export async function reglerProduit(
  id: number,
  changement: { prix: string } | { disponible: boolean } | { publie: boolean },
): Promise<Reponse> {
  await exigerAdmin();
  const db = await getDb();
  let valeurs: { prix: number } | { disponible: boolean } | { publie: boolean };
  if ("prix" in changement) {
    const prix = lirePrix(String(changement.prix));
    if (!prix) return refus("prix", "Prix invalide. Exemple : 179 ou 179,50.");
    valeurs = { prix };
  } else if ("disponible" in changement) valeurs = { disponible: changement.disponible === true };
  else valeurs = { publie: changement.publie === true };
  await db.update(produits).set({ ...valeurs, modifieLe: new Date() }).where(eq(produits.id, entier(id)));
  updateTag(ETIQUETTE.catalogue);
  return { ok: true };
}

export async function enregistrerProduit(id: number | null, saisie: SaisieProduit): Promise<Reponse> {
  await exigerAdmin();
  const lecture = schemaProduit.safeParse(saisie);
  if (!lecture.success) return erreursDe(lecture.error);
  const { photo, ...valeurs } = lecture.data;
  const db = await getDb();

  const [rayon] = await db.select({ sousRayons: rayons.sousRayons }).from(rayons).where(eq(rayons.id, valeurs.rayonId));
  if (!rayon) return refus("rayonId", "Choisissez un rayon.");
  if (valeurs.sousRayon && !rayon.sousRayons.includes(valeurs.sousRayon)) valeurs.sousRayon = null;

  const imageId = photo ? await garderPhoto(db, photo) : photo;
  if (id === null) {
    const slug = await adresseLibre(db, slugifier(`${valeurs.marque} ${valeurs.nom} ${valeurs.contenance}`) || "produit");
    await db.insert(produits).values({ ...valeurs, slug, imageId });
  } else {
    // L'adresse de la fiche ne change pas : les liens déjà partagés restent valables.
    const [avant] = await db.select({ imageId: produits.imageId }).from(produits).where(eq(produits.id, entier(id)));
    if (!avant) return refus("nom", "Ce produit a été supprimé entre-temps.");
    await db
      .update(produits)
      .set({ ...valeurs, ...(imageId !== undefined && { imageId }), modifieLe: new Date() })
      .where(eq(produits.id, id));
    if (imageId !== undefined && avant.imageId !== imageId) await retirerPhotoInutile(db, avant.imageId);
  }
  updateTag(ETIQUETTE.catalogue);
  redirect("/admin/produits");
}

export async function supprimerProduit(id: number) {
  await exigerAdmin();
  const db = await getDb();
  const [supprime] = await db.delete(produits).where(eq(produits.id, entier(id))).returning({ imageId: produits.imageId });
  await retirerPhotoInutile(db, supprime?.imageId ?? null);
  updateTag(ETIQUETTE.catalogue);
  redirect("/admin/produits");
}

async function adresseLibre(db: Db, base: string): Promise<string> {
  const pris = new Set((await db.select({ slug: produits.slug }).from(produits).where(like(produits.slug, `${base}%`))).map((p) => p.slug));
  if (!pris.has(base)) return base;
  let n = 2;
  while (pris.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

async function garderPhoto(db: Db, photo: { grande: string; vignette: string }): Promise<string> {
  const [entete, grande] = photo.grande.split(",");
  const vignette = photo.vignette.split(",")[1];
  const id = createHash("sha256").update(grande).digest("hex").slice(0, 32);
  await db.insert(images).values({ id, type: entete.slice(5, entete.indexOf(";")), grande, vignette }).onConflictDoNothing();
  return id;
}

async function retirerPhotoInutile(db: Db, imageId: string | null) {
  if (!imageId) return;
  if ((await db.$count(produits, eq(produits.imageId, imageId))) === 0) await db.delete(images).where(eq(images.id, imageId));
}

// ---------- Rayons

const schemaRayon = z.object({
  nom: z.string().trim().min(2, "Indiquez le nom du rayon.").max(40, "40 caractères au maximum."),
  description: z.string().trim().max(200, "200 caractères au maximum."),
  sousRayons: z.string().transform(lireSousRayons),
});

export async function enregistrerRayon(id: number | null, saisie: { nom: string; description: string; sousRayons: string }): Promise<Reponse> {
  await exigerAdmin();
  const lecture = schemaRayon.safeParse(saisie);
  if (!lecture.success) return erreursDe(lecture.error);
  const valeurs = lecture.data;
  const db = await getDb();
  if (id === null) {
    const slug = slugifier(valeurs.nom);
    const existants = await db.select({ slug: rayons.slug, position: rayons.position }).from(rayons);
    if (!slug || existants.some((r) => r.slug === slug)) return refus("nom", "Un rayon porte déjà ce nom.");
    await db.insert(rayons).values({ ...valeurs, slug, position: Math.max(0, ...existants.map((r) => r.position)) + 1 });
  } else {
    const [avant] = await db.select().from(rayons).where(eq(rayons.id, entier(id)));
    if (!avant) return refus("nom", "Ce rayon a été supprimé entre-temps.");
    await db.update(rayons).set(valeurs).where(eq(rayons.id, id));
    for (const [ancien, nouveau] of renommages(avant.sousRayons, valeurs.sousRayons)) {
      await db.update(produits).set({ sousRayon: nouveau }).where(and(eq(produits.rayonId, id), eq(produits.sousRayon, ancien)));
    }
    await db
      .update(produits)
      .set({ sousRayon: null })
      .where(and(eq(produits.rayonId, id), valeurs.sousRayons.length ? notInArray(produits.sousRayon, valeurs.sousRayons) : undefined));
  }
  updateTag(ETIQUETTE.catalogue);
  return { ok: true };
}

export async function deplacerRayon(id: number, sens: -1 | 1) {
  await exigerAdmin();
  const db = await getDb();
  const liste = await db.select({ id: rayons.id }).from(rayons).orderBy(asc(rayons.position), asc(rayons.id));
  const i = liste.findIndex((r) => r.id === id);
  const j = i + (sens === 1 ? 1 : -1);
  if (i < 0 || j < 0 || j >= liste.length) return;
  [liste[i], liste[j]] = [liste[j], liste[i]];
  await Promise.all(liste.map((r, position) => db.update(rayons).set({ position }).where(eq(rayons.id, r.id))));
  updateTag(ETIQUETTE.catalogue);
}

export async function supprimerRayon(id: number): Promise<Reponse> {
  await exigerAdmin();
  const db = await getDb();
  const reste = await db.$count(produits, eq(produits.rayonId, entier(id)));
  if (reste > 0) return refus("nom", `Ce rayon contient encore ${reste} produit${reste > 1 ? "s" : ""}. Déplacez-les d’abord.`);
  if ((await db.$count(rayons)) <= 1) return refus("nom", "Gardez au moins un rayon.");
  await db.delete(rayons).where(eq(rayons.id, id));
  updateTag(ETIQUETTE.catalogue);
  return { ok: true };
}

// ---------- Réglages

const lien = z.union([z.literal(""), z.url({ protocol: /^https$/, error: "Collez une adresse complète, qui commence par https://" })]);
const schemaReglages = z.object({
  telephone: z.string().trim().max(25).refine((v) => /^\d{9,15}$/.test(normaliserTelephone(v)), "Indiquez un numéro valide, par exemple +212 652-291421."),
  adresse: z.string().trim().max(300),
  horaires: z.string().trim().max(500),
  lienMaps: lien,
  bandeau: z.string().trim().max(120, "120 caractères au maximum."),
  livraisonActive: z.boolean(),
  infoLivraison: z.string().trim().max(300),
  instagram: lien,
  facebook: lien,
  modeDemo: z.boolean(),
}) satisfies z.ZodType<Reglages>;

export async function enregistrerReglages(saisie: Reglages): Promise<Reponse> {
  await exigerAdmin();
  const lecture = schemaReglages.safeParse(saisie);
  if (!lecture.success) return erreursDe(lecture.error);
  const db = await getDb();
  await db
    .insert(reglages)
    .values({ id: 1, valeurs: lecture.data })
    .onConflictDoUpdate({ target: reglages.id, set: { valeurs: lecture.data } });
  updateTag(ETIQUETTE.reglages);
  return { ok: true };
}
