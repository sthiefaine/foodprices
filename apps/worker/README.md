# Worker foodprices

Ce service prépare l’infrastructure de collecte. Aucun connecteur marchand ou de matières premières n’est actuellement qualifié ; il ne récupère et n’insère donc aucun prix réel.

## Vérification locale sans DB

Avec Node.js 24 et les dépendances du workspace :

```sh
pnpm --filter @foodprices/worker dry-run
```

Cette commande retourne un objet JSON avec `state: dry-run`, cinq enseignes candidates, quatorze définitions d’indicateurs, zéro source qualifiée et zéro observation réelle. Elle n’ouvre aucune connexion réseau ni PostgreSQL.

`node --import tsx` charge TypeScript sans le serveur IPC de la CLI tsx ; cela fonctionne aussi dans les environnements qui interdisent l’ouverture de sockets locaux.

## Préparation des files

Après les migrations du package DB, lancer une seule fois avec l’identité de migration :

```sh
pnpm --filter @foodprices/worker jobs:bootstrap
```

`DATABASE_URL_MIGRATION` est obligatoire. Le script prépare le schéma `pgboss` (ou `PGBOSS_SCHEMA`), crée `retail.collect` et `commodity.import`, puis s’arrête. Les permissions DML du rôle worker doivent ensuite être appliquées ; le worker ne possède ni les tables historiques ni les droits DDL.

Le runtime utilise `migrate:false` et `createSchema:false`. Il ne remplace pas une migration et ne crée pas silencieusement ses files.

## Configuration

| Variable | Défaut | Effet |
|---|---|---|
| `COLLECTION_ENABLED` | `false` | Active le runtime PostgreSQL et les consommateurs de tâches. |
| `SCHEDULER_ENABLED` | `false` | Réservé à la planification des sources qualifiées ; aucune source n’est planifiable dans cette version. |
| `DATABASE_URL_WORKER` | absent | Connexion du rôle worker ; `DATABASE_URL` est accepté en repli de développement. |
| `DATABASE_URL_MIGRATION` | absent | Utilisée seulement par `jobs:bootstrap`. |
| `PGBOSS_SCHEMA` | `pgboss` | Nom de schéma contrôlé, sans identifiant SQL arbitraire. |
| `WORKER_HEARTBEAT_PATH` | `/tmp/foodprices-worker-heartbeat.json` | État du processus, sans secret. |
| `WORKER_HEARTBEAT_MS` | `30000` | Intervalle du heartbeat. |
| `OUTBOX_INTERVAL_MS` | `5000` | Intervalle de traitement de l’outbox. |

Les flags acceptent uniquement `true` ou `false`. Activer la collecte exige une connexion DB valide ; activer le scheduler exige la collecte. Le statut `disabled` reste distinct de `ready`. `--once` exécute un passage puis ferme les connexions ; `--dry-run --once` ne requiert aucun service externe.

## Fiabilité

- L’outbox `public.outbox_events` et l’insertion pg-boss sont validées dans la même transaction PostgreSQL, via l’adaptateur `options.db`. La ligne est verrouillée avec `FOR UPDATE SKIP LOCKED`.
- Le job possède un UUID stable dérivé de sa clé de déduplication. Les contraintes métier DB et la finalisation d’un run restent les protections contre les doubles effets : la file peut livrer plusieurs fois.
- Les types d’événements non implémentés ne sont pas consommés ni marqués envoyés.
- Une exécution déjà finalisée n’est pas rejouée. Un créneau marchand d’un jour local passé est marqué `MISSED` ; le worker ne date jamais un prix actuel de ce jour manqué.
- La clé quotidienne est construite en `Europe/Paris`, y compris lors du changement d’heure.
- Un contexte DB `QUALIFIED` ne suffit pas : le connecteur doit aussi prouver ses conditions d’accès et le contexte avant tout traitement.

## Limites explicites de cette première version

Les adaptateurs disponibles refusent toute découverte ou collecte non qualifiée. Le pipeline de persistance des observations et preuves d’une future source réelle doit être implémenté et testé avant activation ; changer seulement un statut DB ne l’active pas. Les imports de matières n’acceptent pas une URL de documentation comme endpoint de données. Le scheduler ne crée aucun run fictif en l’absence de sources actives.

Les intégrations pg-boss/PostgreSQL réelles nécessitent l’installation de `pg-boss` et les services Docker ; les tests locaux couvrent les contrats, les refus, les dates et la transaction d’outbox simulée, sans prétendre vérifier un serveur live.
