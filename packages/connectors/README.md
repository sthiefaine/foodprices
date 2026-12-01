# Connecteurs foodprices

Le package racine est **réservé au serveur Node.js** : il exporte les contrats, adaptateurs fermés et le téléchargement HTTPS. Pour une interface client, importer uniquement `@foodprices/connectors/registry`.

## État actuel

Les cinq enseignes et quatorze indicateurs sont des candidats documentés. Aucun endpoint marchand, série précise ou droit d’automatisation n’a été qualifié. Les adaptateurs refusent donc les appels de découverte et retournent un refus technique de collecte ; ils ne fabriquent ni prix, ni rupture de stock, ni relevé réussi.

`availability` et `technicalStatus` sont deux axes séparés. Une erreur réseau ne devient jamais une absence commerciale. Les futurs succès doivent fournir prix payable en centimes, quantité et base, contexte vérifié, dates, version de paquet et preuve privée traçable.

## Téléchargement sécurisé

`secureDownload(url, policy)` exige une liste de domaines exacts. Il refuse HTTP, ports différents de 443, identifiants, fragments, IP littérales et réponses compressées. Les résolutions DNS comprenant une adresse privée, réservée ou locale sont rejetées ; l’adresse publique choisie est fixée dans la connexion TLS, avec le hostname original pour la validation du certificat.

Chaque redirection est revalidée, y compris son DNS. Le temps total, les octets, le nombre de redirections et les types de contenu sont bornés. Les paramètres de requête ne sont conservés dans la provenance que si leurs noms figurent explicitement dans `publicQueryParameters` ; aucun secret d’URL n’est journalisé par le package.

Ce téléchargement ne décode pas les images et ne remplace pas la validation MIME/signature, la limite de pixels, le réencodage, le contrôle des droits et l’accès privé aux preuves. Les sous-ressources d’un éventuel navigateur devront être filtrées par un composant équivalent avant l’activation d’un collecteur Playwright.

## Sources de définition

- DG AGRI : <https://agridata.ec.europa.eu/extensions/API_Documentation/GeneralInfo.html>
- Banque mondiale : <https://www.worldbank.org/en/research/commodity-markets>
- pg-boss : <https://pgboss.io/api/jobs>

Le lait cru reste mensuel, les produits laitiers industriels hebdomadaires ; l’avoine alimentaire et les huiles de tournesol/colza nécessitent une qualification supplémentaire. Graines, huile brute et huile raffinée ne sont jamais fusionnées en une série.
