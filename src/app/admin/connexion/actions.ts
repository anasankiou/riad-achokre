"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { motDePasseCorrect } from "@/lib/jeton";
import { cleVisiteur, limiteAtteinte, noterTentative } from "@/lib/limite";
import { fermerSession, ouvrirSession } from "@/lib/session";

export async function seConnecter(_etat: string, champs: FormData): Promise<string> {
  const attendu = process.env.ADMIN_MOT_DE_PASSE ?? "";
  if (!attendu) return "Le mot de passe du backoffice n’est pas encore configuré.";
  const db = await getDb();
  const cle = await cleVisiteur("connexion");
  if (await limiteAtteinte(db, cle, 8, 15)) return "Trop d’essais. Réessayez dans 15 minutes.";
  if (!motDePasseCorrect(String(champs.get("motdepasse") ?? ""), attendu)) {
    await noterTentative(db, cle);
    return "Mot de passe incorrect.";
  }
  await ouvrirSession();
  redirect("/admin");
}

export async function seDeconnecter() {
  await fermerSession();
  redirect("/admin/connexion");
}
