import type {
  CatalogueFilters, City, CitySlug, CollectionRun, Commodity, FormatChange,
  ImageKind, PriceObservation, Product, QuantityUnit, Retailer, RetailerSlug, Store,
} from './types';

export type * from './types';

/**
 * These records are an explicitly synthetic, deterministic demonstration fixture.
 * Store pages identify candidate locations; neither product formats nor local
 * prices, availability, ingredient declarations or upstream values are qualified.
 */
export const datasetMeta = Object.freeze({
  isDemo: true as const,
  asOf: '2026-11-30T08:00:00.000Z',
  qualifiedStoreCount: 0 as const,
  liveSourceCount: 0 as const,
  notice: 'Démonstration : prix, disponibilités, historiques et cours illustratifs. Aucun relevé réel n’a encore été qualifié.',
});

export const cities: City[] = [
  { id: 'montpellier', label: 'Montpellier', region: 'Occitanie', description: 'Montpellier et agglomération : Montpellier, Lattes et Pérols.' },
  { id: 'paris', label: 'Paris', region: 'Île-de-France', description: 'Paris intra-muros : Charonne, Flandre et Commerce ; canaux de retrait distincts.' },
  { id: 'lyon', label: 'Lyon', region: 'Auvergne-Rhône-Alpes', description: 'Lyon et métropole : Lyon, Écully et Saint-Priest.' },
  { id: 'bordeaux', label: 'Bordeaux', region: 'Nouvelle-Aquitaine', description: 'Bordeaux et métropole : Bordeaux et Mérignac.' },
  { id: 'lille', label: 'Lille', region: 'Hauts-de-France', description: 'Lille et métropole : Lille et Lezennes.' },
];

export const retailers: Retailer[] = [
  { id: 'carrefour', name: 'Carrefour', shortName: 'Carrefour', color: '#176db0' },
  { id: 'leclerc', name: 'E.Leclerc', shortName: 'E.Leclerc', color: '#e78125' },
  { id: 'auchan', name: 'Auchan', shortName: 'Auchan', color: '#d94350' },
  { id: 'u', name: 'Magasins U', shortName: 'U', color: '#b93745' },
  { id: 'monoprix', name: 'Monoprix', shortName: 'Monoprix', color: '#a9365b' },
];

type StoreSeed = [string, string, RetailerSlug, CitySlug, string, Store['channel'], Store['phase'], string, string?];
const storeSeeds: StoreSeed[] = [
  ['montpellier-leclerc-pierres-vives', 'E.Leclerc Pierres Vives', 'leclerc', 'montpellier', 'Montpellier', 'drive', 'core', 'https://www.leclercdrive.fr/region-occitanie-pyrenees-mediterranee/montpellier/drive-montpellier-pierres-vives.aspx'],
  ['montpellier-carrefour-lattes', 'Carrefour Lattes', 'carrefour', 'montpellier', 'Lattes', 'drive', 'core', 'https://www.carrefour.fr/magasin/lattes/drive'],
  ['montpellier-auchan-perols', 'Auchan Pérols', 'auchan', 'montpellier', 'Pérols', 'drive', 'extension', 'https://www.auchan.fr/magasins/drive/auchan-drive-perols-montpellier/s-881'],
  ['paris-carrefour-charonne', 'Carrefour Market Charonne', 'carrefour', 'paris', 'Paris 11e', 'retrait-magasin', 'core', 'https://www.carrefour.fr/magasin/market-paris-charonne/drive'],
  ['paris-leclerc-flandre', 'E.Leclerc Flandre', 'leclerc', 'paris', 'Paris 19e', 'retrait-pieton', 'core', 'https://www.leclercdrive.fr/region-ile-de-france/paris/drive-flandre.aspx'],
  ['paris-monoprix-commerce', 'Monoprix Commerce', 'monoprix', 'paris', 'Paris 15e', 'retrait-magasin', 'extension', 'https://www.monoprix.fr/liste-des-magasins-click-and-collect-courses.html'],
  ['lyon-carrefour-ecully', 'Carrefour Écully', 'carrefour', 'lyon', 'Écully', 'drive', 'core', 'https://www.carrefour.fr/magasin/ecully/drive'],
  ['lyon-leclerc-saint-priest', 'E.Leclerc Saint-Priest', 'leclerc', 'lyon', 'Saint-Priest', 'drive', 'core', 'https://www.leclercdrive.fr/region-auvergne-rhone-alpes/lyon/drive-saint-priest.aspx'],
  ['lyon-u-part-dieu', 'U Express Part-Dieu', 'u', 'lyon', 'Lyon 3e', 'retrait-magasin', 'extension', 'https://www.magasins-u.com/magasin/uexpress-lyonpartdieu'],
  ['bordeaux-leclerc-chartrons', 'E.Leclerc Chartrons', 'leclerc', 'bordeaux', 'Bordeaux', 'drive', 'core', 'https://www.leclercdrive.fr/region-nouvelle-aquitaine/bordeaux/drive-bordeaux---chartrons.aspx'],
  ['bordeaux-carrefour-merignac', 'Carrefour Mérignac', 'carrefour', 'bordeaux', 'Mérignac', 'drive', 'core', 'https://www.carrefour.fr/magasin/merignac/drive'],
  ['bordeaux-auchan-meriadeck', 'Auchan Mériadeck', 'auchan', 'bordeaux', 'Bordeaux', 'retrait-pieton', 'extension', 'https://www.auchan.fr/magasins/click-and-collect/auchan-click-collect-bordeaux-meriadeck/s-969'],
  ['lille-carrefour-euralille', 'Carrefour Euralille', 'carrefour', 'lille', 'Lille', 'retrait-magasin', 'core', 'https://www.carrefour.fr/magasin/lille/drive'],
  ['lille-leclerc-fives', 'E.Leclerc Lille-Fives', 'leclerc', 'lille', 'Lille', 'drive', 'core', 'https://www.leclercdrive.fr/region-hauts-de-france/lille/drive-lille-fives.aspx'],
  ['lille-auchan-lezennes', 'Auchan Villeneuve-d’Ascq–Lezennes', 'auchan', 'lille', 'Lezennes', 'drive', 'extension', 'https://www.auchan.fr/magasins/drive/auchan-drive-villeneuve-d-ascq-lezennes/s-823', 'Commune : Lezennes. Incohérence de code postal sur la fiche officielle à résoudre avant qualification.'],
];
export const stores: Store[] = storeSeeds.map(([id, name, retailerId, cityId, commune, channel, phase, sourceUrl, addressNote]) => ({
  id, name, retailerId, cityId, commune, channel, phase, sourceUrl, status: 'candidate', ...(addressNote ? { addressNote } : {}),
}));

