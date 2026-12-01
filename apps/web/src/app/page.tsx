import Link from 'next/link';
import { Suspense } from 'react';
import { cities } from '@foodprices/data';
import { Icon } from '@/components/ui';
import { ProductArt } from '@/components/product-art';
import { RecentPrices } from '@/components/recent-prices';
import styles from './overview.module.css';

const essentials = [
  { label: 'Huile', query: 'huile', kind: 'oil', color: 'oil' },
  { label: 'Flocons d’avoine', query: 'flocons avoine', kind: 'oats', color: 'oats' },
  { label: 'Yaourt nature', query: 'yaourt nature', kind: 'yogurt', color: 'yogurt' },
] as const;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ ville?: string }> }) {
  const params = await searchParams;
  const city = cities.find((item) => item.id === params.ville) ?? cities[0]!;
  const explorerHref = `/explorer?ville=${city.id}`;
  return <div className={styles.page}>
    <section className={styles.intro} aria-labelledby="home-title">
      <div className={styles.introHeading}>
        <div>
          <p className={styles.eyebrow}>LE QUOTIDIEN, AU BON FORMAT</p>
          <h1 id="home-title">Vos courses,<br /><span>plus claires.</span></h1>
          <p className={styles.subtitle}>Un produit, son format, les prix relevés près de chez vous.</p>
        </div>
        <div className={styles.receipt} aria-hidden="true">
          <Icon name="basket" size={27} /><span>Les bons repères</span><strong>Prix <b>·</b> Quantité</strong>
          <div className={styles.receiptLine}><i /><i /><i /></div><small>€/kg <b>·</b> €/L <b>·</b> €/pièce</small>
        </div>
      </div>
      <form className={styles.search} action="/explorer" method="get" role="search" aria-label="Rechercher un produit" key={city.id}>
        <label className={styles.searchInput}><Icon name="search" size={22} /><span className="sr-only">Nom du produit ou code-barres</span><input id="home-search" type="search" name="q" maxLength={100} placeholder="Un produit ou un code-barres…" autoComplete="off" /></label>
        <label className={styles.searchCity}><Icon name="location" size={19} /><span className="sr-only">Ville de recherche</span><select name="ville" aria-label="Ville de recherche" defaultValue={city.id}>{cities.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</select><Icon name="chevron" size={15} /></label>
        <button type="submit" className={styles.searchButton}>Rechercher</button>
      </form>
      <Link prefetch={false} href={explorerHref} className={styles.localLink}><Icon name="location" size={17} />Voir les relevés autour de {city.label}</Link>
    </section>
    <section aria-labelledby="essentials-title">
      <div className={styles.sectionHeading}><h2 id="essentials-title">On commence par les essentiels ?</h2><Link prefetch={false} href={explorerHref}>Tous les produits</Link></div>
      <div className={styles.essentials}>{essentials.map((item) => <Link prefetch={false} className={`${styles.essential} ${styles[item.color]}`} href={`/explorer?${new URLSearchParams({ ville: city.id, q: item.query })}`} key={item.kind}><div className={styles.essentialArt} aria-hidden="true"><ProductArt kind={item.kind} name={item.label} /></div><div className={styles.essentialLabel}><h3>{item.label}</h3><span className={styles.essentialAction}><Icon name="search" size={19} /></span></div></Link>)}</div>
    </section>
    <Suspense fallback={<div className={styles.recentLoading} role="status">Chargement des relevés locaux…</div>}><RecentPrices city={city.id} /></Suspense>
    <div className={styles.lowerGrid}>
      <section className={styles.formatCard} aria-labelledby="format-title">
        <div className={styles.cardHeading}><h2 id="format-title">Le paquet change.<br />Et le contenu ?</h2><span className={styles.exampleBadge}>Exemple illustré</span></div>
        <div className={styles.formatVisual}>
          <div className={styles.formatPack}><div aria-hidden="true"><ProductArt kind="chips" name="Illustration de paquet" /></div><span>Avant</span><strong>130 <small>g</small></strong></div>
          <div className={styles.formatDifference}><span aria-hidden="true">→</span><strong>−10 g</strong><small>de contenu</small></div>
          <div className={`${styles.formatPack} ${styles.afterPack}`}><div aria-hidden="true"><ProductArt kind="chips" name="Illustration de paquet" /></div><span>Après</span><strong>120 <small>g</small></strong></div>
        </div>
        <div className={styles.cardFooter}><p>Un exemple pour comprendre le prix au kilo.</p><Link prefetch={false} href={`/changements?ville=${city.id}`}>Voir l’exemple</Link></div>
      </section>
      <section className={styles.sourcesCard} aria-labelledby="sources-title">
        <h2 id="sources-title">Chaque chiffre<br />a son contexte.</h2>
        <div className={styles.sourceRow}><span className={styles.sourceIcon}><Icon name="products" size={23} /></span><div><strong>Open Food Facts</strong><span>Fiches produits et photos contributives</span></div></div>
        <div className={styles.sourceRow}><span className={styles.sourceIcon}><Icon name="store" size={23} /></span><div><strong>Open Prices</strong><span>Relevés datés, lieux déclarés</span></div></div>
        <p className={styles.sourceNote}>Un relevé indique un prix passé, pas le stock du jour.</p><Link prefetch={false} className={styles.methodLink} href={`/methode?ville=${city.id}`}>Comment lire les données</Link>
      </section>
    </div>
    <div className={styles.demoLink}><Icon name="layers" size={18} /><span>Envie de tester le comparateur ?</span><Link prefetch={false} href={`/comparer?ville=${city.id}`}>Explorer les exemples simulés</Link></div>
  </div>;
}
