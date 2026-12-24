import "server-only";
import { createHash } from "node:crypto";
import { and, count, eq, gt, lt } from "drizzle-orm";
import { headers } from "next/headers";
import type { Db } from "@/db";
import { tentatives } from "@/db/schema";

/** Clé anonyme : l'adresse IP n'est jamais enregistrée telle quelle. */
export async function cleVisiteur(usage: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "inconnue";
  return `${usage}:${createHash("sha256").update(`${process.env.SESSION_SECRET ?? ""}:${ip}`).digest("hex").slice(0, 32)}`;
}

export async function limiteAtteinte(db: Db, cle: string, max: number, minutes: number): Promise<boolean> {
  const depuis = new Date(Date.now() - minutes * 60_000);
  const [{ n }] = await db
    .select({ n: count() })
    .from(tentatives)
    .where(and(eq(tentatives.cle, cle), gt(tentatives.creeLe, depuis)));
  return n >= max;
}

export async function noterTentative(db: Db, cle: string): Promise<void> {
  await db.insert(tentatives).values({ cle });
  await db.delete(tentatives).where(lt(tentatives.creeLe, new Date(Date.now() - 86_400_000)));
}
