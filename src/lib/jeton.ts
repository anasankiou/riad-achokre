import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Jeton de session signé : « expiration.signature ». Rien de secret n'est stocké dans le cookie. */

const signer = (valeur: string, secret: string) =>
  createHmac("sha256", secret).update(valeur).digest("base64url");

const egaux = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function creerJeton(secret: string, maintenant: number, dureeMs: number): string {
  const expiration = String(maintenant + dureeMs);
  return `${expiration}.${signer(expiration, secret)}`;
}

export function verifierJeton(jeton: string | undefined, secret: string, maintenant = Date.now()): boolean {
  const [expiration, signature, reste] = (jeton ?? "").split(".");
  if (!expiration || !signature || reste !== undefined) return false;
  return egaux(signature, signer(expiration, secret)) && Number(expiration) > maintenant;
}

export function motDePasseCorrect(saisi: string, attendu: string): boolean {
  return attendu.length > 0 && egaux(saisi, attendu);
}