type ProductSeed = {
  slug: string; name: string; brand: string; category: string; categoryLabel: string;
  quantity: number; quantityUnit: QuantityUnit; packLabel: string; imageKind: ImageKind;
  quantityBasis?: 'NET' | 'DRAINED' | 'COUNT'; drainedQuantity?: number;
  ingredients: string[]; commodityIds: string[]; pilot?: boolean; demoPrice: number;
};
const nationalSeeds: ProductSeed[] = [
  { slug: 'lait-demi-ecreme-lactel', name: 'Lait demi-écrémé UHT', brand: 'Lactel', category: 'produits-laitiers', categoryLabel: 'Produits laitiers', quantity: 6000, quantityUnit: 'ml', packLabel: '6 × 1 L · format candidat', imageKind: 'milk', ingredients: ['Lait'], commodityIds: ['lait-cru'], pilot: true, demoPrice: 672 },
  { slug: 'beurre-doux-president', name: 'Beurre doux', brand: 'Président', category: 'produits-laitiers', categoryLabel: 'Produits laitiers', quantity: 250, quantityUnit: 'g', packLabel: '250 g · format candidat', imageKind: 'butter', ingredients: ['Crème de lait'], commodityIds: ['beurre'], pilot: true, demoPrice: 259 },
  { slug: 'yaourt-nature-danone', name: 'Yaourt nature entier', brand: 'Danone', category: 'produits-laitiers', categoryLabel: 'Produits laitiers', quantity: 500, quantityUnit: 'g', packLabel: '4 × 125 g · non sucré · candidat', imageKind: 'yogurt', ingredients: ['Lait', 'Ferments lactiques'], commodityIds: ['lait-cru'], pilot: true, demoPrice: 168 },
  { slug: 'creme-entiere-elle-vire', name: 'Crème entière UHT', brand: 'Elle & Vire', category: 'produits-laitiers', categoryLabel: 'Produits laitiers', quantity: 600, quantityUnit: 'ml', packLabel: '3 × 20 cl · format candidat', imageKind: 'milk', ingredients: ['Crème de lait'], commodityIds: ['lait-cru'], demoPrice: 329 },
  { slug: 'emmental-rape-entremont', name: 'Emmental râpé', brand: 'Entremont', category: 'produits-laitiers', categoryLabel: 'Produits laitiers', quantity: 200, quantityUnit: 'g', packLabel: '200 g · format candidat', imageKind: 'generic', ingredients: ['Lait'], commodityIds: ['lait-cru'], demoPrice: 239 },
  { slug: 'spaghetti-panzani', name: 'Spaghetti de blé dur', brand: 'Panzani', category: 'epicerie', categoryLabel: 'Épicerie', quantity: 500, quantityUnit: 'g', packLabel: '500 g · non complets · candidat', imageKind: 'pasta', ingredients: ['Blé dur'], commodityIds: ['ble-dur'], pilot: true, demoPrice: 129 },
  { slug: 'riz-long-bens-original', name: 'Riz long étuvé', brand: 'Ben’s Original', category: 'epicerie', categoryLabel: 'Épicerie', quantity: 1000, quantityUnit: 'g', packLabel: '1 kg · hors sachets · candidat', imageKind: 'rice', ingredients: ['Riz'], commodityIds: ['riz'], pilot: true, demoPrice: 289 },
  { slug: 'farine-t55-francine', name: 'Farine de blé T55', brand: 'Francine', category: 'epicerie', categoryLabel: 'Épicerie', quantity: 1000, quantityUnit: 'g', packLabel: '1 kg · format candidat', imageKind: 'flour', ingredients: ['Blé tendre'], commodityIds: ['ble-tendre'], pilot: true, demoPrice: 145 },
  { slug: 'sucre-poudre-daddy', name: 'Sucre blanc en poudre', brand: 'Daddy', category: 'epicerie', categoryLabel: 'Épicerie', quantity: 1000, quantityUnit: 'g', packLabel: '1 kg · format candidat', imageKind: 'sugar', ingredients: ['Sucre'], commodityIds: ['sucre'], pilot: true, demoPrice: 179 },
  { slug: 'huile-tournesol-lesieur', name: 'Huile de tournesol', brand: 'Lesieur', category: 'huiles', categoryLabel: 'Huiles', quantity: 1000, quantityUnit: 'ml', packLabel: '1 L · huile pure · candidat', imageKind: 'oil', ingredients: ['Huile de tournesol'], commodityIds: ['tournesol'], pilot: true, demoPrice: 269 },
  { slug: 'huile-colza-lesieur', name: 'Huile de colza', brand: 'Lesieur', category: 'huiles', categoryLabel: 'Huiles', quantity: 1000, quantityUnit: 'ml', packLabel: '1 L · huile pure · candidat', imageKind: 'oil', ingredients: ['Huile de colza'], commodityIds: ['colza'], pilot: true, demoPrice: 249 },
  { slug: 'huile-olive-puget', name: 'Huile d’olive vierge extra', brand: 'Puget', category: 'huiles', categoryLabel: 'Huiles', quantity: 1000, quantityUnit: 'ml', packLabel: '1 L · vierge extra · candidat', imageKind: 'oil', ingredients: ['Huile d’olive vierge extra'], commodityIds: ['huile-olive'], pilot: true, demoPrice: 999 },
  { slug: 'flocons-avoine-quaker', name: 'Flocons d’avoine nature', brand: 'Quaker', category: 'petit-dejeuner', categoryLabel: 'Petit déjeuner', quantity: 500, quantityUnit: 'g', packLabel: '500 g · nature · candidat', imageKind: 'oats', ingredients: ['Avoine'], commodityIds: ['avoine'], pilot: true, demoPrice: 219 },
  { slug: 'lentilles-vertes-vivien-paille', name: 'Lentilles vertes sèches', brand: 'Vivien Paille', category: 'epicerie', categoryLabel: 'Épicerie', quantity: 500, quantityUnit: 'g', packLabel: '500 g · format candidat', imageKind: 'rice', ingredients: ['Lentilles'], commodityIds: [], demoPrice: 229 },
  { slug: 'pois-chiches-daucy', name: 'Pois chiches au naturel', brand: 'd’aucy', category: 'conserves', categoryLabel: 'Conserves', quantity: 400, quantityUnit: 'g', quantityBasis: 'DRAINED', drainedQuantity: 265, packLabel: '400 g net · 265 g égoutté · candidat', imageKind: 'can', ingredients: ['Pois chiches'], commodityIds: [], pilot: true, demoPrice: 139 },
  { slug: 'tomates-concassees-mutti', name: 'Tomates concassées', brand: 'Mutti', category: 'conserves', categoryLabel: 'Conserves', quantity: 400, quantityUnit: 'g', packLabel: '400 g · nature · candidat', imageKind: 'can', ingredients: ['Tomates'], commodityIds: [], pilot: true, demoPrice: 179 },
  { slug: 'thon-naturel-petit-navire', name: 'Thon au naturel', brand: 'Petit Navire', category: 'conserves', categoryLabel: 'Conserves', quantity: 140, quantityUnit: 'g', quantityBasis: 'DRAINED', drainedQuantity: 93, packLabel: '140 g net · 93 g égoutté · candidat', imageKind: 'can', ingredients: ['Thon'], commodityIds: [], pilot: true, demoPrice: 249 },
  { slug: 'haricots-verts-bonduelle', name: 'Haricots verts surgelés', brand: 'Bonduelle', category: 'surgeles', categoryLabel: 'Surgelés', quantity: 1000, quantityUnit: 'g', packLabel: '1 kg · nature · candidat', imageKind: 'generic', ingredients: ['Haricots verts'], commodityIds: [], demoPrice: 349 },
  { slug: 'pain-mie-harrys', name: 'Pain de mie nature', brand: 'Harrys', category: 'epicerie', categoryLabel: 'Épicerie', quantity: 500, quantityUnit: 'g', packLabel: '500 g · avec croûte · candidat', imageKind: 'bread', ingredients: ['Farine de blé'], commodityIds: ['ble-tendre'], pilot: true, demoPrice: 209 },
  { slug: 'cafe-moulu-carte-noire', name: 'Café moulu', brand: 'Carte Noire', category: 'petit-dejeuner', categoryLabel: 'Petit déjeuner', quantity: 250, quantityUnit: 'g', packLabel: '250 g · recette à fixer · candidat', imageKind: 'coffee', ingredients: ['Café'], commodityIds: ['cafe-arabica'], pilot: true, demoPrice: 459 },
  { slug: 'compote-pomme-andros', name: 'Compote de pomme sans sucres ajoutés', brand: 'Andros', category: 'desserts', categoryLabel: 'Desserts', quantity: 400, quantityUnit: 'g', packLabel: '4 × 100 g · format candidat', imageKind: 'yogurt', ingredients: ['Pommes'], commodityIds: [], pilot: true, demoPrice: 199 },
  { slug: 'sauce-basilic-panzani', name: 'Sauce tomate basilic', brand: 'Panzani', category: 'epicerie', categoryLabel: 'Épicerie', quantity: 400, quantityUnit: 'g', packLabel: '400 g · format candidat', imageKind: 'can', ingredients: ['Tomates', 'Basilic'], commodityIds: [], demoPrice: 219 },
  { slug: 'oeufs-plein-air-matines', name: 'Œufs plein air', brand: 'Matines', category: 'produits-frais', categoryLabel: 'Produits frais', quantity: 6, quantityUnit: 'piece', packLabel: '6 œufs · calibre M · candidat', imageKind: 'generic', ingredients: ['Œufs'], commodityIds: [], pilot: true, demoPrice: 239 },
  { slug: 'chips-nature-lays', name: 'Chips nature', brand: 'Lay’s', category: 'aperitif', categoryLabel: 'Apéritif', quantity: 150, quantityUnit: 'g', packLabel: '150 g · format de démonstration', imageKind: 'chips', ingredients: ['Pommes de terre', 'Huile de tournesol'], commodityIds: ['tournesol'], pilot: true, demoPrice: 169 },
  { slug: 'chips-four-lays', name: 'Chips cuites au four nature', brand: 'Lay’s', category: 'aperitif', categoryLabel: 'Apéritif', quantity: 120, quantityUnit: 'g', packLabel: '120 g · exemple de l’image utilisateur', imageKind: 'chips', ingredients: ['Pommes de terre'], commodityIds: [], demoPrice: 161 },
  { slug: 'prince-chocolat', name: 'Biscuits fourrés chocolat', brand: 'Prince', category: 'biscuits', categoryLabel: 'Biscuits et chocolat', quantity: 300, quantityUnit: 'g', packLabel: '300 g · format candidat', imageKind: 'generic', ingredients: ['Blé', 'Sucre', 'Cacao'], commodityIds: ['ble-tendre', 'sucre', 'cacao'], demoPrice: 219 },
  { slug: 'belvita-chocolat', name: 'Biscuits petit déjeuner chocolat', brand: 'belVita', category: 'biscuits', categoryLabel: 'Biscuits et chocolat', quantity: 400, quantityUnit: 'g', packLabel: '400 g · format candidat', imageKind: 'generic', ingredients: ['Céréales', 'Sucre', 'Cacao'], commodityIds: ['ble-tendre', 'sucre', 'cacao'], demoPrice: 299 },
  { slug: 'granola-cookies', name: 'Cookies pépites chocolat', brand: 'Granola', category: 'biscuits', categoryLabel: 'Biscuits et chocolat', quantity: 184, quantityUnit: 'g', packLabel: '184 g · format candidat', imageKind: 'generic', ingredients: ['Blé', 'Sucre', 'Cacao'], commodityIds: ['ble-tendre', 'sucre', 'cacao'], demoPrice: 229 },
  { slug: 'mikado-lait', name: 'Biscuits chocolat au lait', brand: 'Mikado', category: 'biscuits', categoryLabel: 'Biscuits et chocolat', quantity: 90, quantityUnit: 'g', packLabel: '90 g · format candidat', imageKind: 'chocolate', ingredients: ['Blé', 'Cacao', 'Lait'], commodityIds: ['ble-tendre', 'cacao', 'lait-cru'], demoPrice: 169 },
  { slug: 'milka-lait', name: 'Chocolat au lait nature', brand: 'Milka', category: 'biscuits', categoryLabel: 'Biscuits et chocolat', quantity: 100, quantityUnit: 'g', packLabel: '100 g · format candidat', imageKind: 'chocolate', ingredients: ['Cacao', 'Sucre', 'Lait'], commodityIds: ['cacao', 'sucre', 'lait-cru'], pilot: true, demoPrice: 149 },
  { slug: 'nestle-dessert-noir', name: 'Chocolat pâtissier noir', brand: 'Nestlé Dessert', category: 'biscuits', categoryLabel: 'Biscuits et chocolat', quantity: 200, quantityUnit: 'g', packLabel: '200 g · format candidat', imageKind: 'chocolate', ingredients: ['Cacao', 'Sucre'], commodityIds: ['cacao', 'sucre'], demoPrice: 329 },
  { slug: 'mars-lot', name: 'Barres chocolatées', brand: 'Mars', category: 'biscuits', categoryLabel: 'Biscuits et chocolat', quantity: 270, quantityUnit: 'g', packLabel: 'Lot régulier · 270 g · candidat', imageKind: 'chocolate', ingredients: ['Sucre', 'Cacao', 'Lait'], commodityIds: ['sucre', 'cacao', 'lait-cru'], demoPrice: 289 },
  { slug: 'nutella', name: 'Pâte à tartiner noisettes cacao', brand: 'Nutella', category: 'petit-dejeuner', categoryLabel: 'Petit déjeuner', quantity: 400, quantityUnit: 'g', packLabel: '400 g · format candidat', imageKind: 'can', ingredients: ['Sucre', 'Cacao', 'Noisettes'], commodityIds: ['sucre', 'cacao'], demoPrice: 349 },
  { slug: 'chocapic', name: 'Céréales chocolatées', brand: 'Chocapic', category: 'petit-dejeuner', categoryLabel: 'Petit déjeuner', quantity: 375, quantityUnit: 'g', packLabel: '375 g · format candidat', imageKind: 'oats', ingredients: ['Blé', 'Cacao', 'Sucre'], commodityIds: ['ble-tendre', 'cacao', 'sucre'], demoPrice: 319 },
  { slug: 'nescafe-classique', name: 'Café soluble classique', brand: 'Nescafé', category: 'petit-dejeuner', categoryLabel: 'Petit déjeuner', quantity: 100, quantityUnit: 'g', packLabel: '100 g · format candidat', imageKind: 'coffee', ingredients: ['Café'], commodityIds: ['cafe-robusta'], demoPrice: 429 },
  { slug: 'the-noir-lipton', name: 'Thé noir en sachets', brand: 'Lipton', category: 'petit-dejeuner', categoryLabel: 'Petit déjeuner', quantity: 50, quantityUnit: 'g', packLabel: '25 sachets · 50 g · candidat', imageKind: 'generic', ingredients: ['Thé'], commodityIds: ['the'], demoPrice: 219 },
  { slug: 'pompotes-pomme', name: 'Compote pomme en gourdes', brand: 'Pom’Potes', category: 'desserts', categoryLabel: 'Desserts', quantity: 360, quantityUnit: 'g', packLabel: '4 × 90 g · format candidat', imageKind: 'drink', ingredients: ['Pommes'], commodityIds: [], demoPrice: 229 },
  { slug: 'danette-chocolat', name: 'Dessert lacté chocolat', brand: 'Danette', category: 'desserts', categoryLabel: 'Desserts', quantity: 500, quantityUnit: 'g', packLabel: '4 × 125 g · format candidat', imageKind: 'yogurt', ingredients: ['Lait', 'Cacao', 'Sucre'], commodityIds: ['lait-cru', 'cacao', 'sucre'], demoPrice: 229 },
  { slug: 'jambon-superieur-herta', name: 'Jambon cuit supérieur', brand: 'Herta', category: 'produits-frais', categoryLabel: 'Produits frais', quantity: 160, quantityUnit: 'g', packLabel: '4 tranches · 160 g · candidat', imageKind: 'generic', ingredients: ['Viande de porc'], commodityIds: [], demoPrice: 329 },
  { slug: 'coca-cola-original', name: 'Cola original', brand: 'Coca-Cola', category: 'boissons', categoryLabel: 'Boissons', quantity: 1500, quantityUnit: 'ml', packLabel: '1,5 L · format candidat', imageKind: 'drink', ingredients: ['Eau', 'Sucre'], commodityIds: ['sucre'], demoPrice: 189 },
  { slug: 'jus-orange-tropicana', name: 'Jus d’orange', brand: 'Tropicana', category: 'boissons', categoryLabel: 'Boissons', quantity: 1000, quantityUnit: 'ml', packLabel: '1 L · catégorie à fixer · candidat', imageKind: 'drink', ingredients: ['Orange'], commodityIds: [], demoPrice: 299 },
  { slug: 'pesto-barilla', name: 'Pesto vert', brand: 'Barilla', category: 'epicerie', categoryLabel: 'Épicerie', quantity: 190, quantityUnit: 'g', packLabel: '190 g · format candidat', imageKind: 'can', ingredients: ['Basilic', 'Huile'], commodityIds: [], demoPrice: 279 },
  { slug: 'puree-mousline', name: 'Purée nature déshydratée', brand: 'Mousline', category: 'epicerie', categoryLabel: 'Épicerie', quantity: 500, quantityUnit: 'g', packLabel: '500 g sec · format candidat', imageKind: 'generic', ingredients: ['Pommes de terre'], commodityIds: [], demoPrice: 249 },
];

