import Link from 'next/link';
import { Suspense } from 'react';
import { cities } from '@foodprices/data';
import { Icon } from '@/components/ui';
import { HomeComparisons } from '@/components/home-comparisons';
import { HomeComparisonsLoader } from '@/components/home-comparisons-loader';
import styles from './overview.module.css';

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ ville?: string | string[] }> }) {
  const params = await searchParams;
  const requestedCity = Array.isArray(params.ville) ? params.ville[0] : params.ville;
  const city = cities.find(item => item.id === requestedCity) ?? cities[0]!;
  return <div className={styles.page}>
    <header className={styles.intro}>
      <div><h1>Comparez les prix.</h1><p>Au kilo pour les aliments. Au litre pour les boissons.</p></div>
      <div className={styles.searchArea}><form className={styles.search} action="/explorer" method="get" role="search" aria-label="Rechercher un produit" key={city.id}>
        <input type="hidden" name="ville" value={city.id} /><label className={styles.searchInput}><Icon name="search" size={20} /><span className="sr-only">Nom du produit ou code-barres</span><input id="home-search" type="search" name="q" maxLength={100} placeholder="Un produit, une marque, un code-barres…" autoComplete="off" /></label><button type="submit" aria-label="Rechercher un produit"><Icon name="chevronRight" size={22} /></button>
      </form><div className={styles.suggestions}><Link prefetch={false} href={`/explorer?ville=${city.id}&q=cafe`}>Café</Link><Link prefetch={false} href={`/explorer?ville=${city.id}&q=huile`}>Huile</Link><Link prefetch={false} href={`/explorer?ville=${city.id}&q=yaourt`}>Yaourts</Link></div></div>
    </header>
    <Suspense fallback={<div><p className={styles.loading} role="status">Consultation des relevés autour de {city.label}…</p><HomeComparisons cards={[]} city={city.id} cityLabel={city.label} /></div>}><HomeComparisonsLoader city={city.id} cityLabel={city.label} /></Suspense>
    <div className={styles.methodNote}><p>Prix datés et sourcés. Aucun prix ni stock du jour garanti.</p><Link prefetch={false} href={`/methode?ville=${city.id}`}>Sources et méthode ↗</Link></div>
  </div>;
}
