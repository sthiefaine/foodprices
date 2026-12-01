# Vérification de foodprices

## Cartes compactes, €/kg et mode réel — 1er décembre 2026

- Grille de composants réutilisables (3/2/1 colonnes), mesure initiale kg pour les solides et L pour les boissons, variantes paquet et bases inconnues explicites. Les liens, le partage et les réessais conservent une base vide sans repli trompeur vers des prix au paquet.
- Mode réel par défaut dans le runtime, Docker, Compose et CI. Le layout ne masque plus les pages publiques. Proxy Next.js : anciennes routes synthétiques redirigées hors démo explicite en conservant la ville ; API synthétiques et écritures refusées. Les collecteurs restent désactivés.
- Validation Node 24 : 185 tests unitaires réussis, tous les contrôles TypeScript, build Next.js de production avec Webpack et proxy découvert. 221 contrôles DOM/hydratation (63 parcours, 59 historique, 27 favoris, 72 accueil) : bases par défaut, changement de base, absence de conversion implicite, géométrie SVG, ville/groupe et source.
- HTTP en production locale et `DATA_MODE=real` : accueil/explorateur 200, santé 200 ; anciennes pages 307 vers l’explorateur avec ville ; API de fixtures 503 et mutations administratives 503. Le statut de santé ne certifie pas la disponibilité des sources externes ni une collecte marchande.
- Chrome sur le site Next local : trois colonnes de cartes, recadrage des deux photos source corrigé et vérifié, kg initial, bouton paquet fonctionnel, aucun débordement à 390 et 320 px et aucune erreur console observée. La source de prix était momentanément indisponible lors du contrôle ; aucun prix n’a été inventé pour remplir les cartes. Aucun déploiement n’est surveillé.

## Accueil à comparaisons SVG — 1er décembre 2026

- Accueil remanié autour d’une fiche graphique de la référence Lay’s et de quatre références quotidiennes vérifiées (Nutella, Coca-Cola, Barilla, Président). Aucun classement de ventes n’est revendiqué.
- SVG interactifs sur l’accueil : paquet/kilo et courbes/barres pour la référence ; barres/points pour les observations locales. Les références historiques et les observations locales sont séparées. Les comparaisons locales nécessitent le même produit, lieu et base, des dates distinctes et des montants non contradictoires aux bornes, sans promotion. Aucun ancien prix au kilo n’est déduit du format actuel.
- Validation : 164 tests unitaires, contrôles TypeScript web/DB/connecteurs/worker, build de production Next.js avec Webpack. Aperçu autonome : 63 contrôles de parcours, 39 de l’historique, 27 de Mes produits et 48 de l’accueil avec SSR/hydratation (fixtures isolées, aucun réseau).
- Contrôle dans Chrome de l’aperçu : bureau, 390 px et 320 px sans débordement horizontal ; mesure et vue modifient le SVG ; changement Montpellier → Lille conservé dans les liens ; aucune erreur console observée. La source publique n’est pas consultée par cet aperçu ; les données réelles des quatre références ne sont donc pas déclarées vérifiées dans chaque ville.
- Deux revues distinctes : intégrité des données/références et interface/accessibilité. Correction de la formulation géographique (rayon autour du centre de la ville, pas géolocalisation utilisateur). Aucun déploiement n’est surveillé ni déduit d’un push.

## Mes produits sans compte — 1er décembre 2026

- Favoris sur les fiches et cartes réelles, maximum vingt identités (code, nom, marque, image OFF validée). Aucun prix, format ou relevé n’est mémorisé.
- Liste dédiée, ville conservée, actions hors des liens, retrait sans navigation et focus maintenu. Aucun appel simultané aux vingt fiches OFF.
- Cache SSR stable, lecture après hydratation, stockage JSON versionné borné à 64 KiB, erreurs de stockage gérées en mémoire et versions futures préservées. Liste relue avant toute mutation et événements storage filtrés.
- Validation locale : 153 tests, 61 contrôles DOM des parcours, 39 de l’historique et 27 de Mes produits avec rendu serveur/hydratation. Couverture des favoris : ajout/retrait, ville, stockage bloqué après ouverture, version future, liste illisible, capacité, synchronisation entre onglets et mutation avant réception d’un événement.

## Boutons et graphiques de référence — 1er décembre 2026

- Accueil à trois gros boutons ouvrant directement les résultats réels, sans parcours à étapes.
- Fiche Lay’s : 13 dates et valeurs transcrites de la référence utilisateur, photos des deux emballages extraites par CSS de l’image primaire attribuée. Vues Courbes, Barres et Avant/après, mesures paquet/kilo, diffusion séparée en option, sélection accessible des dates et export SVG de la scène active.
- Historique réel : Points/Barres, vue partagée dans l’URL, observations du même jour distinctes, commandes précédent/suivant et largeur adaptée au mobile.
- Validation : 141 tests, 58 contrôles DOM de parcours et 39 contrôles DOM/hydratation de l’historique ; types et build Next.js de production avec Webpack. Contrôle Chrome local : photos chargées, changement de vue fonctionnel, aucun débordement à 320 px et aucune erreur console observée.
- À la demande de l’utilisateur, les cycles suivants se terminent par commit et push sans surveiller Coolify. Aucune réussite de déploiement n’est déduite d’un push.

