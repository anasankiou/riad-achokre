import Link from "next/link";
import { Etagere } from "@/components/etagere";
import { BESOINS } from "@/lib/besoins";
import { getMarques, getProduits, getReglages } from "@/lib/catalogue";
import { TITRE_SITE, URL_SITE } from "@/lib/site";
import { normaliserTelephone } from "@/lib/whatsapp";

const ETAPES = [
  ["Choisissez", "Ajoutez vos produits au panier. Aucun compte n’est nécessaire."],
  ["Envoyez", "Indiquez votre nom et votre numéro. Votre commande est prête à partir sur WhatsApp."],
  ["Confirmez", "La parapharmacie vous répond et convient avec vous de la remise et du règlement."],
];

export default async function Accueil() {
  const [vitrine, promotions, marques, reglages] = await Promise.all([
    getProduits({ type: "vedettes", limite: 5 }),
    getProduits({ type: "promotions", limite: 8 }),
    getMarques(),
    getReglages(),
  ]);
  const donnees = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: TITRE_SITE,
    url: URL_SITE,
    telephone: `+${normaliserTelephone(reglages.telephone)}`,
    ...(reglages.adresse && { address: reglages.adresse }),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") }} />

      <section className="vitrine">
        <div className="bg-brume">
          <div className="conteneur pb-4 pt-10 lg:flex lg:items-end lg:justify-between lg:gap-16 lg:pt-16">
            <h1 className="max-w-[15ch] text-3xl font-extrabold lg:text-4xl">Vos soins du quotidien, commandés en un message.</h1>
            <div className="mt-4 max-w-[46ch] lg:mt-0">
              <p>Remplissez votre panier, envoyez-le. La parapharmacie vérifie et confirme votre commande avec vous sur WhatsApp.</p>
              <Link href="/produits" className="bouton mt-5">Voir tous les produits</Link>
            </div>
          </div>
        </div>
        <div className="conteneur">
          <Etagere produits={vitrine} prioritaires={3} niveauTitre="h2" />
        </div>
      </section>

      <section className="conteneur mt-20" aria-labelledby="titre-besoins">
        <h2 id="titre-besoins" className="text-2xl">De quoi avez-vous besoin ?</h2>
        <ul className="mt-6 grid grid-cols-1 border-t border-trait sm:grid-cols-2 sm:gap-x-10">
          {BESOINS.map((b) => (
            <li key={b.slug} className="border-b border-trait">
              <Link href={`/besoin/${b.slug}`} className="group block py-4">
                <span className="block text-lg font-bold text-vert underline-offset-4 group-hover:underline">{b.nom}</span>
                <span className="block text-sm text-doux">{b.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {promotions.length > 0 && (
        <section className="conteneur mt-20" aria-labelledby="titre-promotions">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-6">
            <h2 id="titre-promotions" className="text-2xl">Promotions en cours</h2>
            <Link href="/promotions" className="lien inline-flex min-h-11 items-center">Toutes les promotions</Link>
          </div>
          <Etagere produits={promotions} />
        </section>
      )}

      <section className="mt-20 bg-brume py-14 lg:py-20" aria-labelledby="titre-commander">
        <div className="conteneur lg:grid lg:grid-cols-[1fr_2fr] lg:gap-16">
          <h2 id="titre-commander" className="text-2xl">Comment commander</h2>
          <ol className="mt-6 grid gap-8 sm:grid-cols-3 lg:mt-0">
            {ETAPES.map(([titre, texte], i) => (
              <li key={titre}>
                <p className="text-lg font-bold text-vert">{i + 1}. {titre}</p>
                <p className="mt-1 text-sm">{texte}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="conteneur mt-20" aria-labelledby="titre-marques">
        <h2 id="titre-marques" className="text-2xl">Nos marques</h2>
        <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-1">
          {marques.map((m) => (
            <li key={m.slug}>
              <Link href={`/marque/${m.slug}`} className="inline-flex min-h-11 items-center text-lg font-semibold underline-offset-4 hover:text-vert hover:underline">{m.nom}</Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
