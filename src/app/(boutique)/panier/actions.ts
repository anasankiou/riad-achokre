"use server";

import { randomInt } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { commandes, produits } from "@/db/schema";
import { getReglages } from "@/lib/catalogue";
import { schemaCommande, totalCommande, type DemandeCommande } from "@/lib/commande";
import { cleVisiteur, limiteAtteinte, noterTentative } from "@/lib/limite";
import { lienWhatsApp, messageCommande } from "@/lib/whatsapp";

export type ResultatCommande =
  | { ok: true; reference: string | null; lien: string; total: number }
  | { ok: false; erreurs: Record<string, string> }
  | { ok: false; indisponibles: number[] };

// Sans caractères ambigus (0/O, 1/I/L) ni voyelles, pour ne jamais former un mot.
const ALPHABET = "23456789BCDFGHJKMNPQRSTVWXZ";
const nouvelleReference = () => `RA-${Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

export async function passerCommande(demande: DemandeCommande): Promise<ResultatCommande> {
  const lecture = schemaCommande.safeParse(demande);
  if (!lecture.success) {
    const erreurs: Record<string, string> = {};
    for (const { path, message } of lecture.error.issues) erreurs[String(path[0] ?? "lignes")] ??= message;
    return { ok: false, erreurs };
  }
  const { lignes, ...client } = lecture.data;
  const reglages = await getReglages();
  if (client.mode === "livraison" && !reglages.livraisonActive) {
    return { ok: false, erreurs: { mode: "La livraison n’est pas proposée en ce moment. Choisissez le retrait." } };
  }

  const db = await getDb();
  const quantites = new Map<number, number>();
  for (const l of lignes) quantites.set(l.id, l.quantite);
  // Les prix viennent toujours de la base, jamais du navigateur.
  const trouves = await db
    .select({ id: produits.id, nom: produits.nom, marque: produits.marque, contenance: produits.contenance, prix: produits.prix })
    .from(produits)
    .where(and(inArray(produits.id, [...quantites.keys()]), eq(produits.publie, true), eq(produits.disponible, true)));
  const parId = new Map(trouves.map((p) => [p.id, p]));
  const indisponibles = [...quantites.keys()].filter((id) => !parId.has(id));
  if (indisponibles.length > 0) return { ok: false, indisponibles };

  const detail = [...quantites].map(([id, quantite]) => ({ ...parId.get(id)!, quantite }));
  const total = totalCommande(detail);
  const reference = await enregistrer();
  const message = messageCommande({
    reference,
    ...client,
    lignes: detail.map((l) => ({ ...l, nom: `${l.nom} ${l.contenance}`.trim() })),
  });
  return { ok: true, reference, lien: lienWhatsApp(reglages.telephone, message), total };

  /** Un enregistrement impossible ne doit pas empêcher le client d'écrire sur WhatsApp. */
  async function enregistrer(): Promise<string | null> {
    try {
      const cle = await cleVisiteur("commande");
      if (await limiteAtteinte(db, cle, 20, 60)) return null;
      await noterTentative(db, cle);
      for (let essai = 0; essai < 3; essai++) {
        const [creee] = await db
          .insert(commandes)
          .values({ reference: nouvelleReference(), ...client, lignes: detail, total })
          .onConflictDoNothing({ target: commandes.reference })
          .returning({ reference: commandes.reference });
        if (creee) return creee.reference;
      }
    } catch (erreur) {
      console.error("Commande non enregistrée", erreur);
    }
    return null;
  }
}
