# Cycles d’amélioration foodprices

## Consignes de travail

L’utilisateur autorise des cycles continus : choisir une amélioration utile, l’implémenter avec plusieurs agents si les périmètres se séparent, faire une revue croisée, vérifier, commit et push sur `main`, puis passer à la suite. Ne pas surveiller Coolify ni attendre le déploiement après le push. Ne jamais présenter un push comme un déploiement vérifié.

La priorité produit est une expérience très simple, tactile et visuelle, avec des boutons qui changent réellement la sélection ou le graphique. Garder ville, date, unité et source auprès des prix. Aucun score fictif, parcours à étapes imposé, relevé inventé, historique de quantité reconstruit ou prétendu entretien consommateur.

Lire l’état Git avant de modifier. Préserver le travail de l’utilisateur, éviter les cycles concurrents et ne pas forcer de push. Le dossier partagé peut ne pas exposer Git ; utiliser alors un checkout isolé du même dépôt. Les versions de Node et pnpm sont déclarées dans le projet ; sur l’ordinateur actuel, Node 24 est disponible dans `/Users/thief/.nvm/versions/node/v24.22.3/bin`.

## Livré

- Refonte éditoriale, catalogue compact, sources OFF/Open Prices actives.
- Historique réel borné et regroupé par lieu/base/statut promotionnel, sans poids historique inventé.
- Partage, export SVG, ville mémorisée et conservation du contexte dans les URL.
- Dernier prix visible même si une base inconnue empêche de tracer un graphique.

## Livré — boutons et vues graphiques

- Grand graphique reprenant la chronologie de la référence fournie, transcription identifiée et attribution de la source.
- Photos des deux emballages issues de cette même illustration, recadrées à l’affichage.
- Boutons Courbes / Barres / Avant-après et Prix du paquet / Prix au kilo ; export fidèle à la vue.
- Accueil à trois gros boutons Huile / Avoine / Yaourt, accès direct aux vrais résultats.
- Historique réel Points / Barres et lecture mobile sans défilement horizontal imposé.

## Livré — Mes produits

- Favoris locaux versionnés, 20 produits maximum sans compte et sans prix figés.
- Boutons Garder/Gardé hors des liens, liste accessible avec retrait et conservation de la ville.
- Fonctionnement en mémoire si le stockage est bloqué ou incompatible, JSON illisible signalé, versions futures préservées.
- Synchronisation entre onglets, relecture avant mutation et focus maintenu après retrait.

## Livré — Accueil centré sur les comparaisons SVG

- Refonte de l’accueil : grande fiche Lay’s avec photos extraites de la référence et SVG directement interactif, mesures paquet/kilo et courbes/barres ; attribution et année non documentée visibles.
- Quatre produits du quotidien aux identités vérifiées : Nutella, Coca-Cola, spaghetti Barilla et beurre Président. Sélection éditoriale, sans classement de ventes revendiqué.
- Fiches locales avec comparaison SVG barres/points uniquement pour deux dates comparables du même produit, magasin et base, sans promotion. Un relevé seul ou une source indisponible ne génère aucune comparaison fictive.
- Ville conservée dans les recherches et fiches ; contraste, commandes tactiles, valeurs en HTML et sources liées. Recherche déplacée après les comparaisons et navigation simplifiée.
- La refonte de l’accueil demandée par l’utilisateur prend priorité sur l’export CSV, qui reste une tâche distincte.

## Livré — Cartes compactes et site réel par défaut

- Composant `ComparisonCard` réutilisable : cartes en trois colonnes sur grand écran, deux sur tablette et une sur mobile. La fiche historique occupe désormais une carte ; recherche et en-tête raccourcis.
- Prix au kilo par défaut pour les solides, au litre pour les boissons ; vues paquet/base inconnue explicites. Les variantes ne mélangent jamais les bases et ne déduisent pas un prix ancien avec le format actuel. L’unité reste dans l’URL, le partage et le réessai, même sans groupe compatible.
- `DATA_MODE=real` par défaut, layout public ouvert aux lecteurs OFF/Open Prices, anciennes pages synthétiques redirigées hors mode démo explicite. API synthétiques et mutations restent refusées. Aucune collecte, aucun suivi continu ni magasin qualifié n’est annoncé.
- Navigation et méthode recentrées sur le site public. Les menus de démonstration sont retirés ; le dossier Lay’s est identifié comme étude historique publiée avec ses limites et sa source.

## Prochains cycles prioritaires

Un cycle actif doit être terminé ou repris, sans lancer un travail concurrent sur les mêmes fichiers.

1. Vérifier la couverture réelle des quatre produits dans les cinq villes et compléter la sélection avec des références documentées lorsque les relevés manquent, sans changer silencieusement le périmètre géographique.
2. Export des observations reçues en CSV, accompagné de leur lieu, date, base, promotion, source et limites de couverture. Protéger les textes contre l’interprétation en formules par les tableurs ; ne pas déduire d’unité inconnue.
3. Comparaison ponctuelle de relevés réels : deux offres avec lieu, date, base, format connu/inconnu et conditions de promotion explicites. Aucune substitution ou garantie d’économie.
4. Améliorer les noms/photos manquants et les erreurs des sources à partir de preuves disponibles, sans enrichissement imaginé ni multiplication inutile des appels.
5. Revue d’usage mobile, clavier et réduction des animations sur les nouvelles fonctionnalités ; corriger les défauts concrets avant d’ajouter une option.

Mettre ce fichier à jour après chaque cycle. Quand les priorités sont terminées, rechercher une amélioration observable ou une anomalie réelle ; ne pas créer un commit artificiel pour remplir un cycle. Le suivi continu des drives et l’archive des conditionnements restent des chantiers distincts exigeant de vraies sources et une intégration opérationnelle.

Le site public utilise `DATA_MODE=real` par défaut. Les fixtures de développement restent accessibles uniquement par sélection explicite du mode démo ; elles ne doivent jamais alimenter les lecteurs OFF/Open Prices ni servir de repli aux pannes de source.
