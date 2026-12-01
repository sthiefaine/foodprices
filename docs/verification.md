# Vérification de la première version

État au 30 novembre 2026. Dix agents distincts ont contribué à cette implémentation ; leurs travaux ont été intégrés et relus.

## Résultats exécutés

| Vérification | Résultat |
| --- | --- |
| Vitest : domaine, données, connecteurs, worker, DB et API | 98 tests réussis, 7 fichiers |
| Navigation de l’aperçu dans un DOM simulé, sans réseau | 32 vérifications réussies |
| TypeScript web, données et domaine | Réussi |
| TypeScript PostgreSQL/Prisma | Réussi |
| TypeScript connecteurs | Réussi |
| TypeScript worker | Réussi |
| Build Next.js 16.4.6 avec Webpack | Réussi, sortie standalone générée |
| Schéma Prisma 7.8.0 et génération locale du client | Réussi |
| Worker `--dry-run --once` | Réussi, zéro collecte et zéro observation réelle |
| Syntaxes des scripts de déploiement | Vérifiées |

Le test DOM couvre l’accueil, la recherche, les filtres GET, l’enseigne absente d’une zone, la cohérence de la zone par défaut, la conservation du magasin lors de l’ouverture d’une fiche, les fiches produit, le comparateur, les matières, les changements de format et les liens de méthode.

## Corrections de la revue d’intégration

- Aucun produit proposé pour un couple zone/enseigne sans magasin candidat compatible.
- Montpellier est la zone par défaut de l’en-tête et du catalogue.
- Les liens des cartes conservent le magasin dont le prix est affiché.
- Les cartes affichent magasin, canal et date à côté de l’exemple tarifaire.
- Les formulaires de filtres sont réinitialisés lorsque leur sélection URL change.
- Poids net et égoutté sont séparés dans les données et les réponses API.
- Les données de démonstration ne sont pas servies lorsque le mode réel est demandé.
- Les rôles PostgreSQL sont non héritants, sans bypass RLS ; les anciens grants sont retirés avant les grants ciblés et les appartenances inattendues bloquent la migration.

## Limites observées

L’accès au registre npm, au daemon Docker et l’ouverture d’un serveur local sont refusés dans cette session. Les contrôles ont utilisé des dépendances locales déjà disponibles, copiées ou liées en lecture depuis leur installation existante. Ces dépendances sont exclues de l’archive du code.

Une installation propre avec génération du lockfile, le build Linux des images Docker, la migration sur PostgreSQL réel, les permissions effectives pg-boss et l’exercice de restauration restent à vérifier.

Le navigateur connecté refuse les URL de fichiers locaux. Aucun rendu visuel ni parcours dans un navigateur réel n’est déclaré validé. L’aperçu autonome est fourni pour consultation ; ses tests DOM ne remplacent pas cette vérification visuelle.

## Données et état opérationnel

Le catalogue contient 43 références nationales candidates et 65 MDD, soit 108 produits, dans cinq zones et quinze points de vente candidats. Les 5 040 observations et les valeurs des quatorze indicateurs amont sont synthétiques. Aucun magasin n’est qualifié et aucune collecte marchande réelle n’a été lancée.

Le seed PostgreSQL prépare uniquement les métadonnées candidates. L’administration est en lecture seule et ses mutations sont refusées. Les paramètres de collecte et de planification restent désactivés par défaut. Le site n’a pas été déployé sur Hetzner/Coolify pendant cette session.
