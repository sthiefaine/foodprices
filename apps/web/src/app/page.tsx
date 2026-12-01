import Link from 'next/link';
import { cities, commodities, datasetMeta, formatChanges, getProductHistory, getProductOffers, products, retailers, stores, type CitySlug, type PriceObservation, type Product } from '@foodprices/data';
import { Badge, DemoNotice, Icon, PageHeading, StatCard } from '@/components/ui';
import { ProductArt } from '@/components/product-art';
import { PriceChart, Sparkline } from '@/components/charts';
import styles from './overview.module.css';

const money = (minor: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(minor / 100);
const number = (value: number, digits = 2) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);

function latestAvailable(product: Product, city: CitySlug) {
  return getProductOffers(product.id, city)
    .filter(({ observation }) => observation && observation.technicalStatus === 'success' && observation.availability === 'available' && observation.priceMinor !== null)
    .sort((a, b) => b.observation.date.localeCompare(a.observation.date) || (a.observation.priceMinor ?? 0) - (b.observation.priceMinor ?? 0))[0];
}

function normalized(observation: PriceObservation, product?: Product) {
  const basis = observation.quantityBasis ?? product?.quantityBasis;
  const quantity = basis === 'DRAINED' ? observation.drainedQuantity ?? product?.drainedQuantity : observation.packQuantity;
  if (observation.priceMinor === null || quantity === undefined || quantity <= 0) return null;
  return observation.priceMinor / 100 / (quantity / (observation.packUnit === 'piece' ? 1 : 1000));
}

