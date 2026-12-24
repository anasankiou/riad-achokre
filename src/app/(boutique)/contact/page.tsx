import type { Metadata } from "next";
import { EntetePage } from "@/components/entete-page";
import { IconeWhatsApp } from "@/components/icones";
import { getReglages } from "@/lib/catalogue";
import { lienWhatsApp, normaliserTelephone } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contact et commandes",
  description: "Joindre la parapharmacie, commander, choisir le retrait ou la livraison.",
  alternates: { canonical: "/contact" },
};

export default async function Page() {
  const r = await getReglages();
  const questions = [
    ["Comment passer commande ?", "Ajoutez vos produits au panier, indiquez votre nom et votre numéro, puis envoyez le message WhatsApp préparé pour vous. La parapharmacie vérifie la disponibilité et vous répond."],
    ["Quand ma commande est-elle confirmée ?", "Quand la parapharmacie vous a répondu sur WhatsApp. Avant cette réponse, rien n’est engagé."],
    ["Comment payer ?", "Le site ne prend aucun paiement. Le règlement se fait avec la parapharmacie, selon ce que vous convenez ensemble."],
    ["Puis-je être livré ?", r.livraisonActive ? `Oui, choisissez « Livraison » dans le panier. ${r.infoLivraison}` : "Les commandes sont à retirer à la parapharmacie."],
    ["Puis-je demander un conseil ?", "Oui. Chaque fiche produit a un bouton pour poser votre question sur WhatsApp."],
  ];
  return (
    <div className="conteneur">
      <EntetePage titre="Contact et commandes" />
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.4fr]">
        <section className="self-start bg-brume p-6 max-sm:-mx-5 sm:p-8" aria-labelledby="titre-joindre">
          <h2 id="titre-joindre" className="text-xl">Nous joindre</h2>
          <a href={lienWhatsApp(r.telephone)} target="_blank" rel="noopener" className="bouton mt-4 w-full">
            <IconeWhatsApp /> Écrire sur WhatsApp
          </a>
          <p className="mt-4">Téléphone : <a href={`tel:+${normaliserTelephone(r.telephone)}`} className="lien whitespace-nowrap">{r.telephone}</a></p>
          {r.adresse && <><h3 className="mt-6 text-base">Adresse</h3><p className="whitespace-pre-line">{r.adresse}</p></>}
          {r.horaires && <><h3 className="mt-6 text-base">Horaires</h3><p className="whitespace-pre-line">{r.horaires}</p></>}
          {r.lienMaps && (
            <p className="mt-4">
              <a href={r.lienMaps} target="_blank" rel="noopener" className="lien">
                {r.adresse ? "Voir l’itinéraire sur Google" : "Voir l’adresse et les horaires sur Google"}
              </a>
            </p>
          )}
        </section>
        <section aria-labelledby="titre-questions">
          <h2 id="titre-questions" className="text-xl">Vos questions sur la commande</h2>
          <dl className="mt-4 divide-y divide-trait border-y border-trait">
            {questions.map(([question, reponse]) => (
              <div key={question} className="py-5">
                <dt className="font-bold text-vert">{question}</dt>
                <dd className="mt-1 max-w-[62ch]">{reponse}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