export const nationalProducts: Product[] = nationalSeeds.map(({ demoPrice: _demoPrice, pilot, ...seed }) => ({
  ...seed, id: seed.slug,
  quantityBasis: seed.quantityBasis ?? (seed.quantityUnit === 'piece' ? 'COUNT' : 'NET'),
  unitLabel: seed.quantityBasis === 'DRAINED' ? '€/kg égoutté' : seed.quantityUnit === 'ml' ? '€/L' : seed.quantityUnit === 'g' ? '€/kg' : '€/pièce',
  mdd: false, nationalCandidate: true, pilot: pilot ?? false,
}));

const mddTemplates = [0, 2, 1, 4, 5, 6, 7, 8, 15, 9, 10, 11, 12];
const mddBrands: Record<RetailerSlug, string> = {
  carrefour: 'MDD Carrefour', leclerc: 'MDD E.Leclerc', auchan: 'MDD Auchan', u: 'MDD U', monoprix: 'MDD Monoprix',
};
export const mddProducts: Product[] = retailers.flatMap((retailer) => mddTemplates.map((index) => {
  const template = nationalProducts[index]!;
  const base = template.slug.replace(/-(?:lactel|president|danone|entremont|panzani|original|francine|daddy|mutti|lesieur|puget|quaker)$/, '');
  const slug = `mdd-${base}-${retailer.id}`;
  return { ...template, id: slug, slug, brand: mddBrands[retailer.id], retailerId: retailer.id, mdd: true, nationalCandidate: false, pilot: false };
}));
export const products: Product[] = [...nationalProducts, ...mddProducts];
export const categories = [...new Map(products.map((product) => [product.category, { id: product.category, label: product.categoryLabel }])).values()];

