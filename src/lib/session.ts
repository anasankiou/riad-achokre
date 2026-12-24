import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { creerJeton, verifierJeton } from "./jeton";

const COOKIE = "session_admin";
const DUREE_MS = 7 * 86_400_000;

function secret(): string {
  const valeur = process.env.SESSION_SECRET;
  if (!valeur || valeur.length < 32) throw new Error("SESSION_SECRET doit contenir au moins 32 caractères.");
  return valeur;
}

export async function ouvrirSession() {
  (await cookies()).set(COOKIE, creerJeton(secret(), Date.now(), DUREE_MS), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DUREE_MS / 1000,
  });
}

export async function fermerSession() {
  (await cookies()).delete(COOKIE);
}

export async function estConnecte(): Promise<boolean> {
  const jeton = (await cookies()).get(COOKIE)?.value;
  return Boolean(jeton) && verifierJeton(jeton, secret());
}

/** À appeler en premier dans chaque page et chaque action du backoffice. */
export async function exigerAdmin(): Promise<void> {
  if (!(await estConnecte())) redirect("/admin/connexion");
}
