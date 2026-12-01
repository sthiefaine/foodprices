import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cities } from '@foodprices/data';
import { Icon } from '@/components/ui';
import { getObservedPrices, getPublicProduct } from '@/lib/open-data';
import { PublicProductImage } from '../product-image';
import { euro, explorerHref, observedDate, priceBasis, priceUnit } from '../view-utils';
import styles from '../explorer.module.css';

export const metadata: Metadata = {
  title: 'Fiche produit et relevés locaux',
  description: 'Un produit identifié par son code-barres, sa fiche Open Food Facts et ses prix datés et localisés dans Open Prices.',
};

type Query = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

export default async function PublicProductPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<Query> }) {
  const [{ code }, query] = await Promise.all([params, searchParams]);
  if (!/^(?:\d{8}|\d{12,14})$/.test(code)) notFound();
  const city = cities.find(item => item.id === first(query.ville)) ?? cities[0]!;
  const [productResult, priceResult] = await Promise.all([getPublicProduct(code), getObservedPrices(code, city.id)]);
  const product = productResult.items.find(item => item.code === code);
  const name = product?.name || `Produit ${code}`;
  const offUrl = product?.sourceUrl ?? `https://world.openfoodfacts.org/product/${code}`;
  const observations = [...priceResult.items].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  return <div className={styles.page}>
    <nav className={styles.breadcrumb} aria-label="Fil d’Ariane"><Link prefetch={false} href={explorerHref(city.id)}>Produits et relevés</Link><span aria-hidden="true">/</span><span>{product?.brands || code}</span></nav>

    <section className={styles.detailHero} aria-labelledby="public-product-title">
      <PublicProductImage src={product?.imageUrl ?? null} name={name} large />
      <div className={styles.detailCopy}>
        <span className={styles.sourcePill}><Icon name="products" size={17} />Fiche contributive</span>
        {product?.brands && <p className={styles.brand}>{product.brands}</p>}
        <h1 id="public-product-title">{name}</h1>
        <p className={styles.detailQuantity}>Quantité de la fiche actuelle : {product?.quantityLabel || 'non renseignée'}</p>
        <p className={styles.barcode}>Code-barres · {code}</p>
        <div className={styles.detailSources}><a className={styles.sourceLink} href={offUrl} target="_blank" rel="noopener noreferrer">Fiche Open Food Facts<Icon name="external" size={15} /></a>{product?.updatedAt && <span className={styles.updated}>Fiche mise à jour le {observedDate(product.updatedAt)}</span>}</div>
        {!product && <p className={styles.muted} role="status">{productResult.status === 'ok' ? 'Aucune fiche reçue pour ce code-barres.' : productResult.status === 'rate-limited' ? 'Le quota Open Food Facts est atteint. La fiche pourra être consultée plus tard.' : 'La fiche Open Food Facts est temporairement indisponible.'}</p>}
      </div>
    </section>

    <div className={styles.notice}><Icon name="location" size={19} /><p>Relevés dans un rayon de <strong>20 km autour de {city.label}</strong>. Un relevé passé ne garantit ni le prix ni la disponibilité aujourd’hui.</p></div>

    <div className={styles.detailSections}>
      <section aria-labelledby="observations-title" className={styles.page}>
        <div className={styles.sectionHeading}><div><h2 id="observations-title">Prix observés</h2><p>{observations.length ? `${observations.length} relevé${observations.length > 1 ? 's' : ''} reçu${observations.length > 1 ? 's' : ''} · du plus récent au plus ancien` : `Autour de ${city.label}`}</p></div></div>
        {priceResult.status !== 'ok' ? <div className={styles.empty} role="status"><Icon name="refresh" size={30} /><h2>{priceResult.status === 'rate-limited' ? 'Consultation momentanément limitée' : 'Les relevés ne répondent pas'}</h2><p>Réessayez plus tard. Aucun prix simulé ne remplace les relevés manquants.</p></div>
          : observations.length ? <div className={styles.priceList}>{observations.map(price => <article key={price.id} className={styles.observation}>
            <div><h3>{price.location.name}</h3><div className={styles.observationMeta}>{price.location.city && <span>{price.location.city}</span>}<time dateTime={price.date}>Relevé du {observedDate(price.date)}</time><span>Lieu déclaré dans Open Prices</span></div>{price.discount && <span className={styles.discount}>Promotion signalée au relevé</span>}</div>
            <p className={styles.observedAmount}>{euro(price.priceMinor)}{priceUnit(price.pricePer)}<small>{priceBasis(price.pricePer)}</small><small>Format au jour du relevé non confirmé</small></p>
            <div className={styles.observationLinks}><a className={styles.sourceLink} href={price.sourceUrl} target="_blank" rel="noopener noreferrer">Voir le relevé<Icon name="external" size={14} /></a>{price.proofUrl && <a className={styles.sourceLink} href={price.proofUrl} target="_blank" rel="noopener noreferrer">Preuve associée<Icon name="external" size={14} /></a>}</div>
          </article>)}</div>
            : <div className={styles.empty}><Icon name="store" size={34} /><h2>Aucun relevé local reçu</h2><p>Ce produit est peut-être vendu près de chez vous ; aucune observation exploitable n’a été reçue dans cette zone.</p><Link prefetch={false} href={explorerHref(city.id)}>Voir les autres relevés locaux</Link></div>}
        {priceResult.hasMore && <p className={styles.muted}>D’autres relevés sont disponibles sur Open Prices. Cette fiche affiche une sélection bornée des relevés reçus.</p>}
        <details className={styles.details}><summary>Pourquoi le prix au kilo peut manquer</summary><p>Le poids de la fiche produit peut avoir changé depuis le relevé. Nous affichons un prix au kilo ou au litre seulement si le contributeur l’a déclaré comme tel. La quantité Open Food Facts actuelle n’est pas appliquée à un ancien prix du paquet.</p></details>
      </section>

      <aside className={styles.page}>
        <section className={styles.infoPanel} aria-labelledby="composition-title"><h2 id="composition-title">Composition du produit</h2><p>{product?.ingredientsText || 'Composition non renseignée dans la fiche reçue.'}</p><p className={styles.small}>Déclaration contributive Open Food Facts. Consultez l’emballage pour la composition actuelle et les allergènes.</p><a className={styles.sourceLink} href={offUrl} target="_blank" rel="noopener noreferrer">Vérifier la fiche source<Icon name="external" size={14} /></a></section>
        <section className={styles.infoPanel}><h2>Un produit, deux sources</h2><p className={styles.small}>La fiche décrit le produit. Chaque prix garde sa propre date, son lieu et sa preuve éventuelle.</p><div className={styles.detailSources}><a className={styles.sourceLink} href={offUrl} target="_blank" rel="noopener noreferrer">Open Food Facts</a><a className={styles.sourceLink} href={observations[0]?.sourceUrl ?? 'https://prices.openfoodfacts.org/'} target="_blank" rel="noopener noreferrer">Open Prices</a></div></section>
      </aside>
    </div>

    <footer className={styles.attribution}><span>Fiche et photo : <a href="https://world.openfoodfacts.org/terms-of-use" target="_blank" rel="noopener noreferrer">Open Food Facts · ODbL / CC BY-SA</a></span><span>Prix : <a href="https://prices.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Prices · ODbL</a></span><span>Prix consultés le {observedDate(priceResult.checkedAt)}</span></footer>
  </div>;
}
