import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cities, type CitySlug } from '@foodprices/data';
import { Icon } from '@/components/ui';
import { FavoriteButton } from '@/components/saved-products';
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
    <h2>{status === 'rate-limited' ? 'Consultation momentanément limitée' : 'Source temporairement indisponible'}</h2>
    <p>{status === 'rate-limited' ? 'Le quota de consultation est atteint. Réessayez dans quelques instants.' : 'Les données n’ont pas pu être reçues. Réessayez plus tard.'}</p>
    <Link prefetch={false} href={explorerHref(city, query)}>Réessayer</Link>
  </section>;
  if (!empty) return null;
  return <section className={styles.empty}>
    <h2>{query ? 'Aucune fiche sur cette page' : hasMore ? 'Aucun relevé exploitable sur cette page' : 'Aucun relevé reçu dans cette sélection'}</h2>
    <p>{hasMore ? 'D’autres pages restent disponibles. Vous pouvez poursuivre la consultation ci-dessous.' : query ? 'Essayez un autre nom, une marque ou le code-barres du paquet.' : 'Les contributions reçues ne couvrent pas cette sélection. Vous pouvez rechercher un produit ou changer de ville.'}</p>
    <Link prefetch={false} href={explorerHref(city)}>Revenir aux relevés locaux</Link>
  </section>;
}

function ProductCard({ product, city }: { product: PublicProduct; city: CitySlug }) {
  return <article className={`${styles.card} ${styles.productCard}`}>
    <Link prefetch={false} className={styles.cardLink} href={productHref(product.code, city)}>
      <PublicProductImage src={product.imageUrl} name={product.name} />
      <div className={styles.cardBody}>
        {product.brands && <p className={styles.brand}>{product.brands}</p>}
        <h3>{product.name}</h3>
        <p className={styles.quantity}>{product.quantityLabel ? `Fiche actuelle · ${product.quantityLabel}` : 'Format non renseigné'}</p>
        <span className={styles.cardAction}>Ouvrir la fiche<Icon name="chevronRight" size={15} /></span>
      </div>
    </Link>
    <div className={styles.cardSource}><FavoriteButton compact product={{ code: product.code, name: product.name, brands: product.brands, imageUrl: product.imageUrl }} /><span>Prix local à vérifier dans la fiche</span><a className={styles.sourceLink} href={product.sourceUrl} target="_blank" rel="noopener noreferrer">Source produit<Icon name="external" size={14} /></a></div>
  </article>;
}