const monthEnds = ['2026-06-30', '2026-07-31', '2026-08-31', '2026-09-30', '2026-10-31', '2026-11-30'];
/** All prices below are invented fixtures, expressed in integer cents. */
const demoBasePrices = new Map(nationalSeeds.map((seed) => [seed.slug, seed.demoPrice]));
function hash(value: string): number {
  let result = 17;
  for (const char of value) result = (result * 31 + char.charCodeAt(0)) % 1_000_003;
  return result;
}
function demoPrice(product: Product, store: Store, month: number): number {
  const mddIndex = product.mdd ? mddTemplates.find((index) => nationalProducts[index]?.name === product.name) : undefined;
  const source = mddIndex === undefined ? product.id : nationalProducts[mddIndex]!.id;
  const base = demoBasePrices.get(source) ?? 199;
  const pointOffset = (hash(store.id) % 11 - 5) * 0.012;
  const slope = (hash(product.id) % 13 - 5) * 0.007;
  const wave = [0, 0.014, -0.006, 0.011, 0.004, 0][month] ?? 0;
  return Math.max(15, Math.round(base * (product.mdd ? 0.69 : 1) * (1 + pointOffset + (month - 5) * slope + wave)));
}

export const observations: PriceObservation[] = products.flatMap((product) => stores
  .filter((store) => !product.mdd || product.retailerId === store.retailerId)
  .flatMap((store) => monthEnds.map((date, month): PriceObservation => {
    const selector = hash(`${product.id}:${store.id}`);
    const latest = month === monthEnds.length - 1;
    const availability: PriceObservation['availability'] = latest && selector % 37 === 0 ? 'not-listed' : latest && selector % 23 === 0 ? 'out-of-stock' : 'available';
    const parseError = latest && selector % 71 === 0;
    const technicalStatus: PriceObservation['technicalStatus'] = parseError ? 'parse-error' : 'success';
    const priceMinor = availability === 'available' && !parseError ? demoPrice(product, store, month) : null;
    return {
      id: `demo-${product.id}-${store.id}-${date}`, productId: product.id, storeId: store.id,
      date: `${date}T08:00:00.000Z`, priceMinor, regularPriceMinor: priceMinor,
      availability: parseError ? 'unknown' : availability, technicalStatus, isDemo: true,
      packQuantity: product.quantity, packUnit: product.quantityUnit,
      quantityBasis: product.quantityBasis,
      ...(product.drainedQuantity === undefined ? {} : { drainedQuantity: product.drainedQuantity }),
    };
  })));

