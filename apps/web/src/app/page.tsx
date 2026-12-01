import Link from 'next/link';
import { Suspense } from 'react';
import { cities } from '@foodprices/data';
import { Icon } from '@/components/ui';
import { RecentPrices } from '@/components/recent-prices';
import { QuickExplore } from '@/components/quick-explore';
import styles from './overview.module.css';

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ ville?: string | string[] }> }) {
  const params = await searchParams;
  const requestedCity = Array.isArray(params.ville) ? params.ville[0] : params.ville;
  const city = cities.find((item) => item.id === requestedCity) ?? cities[0]!;
  const explorerHref = `/explorer?ville=${city.id}`;
  return <div className={styles.page}>
    <section className={styles.intro} aria-labelledby="home-title">
      <div className={styles.introHeading}>
        <p className={styles.eyebrow}>PRIX ALIMENTAIRES · {city.label.toLocaleUpperCase('fr-FR')}</p>
        <h1 id="home-title">Qu’est-ce qu’on regarde ?</h1>
      </div>
      <QuickExplore city={city.id} />
      <form className={styles.search} action="/explorer" method="get" role="search" aria-label="Rechercher un produit" key={city.id}>
        <input type="hidden" name="ville" value={city.id} />
        <label className={styles.searchInput}><Icon name="search" size={22} /><span className="sr-only">Nom du produit ou code-barres</span><input id="home-search" type="search" name="q" maxLength={100} placeholder="Ou un autre produit, une marque, un code-barres…" autoComplete="off" /></label>
        <button type="submit" className={styles.searchButton}>Rechercher<Icon name="chevronRight" size={18} /></button>
      </form>
    </section>
    <Suspense fallback={<section className={styles.recentLoading} role="status" aria-live="polite"><span className={styles.loadingLine} aria-hidden="true" /><p>Consultation des relevés autour de {city.label}…</p></section>}><RecentPrices city={city.id} /></Suspense>
    <section className={styles.graphicFeature} aria-labelledby="graphic-title">
      <div className={styles.featureText}>
        <p className={styles.eyebrow}>FICHE PÉDAGOGIQUE</p>
        <h2 id="graphic-title">Choisissez une vue</h2>
        <p>Un même exemple, trois façons de le lire.</p>
        <div className={styles.viewChoices} aria-label="Ouvrir une vue de l’exemple pédagogique">
          <Link prefetch={false} href={`/changements?ville=${city.id}&vue=courbes&mesure=paquet`}><Icon name="chart" size={20} />Courbes</Link>
          <Link prefetch={false} href={`/changements?ville=${city.id}&vue=barres&mesure=paquet`}><Icon name="overview" size={20} />Barres</Link>
          <Link prefetch={false} href={`/changements?ville=${city.id}&vue=formats&mesure=kilo`}><Icon name="products" size={20} />Formats</Link>
        </div>
      </div>
      <div className={styles.formatComparison}>
        <span className={styles.exampleBadge}>Exemple pédagogique · données illustratives</span>
        <div className={styles.formatRow}><span>Avant</span><strong>130 <small>g</small></strong><div className={styles.quantityTrack} aria-hidden="true"><i /></div><span>1,49 € le paquet</span></div>
        <div className={`${styles.formatRow} ${styles.newFormat}`}><span>Après</span><strong>120 <small>g</small></strong><div className={styles.quantityTrack} aria-hidden="true"><i /></div><span>1,61 € le paquet</span></div>
        <div className={styles.formatResults}><div><strong>−7,7 %</strong><span>de quantité</span></div><div><strong>+8,1 %</strong><span>au paquet</span></div><div><strong>+17,1 %</strong><span>au kilo</span></div></div>
      </div>
    </section>
    <div className={styles.methodNote}><p>Un prix est un relevé passé, pas une garantie du prix ou du stock du jour.</p><Link prefetch={false} href={`/methode?ville=${city.id}`}>Sources et méthode<Icon name="chevronRight" size={15} /></Link><Link prefetch={false} className={styles.localLink} href={explorerHref}>Tous les relevés autour de {city.label}</Link></div>
  </div>;
}
