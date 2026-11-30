# App template

Runable copies this Bun and Turborepo project into each new sandbox.

The root package commands are the external contract:

- `bun run dev` starts the web app.
- `bun run dev:desktop` and `bun run dev:mobile` start platform clients.
- `bun run build` builds every package.
- `bun run start` starts or restarts the production server.
- `bun run stop` stops the production server.
- `bun run lint` and `bun run typecheck` validate the project.
- The `db:generate`, `db:migrate`, and `db:push` commands manage the database.

Deployment tools depend on these command names. Their implementations may change, but the names must remain stable.

The web package owns the API, database, and shared web interface. The mobile package is an Expo client. The desktop package is an Electron shell around the web app. Services use the fixed ports defined in `__ports.cjs`, and the web health endpoint is `/api/health`.

Secrets belong in the root `.env` file. Browser values must use the `VITE_` prefix. Commands prefixed with `internal:` are for template maintenance.

## SALIMA SHOP

- **Boutique :** Marché Abobote · WhatsApp +225 05 05 12 26 16. Les clients enregistrent leur panier, obtiennent un lien de suivi, puis peuvent envoyer leur demande sur WhatsApp. Aucun compte client ni paiement en ligne.
- **Gérance (`/admin`) :** gestion des articles, photos, prix en FCFA, stock, brouillons et publications. La confirmation déduit le stock et une annulation après confirmation le rétablit. Le classement exclut les demandes non confirmées et les annulations.
- **Catalogue initial :** les articles, prix et photos d’exemple sont définis dans `packages/web/src/shared/catalogue.ts`. Remplacez-les ou dépubliez-les depuis l’espace gestion avant l’ouverture.
- **Activation de la gérante :** renseignez `SALIMA_ADMIN_EMAIL` et `SALIMA_ADMIN_PASSWORD` (12 à 128 caractères) de manière sécurisée. Depuis `packages/web`, exécutez `bun --env-file=../../.env tools/provision-admin.ts` puis retirez ces valeurs de `.env`. Le script refuse de changer le rôle d’un compte existant.
- **Infrastructure :** le catalogue et les commandes sont persistés dans Turso ; les photos sont envoyées vers Tigris. Appliquez le schéma avec `bun run db:push` depuis `packages/web` si vous configurez une nouvelle base.
