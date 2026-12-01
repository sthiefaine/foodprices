import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cities, type CitySlug } from '@foodprices/data';
import { Icon } from '@/components/ui';
import { getLocalPrices, searchPublicProducts } from '@/lib/open-data';
import type { LocalPriceItem, PublicProduct, SearchResult } from '@/lib/open-data-types';
import { PublicProductImage } from './product-image';
import { euro, explorerHref, observedDate, priceBasis, priceUnit, productHref } from './view-utils';
import styles from './explorer.module.css';

export const metadata: Metadata = {
  title: 'Produits et prix observés',
  description: 'Consultez les fiches Open Food Facts et les relevés Open Prices autour de Montpellier, Paris, Lyon, Bordeaux et Lille.',
};

type Params = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

function ProviderState({ status, empty, city, query, hasMore }: { hasMore: boolean; status: SearchResult<unknown>['status']; empty: boolean; city: CitySlug; query: string }) {
  if (status !== 'ok') return <section className={styles.empty} role="status">
    <Icon name="refresh" size={32} />
    <h2>{status === 'rate-limited' ? 'La source a besoin d’une pause' : 'La source ne répond pas pour le moment'}</h2>
    <p>{status === 'rate-limited' ? 'Le quota de consultation est atteint. Réessayez dans quelques instants.' : 'La consultation est temporairement indisponible. Aucun prix de remplacement n’est affiché.'}</p>
    <Link prefetch={false} href={explorerHref(city, query)}>Réessayer la consultation</Link>
  </section>;
  if (!empty) return null;
  return <section className={styles.empty}>
    <Icon name="search" size={34} />
    <h2>{query ? 'Aucune fiche sur cette page' : hasMore ? 'Aucun relevé exploitable sur cette page' : 'Aucun relevé reçu dans cette sélection'}</h2>
    <p>{hasMore ? 'D’autres pages restent disponibles. Vous pouvez poursuivre la consultation ci-dessous.' : query ? 'Essayez un autre nom, une marque ou le code-barres du paquet.' : 'Les contributions reçues ne couvrent pas cette sélection. Vous pouvez rechercher un produit ou changer de ville.'}</p>
    <Link prefetch={false} href={explorerHref(city)}>Revenir aux relevés locaux</Link>
  </section>;
}

function ProductCard({ product, city }: { product: PublicProduct; city: CitySlug }) {
  return <article className={styles.card}>
    <Link prefetch={false} className={styles.cardLink} href={productHref(product.code, city)}>
      <PublicProductImage src={product.imageUrl} name={product.name} />
      <div className={styles.cardBody}>
        {product.brands && <p className={styles.brand}>{product.brands}</p>}
        <h3>{product.name}</h3>
        <p className={styles.quantity}>{product.quantityLabel ? `Fiche actuelle · ${product.quantityLabel}` : 'Format non renseigné'}</p>
        <span className={styles.cardAction}>Voir les relevés locaux<Icon name="search" size={18} /></span>
      </div>
    </Link>
    <div className={styles.cardSource}><a className={styles.sourceLink} href={product.sourceUrl} target="_blank" rel="noopener noreferrer">Fiche Open Food Facts<Icon name="external" size={14} /></a></div>
  </article>;
}

function LocalPriceCard({ item, city }: { item: LocalPriceItem; city: CitySlug }) {
  const { product, price } = item;
  const name = product?.name || `Code-barres ${price.productCode}`;
  return <article className={styles.card}>
    <Link prefetch={false} className={styles.cardLink} href={productHref(price.productCode, city)}>
      <PublicProductImage src={product?.imageUrl ?? null} name={name} />
      <div className={styles.cardBody}>
        {product?.brands && <p className={styles.brand}>{product.brands}</p>}
        <h3>{name}</h3>
        <p className={styles.quantity}>{product?.quantityLabel ? `Fiche actuelle · ${product.quantityLabel}` : 'Format non renseigné'}</p>
        <p className={styles.price}>{euro(price.priceMinor)}<span className={styles.priceUnit}>{priceUnit(price.pricePer)}</span></p>
        <p className={styles.priceLabel}>{priceBasis(price.pricePer)}</p><p className={styles.small}>Format au jour du relevé non confirmé</p>
        <div className={styles.context}><strong>{price.location.name}</strong>{price.location.city && <span>{price.location.city}</span>}<time dateTime={price.date}>Relevé du {observedDate(price.date)}</time>{price.discount && <span>Promotion signalée au relevé</span>}</div>
        <span className={styles.cardAction}>Voir le produit<Icon name="search" size={18} /></span>
      </div>
    </Link>
    <div className={styles.cardSource}><a className={styles.sourceLink} href={price.sourceUrl} target="_blank" rel="noopener noreferrer">Relevé Open Prices<Icon name="external" size={14} /></a></div>
  </article>;
}

