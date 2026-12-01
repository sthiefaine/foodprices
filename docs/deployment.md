# Déploiement Coolify et exploitation

## État et portes de passage

Le site actuel utilise `compose.demo.yaml` sur Coolify : le web consulte Open Food Facts et Open Prices pour les parcours publics `/`, `/explorer` et `/explorer/[code]`. L’historique est une lecture bornée des contributions Open Prices, avec cache en mémoire, sans collecte continue ni écriture de quantités historiques en base.

`DATA_MODE=real` est désormais le mode par défaut, y compris dans le fichier historiquement nommé `compose.demo.yaml`. `live` reste accepté comme alias pour la lecture publique. Les anciens écrans `/produits`, `/comparer`, `/matieres-premieres` et `/admin` redirigent vers `/explorer` avec la ville ; leurs API restent refusées avant lecture des fixtures. Seul un `DATA_MODE=demo` explicite permet encore les anciens parcours et API clairement synthétiques. Le layout ne masque plus les pages publiques en mode réel. La santé `/health/ready` vérifie le mode du web, sans certifier la disponibilité externe, PostgreSQL ni une collecte marchande. `/changements` est une fiche pédagogique explicitement signalée. `COLLECTION_ENABLED=false` et `SCHEDULER_ENABLED=false` restent inchangés. Les mutations administratives restent refusées tant qu’une identité et des droits serveur qualifiés ne sont pas implémentés. Les instructions PostgreSQL et worker ci-dessous préparent une étape ultérieure.

Le lockfile est issu d’une installation propre depuis npm et conservé dans le dépôt ; Docker et la CI l’utilisent en mode figé. Avant production : construire/tester les images Linux, vérifier la version réelle Coolify/Compose, tester les rôles SQL et restaurer une sauvegarde isolée. Aucun de ces contrôles n’est remplacé par les tests de calcul du prototype.

## Configuration et secrets

Copier `.env.example` vers un fichier local ignoré ou renseigner les mêmes variables dans Coolify. Ne jamais commit les valeurs. Choisir des mots de passe distincts et conserver leurs versions encodées URI dans les chaînes PostgreSQL.

| Variable | Rôle |
|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Base et propriétaire de migration créés par PostgreSQL |
| `DATABASE_URL_MIGRATION` | Connexion du propriétaire, hôte interne `db`, port 5432 |
| `DB_WEB_PASSWORD`, `DB_WORKER_PASSWORD` | Secrets des deux rôles runtime créés par l’opération de migration |
| `DATABASE_URL_WEB` | Connexion `foodprices_web`, même base interne |
| `DATABASE_URL_WORKER` | Connexion `foodprices_worker`, même base interne |
| `APP_URL` | URL HTTPS finale reconnue par l’application |
| `PGBOSS_SCHEMA` | Schéma de file, `pgboss` par défaut |
| `MEDIA_ROOT` | `/data/foodprices/media` dans les conteneurs |
| `APP_VERSION` | Commit ou identifiant de version attaché au manifeste de sauvegarde |

Exemple de forme uniquement : `postgresql://foodprices_web:SECRET_ENCODE@db:5432/foodprices`. Ne pas passer de secrets dans des commandes partagées, captures ou tickets.

Le propriétaire PostgreSQL initial est privilégié et reste réservé à `migrate` et à l’opération de sauvegarde. Le web et le worker utilisent des rôles distincts sans superuser, création de base ou création de rôle. Le schéma `public` n’accorde pas CREATE à PUBLIC. Le worker n’a pas UPDATE/DELETE sur les historiques. Les droits du schéma pg-boss sont dédiés à son fonctionnement ; une intégration réelle doit confirmer qu’ils suffisent sans DDL runtime.

## Ordre de mise en place

1. Vérifier capacité libre, mémoire de build, disque, domaine et destination de sauvegarde extérieure.
2. Dans Coolify, créer une application Docker Compose sur le dépôt contenant ces sources. Le `compose.yaml` est la source de vérité des volumes et services.
3. Renseigner toutes les variables obligatoires ; ne pas exposer le service `db`.
4. Associer le domaine HTTPS au service `web`, port interne 3000. Coolify fournit son reverse proxy. Le Compose ne crée aucun domaine ni accès public à la DB.
5. Construire puis démarrer `db`, `migrate` et `web`. `migrate` attend `pg_isready`, prend un verrou advisory, applique Prisma, prépare le schéma et les queues pg-boss, puis les rôles runtime. `web` attend la fin réussie de cette opération.
6. Vérifier `/health/live` et `/health/ready` ainsi que le mode annoncé. Une santé verte de démonstration n’atteste pas une collecte réelle.
7. Si le catalogue candidat doit être préparé en DB, exécuter séparément le seed avec l’identité de migration. Ce seed ne crée aucun prix réel ni donnée matière observée.

Vérifier le traitement du service ponctuel par la version installée de Coolify. Si nécessaire, y exclure `migrate` de la santé agrégée avec le mécanisme supporté par cette version. Ne pas transformer son arrêt réussi en redémarrage infini.

Pour une vérification locale de Compose, une fois les secrets renseignés :

