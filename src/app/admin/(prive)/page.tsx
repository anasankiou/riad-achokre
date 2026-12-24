import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { commandes } from "@/db/schema";
import { LIBELLES_STATUT, STATUTS, type Statut } from "@/lib/commande";
import { exigerAdmin } from "@/lib/session";
import { FicheCommande } from "./fiche-commande";

export const metadata: Metadata = { title: "Commandes" };

const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Casablanca" });

export default async function Page({ searchParams }: PageProps<"/admin">) {
  await exigerAdmin();
  const demande = (await searchParams).statut;
  const statut: Statut = STATUTS.find((s) => s === demande) ?? "nouvelle";
  const db = await getDb();
  const [liste, comptes] = await Promise.all([
    db.select().from(commandes).where(eq(commandes.statut, statut)).orderBy(desc(commandes.creeLe)).limit(100),
    db.select({ statut: commandes.statut, n: count() }).from(commandes).groupBy(commandes.statut),
  ]);
  const nombre = new Map(comptes.map((c) => [c.statut, c.n]));
  return (
    <>
      <h1 className="text-2xl">Commandes</h1>
      <nav aria-label="État des commandes" className="mt-4 flex gap-5 overflow-x-auto border-b border-trait">
        {STATUTS.map((s) => (
          <Link key={s} href={s === "nouvelle" ? "/admin" : `/admin?statut=${s}`} aria-current={s === statut ? "page" : undefined} className={`inline-flex min-h-11 items-center whitespace-nowrap border-b-2 text-sm font-bold ${s === statut ? "border-vert text-vert" : "border-transparent text-doux hover:text-encre"}`}>
            {LIBELLES_STATUT[s]} ({nombre.get(s) ?? 0})
          </Link>
        ))}
      </nav>
      {liste.length === 0 ? (
        <p className="py-10 text-doux">
          {statut === "nouvelle" ? "Aucune commande à confirmer. Les nouvelles commandes du site arrivent ici." : "Aucune commande dans cet état."}
        </p>
      ) : (
        <ul className="divide-y divide-trait">
          {liste.map(({ creeLe, ...c }) => (
            <li key={c.id}><FicheCommande commande={c} date={date.format(creeLe)} /></li>
          ))}
        </ul>
      )}
      {liste.length === 100 && <p className="py-4 text-sm text-doux">Les 100 commandes les plus récentes sont affichées.</p>}
    </>
  );
}
