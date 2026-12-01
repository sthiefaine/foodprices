import Link from 'next/link';
import { cities, getProductOffers, products, retailers, stores, type CitySlug, type PriceObservation, type Product, type RetailerSlug } from '@foodprices/data';
import { Badge, DemoNotice, EmptyState, Icon, PageHeading } from '@/components/ui';
import { ProductArt } from '@/components/product-art';
import styles from './catalogue.module.css';

type SearchParams = { q?: string; ville?: string; categorie?: string; enseigne?: string; gamme?: string; tri?: string; page?: string };
const pageSize = 12;
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
const money = (minor: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(minor / 100);
const numeric = (value: number) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

function observationUnitPrice(observation: PriceObservation, product: Product) {
  const basis = observation.quantityBasis ?? product.quantityBasis;
  const quantity = basis === 'DRAINED' ? observation.drainedQuantity ?? product.drainedQuantity : observation.packQuantity;
  if (observation.priceMinor === null || quantity === undefined || quantity <= 0) return null;
  return observation.priceMinor / 100 / (quantity / (observation.packUnit === 'piece' ? 1 : 1000));
}

export default async function CataloguePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const input = await searchParams;
  const raw = Object.fromEntries(Object.entries(input).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value])) as SearchParams;
  const q = (raw.q ?? '').trim().slice(0, 200);
  const city: CitySlug = cities.some((item) => item.id === raw.ville) ? raw.ville as CitySlug : 'montpellier';
  const retailer = retailers.some((item) => item.id === raw.enseigne) ? raw.enseigne as RetailerSlug : undefined;
  const categories = [...new Map(products.map((product) => [product.category, product.categoryLabel])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  const category = categories.some(([id]) => id === raw.categorie) ? raw.categorie : undefined;
  const range = ['nationales', 'mdd'].includes(raw.gamme ?? '') ? raw.gamme : undefined;
  const sort = raw.tri === 'prix' || raw.tri === 'nom' ? raw.tri : 'selection';
  const applicableStores = stores.filter((store) => (!city || store.cityId === city) && (!retailer || store.retailerId === retailer));
  const applicableRetailers = new Set(applicableStores.map((store) => store.retailerId));
  const offerMap = new Map(products.map((product) => [product.id, getProductOffers(product.id, city).filter(({ store, observation }) => (!retailer || store.retailerId === retailer) && observation && observation.technicalStatus === 'success' && observation.availability === 'available' && observation.priceMinor !== null).sort((a, b) => b.observation.date.localeCompare(a.observation.date) || (a.observation.priceMinor ?? 0) - (b.observation.priceMinor ?? 0))]));
  let filtered = products.filter((product) => {
    if (applicableStores.length === 0) return false;
    if (q && !normalize(`${product.name} ${product.brand} ${product.categoryLabel} ${product.packLabel}`).includes(normalize(q))) return false;
    if (category && product.category !== category) return false;
    if (range === 'nationales' && product.mdd) return false;
    if (range === 'mdd' && !product.mdd) return false;
    if (product.mdd && product.retailerId && !applicableRetailers.has(product.retailerId)) return false;
    return true;
  });
  filtered = filtered.sort((a, b) => {
    if (sort === 'nom') return a.name.localeCompare(b.name, 'fr');
    if (sort === 'prix') return (offerMap.get(a.id)?.[0]?.observation.priceMinor ?? Number.POSITIVE_INFINITY) - (offerMap.get(b.id)?.[0]?.observation.priceMinor ?? Number.POSITIVE_INFINITY) || a.name.localeCompare(b.name, 'fr');
    return Number(b.pilot) - Number(a.pilot) || Number(a.mdd) - Number(b.mdd) || a.name.localeCompare(b.name, 'fr');
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const requestedPage = Number.parseInt(raw.page ?? '1', 10);
  const page = Math.min(pageCount, Math.max(1, Number.isFinite(requestedPage) ? requestedPage : 1));
  const displayed = filtered.slice((page - 1) * pageSize, page * pageSize);
  const hasFilters = Boolean(q || retailer || category || range);
  const queryForPage = (target: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (city) params.set('ville', city);
    if (retailer) params.set('enseigne', retailer);
    if (category) params.set('categorie', category);
    if (range) params.set('gamme', range);
    if (sort !== 'selection') params.set('tri', sort);
    params.set('page', String(target));
    return `/produits?${params.toString()}`;
  };
  const productHref = (product: Product, storeId?: string) => {
    const store = stores.find((item) => item.id === storeId);
    const params = new URLSearchParams({ ville: store?.cityId ?? city });
    if (storeId) params.set('magasin', storeId);
    return `/produits/${product.slug}?${params}`;
  };

  return (
    <div className="stack">
      <PageHeading eyebrow="LE CATALOGUE" title="Chaque produit a son histoire." description="Retrouvez son prix, son contenu et les ingrédients qui l’accompagnent.">
        <Link className="button button-secondary" href={`/comparer${city ? `?ville=${city}` : ''}`}><Icon name="compare" size={18} /> Comparer</Link>
      </PageHeading>
      <form key={`${city}|${q}|${category ?? ''}|${retailer ?? ''}|${range ?? ''}|${sort}`} action="/produits" method="get" className={`panel ${styles.filters}`} aria-label="Filtrer les produits">
        <div className={styles.searchRow}><div className={styles.searchField}><Icon name="search" size={20} /><label className={styles.srOnly} htmlFor="catalogue-search">Rechercher un produit ou une marque</label><input id="catalogue-search" name="q" type="search" defaultValue={q} placeholder="Rechercher un produit, une marque…" maxLength={200} /></div><button className="button button-primary" type="submit">Rechercher</button></div>
        <div className={styles.filterRow}>
          <label><span>Zone</span><select name="ville" defaultValue={city}>{cities.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>
          <label><span>Catégorie</span><select name="categorie" defaultValue={category ?? ''}><option value="">Toutes les catégories</option>{categories.map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select></label>
          <label><span>Enseigne</span><select name="enseigne" defaultValue={retailer ?? ''}><option value="">Toutes les enseignes</option>{retailers.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
          <label><span>Gamme</span><select name="gamme" defaultValue={range ?? ''}><option value="">Nationales et MDD</option><option value="nationales">Marques nationales</option><option value="mdd">Marques de distributeur</option></select></label>
          <button className={`button button-secondary ${styles.filterSubmit}`} type="submit"><Icon name="filter" size={16} /> Appliquer</button>
        </div>
        <div className={styles.filterFoot}><span><Icon name="info" size={15} /> Les références et leurs formats restent à qualifier dans les magasins.</span>{hasFilters && <Link href={`/produits?ville=${city}`}>Effacer les filtres</Link>}</div>
        <input type="hidden" name="tri" value={sort} />
      </form>

      <div className={styles.resultsToolbar}><div><strong>{filtered.length} référence{filtered.length !== 1 ? 's' : ''} candidate{filtered.length !== 1 ? 's' : ''}</strong><span>{city ? cities.find((item) => item.id === city)?.label : 'Les cinq zones'} · exemples de prix simulés</span></div><div className={styles.sortLinks} aria-label="Trier les produits"><span>Trier :</span>{[{ value: 'selection', label: 'Sélection' }, { value: 'nom', label: 'Nom' }, { value: 'prix', label: 'Prix simulé' }].map((option) => { const params = new URLSearchParams(queryForPage(1).split('?')[1]); params.set('tri', option.value); return <Link className={sort === option.value ? styles.sortActive : ''} href={`/produits?${params.toString()}`} aria-current={sort === option.value ? 'page' : undefined} key={option.value}>{option.label}</Link>; })}</div></div>

      {displayed.length ? <div className={styles.grid}>{displayed.map((product) => {
        const offer = offerMap.get(product.id)?.[0];
        const price = offer?.observation.priceMinor;
        const unitPrice = offer ? observationUnitPrice(offer.observation, product) : null;
        const unitName = (offer?.observation.quantityBasis ?? product.quantityBasis) === 'DRAINED' ? 'kg égoutté' : product.quantityUnit === 'ml' ? 'L' : product.quantityUnit === 'piece' ? 'pièce' : 'kg';
        const contextLabel = offer ? `${offer.store.name} · ${offer.store.channel === 'drive' ? 'Drive' : offer.store.channel === 'retrait-pieton' ? 'Retrait piéton' : 'Retrait magasin'} · ${new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC' }).format(new Date(offer.observation.date))}` : '';
        return <Link href={productHref(product, offer?.store.id)} className={styles.card} key={product.id}><div className={`${styles.art} ${styles[product.imageKind] ?? ''}`}><div className={styles.cardBadges}>{product.pilot ? <Badge tone="green">Panier pilote</Badge> : <span />}{product.mdd && <Badge>MDD</Badge>}</div><ProductArt kind={product.imageKind} name={product.name} /></div><div className={styles.content}><p className={styles.brand}>{product.brand}</p><h2>{product.name}</h2><span className={styles.pack}>{product.packLabel}</span><div className={styles.priceRow}><strong>{price === undefined || price === null ? 'À qualifier' : money(price)}</strong>{unitPrice !== null && <span>{numeric(unitPrice)} €/{unitName}</span>}</div><div className={styles.priceNote}>{offer ? `Démonstration · ${contextLabel}` : 'Aucun exemple pour cette sélection'}</div><div className={styles.cardBottom}><span>{product.categoryLabel}</span><Icon name="search" size={17} /></div></div></Link>;
      })}</div> : <section className="panel"><EmptyState title="Aucun produit dans cette sélection" description="Essayez un autre nom, une autre catégorie ou élargissez les filtres." /><div className={styles.emptyReset}><Link href="/produits" className="button button-secondary">Retrouver tout le catalogue</Link></div></section>}

      {filtered.length > pageSize && <nav className={styles.pagination} aria-label="Pages du catalogue"><span>Références {(page - 1) * pageSize + 1} à {Math.min(page * pageSize, filtered.length)} sur {filtered.length}</span><div>{page > 1 ? <Link className="button button-secondary" href={queryForPage(page - 1)} rel="prev">Précédent</Link> : <span className={styles.disabledPage}>Précédent</span>}<span className={styles.pageCounter}>Page {page} sur {pageCount}</span>{page < pageCount ? <Link className="button button-secondary" href={queryForPage(page + 1)} rel="next">Suivant</Link> : <span className={styles.disabledPage}>Suivant</span>}</div></nav>}
      <div className={styles.bottomNote}><Icon name="info" size={18} /><p>Les prix affichés sont synthétiques. Les références nationales se comparent à conditionnement identique ; les MDD sont des équivalents à examiner séparément. <Link href="/methode">Notre méthode</Link></p></div>
    </div>
  );
}
