"use client";

import { useTransition } from "react";
import { IconeWhatsApp } from "@/components/icones";
import type { LigneEnregistree } from "@/db/schema";
import { LIBELLES_STATUT, STATUTS, type Statut } from "@/lib/commande";
import { formaterPrix } from "@/lib/prix";
import { lienWhatsApp } from "@/lib/whatsapp";
import { changerStatut, supprimerCommande } from "./actions";

type Commande = {
  id: number;
  reference: string;
  nom: string;
  telephone: string;
  mode: "livraison" | "retrait";
  ville: string;
  adresse: string;
  note: string;
  lignes: LigneEnregistree[];
  total: number;
  statut: Statut;
};

export function FicheCommande({ commande: c, date }: { commande: Commande; date: string }) {
  const [enCours, demarrer] = useTransition();
  const reponse = lienWhatsApp(c.telephone, `Bonjour ${c.nom}, ici la parapharmacie Riad Achokre au sujet de votre commande ${c.reference} (${formaterPrix(c.total)}).`);
  return (
    <article className={`grid gap-x-10 gap-y-4 py-6 lg:grid-cols-[1fr_1.4fr_auto] ${enCours ? "opacity-50" : ""}`}>
      <div>
        <h2 className="text-lg">{c.reference}</h2>
        <p className="text-sm text-doux">{date}</p>
        <p className="mt-2 font-bold">{c.nom}</p>
        <p>{c.telephone}</p>
        <p className="text-sm">{c.mode === "livraison" ? `Livraison : ${c.adresse}, ${c.ville}` : "Retrait sur place"}</p>
        {c.note && <p className="mt-2 text-sm">Remarque : {c.note}</p>}
      </div>
      <div>
        <ul className="text-sm">
          {c.lignes.map((l) => (
            <li key={l.id} className="flex justify-between gap-4 border-b border-trait py-1.5">
              <span><span className="font-bold">{l.quantite} x</span> {l.marque} {l.nom} {l.contenance}</span>
              <span className="whitespace-nowrap">{formaterPrix(l.prix * l.quantite)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between py-2 font-extrabold text-vert"><span>Total</span><span>{formaterPrix(c.total)}</span></p>
      </div>
      <div className="flex flex-col gap-2 lg:w-52">
        <a href={reponse} target="_blank" rel="noopener" className="bouton min-h-11 px-4 text-sm"><IconeWhatsApp /> Répondre</a>
        <label>
          <span className="sr-only">État de la commande {c.reference}</span>
          <select value={c.statut} disabled={enCours} onChange={(e) => { const s = e.target.value as Statut; demarrer(() => changerStatut(c.id, s)); }} className="champ min-h-11 py-1.5">
            {STATUTS.map((s) => <option key={s} value={s}>{LIBELLES_STATUT[s]}</option>)}
          </select>
        </label>
        <button type="button" disabled={enCours} className="min-h-9 text-sm text-doux hover:underline" onClick={() => { if (confirm(`Supprimer définitivement la commande ${c.reference} ?`)) demarrer(() => supprimerCommande(c.id)); }}>
          Supprimer
        </button>
      </div>
    </article>
  );
}
