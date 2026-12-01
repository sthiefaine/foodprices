import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cities, getCommodity, getProductHistory, products, stores, type CitySlug } from '@foodprices/data';
import { calculatePercentageChange, calculateUnitPrice, toBase100 } from '@foodprices/domain';
import { Badge, EmptyState, Icon, PageHeading } from '@/components/ui';
import { ProductArt } from '@/components/product-art';
import { PriceChart } from '@/components/charts';
import styles from '../commodities.module.css';

type Params = Promise<{ id: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;
const scalar = (value: string | string[] | undefined) => typeof value === 'string' ? value : '';
const number = (value: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value);
const frequencies = { weekly: 'Hebdomadaire', monthly: 'Mensuelle', annual: 'Annuelle' };
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> { const { id } = await params; return { title: getCommodity(id)?.name ?? 'Indicateur introuvable' }; }

export default async function CommodityDetail({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { id } = await params;
  const item = getCommodity(id);
  if (!item) notFound();
  const search = await searchParams;
  const requestedCity = scalar(search.ville);
  const city: CitySlug = cities.some(value => value.id === requestedCity) ? requestedCity as CitySlug : 'montpellier';
  const linked = products.filter(product => product.commodityIds.includes(item.id) && !product.mdd);
  const product = linked.find(value => value.slug === scalar(search.produit)) ?? linked[0];
  const localStores = stores.filter(store => store.cityId === city);
  const store = localStores.find(value => value.id === scalar(search.magasin)) ?? localStores.find(value => value.phase === 'core') ?? localStores[0];
  const history = product && store ? getProductHistory(product.id, store.id).filter(value => value.priceMinor !== null && value.regularPriceMinor !== null && value.availability === 'available' && value.technicalStatus === 'success') : [];
  const common = history.flatMap(observation => {
    const upstream = item.data.find(value => value.date === observation.date);
    if (!upstream || observation.regularPriceMinor === null) return [];
    const unitPrice = calculateUnitPrice({ priceMinor: observation.regularPriceMinor, quantity: observation.packQuantity, quantityUnit: observation.packUnit, basis: observation.quantityBasis ?? product?.quantityBasis, drainedQuantity: observation.drainedQuantity ?? product?.drainedQuantity });
    return [{ date: observation.date, product: unitPrice.value, upstream: String(upstream.value) }];
  });
  const first = common[0];
  const productSeries = first ? common.map(value => ({ date: value.date, value: Number(toBase100(value.product, first.product)) })) : [];
  const upstreamSeries = first ? common.map(value => ({ date: value.date, value: Number(toBase100(value.upstream, first.upstream)) })) : [];
  const variation = item.data[0]?.value ? Number(calculatePercentageChange(String(item.data[0].value), String(item.data.at(-1)!.value))) : null;
  return <>
    <nav className="breadcrumb" aria-label="Fil d’Ariane"><Link href="/matieres-premieres">Matières premières</Link><span>/</span><span>{item.name}</span></nav>
    <PageHeading eyebrow="Indicateur amont candidat" title={item.name} description="Une lecture du marché avant transformation, dans son unité et sa fréquence propres."><Badge tone="orange">Série non qualifiée</Badge></PageHeading>
    <div className={styles.hero} style={{ '--series-color': item.color } as CSSProperties}><span className={styles.categoryIcon}><Icon name="ingredients" size={31}/></span><p>{item.description}</p></div>
    <dl className={styles.definition}><div><dt>Source envisagée</dt><dd>{item.sourceName}</dd></div><div><dt>Unité native</dt><dd>{item.nativeUnit}</dd></div><div><dt>Fréquence native</dt><dd>{frequencies[item.frequency]}</dd></div><div><dt>Correspondance</dt><dd>{item.relationship === 'proxy' ? 'Proxy de catégorie' : 'Indicateur amont'}</dd></div></dl>
    <section className={`panel ${styles.chartPanel}`}><div className="panel-header"><div><h2 className="panel-title">Évolution illustrative de la matière</h2><p className="panel-description">Points mensuels simulés · juin à novembre 2026 · devise {item.currency}</p></div><Badge tone="neutral">Démonstration</Badge></div><PriceChart data={item.data} color={item.color} unit={item.nativeUnit} label={`Évolution simulée : ${item.name}`}/><p className={styles.metricCaption}>{variation !== null ? `Variation illustrative sur la période : ${variation > 0 ? '+' : ''}${number(variation)} %. ` : ''}La courbe ne représente pas des cotations réellement importées. La fréquence native de la source reste {frequencies[item.frequency].toLowerCase()}.</p></section>
    <section className={`panel ${styles.chartPanel}`}><div className="panel-header"><div><h2 className="panel-title">Mettre en perspective avec un produit</h2><p className="panel-description">Même période, même point de vente et base 100 commune. Le prix unitaire du produit reste distinct du cours amont.</p></div><Icon name="compare" size={21}/></div>
      {linked.length ? <><form className={styles.comparison} action={`/matieres-premieres/${item.id}`} method="get"><div className={styles.selector}><label htmlFor="comparison-product">Produit candidat</label><select className="select" id="comparison-product" name="produit" defaultValue={product?.slug}>{linked.map(value => <option value={value.slug} key={value.id}>{value.name} · {value.brand}</option>)}</select></div><div className={styles.selector}><label htmlFor="comparison-store">Point de vente illustratif</label><select className="select" id="comparison-store" name="magasin" defaultValue={store?.id}>{localStores.map(value => <option value={value.id} key={value.id}>{value.name}</option>)}</select></div><input type="hidden" name="ville" value={city}/><button className="button button-primary" type="submit">Comparer les évolutions</button></form>
      {productSeries.length >= 2 ? <><div className={styles.legend}><span><i/>{product?.name} · prix unitaire simulé</span><span><i/>{item.name} · indicateur simulé</span></div><PriceChart data={productSeries} comparisonData={upstreamSeries} unit="base 100" label="Comparaison illustrative des évolutions en base 100"/><p className={styles.metricCaption}>{common.length} dates mensuelles communes sur {item.data.length}. Un seul magasin : {store?.name} ({store?.commune}). Les prix ordinaires, conditionnements et observations utilisés restent synthétiques.</p></> : <EmptyState title="Pas assez de dates communes." description="Les points manquants restent absents. Choisissez un autre produit ou un autre magasin pour explorer la démonstration."/>}</> : <EmptyState title="Aucun produit rapproché pour le moment." description="Un lien produit–matière devra être documenté avant de proposer une comparaison."/>}
      <div className={styles.proofNote}>Deux courbes qui évoluent différemment ne permettent pas de calculer une marge. Transformation, énergie, emballage, transport, contrats et délais d’achat ne sont pas mesurés ici. Aucun décalage ni pondération de coût n’est appliqué.</div>
    </section>
    {linked.length > 0 && <section className="panel"><div className="panel-header"><div><h2 className="panel-title">Produits candidats associés</h2><p className="panel-description">Rapprochements de démonstration à documenter à partir des recettes et des séries retenues.</p></div></div><div className={styles.linkedGrid}>{linked.map(value => <Link key={value.id} className={styles.linked} href={`/produits/${value.slug}?ville=${city}`}><ProductArt kind={value.imageKind} name={value.name}/><div><strong>{value.name}</strong><small>{value.brand} · {value.packLabel}</small></div></Link>)}</div></section>}
    <div className={styles.methodGrid}><section className="panel"><h2 className="panel-title">Avant d’activer cette série</h2><ul className={styles.steps} style={{ marginTop: 22 }}><li><span className={styles.stepIcon}><Icon name="search" size={19}/></span><div><h3>Définir exactement la matière</h3><p>Qualité, origine, marché et stade commercial doivent correspondre à la série annoncée. Des graines ne deviennent pas une huile raffinée.</p></div></li><li><span className={styles.stepIcon}><Icon name="check" size={19}/></span><div><h3>Qualifier les données et leur réutilisation</h3><p>Vérifier les valeurs, unités, dates de publication, conditions de réutilisation et éventuelles révisions.</p></div></li><li><span className={styles.stepIcon}><Icon name="clock" size={19}/></span><div><h3>Respecter la fréquence native</h3><p>Une publication mensuelle reste mensuelle, même si sa disponibilité est vérifiée tous les jours.</p></div></li></ul></section><section className="panel"><h2 className="panel-title">Source et méthode</h2><p className={styles.explanation}>La page officielle sert de point d’entrée pour la qualification. Elle n’est pas la source des valeurs simulées affichées ici.</p><p style={{ marginTop: 20 }}><a className={styles.sourceLink} href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Consulter la source officielle<Icon name="globe" size={17}/></a></p><p style={{ marginTop: 18 }}><Link className={styles.sourceLink} href="/methode#matieres">Lire notre méthode</Link></p></section></div>
  </>;
}
