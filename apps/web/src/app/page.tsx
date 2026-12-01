import Link from 'next/link';
import { Suspense } from 'react';
import { cities } from '@foodprices/data';
import { Icon } from '@/components/ui';
import { HomeReference } from '@/components/home-reference';
import { HomeComparisonsLoader } from '@/components/home-comparisons-loader';
import styles from './overview.module.css';

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ ville?: string | string[] }> }) {
  const params = await searchParams;
  const requestedCity = Array.isArray(params.ville) ? params.ville[0] : params.ville;
  const city = cities.find(item => item.id === requestedCity) ?? cities[0]!;
  return <div className={styles.page}>
    <header className={styles.intro}>
      <div><p className={styles.eyebrow}>LE PANIER SOUS LA LOUPE</p><h1>Vos produits.<br />Leurs prix, <span>en clair.</span></h1></div>
      <div className={styles.introAside}><p>Un paquet qui rétrécit ? Un prix qui grimpe ?<br />Regardez les chiffres, tout simplement.</p><a href="#comparaisons-locales">Les relevés à {city.label}<span aria-hidden="true">↘</span></a></div>
    </header>
    <HomeReference city={city.id} />
    <div id="comparaisons-locales" className={styles.localSection}>
      <Suspense fallback={<section className={styles.loading} role="status"><span aria-hidden="true">◌</span><div><h2>Et dans vos rayons ?</h2><p>Consultation des relevés autour de {city.label}…</p></div></section>}><HomeComparisonsLoader city={city.id} cityLabel={city.label} /></Suspense>
    </div>
    <section className={styles.searchSection} aria-labelledby="search-title">
      <div><p className={styles.eyebrow}>À VOUS DE CHOISIR</p><h2 id="search-title">Un autre produit en tête ?</h2><p>Une marque, un aliment ou son code-barres.</p></div>
      <div className={styles.searchArea}><form className={styles.search} action="/explorer" method="get" role="search" aria-label="Rechercher un produit" key={city.id}>
        <input type="hidden" name="ville" value={city.id} /><label className={styles.searchInput}><Icon name="search" size={21} /><span className="sr-only">Nom du produit ou code-barres</span><input id="home-search" type="search" name="q" maxLength={100} placeholder="Café, lait, chocolat…" autoComplete="off" /></label><button type="submit" aria-label="Rechercher un produit"><Icon name="chevronRight" size={23} /></button>
      </form><div className={styles.suggestions}><Link prefetch={false} href={`/explorer?ville=${city.id}&q=cafe`}>Café</Link><Link prefetch={false} href={`/explorer?ville=${city.id}&q=huile`}>Huile</Link><Link prefetch={false} href={`/explorer?ville=${city.id}&q=yaourt`}>Yaourts</Link></div></div>
    </section>
    <div className={styles.methodNote}><p>Des relevés datés et sourcés. Aucun prix ni stock du jour garanti.</p><Link prefetch={false} href={`/methode?ville=${city.id}`}>Notre méthode <span aria-hidden="true">↗</span></Link></div>
  </div>;
}
