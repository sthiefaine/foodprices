import { HomeComparisons } from '../../apps/web/src/components/home-comparisons';
import type { CitySlug } from '@foodprices/data';

// Offline preview: editorial identities only. No prices or photos are fabricated.
export function HomeComparisonsLoader({ city, cityLabel }: { city: CitySlug; cityLabel: string }) {
  const identities = [
    { code: '3017620422003', category: 'Pâte à tartiner', label: 'Nutella' },
    { code: '5449000000996', category: 'Boisson', label: 'Coca-Cola original' },
    { code: '8076800195057', category: 'Pâtes', label: 'Spaghetti n°5 Barilla' },
    { code: '3228020470161', category: 'Beurre', label: 'Beurre doux Président' },
  ];
  return <div><p style={{ fontSize: '.8rem', marginBottom: 16 }}>Aperçu hors connexion : les prix et les photos des quatre produits sont consultés dans la version serveur.</p><HomeComparisons city={city} cityLabel={cityLabel} cards={identities.map(item => ({ ...item, product: null, productStatus: 'unavailable', historyStatus: 'unavailable', state: 'empty', first: null, last: null, groupKey: null, changePercent: null, coverage: { checkedAt: '2026-12-01T00:00:00Z', partial: false, rejectedCount: 0, receivedCount: 0 } }))} /></div>;
}
