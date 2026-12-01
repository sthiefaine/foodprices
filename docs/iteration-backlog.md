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

## Prochains cycles prioritaires

Les reprises automatiques du travail sont activées toutes les heures. Un cycle actif doit être terminé ou repris, sans lancer un travail concurrent sur les mêmes fichiers.

1. Export des observations reçues en CSV, accompagné de leur lieu, date, base, promotion, source et limites de couverture. Protéger les textes contre l’interprétation en formules par les tableurs ; ne pas déduire d’unité inconnue.
2. Comparaison ponctuelle de relevés réels : deux offres avec lieu, date, base, format connu/inconnu et conditions de promotion explicites. Aucune substitution ou garantie d’économie.
3. Améliorer les noms/photos manquants et les erreurs des sources à partir de preuves disponibles, sans enrichissement imaginé ni multiplication inutile des appels.
4. Revue d’usage mobile, clavier et réduction des animations sur les nouvelles fonctionnalités ; corriger les défauts concrets avant d’ajouter une option.

Mettre ce fichier à jour après chaque cycle. Quand les priorités sont terminées, rechercher une amélioration observable ou une anomalie réelle ; ne pas créer un commit artificiel pour remplir un cycle. Le suivi continu des drives et l’archive des conditionnements restent des chantiers distincts exigeant de vraies sources et une intégration opérationnelle.

Ne pas changer aveuglément `DATA_MODE=demo` : ce mode protège les anciens parcours synthétiques et les routes OFF/Open Prices y sont déjà actives. La garde globale du layout doit être traitée avant toute migration de mode.
