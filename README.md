# Parapharmacie Riad Achokre

Boutique en ligne avec panier et confirmation des commandes sur WhatsApp, et backoffice pour gérer les produits, les rayons, les commandes et les réglages.

Next.js, TypeScript, Tailwind CSS, Drizzle, Postgres (Neon en ligne, PGlite en local).

## Démarrer en local

```bash
npm install
cp .env.example .env.local   # renseigner ADMIN_MOT_DE_PASSE et SESSION_SECRET
npm run dev
```

Sans `DATABASE_URL`, une base Postgres embarquée est créée dans `.data/` avec le catalogue de démonstration. Pour repartir de zéro, arrêtez le serveur et supprimez ce dossier.

- Site : http://localhost:3000
- Backoffice : http://localhost:3000/admin

## Mettre en ligne

Le site est publié par Vercel, projet `riad-achokre`. Chaque envoi sur la branche `main` de GitHub le met à jour automatiquement ; les autres branches donnent un aperçu, relié à la même base de données que le site.

- Variables du projet : `DATABASE_URL`, `ADMIN_MOT_DE_PASSE` et `SESSION_SECRET`. Après une modification, il faut republier le site.
- Base de données : Neon, `riad-achokre-db`, accessible depuis l'onglet Storage de Vercel.
- Nouvelle base, ou migration après un changement de `src/db/schema.ts` : mettre l'adresse de la base dans `DATABASE_URL` (`.env.local`), lancer `npm run db:preparer`, puis retirer cette ligne pour ne pas travailler en local sur les données réelles.
- Quand les vrais produits sont saisis, cocher « Site ouvert au public » dans les réglages. Avant cela, le site reste invisible pour Google.

## Commandes utiles

| Commande | Effet |
|---|---|
| `npm test` | Tests des règles de prix, recherche, commande, session et base |
| `npm run lint` | Vérification du code |
| `npm run db:generer` | Crée une migration après une modification de `src/db/schema.ts` |
| `node scripts/logos.mjs` | Régénère les logos et icônes depuis `scripts/logo-original.png` |

## Organisation

- `src/app/(boutique)` : pages publiques, toutes statiques. Elles se rafraîchissent dès qu'une modification est enregistrée dans le backoffice.
- `src/app/admin` : backoffice. Chaque page et chaque action vérifie la session.
- `src/lib` : règles métier, sans dépendance à l'interface.
- `src/db` : schéma, connexion et catalogue de démonstration.
