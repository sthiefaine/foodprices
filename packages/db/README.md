# PostgreSQL et Prisma

Le schéma cible PostgreSQL 17 et Prisma 7.8.0. Il contient le catalogue candidat,
les contextes de vente, les observations, les preuves privées, les révisions,
les matières premières, une outbox et un socle d'identités administratives.
Le générateur `prisma-client` écrit uniquement dans `src/generated/prisma`.

## Préparation

Depuis la racine du dépôt, avec Node 24 et les dépendances installées :

```sh
pnpm --filter @foodprices/db db:validate
pnpm --filter @foodprices/db db:generate
pnpm --filter @foodprices/db db:migrate
pnpm --filter @foodprices/db db:seed
```

`db:migrate` exige `DATABASE_URL_MIGRATION`. `generate` et `validate` fonctionnent
sans base accessible. Un endpoint local non routable est utilisé seulement pour
charger la configuration CLI sans identifiant ; ce n'est jamais une source de
données de substitution. Le build doit générer le client, sans exécuter de migration.

Le client applicatif est créé paresseusement par `getDatabase(role)` ; aucune
connexion n'est ouverte par l'import du package. Les variables dédiées sont
`DATABASE_URL_WEB`, `DATABASE_URL_WORKER` et `DATABASE_URL_MIGRATION`. Le fallback
explicite `DATABASE_URL` sert au développement ; en production, fournir les URLs
par rôle avec des comptes séparés. Chaque pool est borné à quatre connexions,
une pour le rôle de migration. `checkDatabaseConnection()` retourne uniquement
configuration et joignabilité, sans exposer l'adresse ni les erreurs SQL.

## Données candidates et données réelles

Le seed est explicite et idempotent. Il ajoute les villes, enseignes, magasins,
contextes et références éditoriales en statut `CANDIDATE`. Il ne lit pas les
observations de démonstration, les points de séries synthétiques ou les alertes
d'exemple. Il crée **zéro prix, zéro cours, zéro GTIN et zéro contexte qualifié**.
Les quantités cibles restent dans `candidate_specification` ; un `PackVersion`
ne peut être inséré qu'avec une preuve de conditionnement observé.

Les familles candidates sont volontairement isolées par référence : une
catégorie éditoriale commune ne prouve pas l'équivalence de deux produits. Leur
regroupement demande une validation. Le seed ne réinitialise pas les décisions
de qualification existantes. `is_demo = true` est refusé par une contrainte SQL
dans `price_observations` pour prévenir une importation accidentelle des fixtures.

## Historique et corrections

Les tables de faits `pack_versions`, `pack_identifiers`, `price_observations`,
`promotions`, `proofs`, `observation_revisions`, `commodity_publications`,
`commodity_observations`, `ingredient_links` et `review_decisions` possèdent un
trigger interdisant UPDATE et DELETE. Les corrections ajoutent une révision et
une décision horodatée ; une publication ne modifie pas le fait initial.

Les états opérationnels (jobs, sessions, tentatives, runs, outbox et qualification
du catalogue) restent modifiables. Les champs `status` des faits historiques sont
des états initiaux : le statut publié courant doit provenir des décisions de revue.
Les droits d'une preuve restent attachés à sa référence, pas à son SHA-256.

Une vue « connue à T » doit filtrer `acquired_at <= T` **et** les révisions et
décisions connues avant T. La date de publication source peut être inconnue ; elle
ne doit pas être déduite de la période économique. Chaque révision de matière
conserve une nouvelle publication/vintage, sans écraser les valeurs précédentes.

## Jobs et rôles SQL

La migration métier ne crée pas le schéma pg-boss. Le service de migration doit
ensuite exécuter l'installation/version des jobs, créer les queues et démarrer
les processus ordinaires avec les migrations pg-boss désactivées.

- Rôle migration : DDL métier et installation contrôlée du schéma jobs.
- Worker : SELECT/INSERT sur les faits ; états opérationnels limités ; aucun DDL.
- Web : SELECT sur les projections publiées ; mutations d'administration limitées
  aux décisions, demandes d'outbox et sessions après authentification.
- Aucun compte web/worker n'est superuser ou propriétaire des tables historiques.

Ces tables d'identité et de sessions sont un socle fermé, **pas une intégration
OIDC complète** ni les tables attendues par l'adaptateur Better Auth. L'authentification
doit rester refusée tant que provider/sub autorisé, sessions et protections des
routes ne sont pas effectivement branchés et testés.

## Intégrité et limites de vérification

La migration ajoute les CHECK métiers (unités, lots, prix, poids égoutté, absence
de démo, hash, dates) et un trigger garantissant qu'une observation et son run
appartiennent au même contexte de vente. La clé `(run_id, offer_id)` déduplique les
reprises. La validation du GTIN par clé et la protection SSRF appartiennent aussi
au domaine/pipeline, pas à une simple forme SQL.

La validation Prisma et la génération SQL sont exécutables sans PostgreSQL.
L'application de cette migration, les privilèges par rôle, les triggers et la
restauration doivent être testés sur une vraie base avant activation de la collecte.
