'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { cities, getCommodity, getProductHistory, getProductOffers, products, retailers } from '@foodprices/data';
import type { CitySlug, Product } from '@foodprices/data';
import { calculatePercentageChange } from '@foodprices/domain';
import { Badge, EmptyState, Icon, StatCard } from '@/components/ui';
import { ProductArt } from '@/components/product-art';
import { PriceChart } from '@/components/charts';
import { channelLabel, comparablePrice, dateLabel, displayPrice, displayUnitPrice, numericUnitPrice, type PriceRegime } from '../../comparer/comparison-utils';
import styles from './product-detail.module.css';

function changeLabel(value: number | null): string {
  if (value == null) return '—';
  return `${value > 0 ? '+' : ''}${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value)} %`;
}

export function ProductDetail({ product }: { product: Product }) {
  const query = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const cityId: CitySlug = cities.find((city) => city.id === query.get('ville'))?.id ?? 'montpellier';
  const city = cities.find((entry) => entry.id === cityId)!;
  const offers = getProductOffers(product.id, cityId);
  const selectedOffer = offers.find(({ store }) => store.id === query.get('magasin')) ?? offers[0];
  const [period, setPeriod] = useState<3 | 6>(6);
  const [measure, setMeasure] = useState<'unit' | 'pack'>('unit');
  const [regime, setRegime] = useState<PriceRegime>('payable');
  const history = useMemo(() => selectedOffer ? getProductHistory(product.id, selectedOffer.store.id) : [], [product.id, selectedOffer?.store.id]);
  const shownHistory = history.slice(-period);
  const points = shownHistory.flatMap((observation) => {
    const result = comparablePrice(product, observation, regime);
    if (result.priceMinor == null) return [];
    const value = measure === 'unit' ? numericUnitPrice(product, observation, regime) : result.priceMinor / 100;
    return value == null ? [] : [{ date: observation.date, value }];
  });
  const unitPoints = shownHistory.flatMap((observation) => {
    const value = numericUnitPrice(product, observation, regime);
    return value == null ? [] : [{ date: observation.date, value }];
  });
  const validOffers = offers.filter(({ observation }) => comparablePrice(product, observation, regime).priceMinor !== null);
  const latest = selectedOffer?.observation;
  const latestValue = latest ? comparablePrice(product, latest, regime).priceMinor : null;
  const firstPoint = unitPoints[0];
  const lastPoint = unitPoints.at(-1);
  const evolution = firstPoint && lastPoint && firstPoint.value > 0 ? Number(calculatePercentageChange(firstPoint.value, lastPoint.value)) : null;
  const ingredients = product.commodityIds.flatMap((id) => { const item = getCommodity(id); return item ? [item] : []; });
  const related = products.filter((candidate) => !candidate.mdd && candidate.category === product.category && candidate.id !== product.id).slice(0, 3);

  function selectStore(id: string) {
    const next = new URLSearchParams(query.toString());
    next.set('ville', cityId);
    next.set('magasin', id);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  return <div className="stack">
    <nav aria-label="Fil d’Ariane" className={styles.breadcrumb}><Link href={`/produits?ville=${cityId}`}>Produits</Link><span aria-hidden="true">/</span><span>{product.categoryLabel}</span><span aria-hidden="true">/</span><span>{product.brand}</span></nav>

    <section className={`panel ${styles.hero}`}>
      <div className={styles.illustration}><ProductArt kind={product.imageKind} name={product.name} /><span>Illustration de catégorie</span></div>
      <div className={styles.heroContent}>
        <div className="inline"><Badge tone="blue">Référence candidate</Badge><Badge tone="orange">Démonstration</Badge>{product.pilot && <Badge tone="green">Panier pilote</Badge>}</div>
        <p className={styles.brand}>{product.brand}</p>
        <h1 className={styles.title}>{product.name}</h1>
        <p className={styles.format}>{product.packLabel}</p>
        <p className="muted">{product.mdd ? 'Marque de distributeur · à comparer comme un équivalent.' : 'Marque nationale · variante et code-barres à qualifier.'}</p>
        <div className={styles.heroActions}><Link className="button button-primary" href={`/comparer?ville=${cityId}&produit=${product.slug}`}><Icon name="compare" size={18} />Comparer les magasins</Link><a className="button button-secondary" href="#ingredients"><Icon name="ingredients" size={18} />Indicateurs des ingrédients</a></div>
      </div>
      <aside className={styles.heroPrice}><span>Prix simulé · {regime === 'payable' ? 'à payer' : 'hors promotion'}</span><strong>{displayPrice(latestValue)}</strong><span>{displayUnitPrice(product, latest, regime)}</span>{selectedOffer && <small>{selectedOffer.store.name}<br />{selectedOffer.store.commune} · {channelLabel(selectedOffer.store.channel)}<br />{latest ? dateLabel(latest.date) : 'Date absente'}</small>}</aside>
    </section>

    <div className={styles.localNotice} role="note"><Icon name="info" size={18} /><p>Prix, disponibilité et historique simulés. Le conditionnement et les liens d’ingrédients sont des candidats à vérifier. Aucun relevé marchand réel n’est publié sur cette fiche.</p></div>

    <div className="stats-grid">
      <StatCard label="Prix du conditionnement" value={displayPrice(latestValue)} detail={regime === 'regular' ? 'Prix ordinaire dans l’exemple' : 'Paiement immédiat dans l’exemple'} icon="basket" />
      <StatCard label="Prix unitaire" value={displayUnitPrice(product, latest, regime)} detail={product.quantityBasis === 'DRAINED' ? 'Calcul sur le poids égoutté' : 'Calcul sur le contenu documenté'} icon="scales" />
      <StatCard label="Évolution du prix unitaire" value={<span className={evolution != null && evolution > 0 ? 'negative' : 'positive'}>{changeLabel(evolution)}</span>} detail={`Exemple simulé · ${period} derniers mois`} icon="chart" />
      <StatCard label={`Offres dans la zone ${city.label}`} value={`${validOffers.length} / ${offers.length}`} detail="Disponibilités simulées · magasins candidats" icon="store" />
    </div>

    <section className="panel">
      <div className="panel-header"><div><h2 className="panel-title">L’évolution, au bon format</h2><p className="panel-description">Un magasin, un conditionnement et un régime tarifaire explicites.</p></div><div className={styles.segmented} aria-label="Période de l’historique">{([3, 6] as const).map((count) => <button key={count} type="button" className={period === count ? styles.segmentActive : ''} aria-pressed={period === count} onClick={() => setPeriod(count)}>{count} mois</button>)}</div></div>
      {selectedOffer ? <>
        <div className={styles.chartControls}>
          <label>Magasin de l’exemple<select className="select" value={selectedOffer.store.id} onChange={(event) => selectStore(event.target.value)}>{offers.map(({ store }) => <option value={store.id} key={store.id}>{store.name} · {store.commune}</option>)}</select></label>
          <label>Mesure<select className="select" value={measure} onChange={(event) => setMeasure(event.target.value as 'unit' | 'pack')}><option value="unit">Prix unitaire · {product.unitLabel}</option><option value="pack">Prix du conditionnement · €</option></select></label>
          <label>Régime tarifaire<select className="select" value={regime} onChange={(event) => setRegime(event.target.value as PriceRegime)}><option value="regular">Prix ordinaire</option><option value="payable">Paiement immédiat</option></select></label>
        </div>
        <div className={styles.legend}><span className={styles.legendLine} />{selectedOffer.store.name}<Badge tone="orange">Courbe simulée</Badge></div>
        <PriceChart data={points} unit={measure === 'unit' ? product.unitLabel : '€'} label={`Historique de démonstration de ${product.name}, ${selectedOffer.store.name}`} height={300} />
        <p className={styles.chartNote}>Les points sans prix valide ne sont pas reconstitués. {product.quantityBasis === 'DRAINED' ? 'Le prix unitaire utilise le poids égoutté de chaque observation.' : 'La quantité reste attachée à chaque observation.'} Dernier passage de l’exemple : {latest ? dateLabel(latest.date) : 'aucun'}.</p>
      </> : <EmptyState title="Pas d’offre pour cette enseigne dans la zone" description="Cette référence MDD appartient à une enseigne qui n’est pas présente dans le panel local. Changez de zone ou explorez ses équivalents." />}
    </section>

    <section className="panel">
      <div className="panel-header"><div><h2 className="panel-title">Le même produit, dans la zone {city.label}</h2><p className="panel-description">Offres synthétiques du même conditionnement candidat. Les prix en rayon ne sont pas déduits des prix de retrait.</p></div><Badge>{offers.length} points candidats</Badge></div>
      {offers.length ? <div className="table-wrap"><table className={`data-table ${styles.offerTable}`}><caption className="sr-only">Offres de démonstration de {product.name} dans la zone {city.label}</caption><thead><tr><th>Magasin et commune</th><th>Canal</th><th>Prix illustratif</th><th>Prix unitaire</th><th>Disponibilité</th><th>Contexte</th></tr></thead><tbody>{offers.map(({ store, observation }) => {
        const result = comparablePrice(product, observation, regime);
        const retailer = retailers.find((entry) => entry.id === store.retailerId);
        return <tr key={store.id} className={selectedOffer?.store.id === store.id ? styles.selectedRow : ''}><td><div className={styles.storeName}><span className={styles.retailerMark} style={{ backgroundColor: retailer?.color }}>{retailer?.shortName.charAt(0)}</span><div><strong>{store.name}</strong><small>{store.commune}</small></div></div></td><td>{channelLabel(store.channel)}</td><td><strong>{displayPrice(result.priceMinor)}</strong><small>{dateLabel(observation.date, true)}</small></td><td>{displayUnitPrice(product, observation, regime)}</td><td><Badge tone={result.priceMinor != null ? 'green' : 'neutral'}>{result.priceMinor != null ? 'Disponible · exemple' : result.reason}</Badge></td><td><button type="button" className={styles.textButton} onClick={() => selectStore(store.id)} aria-pressed={selectedOffer?.store.id === store.id}>Voir l’historique</button><a className={styles.sourceLink} href={store.sourceUrl} target="_blank" rel="noopener noreferrer">Fiche du point de retrait<Icon name="external" size={13} /></a></td></tr>;
      })}</tbody></table></div> : <EmptyState title="Aucun point de cette enseigne dans le panel local" description="La présence d’une référence dans le catalogue ne garantit pas sa disponibilité dans toutes les villes." />}
      <p className={styles.chartNote}>Les liens officiels confirment les points de vente candidats, pas les prix fictifs présentés ici.</p>
    </section>

    <div className="two-column" id="ingredients">
      <section className="panel"><div className="panel-header"><div><h2 className="panel-title">Les ingrédients en perspective</h2><p className="panel-description">Des indicateurs amont, avec leurs limites.</p></div><Icon name="ingredients" size={22} /></div>
        {ingredients.length ? <div className={styles.ingredients}>{ingredients.map((commodity) => <Link key={commodity.id} href={`/matieres-premieres/${commodity.id}?ville=${cityId}`} className={styles.ingredient}><span className={styles.ingredientIcon} style={{ color: commodity.color }}><Icon name="ingredients" size={22} /></span><div><strong>{commodity.name}</strong><p>{commodity.sourceName} · {commodity.relationship === 'proxy' ? 'Proxy à qualifier' : 'Indicateur amont candidat'}</p></div><Icon name="chevronRight" size={17} /></Link>)}</div> : <p className="muted">Aucune série amont suffisamment précise n’est proposée pour cette référence. Une donnée absente reste absente.</p>}
        <p className={styles.chartNote}>Ces rapprochements sont éditoriaux. Ils ne mesurent ni le coût industriel ni la marge de la marque.</p>
      </section>
      <section className="panel"><div className="panel-header"><div><h2 className="panel-title">Ce qui est suivi</h2><p className="panel-description">Une comparaison explicable, à chaque étape.</p></div><Icon name="method" size={22} /></div><dl className={styles.facts}><div><dt>Conditionnement</dt><dd>{product.packLabel}</dd></div><div><dt>Référence</dt><dd>{product.mdd ? 'Équivalent MDD candidat' : 'Marque nationale candidate'}</dd></div><div><dt>Code-barres</dt><dd>À qualifier</dd></div><div><dt>Composition</dt><dd>Étiquetage à vérifier · liens d’ingrédients illustratifs</dd></div><div><dt>Collecte réelle</dt><dd>Aucun magasin qualifié</dd></div></dl><Link className={styles.sourceLink} href="/methode">Lire la méthode de comparaison<Icon name="chevronRight" size={15} /></Link></section>
    </div>

    {related.length > 0 && <section><div className="panel-header"><div><h2 className="panel-title">Dans le même rayon</h2><p className="panel-description">D’autres références candidates à explorer.</p></div><Link className={styles.sourceLink} href={`/produits?ville=${cityId}&categorie=${product.category}`}>Voir le rayon</Link></div><div className={styles.relatedGrid}>{related.map((candidate) => <Link href={`/produits/${candidate.slug}?ville=${cityId}`} key={candidate.id} className={`panel ${styles.relatedCard}`}><ProductArt kind={candidate.imageKind} name={candidate.name} /><div><small>{candidate.brand}</small><strong>{candidate.name}</strong><span>{candidate.packLabel}</span></div><Icon name="chevronRight" size={17} /></Link>)}</div></section>}
  </div>;
}
