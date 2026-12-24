"use client";

import Link from "next/link";
import { IconeWhatsApp } from "@/components/icones";
import { formaterPrix } from "@/lib/prix";
import { useDerniereCommande } from "./derniere-commande";

export function Finaliser() {
  const commande = useDerniereCommande();
  if (commande === undefined) return null;
  if (commande === null) {
    return (
      <>
        <h1 className="text-2xl lg:text-3xl">Aucune commande en cours</h1>
        <p className="mt-3">Ajoutez des produits à votre panier pour préparer une commande.</p>
        <Link href="/produits" className="bouton mt-6">Voir tous les produits</Link>
      </>
    );
  }
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl lg:text-3xl">Il reste une étape : envoyez votre commande</h1>
      <p className="mt-4">
        Le message est déjà écrit. Appuyez sur le bouton, puis sur « Envoyer » dans WhatsApp. La parapharmacie vous répond pour confirmer.
      </p>
      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 border-y border-trait py-4">
        {commande.reference && (
          <>
            <dt className="text-doux">Référence</dt>
            <dd className="font-bold">{commande.reference}</dd>
          </>
        )}
        <dt className="text-doux">Total</dt>
        <dd className="font-bold">{formaterPrix(commande.total)}</dd>
      </dl>
      <a href={commande.lien} target="_blank" rel="noopener" className="bouton mt-6 w-full sm:w-auto">
        <IconeWhatsApp /> Envoyer sur WhatsApp
      </a>
      <p className="mt-6"><Link href="/" className="lien">Revenir à l’accueil</Link></p>
    </div>
  );
}