function LocalPriceCard({ item, city }: { item: LocalPriceItem; city: CitySlug }) {
  const { product, price } = item;
  const name = product?.name || `Code-barres ${price.productCode}`;
  return <article className={`${styles.card} ${styles.localCard}`}>
    <Link prefetch={false} className={styles.cardLink} href={productHref(price.productCode, city)}>
      <PublicProductImage src={product?.imageUrl ?? null} name={name} />
      <div className={styles.cardBody}>
        {product?.brands && <p className={styles.brand}>{product.brands}</p>}
        <h3>{name}</h3>
        <p className={styles.quantity}>{product?.quantityLabel ? `Fiche actuelle · ${product.quantityLabel}` : 'Quantité actuelle non renseignée'}</p>
        <div className={styles.context}><strong>{price.location.name}</strong>{price.location.city && <span>{price.location.city}</span>}<time dateTime={price.date}>{observedDate(price.date)}</time></div>
        {price.discount && <span className={styles.discount}>Promotion au relevé · conditions à vérifier</span>}
      </div>
      <div className={styles.priceBlock}><p className={styles.price}>{euro(price.priceMinor)}<span className={styles.priceUnit}>{priceUnit(price.pricePer)}</span></p><p className={styles.priceLabel}>{priceBasis(price.pricePer)}</p><p className={styles.historicalNote}>Format au jour du relevé non confirmé</p><span className={styles.cardAction}>Ouvrir la fiche<Icon name="chevronRight" size={15} /></span></div>
    </Link>
    <div className={styles.cardSource}><FavoriteButton compact product={{ code: price.productCode, name, brands: product?.brands ?? '', imageUrl: product?.imageUrl ?? null }} /><a className={styles.sourceLink} href={price.sourceUrl} target="_blank" rel="noopener noreferrer">Relevé Open Prices<Icon name="external" size={14} /></a></div>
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
      <div><h1>{query ? 'Rechercher un produit' : `Prix relevés à ${city.label}`}</h1><p className={styles.subline}>{query ? 'Fiches produit Open Food Facts. Les prix locaux se consultent séparément.' : `Magasins à 20 km autour de ${city.label} · relevés contribués et datés.`}</p></div>
    </header>

    <form key={`${query}|${city.id}`} method="get" action="/explorer" className={styles.searchForm} aria-label="Rechercher dans les sources publiques">
      <div className={`${styles.field} ${styles.searchField}`}><label htmlFor="public-search">Produit, marque ou code-barres</label><input id="public-search" name="q" type="search" defaultValue={query} placeholder="Huile, flocons d’avoine, yaourt…" maxLength={120} /></div>
      <input type="hidden" name="ville" value={city.id} />
      <button className={styles.searchButton} type="submit"><Icon name="search" size={20} />Rechercher</button>
    </form>

    <nav className={styles.quickLinks} aria-label="Recherches rapides"><Link prefetch={false} href={explorerHref(city.id)} aria-current={!query ? 'page' : undefined}>Relevés locaux</Link>{[['huile', 'Huile'], ['flocons avoine', 'Avoine'], ['yaourt nature', 'Yaourt nature']].map(([value, label]) => <Link prefetch={false} key={value} href={explorerHref(city.id, value)} aria-current={query === value ? 'page' : undefined}>{label}</Link>)}</nav>

    <section aria-labelledby="public-results-title">
      <div className={styles.sectionHeading}><div><h2 id="public-results-title">{query ? `« ${query} »` : 'Les derniers relevés'}</h2><p>{query ? `${productResult?.source === 'openprices' ? 'Catalogue Open Food Facts synchronisé par Open Prices. ' : ''}Une fiche produit ne garantit pas un relevé à ${city.label}.` : 'Sur les douze derniers mois. Le prix et la disponibilité aujourd’hui restent à vérifier.'}</p></div></div>
      <ProviderState status={result.status} empty={!hasItems} city={city.id} query={query} hasMore={result.hasMore} />
      {result.status === 'ok' && hasItems && <div className={styles.grid}>{productResult ? productResult.items.map(product => <ProductCard key={product.code} product={product} city={city.id} />) : localResult!.items.map(item => <LocalPriceCard key={item.price.id} item={item} city={city.id} />)}</div>}
    </section>

    {result.status === 'ok' && (hasItems || page > 1 || result.hasMore) && <nav className={styles.pagination} aria-label="Pages des résultats"><span>Page {page} · {result.items.length} {query ? 'fiches reçues' : 'relevés reçus'}</span><div>{page > 1 && <Link prefetch={false} href={explorerHref(city.id, query, page - 1)} rel="prev">Précédent</Link>}{result.hasMore && page < 20 && <Link prefetch={false} href={explorerHref(city.id, query, page + 1)} rel="next">Suivant</Link>}</div></nav>}

    <details className={styles.details}><summary>Ce que ces données permettent de comparer</summary><p>Un prix est attaché à son relevé, son lieu et sa date. Le format d’une fiche produit peut avoir changé depuis. Le prix au kilo ou au litre apparaît seulement lorsqu’il est directement déclaré dans le relevé ; il n’est pas calculé à partir du format actuel.</p></details>
    <footer className={styles.attribution}><span>Fiches et photos : <a href="https://world.openfoodfacts.org/terms-of-use" target="_blank" rel="noopener noreferrer">Open Food Facts · ODbL / CC BY-SA</a></span><span>Relevés : <a href="https://prices.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Prices · ODbL</a></span><span>Consultation du {observedDate(result.checkedAt)}</span></footer>
  </div>;
}
