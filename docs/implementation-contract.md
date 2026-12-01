# Contrat de la première version

Le plan source est `output/pdf/foodprices_plan_technique_2026-11-30.pdf`.

- Cible : Next.js 16 App Router, React 19, Node 24 LTS. pnpm workspaces.
- Racine orchestrée par le coordinateur ; aucun agent ne modifie package.json racine ni tsconfig racine.
- Source des types partagés : packages/data/src/types.ts. Aucun prix de démonstration n'est un relevé réel.
- Imports données : @foodprices/data ; exports attendus cities, retailers, stores, products, commodities, observations, formatChanges, collectionRuns, datasetMeta, getProduct, getStore, getLatestObservation, getProductHistory, getProductOffers, filterProducts, getCommodity.
- datasetMeta : { isDemo: true, asOf: string, qualifiedStoreCount: 0, liveSourceCount: 0, notice: string }.
- Les données marchandes et séries synthétiques restent signalées « Démonstration » dans toutes les vues et API. Les magasins sont candidats, les collectes ne sont pas lancées.
- Routes : /, /produits, /produits/[slug], /comparer, /matieres-premieres, /matieres-premieres/[id], /changements, /methode, /admin, /api/v1/*, /health/live et /health/ready.
- Imports UI : @/components/ui exports Icon, PageHeading, Badge, StatCard, EmptyState, DemoNotice ; @/components/product-art exports ProductArt ; @/components/charts exports PriceChart et Sparkline. Icon props name:string,size?:number,className?:string. ProductArt props kind:ImageKind,name:string,className?:string. Pas de photos externes requises au prototype : illustrations SVG locales exactes et légères.
- Interface partagée attendue PageHeading({eyebrow?:string,title:string,description?:string,children?:ReactNode}); Badge({children,tone?:'neutral'|'green'|'orange'|'red'|'blue'}); StatCard({label,value,detail?,icon?}); EmptyState({title,description}); DemoNotice().
- Direction visuelle : observatoire éditorial moderne, fond #f5f7fa, cartes blanches, texte #162a35, accent teal #087f7a, orange réservé aux variations ; sidebar sombre #112c36 et navigation mobile. Corps 16px minimum. Pas de dépendance iconographique distante.
- Les pages peuvent employer des classes CSS sémantiques : page-heading, page-eyebrow, page-title, page-description, stats-grid, stat-card, panel, panel-header, panel-title, panel-description, button, button-primary, button-secondary, chip, badge, product-grid, product-card, product-art, data-table, table-wrap, toolbar, select, input, muted, stack, inline, two-column, three-column, positive, negative, empty-state, divider.
- Agent UI possède apps/web/src/app/globals.css et apps/web/src/components/*. Autres agents ajoutent leurs styles via les classes existantes ou fichiers de modules isolés ; aucune modification globale concurrente.
- Les handlers admin de mutation sont refusés tant qu'une identité serveur autorisée n'est pas configurée. Aucune route publique ne déclenche un collecteur.
- Ne pas mettre de Base64 image en DB : les médias définitifs utilisent un volume worker RW / web RO ; preuves privées.
- Aucun agent ne déploie, ne crée de Site cloud ou de dépôt distant, ne push, ni ne lance de collectes externes sans qualification.
