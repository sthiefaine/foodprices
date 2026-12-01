import type { Metadata } from 'next';
import { cities } from '@foodprices/data';
import { SavedProductsView } from '@/components/saved-products';

export const metadata: Metadata = {
  title: 'Mes produits',
  description: 'Retrouvez vos produits gardés dans ce navigateur et consultez leurs relevés datés, sans compte.',
};

export default async function SavedProductsPage({ searchParams }: { searchParams: Promise<{ ville?: string | string[] }> }) {
  const params = await searchParams;
  const requestedCity = Array.isArray(params.ville) ? params.ville[0] : params.ville;
  const city = cities.find((item) => item.id === requestedCity) ?? cities[0]!;
  return <div><header className="page-heading"><div><p className="page-eyebrow">VOTRE LISTE</p><h1 className="page-title">Mes produits</h1><p className="page-description">Vos produits à portée de main, sans compte.</p></div></header><SavedProductsView city={city.id} /></div>;
}
