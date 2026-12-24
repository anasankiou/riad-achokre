import type { Metadata } from "next";
import { asc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { produits, rayons } from "@/db/schema";
import { exigerAdmin } from "@/lib/session";
import { AjoutRayon, FicheRayon } from "./fiche-rayon";

export const metadata: Metadata = { title: "Rayons" };

export default async function Page() {
  await exigerAdmin();
  const db = await getDb();
  const liste = await db
    .select({ id: rayons.id, nom: rayons.nom, description: rayons.description, sousRayons: rayons.sousRayons, total: sql<number>`count(${produits.id})::int` })
    .from(rayons)
    .leftJoin(produits, eq(produits.rayonId, rayons.id))
    .groupBy(rayons.id)
    .orderBy(asc(rayons.position), asc(rayons.id));
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl">Rayons</h1>
      <p className="mt-1 text-doux">L’ordre ci-dessous est celui du menu du site.</p>
      <ul className="mt-5 divide-y divide-trait border-y border-trait">
        {liste.map((r, i) => <li key={r.id}><FicheRayon rayon={r} premier={i === 0} dernier={i === liste.length - 1} /></li>)}
      </ul>
      <AjoutRayon key={liste.length} />
    </div>
  );
}