## Refonte éditoriale et fiches graphiques — 1er décembre 2026

Six agents ont implémenté et relu la refonte à partir du panel simulé de douze profils. Aucun entretien avec des consommatrices réelles n’est revendiqué.

- Accueil orienté recherche et relevés locaux, navigation horizontale à trois entrées, palette papier/encre/vermillon ; suppression du ticket et des grandes illustrations génériques.
- Catalogue compact avec vraies photos disponibles. La quantité actuelle de la fiche reste distincte du prix historiquement observé.
- `/changements` : fiche pédagogique 130 → 120 g, trois variations calculées avant arrondi, choix paquet/kilo, partage et export SVG portant le statut et les sources. Aucune chronologie ni photographie historique inventée.
- `/explorer/[code]` : historique Open Prices borné à trois pages de douze observations sur la dernière année, regroupées par produit, lieu, base du prix et statut promotionnel. Les dates conservent leur espacement réel ; les bases inconnues restent dans les données brutes.
- Pas de courbe ni de pourcentage pour les promotions aux conditions inconnues. Pas de raccord autour des dates aux montants contradictoires. Les périodes absentes restent inconnues.
- Le dernier montant reçu reste immédiatement visible même si sa base inconnue empêche de tracer un graphique. Partage d’une vue conservant ville, groupe, période et relevé ; export SVG contextualisé. Préférence de ville locale versionnée avec URL prioritaire.

Validation locale : 132 tests dans dix fichiers ; 52 vérifications DOM de navigation et 33 de l’historique et de son hydratation ; contrôles TypeScript web, DB, connecteurs et worker ; build Next.js de production avec Webpack. Vérification réelle dans Chrome : accueil de bureau, fiche pédagogique interactive, catalogue et fiche pédagogique à 390 et 320 pixels sans débordement horizontal.

Limite opérationnelle : les prix contributifs sont consultés avec cache en mémoire ; aucune collecte continue des drives ni archive interne des quantités n’est activée. La fiche de changement de format reste pédagogique. Les sections suivantes retracent les étapes antérieures.

## Refonte grand public et données ouvertes — 1er décembre 2026

Cinq vagues de trois agents ont couvert l’usage consommateur, la conception, l’implémentation, la revue et la contre-revue. Il s’agit d’évaluations simulées et de contrôles du code, pas d’entretiens avec des consommateurs réels.

- Accueil raccourci : recherche, ville et trois raccourcis illustrés au premier écran ; compteurs internes retirés.
- Navigation mobile visible, textes utiles plus lisibles, animations brèves et mouvement réduit respecté.
- Nouveau parcours `/explorer` et `/explorer/[code]` : fiches OFF et relevés Open Prices, sans repli sur les fixtures.
- Corrections des revues : identité du magasin liée au prix, rayon géographique robuste aux erreurs numériques, codes cohérents entre lecteur et route, quantité actuelle séparée du format historique, contexte conservé après erreur et focus contrasté.
- Corrections du parcours de démonstration : prix à payer cohérent entre accueil/fiches/comparateur et évolution calculée sur la période choisie.

Validation : 117 tests dans huit fichiers, 39 contrôles DOM simulés, TypeScript et build Next.js de production réussis. Vérification réelle dans Chrome : accueil de bureau, écrans de 390 et 320 px sans débordement horizontal, recherche par code-barres vers une fiche avec photo et composition OFF, puis consultation de relevés datés et localisés à Montpellier. Le lien du relevé Open Prices `368035` a été ouvert et sa date, son magasin et son prix vérifiés. Une erreur d’hydratation SVG observée a été corrigée en utilisant un seul texte dans `title` ; aucun nouvel échec d’hydratation après rechargement et navigation.

La consultation publique est active dans le code ; le comparateur de panier, les séries amont et les changements de format historiques restent illustratifs. Les alertes et la surveillance continue des drives ne sont pas activées. Les prix au kilo ne sont jamais reconstruits depuis la quantité actuelle d’une fiche. Les photos et les métadonnées manquantes restent signalées.

## Mise à jour du 1er décembre 2026

Le code est publié sur la branche `main` de `sthiefaine/foodprices`. Une copie de travail propre a permis une installation complète depuis npm, puis la génération Prisma, les 98 tests, tous les contrôles TypeScript et le build Next.js avec Turbopack. Ces contrôles ont réussi sans réutiliser les liens de dépendances de la première vérification.

Le réglage des scripts d’installation a été adapté à pnpm 11 (`allowBuilds`). React et React DOM sont déclarés dans les dépendances de développement de l’aperçu autonome. Le lockfile est versionné et Docker/CI l’utilisent en mode figé. Le déploiement Coolify et les collectes réelles restent à réaliser.

## Vérification initiale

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
