import Link from 'next/link';
import { cities, type CitySlug } from '@foodprices/data';
import { getLocalPrices } from '@/lib/open-data';
import { PublicProductImage } from '@/app/explorer/product-image';
import { euro, observedDate, priceBasis, priceUnit, productHref } from '@/app/explorer/view-utils';
import { Icon } from './ui';
import styles from './recent-prices.module.css';

export async function RecentPrices({ city }: { city: CitySlug }) {
  const result = await getLocalPrices(city);
  const label = cities.find(item => item.id === city)?.label ?? 'Montpellier';
  const seen = new Set<string>();
  const items = result.items.filter(item => {
    if (seen.has(item.price.productCode)) return false;
    seen.add(item.price.productCode);
    return true;
  }).slice(0, 3);

  return <section className={styles.section} aria-labelledby="recent-prices-title">
    <div className={styles.heading}><div><p>LES CONTRIBUTIONS LOCALES</p><h2 id="recent-prices-title">Les derniers prix observés.</h2><span>Autour de {label} · rayon de 20 km</span></div><Link href={`/explorer?ville=${city}`} prefetch={false}>Tous les relevés</Link></div>
    {items.length > 0 ? <div className={styles.grid}>{items.map(({ product, price }) => {
      const name = product?.name ?? `Code-barres ${price.productCode}`;
      return <article className={styles.card} key={price.id}>
        <Link className={styles.product} href={productHref(price.productCode, city)} prefetch={false}>
          <PublicProductImage src={product?.imageUrl ?? null} name={name} />
          <div className={styles.body}>{product?.brands && <span className={styles.brand}>{product.brands}</span>}<h3>{name}</h3><span className={styles.quantity}>{product?.quantityLabel ? `Fiche actuelle · ${product.quantityLabel}` : 'Format non renseigné'}</span><strong className={styles.price}>{euro(price.priceMinor)}<small>{priceUnit(price.pricePer)}</small></strong><span className={styles.basis}>{priceBasis(price.pricePer)}</span><div className={styles.context}><span>{price.location.name}</span><time dateTime={price.date}>{observedDate(price.date)}</time></div></div>
        </Link>
        <a className={styles.source} href={price.sourceUrl} target="_blank" rel="noopener noreferrer">Relevé Open Prices<Icon name="external" size={15} /></a>
      </article>;
    })}</div> : <div className={styles.empty} role="status"><Icon name={result.status === 'ok' ? 'location' : 'refresh'} size={24} /><p>{result.status === 'ok' ? 'Aucun relevé exploitable dans cette sélection.' : 'Les relevés sont temporairement indisponibles.'}</p><Link href={`/explorer?ville=${city}`} prefetch={false}>Ouvrir le catalogue</Link></div>}
    <p className={styles.note}>Prix contribués, datés et localisés. Disponibilité actuelle et format au jour du relevé non confirmés. Fiches et photos : <a href="https://world.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Food Facts</a> · photos CC BY-SA.</p>
  </section>;
}
