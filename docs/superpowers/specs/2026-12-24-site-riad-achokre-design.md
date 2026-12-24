# Site Riad Achokre — conception du MVP

Date : 24 décembre 2026
Statut : décisions prises par le développeur, le client ayant délégué les choix techniques et demandé un MVP déployé.

## Intention

Donner à la parapharmacie Riad Achokre un site où l'on consulte le catalogue, remplit un panier et envoie sa commande sur WhatsApp (+212 652-291421). Le MVP sert de support de discussion avec le propriétaire. Il doit paraître haut de gamme, se comprendre sans effort sur un téléphone et rester gratuit à faire tourner pendant la démonstration.

## Ce que le site fait

- Parcourir par rayon, par besoin, par marque, par promotion, et chercher un produit.
- Remplir un panier conservé sur l'appareil, puis envoyer la commande : elle est enregistrée dans le backoffice **et** préparée comme message WhatsApp. Aucun paiement en ligne.
- Backoffice protégé par mot de passe : produits (prix, promotion, stock, visibilité, photo), rayons, commandes, réglages (téléphone, adresse, horaires, livraison, bandeau, mode démonstration).

## Ce que le site ne fait pas

- Paiement en ligne, comptes clients, programme de fidélité, avis clients.
- Vente de médicaments : le catalogue ne contient que de la parapharmacie.
- Il n'affiche aucune information inventée sur la boutique. L'adresse et les horaires restent masqués tant qu'ils ne sont pas saisis dans les réglages.

## Approches étudiées

| Approche | Avantage | Limite |
|---|---|---|
| Shopify | Backoffice complet | Abonnement mensuel, pensé pour le paiement en ligne |
| CMS hébergé + site statique | Peu de code | Interface générique, commandes à traiter ailleurs |
| **Next.js + Postgres, backoffice sur mesure (retenu)** | Gratuit au départ, backoffice limité à l'essentiel, pages servies en cache | Du code à maintenir |

## Technique

- Next.js (App Router), TypeScript, Tailwind CSS, déployé sur Vercel.
- Postgres : Neon en ligne, PGlite (Postgres embarqué) en local. Même schéma, mêmes requêtes via Drizzle.
- Les photos sont réduites dans le navigateur du gérant avant l'envoi, puis stockées en base et servies avec un cache permanent. Un seul service externe à gérer.
- Montée en charge : les pages publiques sont servies depuis le cache et rafraîchies dès qu'un produit change dans le backoffice. La base n'est sollicitée que pour les commandes et l'administration.
- Les prix d'une commande sont recalculés côté serveur, jamais repris du navigateur.
- Si la base ne répond pas au moment de commander, le message WhatsApp part quand même.

## Direction visuelle

Le site reprend le geste d'une vraie parapharmacie : **l'étagère**. Les produits sont posés sur une tablette continue, l'étiquette de prix en dessous, sans cartes ni ombres.

- Couleurs : blanc, vert profond du logo, un vert très pâle pour les fonds, l'or du logo réservé aux promotions. Rien d'autre.
- Typographie : Mulish, proche du lettrage du logo, en une seule famille.
- Mouvement : seulement en réponse à une action (ouverture du panier, ajout).

## À valider avec le propriétaire

Marques et produits réellement vendus, prix, photos, adresse, horaires, zone et frais de livraison, mentions légales de l'entreprise.