```sh
docker compose config --quiet
docker compose build web migrate
docker compose up -d db migrate web
docker compose logs --tail=100 migrate web
```

Le Compose n’ouvre pas de port hôte, même pour le web. Pour un essai hors Coolify, utiliser un override local explicitement choisi, par exemple un mapping `127.0.0.1:3000:3000` sur `web`. Ne pas ajouter ce mapping à la DB.

## Images et volumes

| Volume | Montage et responsabilité |
|---|---|
| `foodprices-pgdata` | Données PostgreSQL ; jamais une archive ordinaire d’une DB en écriture |
| `foodprices-media` | Worker RW ; web RO ; initialisation des seuls répertoires par `migrate` |
| `foodprices-backups` | Archives locales provisoires, à transférer chiffrées hors du serveur |

Le nom réel des volumes peut être préfixé par Coolify : relever leur identité après déploiement. Le service de migration initialise les seuls répertoires `products`, `proofs` et `tmp` avec UID/GID 1001 avant le démarrage web. Il ne lit ni ne réécrit les fichiers de preuve. Le worker reste le seul auteur des médias définitifs ; le web a un montage RO. Vérifier les permissions d’un volume existant sans chown récursif aveugle. La racine contenant les preuves ne doit jamais être exposée statiquement.

La V1 affiche des illustrations locales ; elle ne prétend pas avoir déjà reçu des preuves privées ou téléchargé des photos de produits. Le pipeline WebP et l’inbox de téléversement privé sont des étapes suivantes. Les fichiers historiques ne doivent pas être supprimés tant qu’une observation conservée les référence.

## Worker et qualification

Le profil `collectors` est volontairement absent du démarrage normal. Un contrôle de processus désactivé peut être lancé avec :

```sh
docker compose --profile collectors up -d worker
docker compose logs --tail=100 worker
```

Il doit annoncer un état désactivé et zéro observation réelle. La fraîcheur du heartbeat indique seulement que le processus répond. Ne passer ni `COLLECTION_ENABLED` ni `SCHEDULER_ENABLED` à true avant qualification des sources, des parseurs, des preuves et des écritures idempotentes. Même activés, les handlers actuels refusent les connecteurs candidats ; un drapeau n’implémente pas le pipeline manquant.

Le service de migration est le seul qui initialise/met à niveau pg-boss ; le runtime utilise `migrate:false` et `createSchema:false`. Un retry conserve le run logique. Un créneau marchand passé est MISSED : un prix récupéré maintenant n’est jamais daté du créneau perdu.

## Sauvegarde cohérente et restauration

Objectifs proposés après vérification : RPO 24 h et RTO 4 h. Le script fourni produit une archive locale ; il n’établit pas à lui seul une sauvegarde extérieure ou une planification automatique.

1. Suspendre les producteurs de médias et le nettoyage, attendre leurs écritures, puis conserver ce gel pendant la capture.
2. Exécuter le backup avec le client PostgreSQL 17 :

```sh
docker compose stop worker
docker compose --profile ops run --rm -e CONFIRM_MEDIA_QUIESCED=true backup
```

3. Récupérer l’ensemble `database.dump`, `media.tar.gz`, `SHA256SUMS`, `manifest.txt` du volume. Copier l’ensemble avec chiffrement vers une destination hors Hetzner ; vérifier la copie avant toute rotation.
4. Reprendre uniquement les services qui étaient actifs avant l’opération. Ne pas démarrer le worker pour compenser une sauvegarde d’un site qui n’avait pas de collecte.
5. Programmer cette procédure après choix de la destination. Rétention proposée : 7 quotidiennes, 4 hebdomadaires, 6 mensuelles. Aucun effacement automatique n’est fourni dans la V1.

Mensuellement, restaurer dans une base et des volumes isolés : vérifier les hashes, utiliser `pg_restore --no-owner --no-privileges` sur une base vide, réappliquer les rôles et droits, extraire les médias isolés, vérifier leurs références et les permissions publiques/privées. L’ordonnanceur reste désactivé pendant l’exercice. Révoquer les sessions restaurées avant une réouverture et réconcilier les travaux sans créer d’observations antidatées.

Les backups de volumes Coolify ne remplacent pas un dump cohérent PostgreSQL. Une copie sur le même serveur ne protège pas de sa perte.

## Santé, limites et retour arrière

Enveloppes initiales à mesurer : web 0,5–1 Go ; worker HTTP 0,5–1 Go ; PostgreSQL 1–2 Go ; navigateur éventuel 1–2 Go. Préserver de la capacité pour la compilation et les autres applications. Aucune ressource libre du serveur n’a été auditée pendant cette implémentation.

Surveiller santé du processus, erreurs par contexte, ancienneté des relevés, couverture technique et tarifaire séparées, disque et âge de la dernière copie extérieure. Un refus d’une enseigne suspend son contexte ; il ne doit pas redémarrer toute l’application en boucle.

Utiliser des images identifiées par commit et conserver la même version pour web/worker/migration. Migrations selon ajout, transition puis suppression différée. Le rollback d’image est possible seulement avec un schéma compatible ; une suppression de données exige une restauration testée, pas uniquement le bouton rollback de Coolify.