function commoditySeries(values: number[]) { return monthEnds.map((date, index) => ({ date, value: values[index]! })); }
type CommoditySeed = Omit<Commodity, 'data' | 'isDemo'> & { values: number[] };
const commoditySeeds: CommoditySeed[] = [
  { id: 'lait-cru', name: 'Lait cru · France', description: 'Indicateur amont mensuel ; ne représente pas le coût du yaourt. Valeurs illustratives, série source à qualifier.', nativeUnit: '€/100 kg', currency: 'EUR', frequency: 'monthly', sourceName: 'DG AGRI', sourceUrl: 'https://agriculture.ec.europa.eu/data-and-analysis/markets/overviews/market-observatories/milk_en', status: 'candidate', relationship: 'upstream', color: '#4f8eae', values: [46.2, 46.8, 47.1, 46.9, 46.4, 45.8] },
  { id: 'beurre', name: 'Beurre · Union européenne', description: 'Produit laitier industriel. La source est hebdomadaire ; points de démonstration mensuels uniquement.', nativeUnit: '€/100 kg', currency: 'EUR', frequency: 'weekly', sourceName: 'DG AGRI', sourceUrl: 'https://agridata.ec.europa.eu/extensions/API_Documentation/milk.html', status: 'candidate', relationship: 'upstream', color: '#d6aa3e', values: [680, 710, 696, 660, 635, 620] },
  { id: 'ble-tendre', name: 'Blé tendre', description: 'Grain avant mouture. Place française et qualité à fixer ; série hebdomadaire à qualifier.', nativeUnit: '€/t', currency: 'EUR', frequency: 'weekly', sourceName: 'DG AGRI', sourceUrl: 'https://agridata.ec.europa.eu/extensions/API_Documentation/cereals.html', status: 'candidate', relationship: 'upstream', color: '#b88742', values: [224, 216, 218, 210, 207, 212] },
  { id: 'ble-dur', name: 'Blé dur', description: 'Indicateur destiné au rapprochement avec les pâtes ; ne pas substituer le blé tendre.', nativeUnit: '€/t', currency: 'EUR', frequency: 'weekly', sourceName: 'DG AGRI', sourceUrl: 'https://agridata.ec.europa.eu/extensions/API_Documentation/cereals.html', status: 'needs-qualification', relationship: 'upstream', color: '#a77f40', values: [305, 300, 307, 298, 291, 294] },
  { id: 'avoine', name: 'Avoine · série alimentaire à qualifier', description: 'Aucune série française alimentaire récente validée. Ces points synthétiques ne constituent pas un cours de l’avoine des flocons.', nativeUnit: '€/t', currency: 'EUR', frequency: 'weekly', sourceName: 'DG AGRI', sourceUrl: 'https://agridata.ec.europa.eu/extensions/API_Documentation/cereals.html', status: 'needs-qualification', relationship: 'proxy', color: '#b99761', values: [238, 241, 234, 229, 226, 222] },
  { id: 'riz', name: 'Riz · marché international', description: 'Indicateur international mensuel ; origine et variété de référence à qualifier pour chaque produit.', nativeUnit: 'USD/t', currency: 'USD', frequency: 'monthly', sourceName: 'Banque mondiale · Pink Sheet', sourceUrl: 'https://www.worldbank.org/en/research/commodity-markets', status: 'candidate', relationship: 'proxy', color: '#7d9b78', values: [420, 416, 409, 400, 406, 398] },
  { id: 'sucre', name: 'Sucre blanc · Union européenne', description: 'Série mensuelle régionale à qualifier ; ne décrit pas le prix contractuel payé par une marque.', nativeUnit: '€/t', currency: 'EUR', frequency: 'monthly', sourceName: 'DG AGRI', sourceUrl: 'https://agridata.ec.europa.eu/extensions/API_Documentation/sugar.html', status: 'candidate', relationship: 'upstream', color: '#9e88b5', values: [590, 578, 564, 559, 552, 548] },
  { id: 'huile-olive', name: 'Huile d’olive vierge extra', description: 'Marché et origine à préciser. Série amont hebdomadaire ; distincte du prix embouteillé en France.', nativeUnit: '€/100 kg', currency: 'EUR', frequency: 'weekly', sourceName: 'DG AGRI', sourceUrl: 'https://agridata.ec.europa.eu/extensions/API_Documentation/oliveoil.html', status: 'candidate', relationship: 'upstream', color: '#83994a', values: [590, 572, 550, 532, 514, 498] },
  { id: 'tournesol', name: 'Graines de tournesol · proxy', description: 'Proxy graines uniquement. Aucune série d’huile raffinée n’a été qualifiée ; ne pas assimiler ces valeurs au coût de la bouteille.', nativeUnit: '€/t', currency: 'EUR', frequency: 'weekly', sourceName: 'DG AGRI', sourceUrl: 'https://agridata.ec.europa.eu/extensions/API_Documentation/oilseeds.html', status: 'needs-qualification', relationship: 'proxy', color: '#d7ad34', values: [470, 481, 475, 461, 452, 447] },
  { id: 'colza', name: 'Graines de colza · proxy', description: 'Proxy amont graines. Huile brute et huile raffinée restent des séries distinctes à qualifier.', nativeUnit: '€/t', currency: 'EUR', frequency: 'weekly', sourceName: 'DG AGRI', sourceUrl: 'https://agridata.ec.europa.eu/extensions/API_Documentation/oilseeds.html', status: 'needs-qualification', relationship: 'proxy', color: '#c5aa3e', values: [484, 495, 491, 479, 470, 465] },
  { id: 'cacao', name: 'Cacao · référence internationale', description: 'Fèves et référence internationale mensuelle ; ne représente ni le chocolat transformé ni la marge du fabricant.', nativeUnit: 'USD/kg', currency: 'USD', frequency: 'monthly', sourceName: 'Banque mondiale · Pink Sheet', sourceUrl: 'https://www.worldbank.org/en/research/commodity-markets', status: 'candidate', relationship: 'upstream', color: '#9b6953', values: [6.8, 7.2, 7.7, 7.3, 7.0, 6.6] },
  { id: 'cafe-arabica', name: 'Café arabica', description: 'Indicateur mensuel de café vert ; mélange, torréfaction et emballage non mesurés.', nativeUnit: 'USD/kg', currency: 'USD', frequency: 'monthly', sourceName: 'Banque mondiale · Pink Sheet', sourceUrl: 'https://www.worldbank.org/en/research/commodity-markets', status: 'candidate', relationship: 'upstream', color: '#8c6c52', values: [5.6, 5.8, 6.1, 6.2, 6.0, 5.9] },
  { id: 'cafe-robusta', name: 'Café robusta', description: 'Indicateur mensuel de café vert, distinct de l’arabica et du café soluble transformé.', nativeUnit: 'USD/kg', currency: 'USD', frequency: 'monthly', sourceName: 'Banque mondiale · Pink Sheet', sourceUrl: 'https://www.worldbank.org/en/research/commodity-markets', status: 'candidate', relationship: 'upstream', color: '#77614d', values: [3.6, 3.7, 3.8, 3.9, 3.7, 3.5] },
  { id: 'the', name: 'Thé · moyenne internationale', description: 'Moyenne de marchés d’enchères ; proxy de catégorie et non prix d’achat d’une marque.', nativeUnit: 'USD/kg', currency: 'USD', frequency: 'monthly', sourceName: 'Banque mondiale · Pink Sheet', sourceUrl: 'https://www.worldbank.org/en/research/commodity-markets', status: 'candidate', relationship: 'proxy', color: '#748956', values: [2.7, 2.75, 2.71, 2.68, 2.65, 2.69] },
];
export const commodities: Commodity[] = commoditySeeds.map(({ values, ...seed }) => ({ ...seed, data: commoditySeries(values), isDemo: true }));

