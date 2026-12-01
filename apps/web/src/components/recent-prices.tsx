import Link from 'next/link';
import { cities, type CitySlug } from '@foodprices/data';
import { getLocalPrices } from '@/lib/open-data';
import { PublicProductImage } from '@/app/explorer/product-image';
import { euro, observedDate, priceBasis, priceUnit, productHref } from '@/app/explorer/view-utils';
import { Icon } from './ui';
import { FavoriteButton } from './saved-products';
import styles from './recent-prices.module.css';

export async function RecentPrices({ city }: { city: CitySlug }) {
  const result = await getLocalPrices(city);
  const label = cities.find(item => item.id === city)?.label ?? 'Montpellier';
  const seen = new Set<string>();
  const items = result.items.filter(item => {
    if (seen.has(item.price.productCode)) return false;
    seen.add(item.price.productCode);
    return true;
  }).slice(0, 6);

  return <section className={styles.section} aria-labelledby="recent-prices-title">
    <div className={styles.heading}><div><h2 id="recent-prices-title">Les derniers relevés</h2><p>{label} et alentours · rayon de 20 km</p></div><Link href={`/explorer?ville=${city}`} prefetch={false}>Tout voir<Icon name="chevronRight" size={17} /></Link></div>
    {items.length > 0 ? <div className={styles.grid}>{items.map(({ product, price }) => {
      const name = product?.name ?? `Code-barres ${price.productCode}`;
      return <article className={styles.card} key={price.id}>
        <Link className={styles.product} href={productHref(price.productCode, city)} prefetch={false}>
          <div className={`${styles.thumbnail} ${product?.imageUrl ? '' : styles.noImage}`}><PublicProductImage src={product?.imageUrl ?? null} name={name} /></div>
          <div className={styles.identity}>{product?.brands && <span className={styles.brand}>{product.brands}</span>}<h3>{name}</h3>{product?.quantityLabel && <span className={styles.quantity}>Fiche actuelle : {product.quantityLabel}</span>}</div>
          <div className={styles.amount}><strong className={styles.price}>{euro(price.priceMinor)}<small>{priceUnit(price.pricePer)}</small></strong><span className={styles.basis}>{priceBasis(price.pricePer)}</span></div>
        </Link>
        <div className={styles.context}><span className={styles.store}><Icon name="store" size={15} />{price.location.name}{price.location.city && price.location.city !== label ? ` · ${price.location.city}` : ''}</span><time dateTime={price.date}>{observedDate(price.date)}</time>{price.discount && <span className={styles.discount}>Promotion signalée · conditions inconnues</span>}</div>
        <div className={styles.sourceRow}><FavoriteButton compact product={{ code: price.productCode, name, brands: product?.brands ?? '', imageUrl: product?.imageUrl ?? null }} /><span>Format historique non confirmé</span><a className={styles.source} href={price.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={`Source du relevé pour ${name}`}>Source<Icon name="external" size={14} /></a></div>
      </article>;
    })}</div> : <div className={styles.empty} role="status"><Icon name={result.status === 'ok' ? 'location' : 'refresh'} size={24} /><div><p>{result.status === 'ok' ? 'Aucun relevé exploitable dans cette sélection.' : result.status === 'rate-limited' ? 'La source limite temporairement les consultations.' : 'Les relevés sont temporairement indisponibles.'}</p><Link href={`/explorer?ville=${city}`} prefetch={false}>{result.status === 'ok' ? 'Rechercher un produit' : 'Réessayer dans le catalogue'}<Icon name="chevronRight" size={16} /></Link></div></div>}
    <p className={styles.note}>Prix datés : le format de la fiche actuelle peut différer de celui du relevé. Photos : <a href="https://world.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Food Facts</a> · CC BY-SA. Relevés : Open Prices.</p>
  </section>;
}
