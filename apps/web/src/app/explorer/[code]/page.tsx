import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cities } from '@foodprices/data';
import { ObservedPriceHistory } from '@/components/observed-price-history';
import { FavoriteButton } from '@/components/saved-products';
import { getObservedPriceHistory, getPublicProduct } from '@/lib/open-data';
import { PublicProductImage } from '../product-image';
import { explorerHref, observedDate } from '../view-utils';
import styles from '@/components/observed-price-history.module.css';

export const metadata: Metadata = {
  title: 'Fiche produit et historique des relevés',
  description: 'Photos, format actuel et historique des prix contribués, avec le magasin, la date et les sources de chaque observation.',
};
type Query = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

export default async function PublicProductPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<Query> }) {
  const [{ code }, query] = await Promise.all([params, searchParams]);
  if (!/^(?:\d{8}|\d{12,14})$/.test(code)) notFound();
  const city = cities.find(item => item.id === first(query.ville)) ?? cities[0]!;
  const requestedBasis = first(query.base);
  const basis = requestedBasis === 'kg' || requestedBasis === 'L' || requestedBasis === 'pack' || requestedBasis === 'unknown' ? requestedBasis : undefined;
  const retryQuery = new URLSearchParams({ ville: city.id, ...(basis ? { base: basis } : {}) });
  for (const key of ['groupe', 'periode', 'releve', 'vue'] as const) {
    const value = first(query[key]);
    if (value) retryQuery.set(key, value);
  }
  const [productResult, priceResult] = await Promise.all([getPublicProduct(code), getObservedPriceHistory(code, city.id)]);
  const product = productResult.items.find(item => item.code === code);
  const name = product?.name || `Produit ${code}`;
  const offUrl = product?.sourceUrl ?? `https://world.openfoodfacts.org/product/${code}`;
  return <article className={styles.page}>
    <nav className={styles.breadcrumb} aria-label="Fil d’Ariane"><Link prefetch={false} href={explorerHref(city.id)}>Les produits</Link><span aria-hidden="true">/</span><span>{product?.brands || code}</span></nav>
    <header className={styles.productHeader}>
      <div className={styles.identityImage}><PublicProductImage src={product?.imageUrl ?? null} name={name} /></div>
      <div className={styles.identity}>
        {product?.brands && <p className={styles.brand}>{product.brands}</p>}<h1>{name}</h1>
        <p className={styles.currentFormat}>Fiche actuelle : <strong>{product?.quantityLabel || 'format non renseigné'}</strong></p>
        <p className={styles.identityMeta}>Code-barres {code}<span aria-hidden="true"> · </span><a href={offUrl} target="_blank" rel="noopener noreferrer">Open Food Facts ↗</a></p>
        <FavoriteButton product={{ code, name, brands: product?.brands ?? '', imageUrl: product?.imageUrl ?? null }} />
        {!product && <p className={styles.note} role="status">{productResult.status === 'ok' ? 'Aucune fiche reçue pour ce code-barres.' : productResult.status === 'rate-limited' ? 'Consultation de la fiche momentanément limitée.' : 'La fiche produit ne répond pas pour le moment.'}</p>}
      </div>
    </header>
    <section className={styles.historySection} aria-labelledby="price-history-title">
      <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>LES PRIX CONTRIBUÉS</p><h2 id="price-history-title">L’historique, magasin par magasin.</h2></div><p>Autour de {city.label} · 20 km</p></div>
      {priceResult.status !== 'ok' && !priceResult.items.length ? <div className={styles.empty} role="status"><h3>{priceResult.status === 'rate-limited' ? 'Consultation momentanément limitée' : 'Les relevés ne répondent pas'}</h3><p>Réessayez plus tard pour consulter les observations de ce produit.</p><Link prefetch={false} href={`/explorer/${code}?${retryQuery}`}>Réessayer</Link></div>
        : priceResult.items.length ? <ObservedPriceHistory key={[code, city.id, basis, first(query.groupe), first(query.periode), first(query.releve), first(query.vue) === 'barres' ? 'barres' : 'points'].join(':')} observations={priceResult.items} name={name} code={code} city={city.id} cityLabel={city.label} checkedAt={priceResult.checkedAt} initialGroup={first(query.groupe)} initialBasis={basis} initialPeriod={first(query.periode)} initialObservation={first(query.releve)} initialView={first(query.vue) === 'barres' ? 'barres' : 'points'} hasMore={priceResult.hasMore} since={priceResult.since} />
          : <div className={styles.empty}><h3>Aucun relevé local reçu</h3><p>La sélection reçue ne contient pas de prix exploitable pour ce produit. Cela ne renseigne pas sa disponibilité en magasin.</p><Link prefetch={false} href={explorerHref(city.id)}>Voir les relevés des autres produits</Link></div>}
    </section>
    <div className={styles.supporting}>
      <details className={styles.method}><summary>Formats, prix au kilo et sources</summary><div><p>La quantité ci-dessus décrit la fiche actuelle. Le format au jour d’un ancien relevé reste non confirmé : il peut avoir changé.</p><p>Un prix au kilo ou au litre n’est affiché que si cette base figure sur le relevé Open Prices. Le poids actuel n’est jamais utilisé pour recalculer les anciens prix.</p><p>Les observations sont regroupées par magasin, base du prix et présence d’une promotion. Une variation de prix seule ne prouve pas un changement de format. Les relevés passés ne garantissent pas le prix ni la disponibilité aujourd’hui.</p><Link prefetch={false} href={`/methode?ville=${city.id}`}>Voir la méthode complète</Link></div></details>
      <details className={styles.method}><summary>Ingrédients et composition</summary><div><p>{product?.ingredientsText || 'Composition non renseignée dans la fiche reçue.'}</p><p>Déclaration contributive Open Food Facts{product?.updatedAt ? `, fiche mise à jour le ${observedDate(product.updatedAt)}` : ''}. Vérifiez la composition actuelle et les allergènes sur l’emballage.</p><a href={offUrl} target="_blank" rel="noopener noreferrer">Consulter la fiche produit ↗</a></div></details>
    </div>
    <footer className={styles.attribution}><span>Fiche et photo : <a href="https://world.openfoodfacts.org/terms-of-use" target="_blank" rel="noopener noreferrer">Open Food Facts · ODbL / CC BY-SA</a></span><span>Relevés : <a href="https://prices.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Prices · ODbL</a> · consultation du {observedDate(priceResult.checkedAt)}</span></footer>
  </article>;
}
