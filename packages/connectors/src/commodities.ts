export interface CommoditySourceDefinition {
  id: string;
  name: string;
  provider: 'dg-agri' | 'world-bank' | 'eurostat' | 'ecb';
  documentationUrl: string;
  discoveryUrl?: string;
  frequency: 'weekly' | 'monthly' | 'annual' | 'to-qualify';
  nativeUnit: string | null;
  currency: 'EUR' | 'USD' | null;
  relation: 'upstream' | 'proxy';
  status: 'candidate';
  externalSeriesId: null;
  dataEndpoint: null;
  limitation: string;
}
const agri = 'https://agridata.ec.europa.eu/extensions/API_Documentation/';
const worldBank = 'https://www.worldbank.org/en/research/commodity-markets';
export const commoditySourceRegistry: readonly CommoditySourceDefinition[] = [
  { id: 'lait-cru-france', name: 'Lait cru France', provider: 'dg-agri', documentationUrl: `${agri}milk.html`, frequency: 'monthly', nativeUnit: 'EUR/100kg', currency: 'EUR', relation: 'upstream', status: 'candidate', externalSeriesId: null, dataEndpoint: null, limitation: 'Prix payé au producteur ; ce n’est pas le coût du yaourt.' },
  { id: 'beurre-ue', name: 'Beurre industriel UE', provider: 'dg-agri', documentationUrl: `${agri}milk.html`, frequency: 'weekly', nativeUnit: 'EUR/100kg', currency: 'EUR', relation: 'upstream', status: 'candidate', externalSeriesId: null, dataEndpoint: null, limitation: 'Produit laitier industriel, distinct de la plaquette de détail.' },
  { id: 'ble-tendre', name: 'Blé tendre', provider: 'dg-agri', documentationUrl: `${agri}cereals.html`, frequency: 'weekly', nativeUnit: null, currency: 'EUR', relation: 'upstream', status: 'candidate', externalSeriesId: null, dataEndpoint: null, limitation: 'Qualité, marché, stade commercial et unité à qualifier.' },
  { id: 'ble-dur', name: 'Blé dur', provider: 'dg-agri', documentationUrl: `${agri}cereals.html`, frequency: 'weekly', nativeUnit: null, currency: 'EUR', relation: 'upstream', status: 'candidate', externalSeriesId: null, dataEndpoint: null, limitation: 'Ne pas remplacer par du blé tendre pour les pâtes.' },
  { id: 'avoine-alimentaire', name: 'Avoine alimentaire', provider: 'dg-agri', documentationUrl: `${agri}cereals.html`, frequency: 'to-qualify', nativeUnit: null, currency: null, relation: 'upstream', status: 'candidate', externalSeriesId: null, dataEndpoint: null, limitation: 'Aucune série française alimentaire récente validée ; avoine fourragère et série annuelle ne sont pas des cours de flocons.' },
  { id: 'sucre-blanc-ue', name: 'Sucre blanc UE', provider: 'dg-agri', documentationUrl: `${agri}sugar.html`, frequency: 'monthly', nativeUnit: 'EUR/t', currency: 'EUR', relation: 'upstream', status: 'candidate', externalSeriesId: null, dataEndpoint: null, limitation: 'Région et spécification à qualifier ; sucre blanc distinct du sucre brut.' },
  { id: 'huile-olive-vierge-extra', name: 'Huile d’olive vierge extra', provider: 'dg-agri', documentationUrl: `${agri}oliveoil.html`, frequency: 'weekly', nativeUnit: 'EUR/100kg', currency: 'EUR', relation: 'upstream', status: 'candidate', externalSeriesId: null, dataEndpoint: null, limitation: 'Pays et marché à fixer ; aucune conversion implicite kilogrammes/litres.' },
  { id: 'huile-tournesol', name: 'Huile de tournesol', provider: 'dg-agri', documentationUrl: `${agri}oilseeds.html`, frequency: 'to-qualify', nativeUnit: null, currency: null, relation: 'proxy', status: 'candidate', externalSeriesId: null, dataEndpoint: null, limitation: 'La présence de graines dans l’API ne prouve pas un cours d’huile ; huile véritable à qualifier.' },
  { id: 'huile-colza', name: 'Huile de colza', provider: 'dg-agri', documentationUrl: `${agri}oilseeds.html`, frequency: 'to-qualify', nativeUnit: null, currency: null, relation: 'proxy', status: 'candidate', externalSeriesId: null, dataEndpoint: null, limitation: 'Graines, huile brute et huile raffinée sont des produits distincts.' },
  ...[
    ['cacao', 'Cacao', 'USD/kg', 'Fèves et référence internationale, pas coût du chocolat.'],
    ['cafe-arabica', 'Café Arabica', 'USD/kg', 'Café vert ; torréfaction et mélange non mesurés.'],
    ['cafe-robusta', 'Café Robusta', 'USD/kg', 'Série distincte de l’Arabica.'],
    ['huile-palme', 'Huile de palme', 'USD/t', 'Spécification internationale, pas facture d’un fabricant.'],
    ['huile-soja', 'Huile de soja', 'USD/t', 'Stade commercial et origine à conserver.'],
  ].map(([id, name, nativeUnit, limitation]): CommoditySourceDefinition => ({
    id: id!, name: name!, nativeUnit: nativeUnit!, limitation: limitation!, provider: 'world-bank',
    documentationUrl: worldBank, discoveryUrl: worldBank, frequency: 'monthly', currency: 'USD',
    relation: 'upstream', status: 'candidate', externalSeriesId: null, dataEndpoint: null,
  })),
];

/** No endpoint is activated from a documentation URL alone. */
export function canImportCommodity(_source: CommoditySourceDefinition): boolean {
  return false;
}
