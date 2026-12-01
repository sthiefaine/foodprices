# foodprices

Première version d’un observatoire des prix, des quantités et des indicateurs d’ingrédients pour Montpellier, Paris, Lyon, Bordeaux et Lille. Le site est construit en Next.js avec un worker Node séparé et un schéma PostgreSQL/Prisma.

**L’accueil et `/explorer` consultent désormais des sources publiques réelles.** Open Food Facts fournit les fiches contributives ; Open Prices fournit des prix datés et localisés. Les anciens parcours `/produits`, `/comparer`, `/changements` et `/matieres-premieres` restent des exemples identifiés : leurs 108 références et leurs chiffres sont synthétiques. Les mutations administratives, les collecteurs des enseignes et la planification restent désactivés.

## Démarrer localement

Prérequis : Node.js 24 LTS, pnpm 11.13.0 et un accès au registre npm. La démonstration web n’exige pas PostgreSQL.

```sh
nvm use
corepack enable
corepack prepare pnpm@11.13.0 --activate
pnpm install --frozen-lockfile
pnpm db:generate
pnpm dev
```

Ouvrir l’adresse locale affichée par Next.js. `DATA_MODE=real` est le mode par défaut : le site consulte les sources publiques Open Food Facts / Open Prices sans PostgreSQL ni secret. `live` reste accepté comme alias de lecture publique. Les anciens écrans synthétiques redirigent vers le catalogue réel en conservant la ville ; leurs API répondent 503 avant de lire les fixtures. `DATA_MODE=demo` est réservé aux vérifications explicites des anciens parcours étiquetés. La collecte marchande reste désactivée.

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

- Accueil avec recherche et raccourcis visuels, catalogue public et fiches produit OFF avec relevés Open Prices.
- Comparateur de magasins et catalogue candidat conservés dans un parcours de démonstration explicite.
- Séries amont illustratives, liens ingrédients, méthode et exemple pédagogique de changement de format.
- API en lecture, administration de démonstration et routes de santé.
- Calculs décimaux exacts, unités net/égoutté distinctes et promotions conditionnelles.
- Schéma Prisma, migration initiale et seed de métadonnées candidates.
- Contrats de connecteurs, téléchargement borné et worker refusant les sources non qualifiées.
- Dockerfile multi-cibles, Compose pour Coolify et procédures de sauvegarde/restauration.

Les photos publiques sont chargées par URL HTTPS depuis le domaine validé `images.openfoodfacts.org`, avec attribution Open Food Facts / CC BY-SA. Une photo absente reste absente. Les illustrations pédagogiques sont des SVG locaux. Aucune image Base64 n’est stockée en base.

### Limites des données publiques

- Les cinq zones sont des rayons de 20 km autour de Montpellier, Paris, Lyon, Bordeaux et Lille, pas des frontières communales.
- Les prix sont des contributions historiques, pas une confirmation du prix ou du stock du jour. Le magasin, la date et la source sont affichés.
- Le format de la fiche OFF est actuel. Il ne sert jamais à reconstruire le prix au kilo d’un achat passé ; seule une base au kilo/litre déclarée dans le relevé est affichée ainsi.
- Les appels serveur sont bornés, limités et mis en cache en mémoire. Aucun préchargement de liens ne déclenche des recherches par carte. Les pannes et les absences de données sont distinguées, sans retour vers des prix fictifs.
- La consultation ne crée pas encore un historique interne de quantités, des alertes ou une surveillance continue des drives. Les données sont sous ODbL ; les photos OFF sous CC BY-SA.

## Déploiement Coolify

Pour publier le web dans Coolify, utiliser le dépôt `git@github.com:sthiefaine/foodprices.git`, la branche `main`, le mode **Docker Compose** et le fichier `/compose.demo.yaml`. Cette configuration lance uniquement le web, avec `DATA_MODE=real` pour le site public, et permet la consultation des API publiques au moment des visites. Elle ne demande ni base de données ni collecteur actif. Le volume des futurs médias est monté en lecture seule. La route de santé est `/health/ready` sur le port interne `3000`.

Le fichier `compose.yaml` reste la configuration de la future pile PostgreSQL/worker ; il exige ses secrets et la qualification des intégrations. Ne pas l'utiliser comme raccourci pour activer des prix réels.

Voir [docs/deployment.md](docs/deployment.md) pour Coolify, les secrets, les rôles SQL, les migrations et les contrôles d’exploitation. Le service `web` est le seul service relié au domaine ; PostgreSQL n’a pas de port hôte. Le worker est dans le profil Compose `collectors` et reste désactivé.

**Validation :** une installation propre depuis npm a été exécutée le 1er décembre 2026. Les 117 tests, les 39 contrôles de navigation simulée, TypeScript, la génération Prisma et le build Next.js ont réussi. L’accueil, une fiche OFF et les relevés locaux ont aussi été vérifiés dans Chrome, à 320 et 390 px sans débordement horizontal. Le build des images Linux, l’intégration PostgreSQL/pg-boss et l’exercice de restauration restent à vérifier.

Le fichier `pnpm-lock.yaml` issu de cette installation est conservé dans le dépôt. Docker et la CI utilisent `pnpm install --frozen-lockfile`. Les digests des images retenues pour la production restent à verrouiller.
