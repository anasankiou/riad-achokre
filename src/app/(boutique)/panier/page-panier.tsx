"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { rafraichirCatalogue } from "@/components/panier/catalogue-client";
import { LignesPanier, usePanierDetaille } from "@/components/panier/contenu";
import { viderPanier } from "@/components/panier/stockage";
import { formaterPrix } from "@/lib/prix";
import { lienWhatsApp, messageCommande } from "@/lib/whatsapp";
import { garderCommande } from "../commande/derniere-commande";
import { passerCommande } from "./actions";

type Props = { livraisonActive: boolean; infoLivraison: string; telephone: string };
type Mode = "livraison" | "retrait";

export function PagePanier({ livraisonActive, infoLivraison, telephone }: Props) {
  const router = useRouter();
  const formulaire = useRef<HTMLFormElement>(null);
  const { lignes, commandables, total, erreur, reessayer, remplacer } = usePanierDetaille();
  const [mode, setMode] = useState<Mode>("retrait");
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [avis, setAvis] = useState("");
  const [envoi, demarrer] = useTransition();

  function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const champs = new FormData(e.currentTarget);
    const lire = (nom: string) => String(champs.get(nom) ?? "").trim();
    const client = { nom: lire("nom"), telephone: lire("telephone"), mode, ville: lire("ville"), adresse: lire("adresse"), note: lire("note") };
    setErreurs({});
    setAvis("");
    demarrer(async () => {
      let resultat: Awaited<ReturnType<typeof passerCommande>>;
      try {
        resultat = await passerCommande({ ...client, lignes: commandables.map((l) => ({ id: l.produit.id, quantite: l.quantite })) });
      } catch {
        // Serveur injoignable : on garde la vente en préparant le message sur l'appareil.
        if (client.nom.length < 2 || client.telephone.length < 8) {
          setAvis("Indiquez votre nom et votre téléphone, puis réessayez.");
          return;
        }
        const message = messageCommande({
          reference: null,
          ...client,
          lignes: commandables.map(({ produit: p, quantite }) => ({ nom: `${p.nom} ${p.contenance}`, marque: p.marque, prix: p.prix, quantite })),
        });
        resultat = { ok: true, reference: null, lien: lienWhatsApp(telephone, message), total };
      }
      if (resultat.ok) {
        garderCommande({ reference: resultat.reference, lien: resultat.lien, total: resultat.total });
        router.push("/commande");
        viderPanier();
        return;
      }
      if ("indisponibles" in resultat) {
        setAvis("Un produit de votre panier vient d’être épuisé. Vérifiez votre panier, puis renvoyez la commande.");
        rafraichirCatalogue().then(remplacer, () => {});
        return;
      }
      setErreurs(resultat.erreurs);
      const premier = Object.keys(resultat.erreurs)[0];
      const champ = formulaire.current?.elements.namedItem(premier);
      if (champ instanceof HTMLElement) champ.focus();
    });
  }

  function effacerErreur(e: FormEvent<HTMLFormElement>) {
    const { name } = e.target as HTMLInputElement;
    if (erreurs[name]) setErreurs((e) => Object.fromEntries(Object.entries(e).filter(([champ]) => champ !== name)));
  }

  return (
    <div className="conteneur min-h-[60vh]">
      <h1 className="pb-2 pt-8 text-2xl lg:pt-12 lg:text-3xl">Votre panier</h1>
      {erreur ? (
        <p className="py-6">Le panier n’a pas pu être chargé. Vérifiez votre connexion. <button type="button" className="lien" onClick={reessayer}>Réessayer</button></p>
      ) : lignes === null ? (
        <p className="py-6 text-doux">Chargement du panier…</p>
      ) : lignes.length === 0 ? (
        <div className="py-6">
          <p>Votre panier est vide.</p>
          <Link href="/produits" className="bouton mt-5">Voir tous les produits</Link>
        </div>
      ) : (
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <LignesPanier lignes={lignes} />
            <div className="flex items-baseline justify-between border-t border-trait py-5">
              <p className="font-bold">Total</p>
              <p className="text-xl font-extrabold text-vert">{formaterPrix(total)}</p>
            </div>
          </div>
          <form ref={formulaire} onSubmit={envoyer} onInput={effacerErreur} noValidate className="self-start bg-brume p-5 sm:p-8 max-sm:-mx-5">
            <h2 className="text-xl">Vos coordonnées</h2>
            <p className="mt-1 text-sm text-doux">Elles servent uniquement à préparer votre commande.</p>
            <div className="mt-5 space-y-4">
              <Champ nom="nom" libelle="Nom" erreur={erreurs.nom} autoComplete="name" />
              <Champ nom="telephone" libelle="Téléphone" erreur={erreurs.telephone} type="tel" autoComplete="tel" inputMode="tel" />
              {livraisonActive && (
                <fieldset>
                  <legend className="mb-1.5 text-sm font-bold">Remise de la commande</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Choix valeur="retrait" mode={mode} onChange={setMode}>Retrait sur place</Choix>
                    <Choix valeur="livraison" mode={mode} onChange={setMode}>Livraison</Choix>
                  </div>
                  {erreurs.mode && <p className="mt-1.5 text-sm text-erreur">{erreurs.mode}</p>}
                </fieldset>
              )}
              {mode === "livraison" && (
                <>
                  <p className="text-sm text-doux">{infoLivraison}</p>
                  <Champ nom="ville" libelle="Ville" erreur={erreurs.ville} autoComplete="address-level2" />
                  <Champ nom="adresse" libelle="Adresse" erreur={erreurs.adresse} autoComplete="street-address" />
                </>
              )}
              <Champ nom="note" libelle="Remarque (facultatif)" erreur={erreurs.note} long />
            </div>
            <p role="alert" className="mt-4 text-sm font-semibold text-erreur empty:hidden">{avis || erreurs.lignes || ""}</p>
            <button type="submit" disabled={envoi || commandables.length === 0} className="bouton mt-5 w-full">
              {envoi ? "Préparation…" : "Continuer vers WhatsApp"}
            </button>
            <p className="mt-3 text-sm text-doux">Aucun paiement en ligne. La commande est ferme une fois confirmée par la parapharmacie.</p>
          </form>
        </div>
      )}
    </div>
  );
}

function Choix({ valeur, mode, onChange, children }: { valeur: Mode; mode: Mode; onChange: (m: Mode) => void; children: ReactNode }) {
  return (
    <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border bg-white px-3.5 font-semibold ${mode === valeur ? "border-vert" : "border-[#9fb1a2]"}`}>
      <input type="radio" name="mode" value={valeur} checked={mode === valeur} onChange={() => onChange(valeur)} className="size-5 accent-vert" />
      {children}
    </label>
  );
}

type ChampProps = { nom: string; libelle: string; erreur?: string; long?: boolean } & React.InputHTMLAttributes<HTMLInputElement>;

function Champ({ nom, libelle, erreur, long, ...reste }: ChampProps) {
  const commun = {
    id: `champ-${nom}`,
    name: nom,
    className: "champ",
    "aria-invalid": Boolean(erreur),
    "aria-describedby": erreur ? `erreur-${nom}` : undefined,
  };
  return (
    <div>
      <label htmlFor={commun.id} className="mb-1.5 block text-sm font-bold">{libelle}</label>
      {long ? <textarea {...commun} rows={2} maxLength={400} /> : <input {...reste} {...commun} />}
      {erreur && <p id={`erreur-${nom}`} className="mt-1.5 text-sm text-erreur">{erreur}</p>}
    </div>
  );
}