export default async function ExplorerPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const query = (first(params.q) ?? '').trim().slice(0, 120);
  const city = cities.find(item => item.id === first(params.ville)) ?? cities[0]!;
  const pageInput = first(params.page) ?? '1';
  const page = /^\d{1,2}$/.test(pageInput) ? Math.min(20, Math.max(1, Number(pageInput))) : 1;
  if (/^(?:\d{8}|\d{12,14})$/.test(query)) redirect(productHref(query, city.id));

  const productResult = query ? await searchPublicProducts(query, page) : null;
  const localResult = query ? null : await getLocalPrices(city.id, page);
  const result = productResult ?? localResult!;
  const hasItems = result.items.length > 0;

  return <div className={styles.page}>
    <header className={styles.heading}>
      <div><p className={styles.eyebrow}><Icon name="basket" size={19} />LES DONNÉES OUVERTES</p><h1>{query ? 'Trouvez votre produit.' : 'Des prix autour de vous.'}</h1><p className={styles.subline}>{query ? productResult?.source === 'openprices' ? 'Fiches Open Food Facts synchronisées par Open Prices.' : 'Fiches Open Food Facts. Ouvrez un produit pour consulter ses relevés locaux.' : `Relevés dans un rayon de 20 km autour de ${city.label}.`}</p></div>
      <span className={styles.sourcePill}><Icon name="globe" size={16} />Sources publiques</span>
    </header>

    <form key={`${query}|${city.id}`} method="get" action="/explorer" className={styles.searchForm} aria-label="Rechercher dans les sources publiques">
      <div className={`${styles.field} ${styles.searchField}`}><label htmlFor="public-search">Produit, marque ou code-barres</label><input id="public-search" name="q" type="search" defaultValue={query} placeholder="Huile, flocons d’avoine, yaourt…" maxLength={120} /></div>
      <div className={`${styles.field} ${styles.cityField}`}><label htmlFor="public-city">Autour de</label><select className="select" id="public-city" name="ville" defaultValue={city.id}>{cities.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}</select></div>
      <button className={styles.searchButton} type="submit"><Icon name="search" size={20} />Rechercher</button>
    </form>

    <nav className={styles.quickLinks} aria-label="Recherches rapides"><Link prefetch={false} href={explorerHref(city.id)}>Relevés locaux</Link>{[['huile', 'Huile'], ['flocons avoine', 'Avoine'], ['yaourt nature', 'Yaourt']].map(([value, label]) => <Link prefetch={false} key={value} href={explorerHref(city.id, value)}>{label}</Link>)}</nav>

    <section aria-labelledby="public-results-title">
      <div className={styles.sectionHeading}><div><h2 id="public-results-title">{query ? `Résultats pour « ${query} »` : `Les derniers relevés · ${city.label}`}</h2><p>{query ? 'La présence d’une fiche ne garantit pas un prix dans votre zone.' : 'Contributions reçues sur les douze derniers mois. Prix et disponibilité actuels non garantis.'}</p></div></div>
      <ProviderState status={result.status} empty={!hasItems} city={city.id} query={query} hasMore={result.hasMore} />
      {result.status === 'ok' && hasItems && <div className={styles.grid}>{productResult ? productResult.items.map(product => <ProductCard key={product.code} product={product} city={city.id} />) : localResult!.items.map(item => <LocalPriceCard key={item.price.id} item={item} city={city.id} />)}</div>}
    </section>

    {result.status === 'ok' && (hasItems || page > 1 || result.hasMore) && <nav className={styles.pagination} aria-label="Pages des résultats"><span>Page {page} · {result.items.length} {query ? 'fiches reçues' : 'relevés reçus'}</span><div>{page > 1 && <Link prefetch={false} href={explorerHref(city.id, query, page - 1)} rel="prev">Précédent</Link>}{result.hasMore && page < 20 && <Link prefetch={false} href={explorerHref(city.id, query, page + 1)} rel="next">Suivant</Link>}</div></nav>}

    <details className={styles.details}><summary>Ce que ces données permettent de comparer</summary><p>Un prix est attaché à son relevé, son lieu et sa date. Le format d’une fiche produit peut avoir changé depuis. Le prix au kilo ou au litre apparaît seulement lorsqu’il est directement déclaré dans le relevé ; il n’est pas calculé à partir du format actuel.</p></details>
    <footer className={styles.attribution}><span>Fiches et photos : <a href="https://world.openfoodfacts.org/terms-of-use" target="_blank" rel="noopener noreferrer">Open Food Facts · ODbL / CC BY-SA</a></span><span>Relevés : <a href="https://prices.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Prices · ODbL</a></span><span>Consultation du {observedDate(result.checkedAt)}</span></footer>
  </div>;
}