/** This is the user's historical illustration, not a current finding about Lay's. */
export const formatChanges: FormatChange[] = [{
  id: 'demo-exemple-chips-utilisateur', productId: 'chips-four-lays', oldQuantity: 130, newQuantity: 120, quantityUnit: 'g',
  oldPriceMinor: 149, newPriceMinor: 161, date: '2026-11-30', status: 'demo',
  description: 'Exemple pédagogique repris de l’image partagée : 130 g à 1,49 € puis 120 g à 1,61 €. Aucune observation locale ni succession commerciale actuelle validée.',
}];

export const collectionRuns: CollectionRun[] = stores.map((store) => ({
  id: `candidate-${store.id}`, storeId: store.id, scheduledAt: '2026-12-01T06:00:00.000Z', status: 'not-started',
  expectedOffers: store.cityId === 'montpellier' && store.phase === 'core' ? 20 : 56,
  successfulOffers: 0, note: 'Connecteur candidat. Aucune collecte réelle lancée ; qualification requise.',
}));

export function getProduct(slugOrId: string): Product | undefined {
  return products.find((product) => product.slug === slugOrId || product.id === slugOrId);
}
export function getStore(id: string): Store | undefined { return stores.find((store) => store.id === id); }
export function getCommodity(id: string): Commodity | undefined { return commodities.find((commodity) => commodity.id === id); }