function getWatchProducts() {
  const national = products.filter((product) => product.nationalCandidate);
  return (['oil', 'oats', 'yogurt'] as const).map((kind) => national.find((product) => product.imageKind === kind)).filter((product): product is Product => Boolean(product));
}

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ ville?: string }> }) {
  const params = await searchParams;
  const city = cities.find((item) => item.id === params.ville) ?? cities[0];
  const cityId: CitySlug = city?.id ?? 'montpellier';
  const cityStores = stores.filter((store) => store.cityId === cityId);
  const watchProducts = getWatchProducts();
  const spotlight = watchProducts.find((product) => product.imageKind === 'oats') ?? watchProducts[0];
  const spotlightOffer = spotlight ? latestAvailable(spotlight, cityId) : undefined;
  const history = spotlight && spotlightOffer ? getProductHistory(spotlight.id, spotlightOffer.store.id) : [];
  const chartData = history.filter((point) => point.technicalStatus === 'success' && point.availability === 'available' && point.priceMinor !== null && point.packQuantity > 0)
    .flatMap((point) => { const value = normalized(point, spotlight); return value === null ? [] : [{ date: point.date, value }]; }).sort((a, b) => a.date.localeCompare(b.date));
  const firstValue = chartData[0]?.value;
  const lastValue = chartData.at(-1)?.value;
  const variation = firstValue && lastValue ? (lastValue / firstValue - 1) * 100 : null;
  const sourceDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(datasetMeta.asOf));

  return (
    <div className="stack">
      <PageHeading eyebrow="L’OBSERVATOIRE DU QUOTIDIEN" title="Un peu de recul sur vos prix." description="Suivez le prix des produits, leur contenu et ce qui se passe en amont.">
        <Link className="button button-secondary" href={`/comparer?ville=${cityId}`}><Icon name="compare" size={18} /> Comparer des produits</Link>
      </PageHeading>

      <section className={styles.hero} aria-labelledby="overview-hero-title">
        <div className={styles.heroCopy}>
          <span className={styles.heroEyebrow}>LE PRIX NE RACONTE PAS TOUT</span>
          <h2 id="overview-hero-title">Le même paquet.<br />Vraiment le même produit ?</h2>
          <p>Le prix, la quantité, le kilo. Trois repères pour comprendre ce qui change dans votre panier.</p>
          <Link className={styles.heroButton} href={`/produits?ville=${cityId}`}>Explorer les produits <Icon name="search" size={17} /></Link>
        </div>
        <div className={styles.heroArt} aria-hidden="true">
          <div className={`${styles.heroProduct} ${styles.heroOil}`}><ProductArt kind="oil" name="Huile" /></div>
          <div className={`${styles.heroProduct} ${styles.heroOats}`}><ProductArt kind="oats" name="Flocons d’avoine" /></div>
          <div className={`${styles.heroProduct} ${styles.heroYogurt}`}><ProductArt kind="yogurt" name="Yaourt nature" /></div>
          <span className={`${styles.floatingTag} ${styles.tagTop}`}>Le contenu compte.</span>
          <span className={`${styles.floatingTag} ${styles.tagBottom}`}>€/kg · €/L · €/pièce</span>
        </div>
      </section>

      <section className="stats-grid" aria-label="Périmètre du projet">
        <StatCard label="Références candidates" value={String(products.length)} detail="Marques nationales et MDD" icon="package" />
        <StatCard label="Points de vente candidats" value={String(stores.length)} detail="Dans cinq zones de départ" icon="store" />
        <StatCard label="Enseignes envisagées" value={String(retailers.length)} detail="Un panel qui se construit" icon="basket" />
        <StatCard label="Magasins qualifiés" value={String(datasetMeta.qualifiedStoreCount)} detail="Les relevés réels restent à valider" icon="check" />
      </section>

      <div className={styles.mainGrid}>
        <section className="panel" aria-labelledby="history-title">
          <div className="panel-header">
            <div><p className="page-eyebrow">LE PRIX DANS LE TEMPS</p><h2 className="panel-title" id="history-title">{spotlight?.name ?? 'Un produit, plusieurs repères'}</h2><p className="panel-description">{spotlightOffer?.store.name ?? 'Contexte local à sélectionner'} · données simulées</p></div>
            <Badge tone="blue">Démonstration</Badge>
          </div>
          <div className={styles.chartHeadline}>
            <strong>{lastValue === undefined ? '—' : `${number(lastValue)} €`}<span> / {spotlight?.quantityUnit === 'ml' ? 'L' : spotlight?.quantityUnit === 'piece' ? 'pièce' : 'kg'}</span></strong>
            {variation !== null && <span className={variation > 0 ? styles.variationUp : styles.variationDown}>{variation > 0 ? '+' : ''}{number(variation, 1)} % <small>sur l’historique simulé</small></span>}
          </div>
          {chartData.length > 0 ? <PriceChart data={chartData} color="#087f7a" unit={spotlight?.quantityUnit === 'ml' ? '€/L' : spotlight?.quantityUnit === 'piece' ? '€/pièce' : '€/kg'} label={`Historique simulé du prix unitaire de ${spotlight?.name ?? 'ce produit'}`} height={250} /> : <p className="muted">L’historique sera disponible après les premiers relevés qualifiés.</p>}
          <div className={styles.chartFooter}><span className={styles.legendDot} /> Prix unitaire simulé <span>{sourceDate}</span></div>
        </section>

        <section className={`panel ${styles.formatPanel}`} aria-labelledby="format-title">
          <div className="panel-header"><div><p className="page-eyebrow">AU-DELÀ DE L’ÉTIQUETTE</p><h2 className="panel-title" id="format-title">Quand le format change</h2></div><Icon name="package" size={22} /></div>
          <p className="panel-description">Des exemples pour comprendre les écarts, sans les confondre avec des constats réels.</p>
          <div className={styles.formatList}>
            {formatChanges.slice(0, 3).map((change) => {
              const product = products.find((item) => item.id === change.productId);
              const oldUnit = change.oldPriceMinor / change.oldQuantity;
              const newUnit = change.newPriceMinor / change.newQuantity;
              const increase = oldUnit > 0 ? (newUnit / oldUnit - 1) * 100 : 0;
              return <div className={styles.formatItem} key={change.id}><div className={styles.formatIcon}><ProductArt kind={product?.imageKind ?? 'generic'} name={product?.name ?? 'Exemple de format'} /></div><div><strong>{product?.name ?? 'Exemple de produit'}</strong><span>{change.oldQuantity} {change.quantityUnit} <span aria-label="devient">→</span> {change.newQuantity} {change.quantityUnit}</span></div><b>{increase > 0 ? '+' : ''}{number(increase, 1)} %<small>prix unitaire</small></b></div>;
            })}
          </div>
          <Link className="button button-secondary" href={`/changements?ville=${cityId}`}>Comprendre les changements</Link>
          <p className={styles.smallNote}>Tout changement publié devra être documenté et validé.</p>
        </section>
      </div>

      <section aria-labelledby="watch-title">
        <div className={styles.sectionHeading}><div><p className="page-eyebrow">DANS LE PANIER DE DÉPART</p><h2 id="watch-title">Les essentiels à garder à l’œil</h2></div><Link className={styles.textLink} href={`/produits?ville=${cityId}`}>Tout le catalogue</Link></div>
        <div className={styles.watchGrid}>
          {watchProducts.map((product) => {
            const offer = latestAvailable(product, cityId);
            const unit = offer ? normalized(offer.observation, product) : null;
            return <Link className={styles.watchCard} href={`/produits/${product.slug}?${new URLSearchParams({ ville: offer?.store.cityId ?? cityId, ...(offer ? { magasin: offer.store.id } : {}) })}`} key={product.id}><div className={`${styles.watchArt} ${styles[product.imageKind] ?? ''}`}><ProductArt kind={product.imageKind} name={product.name} /></div><div className={styles.watchInfo}><span className={styles.brand}>{product.brand}</span><h3>{product.name}</h3><span className="muted">{product.packLabel}</span><div className={styles.watchPrice}><strong>{offer?.observation.priceMinor === null || offer?.observation.priceMinor === undefined ? 'À qualifier' : money(offer.observation.priceMinor)}</strong>{unit !== null && <span>{number(unit)} €/{product.quantityUnit === 'ml' ? 'L' : product.quantityUnit === 'piece' ? 'pièce' : 'kg'}</span>}</div><span className={styles.demoCaption}>Exemple simulé · {city?.label ?? 'Montpellier'}</span></div></Link>;
          })}
        </div>
      </section>

      <div className={styles.lowerGrid}>
        <section className="panel" aria-labelledby="cities-title">
          <div className="panel-header"><div><p className="page-eyebrow">CINQ ZONES POUR COMMENCER</p><h2 className="panel-title" id="cities-title">Un regard local, toujours.</h2><p className="panel-description">Le magasin et le mode de retrait font partie du prix.</p></div><Icon name="map" size={22} /></div>
          <div className={styles.cities}>{cities.map((item) => <Link key={item.id} className={`${styles.cityLink} ${cityId === item.id ? styles.cityActive : ''}`} href={`/?ville=${item.id}`} aria-current={cityId === item.id ? 'page' : undefined}><span className={styles.cityInitial}>{item.label.slice(0, 1)}</span><div><strong>{item.label}</strong><span>{stores.filter((store) => store.cityId === item.id).length} points candidats</span></div><span className={styles.cityStatus}>{cityId === item.id ? 'Sélectionnée' : 'Explorer'}</span></Link>)}</div>
          <p className={styles.smallNote}>{cityStores.length} points candidats dans la zone {city?.label ?? 'Montpellier'}. Les communes périphériques restent identifiées.</p>
        </section>
        <section className="panel" aria-labelledby="commodities-title">
          <div className="panel-header"><div><p className="page-eyebrow">LES INGRÉDIENTS EN PERSPECTIVE</p><h2 className="panel-title" id="commodities-title">Et avant le rayon ?</h2></div><Badge tone="blue">Démo</Badge></div>
          <p className="panel-description">Des indicateurs amont associés aux produits. Leur évolution ne mesure pas la marge d’un fabricant.</p>
          <div className={styles.commodityList}>{commodities.slice(0, 3).map((commodity) => <Link className={styles.commodityLink} href={`/matieres-premieres/${commodity.id}?ville=${cityId}`} key={commodity.id}><div><strong>{commodity.name}</strong><span>{commodity.sourceName} · {commodity.frequency === 'monthly' ? 'mensuel' : commodity.frequency === 'weekly' ? 'hebdomadaire' : 'annuel'}</span></div><div className={styles.miniChart}><Sparkline data={commodity.data} color={commodity.color} /></div></Link>)}</div>
          <Link className={styles.textLink} href={`/matieres-premieres?ville=${cityId}`}>Explorer les matières premières</Link>
        </section>
      </div>
      <div className={styles.methodNote}><Icon name="info" size={19} /><p>Un prix utile est un prix contextualisé. La méthode explique nos règles de comparaison, les promotions et les données manquantes.</p><Link href={`/methode?ville=${cityId}`}>Lire la méthode</Link></div>
    </div>
  );
}
