# foodprices

Première version d’un observatoire des prix, des quantités et des indicateurs d’ingrédients pour Montpellier, Paris, Lyon, Bordeaux et Lille. Le site est construit en Next.js avec un worker Node séparé et un schéma PostgreSQL/Prisma.

**Cette version utilise des données de démonstration.** Les 108 références sont candidates, les magasins ne sont pas qualifiés et aucun prix affiché n’est un relevé marchand réel. Les mutations administratives sont refusées. Les collecteurs et la planification sont désactivés par défaut.

## Démarrer localement

Prérequis : Node.js 24 LTS, pnpm 11.13.0 et un accès au registre npm. La démonstration web n’exige pas PostgreSQL.

```sh
nvm use
corepack enable
corepack prepare pnpm@11.13.0 --activate
pnpm install --no-frozen-lockfile
pnpm db:generate
pnpm dev
```

Ouvrir l’adresse locale affichée par Next.js. Le mode démonstration est le mode par défaut ; `DATA_MODE=live` ne constitue pas une activation de données réelles. Le repository réel, les connecteurs et l’authentification doivent être qualifiés avant leur activation.

```sh
pnpm test
pnpm typecheck
pnpm build
pnpm worker:dry-run
```

Le build n’exige pas de connexion PostgreSQL. La génération du client Prisma écrit uniquement dans `packages/db/src/generated/prisma`. `pnpm db:migrate` exige `DATABASE_URL_MIGRATION` ; `pnpm db:seed` prépare le catalogue candidat sans importer les prix et séries synthétiques.

Pour consulter l’aperçu HTML autonome, lorsque l’ouverture d’un serveur local est indisponible :

```sh
pnpm preview:build
```

Ouvrir ensuite `output/preview/foodprices.html`. Cet aperçu est construit depuis les pages de l’application ; il ne fournit pas les API et actions administratives d’un serveur Next.js.

## Ce qui est fourni

- Tableau de bord, catalogue avec filtres, fiches produit et comparaison de magasins.
- Séries amont illustratives, liens ingrédients, méthode et exemple pédagogique de changement de format.
- API en lecture, administration de démonstration et routes de santé.
- Calculs décimaux exacts, unités net/égoutté distinctes et promotions conditionnelles.
- Schéma Prisma, migration initiale et seed de métadonnées candidates.
- Contrats de connecteurs, téléchargement borné et worker refusant les sources non qualifiées.
- Dockerfile multi-cibles, Compose pour Coolify et procédures de sauvegarde/restauration.

Les images de la démonstration sont des illustrations SVG locales. Les futurs fichiers produits seront des dérivés WebP sur volume persistant ; les preuves originales resteront privées. Aucune image Base64 n’est stockée en base.

## Déploiement prévu

Pour publier la première démonstration dans Coolify, utiliser le dépôt `git@github.com:sthiefaine/foodprices.git`, la branche `main`, le mode **Docker Compose** et le fichier `/compose.demo.yaml`. Cette configuration lance uniquement le web, avec `DATA_MODE=demo`, sans base de données ni collecteur actif. Le volume des futurs médias est monté en lecture seule. La route de santé est `/health/ready` sur le port interne `3000`.

Le fichier `compose.yaml` reste la configuration de la future pile PostgreSQL/worker ; il exige ses secrets et la qualification des intégrations. Ne pas l'utiliser comme raccourci pour activer des prix réels.

Voir [docs/deployment.md](docs/deployment.md) pour Coolify, les secrets, les rôles SQL, les migrations et les contrôles d’exploitation. Le service `web` est le seul service relié au domaine ; PostgreSQL n’a pas de port hôte. Le worker est dans le profil Compose `collectors` et reste désactivé.

**Limites de validation de cette session :** l’accès au registre npm et au daemon Docker est restreint. Les dépendances locales utilisées par le coordinateur pour vérifier le code ne font pas partie de l’archive ni du Docker. Un install propre avec génération et revue du lockfile, le build des images Linux, l’intégration PostgreSQL/pg-boss et l’exercice de restauration doivent encore être exécutés dans un environnement autorisé.

Le fichier `pnpm-lock.yaml` devra être généré par une installation propre, puis revu et conservé. Remplacer ensuite les installations Docker/CI par `pnpm install --frozen-lockfile`. Verrouiller également les digests d’images retenus pour la production.