/** Returns observations, including explicit absences, in ascending date order. */
export function getProductHistory(productId: string, storeId?: string): PriceObservation[] {
  const canonicalId = getProduct(productId)?.id ?? productId;
  return observations.filter((observation) => observation.productId === canonicalId && (!storeId || observation.storeId === storeId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.storeId.localeCompare(b.storeId));
}
/** The latest observation can contain a missing price; never silently revive an older available one. */
export function getLatestObservation(productId: string, storeId?: string): PriceObservation | undefined {
  return getProductHistory(productId, storeId).at(-1);
}
export function getProductOffers(productId: string, cityId?: CitySlug): { store: Store; observation: PriceObservation }[] {
  const product = getProduct(productId);
  if (!product) return [];
  return stores.filter((store) => (!cityId || store.cityId === cityId) && (!product.mdd || product.retailerId === store.retailerId))
    .flatMap((store) => {
      const observation = getLatestObservation(product.id, store.id);
      return observation ? [{ store, observation }] : [];
    });
}

function searchText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’']/g, ' ').toLocaleLowerCase('fr-FR');
}
export function filterProducts(filters: CatalogueFilters = {}): Product[] {
  const query = searchText(filters.query?.trim() ?? '');
  return products.filter((product) => {
    if (filters.category && product.category !== filters.category) return false;
    if (filters.mdd !== undefined && product.mdd !== filters.mdd) return false;
    if (filters.retailer && product.mdd && product.retailerId !== filters.retailer) return false;
    if (query && !searchText(`${product.name} ${product.brand} ${product.categoryLabel} ${product.packLabel}`).includes(query)) return false;
    if (filters.city || filters.retailer) {
      const contexts = stores.filter((store) => (!filters.city || store.cityId === filters.city) && (!filters.retailer || store.retailerId === filters.retailer));
      if (!contexts.some((store) => (!product.mdd || product.retailerId === store.retailerId) && getLatestObservation(product.id, store.id))) return false;
    }
    return true;
  });
}
