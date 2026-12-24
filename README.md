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

1. Créer une base Postgres sur Neon et copier son adresse dans `DATABASE_URL` (`.env.local`).
2. `npm run db:preparer` crée les tables et ajoute le catalogue de démonstration si la base est vide.
3. Sur Vercel, ajouter `DATABASE_URL`, `ADMIN_MOT_DE_PASSE` et `SESSION_SECRET`, puis déployer.
4. Quand les vrais produits sont saisis, cocher « Site ouvert au public » dans les réglages. Avant cela, le site reste invisible pour Google.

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
