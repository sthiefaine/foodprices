'use client';

import Link from 'next/link';
import { useMemo, useState, type CSSProperties } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { cities, datasetMeta, getLatestObservation, getProduct, products, retailers, stores } from '@foodprices/data';
import type { CitySlug, Product } from '@foodprices/data';
import { Badge, EmptyState, Icon, PageHeading } from '@/components/ui';
import { ProductArt } from '@/components/product-art';
import { buildComparisonRows, channelLabel, commonBasketTotals, comparablePrice, dateLabel, displayPrice, displayUnitPrice, equivalentMdd, type ComparisonRow, type PriceRegime } from './comparison-utils';
import styles from './comparison.module.css';

type ComparisonMode = 'basket' | 'product' | 'mdd';
const titles: Record<ComparisonMode, string> = { basket: 'Panier de références communes', product: 'Une référence, plusieurs magasins', mdd: 'Comparer les équivalents MDD' };
const pilotProducts = products.filter((product) => product.pilot && !product.mdd);
const nationalProducts = products.filter((product) => !product.mdd);
const mddTypes = products.filter((product) => product.mdd && product.retailerId === 'carrefour');

function searchText(text: string) { return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function csvCell(value: string) { const protectedValue = /^[=+@\-\t\r]/.test(value) ? `'${value}` : value; return `"${protectedValue.replaceAll('"', '""')}"`; }

export function Comparison() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState('');
  const [showMissing, setShowMissing] = useState(true);
  const [regime, setRegime] = useState<PriceRegime>('payable');
  const cityId: CitySlug = cities.find((city) => city.id === params.get('ville'))?.id ?? 'montpellier';
  const city = cities.find((entry) => entry.id === cityId)!;
  const localStores = stores.filter((store) => store.cityId === cityId);
  const requestedStores = [...new Set((params.get('magasins') ?? '').split(','))].flatMap((id) => { const store = localStores.find((candidate) => candidate.id === id); return store ? [store] : []; }).slice(0, 4);
  const selectedStores = requestedStores.length ? requestedStores : localStores.filter((store) => store.phase === 'core').slice(0, 2);
  const requestedProduct = getProduct(params.get('produit') ?? '');
  const requestedMode = params.get('vue');
  const mode: ComparisonMode = requestedMode === 'mdd' ? 'mdd' : requestedMode === 'produit' ? 'product' : requestedMode === 'panier' ? 'basket' : requestedProduct ? requestedProduct.mdd ? 'mdd' : 'product' : 'basket';
  const selectedProduct = mode === 'mdd'
    ? mddTypes.find((product) => product.id === requestedProduct?.id || product.name === requestedProduct?.name) ?? mddTypes[0]!
    : requestedProduct && !requestedProduct.mdd ? requestedProduct : nationalProducts.find((product) => product.slug === 'huile-tournesol-lesieur')!;

  const rows = useMemo<ComparisonRow[]>(() => {
    if (mode !== 'mdd') return buildComparisonRows(mode === 'basket' ? pilotProducts : [selectedProduct], selectedStores, getLatestObservation, regime);
    const cells = selectedStores.map((store) => {
      const product = equivalentMdd(selectedProduct, store.retailerId, products);
      const observation = product ? getLatestObservation(product.id, store.id) : undefined;
      return { store, product, observation, ...(product ? comparablePrice(product, observation, regime) : { priceMinor: null, reason: 'Équivalent non identifié' }) };
    });
    return [{ product: selectedProduct, cells, comparable: selectedStores.length >= 2 && cells.every((cell) => cell.priceMinor !== null) }];
  }, [mode, selectedProduct.id, selectedStores.map((store) => store.id).join(','), regime]);
  const result = commonBasketTotals(rows, selectedStores);
  const minTotal = result.comparableCount > 0 ? Math.min(...result.totals) : null;
  const maxTotal = result.comparableCount > 0 ? Math.max(...result.totals) : null;
  const filteredRows = rows.filter((row) => (showMissing || row.comparable) && (!search.trim() || searchText(`${row.product.name} ${row.product.brand}`).includes(searchText(search.trim()))));

  function updateQuery(values: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    next.set('ville', cityId);
    Object.entries(values).forEach(([key, value]) => value == null ? next.delete(key) : next.set(key, value));
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }
  function selectMode(next: ComparisonMode) {
    const nextProduct = next === 'mdd'
      ? mddTypes.find((product) => product.name === selectedProduct.name) ?? mddTypes[0]!
      : selectedProduct.mdd ? nationalProducts.find((product) => product.name === selectedProduct.name) ?? nationalProducts[0]! : selectedProduct;
    updateQuery({ vue: next === 'basket' ? 'panier' : next === 'product' ? 'produit' : 'mdd', produit: next === 'basket' ? null : nextProduct.slug });
    setSearch('');
  }
  function toggleStore(id: string) {
    const ids = selectedStores.map((store) => store.id);
    const next = ids.includes(id) ? ids.filter((candidate) => candidate !== id) : [...ids, id].slice(0, 4);
    if (next.length) updateQuery({ magasins: next.join(',') });
  }
  function downloadCsv() {
    const content = [['Jeu', 'Mode', 'Produit', 'Marque', 'Magasin', 'Commune', 'Canal', 'Date illustrative', 'Prix en centimes', 'Prix unitaire', 'État', 'Dans le panier commun'], ...rows.flatMap((row) => row.cells.map((cell) => [
      'Démonstration - prix simulés', mode === 'mdd' ? 'Équivalents MDD' : mode === 'basket' ? 'Panier de références candidates' : 'Référence candidate', cell.product?.name ?? row.product.name, cell.product?.brand ?? '', cell.store.name, cell.store.commune, channelLabel(cell.store.channel), cell.observation?.date ?? '', cell.priceMinor == null ? '' : String(cell.priceMinor), cell.product ? displayUnitPrice(cell.product, cell.observation, regime) : '', cell.reason ?? 'Prix illustratif', row.comparable ? 'Oui' : 'Non',
    ]))].map((row) => row.map(csvCell).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `foodprices-demonstration-${cityId}.csv`; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className="stack">
    <PageHeading eyebrow="Comparer en toute transparence" title="Les mêmes courses, au même moment." description="Même sélection, même format. Un exemple pour comprendre la comparaison."><button type="button" className="button button-secondary" onClick={downloadCsv}><Icon name="download" size={18} />Exporter l’exemple CSV</button></PageHeading>

    <div className={styles.notice} role="note"><Icon name="info" size={18} /><p><strong>Comparaison de démonstration.</strong> Prix et disponibilités simulés. Pour consulter des relevés réels, ouvrez le catalogue public.</p></div>

    <section className="panel">
      <div className="panel-header"><div><h2 className="panel-title">Choisissez vos magasins</h2><p className="panel-description">Deux magasins minimum. Même sélection pour chaque total.</p></div><label className={styles.cityControl}><Icon name="location" size={17} /><select aria-label="Zone de comparaison" className="select" value={cityId} onChange={(event) => updateQuery({ ville: event.target.value, magasins: null })}>{cities.map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}</select></label></div>
      <div className={styles.storeGrid}>{localStores.map((store) => {
        const checked = selectedStores.some((entry) => entry.id === store.id);
        const retailer = retailers.find((entry) => entry.id === store.retailerId)!;
        return <label key={store.id} className={`${styles.storeChoice} ${checked ? styles.storeSelected : ''}`}><input type="checkbox" checked={checked} disabled={checked && selectedStores.length === 1} onChange={() => toggleStore(store.id)} /><span className={styles.retailerMark} style={{ backgroundColor: retailer.color }}>{retailer.shortName.charAt(0)}</span><span className={styles.storeChoiceText}><strong>{store.name}</strong><span>{store.commune} · {channelLabel(store.channel)}</span><small>Point candidat{store.phase === 'extension' ? ' · complément' : ' · socle initial'}</small></span></label>;
      })}</div>
      <p className={styles.locationNote}>{city.description}</p>
    </section>

    <div className={styles.modeTabs} role="group" aria-label="Type de comparaison"><button type="button" aria-pressed={mode === 'basket'} onClick={() => selectMode('basket')} className={mode === 'basket' ? styles.modeActive : ''}><Icon name="basket" size={19} />Panier commun<span>Références nationales</span></button><button type="button" aria-pressed={mode === 'product'} onClick={() => selectMode('product')} className={mode === 'product' ? styles.modeActive : ''}><Icon name="products" size={19} />Un produit<span>Même référence candidate</span></button><button type="button" aria-pressed={mode === 'mdd'} onClick={() => selectMode('mdd')} className={mode === 'mdd' ? styles.modeActive : ''}><Icon name="layers" size={19} />Équivalents MDD<span>Produits distincts</span></button></div>

    {mode !== 'basket' && <section className={`panel ${styles.productSelection}`}><ProductArt kind={selectedProduct.imageKind} name={selectedProduct.name} /><label>{mode === 'mdd' ? 'Catégorie MDD candidate' : 'Référence nationale candidate'}<select className="select" value={selectedProduct.id} onChange={(event) => updateQuery({ produit: event.target.value })}>{(mode === 'mdd' ? mddTypes : nationalProducts).map((product) => <option value={product.id} key={product.id}>{product.name}{mode === 'mdd' ? '' : ` · ${product.brand}`} · {product.packLabel.split(' · ')[0]}</option>)}</select></label><div><Badge tone={mode === 'mdd' ? 'blue' : 'green'}>{mode === 'mdd' ? 'Équivalents, pas identiques' : 'Conditionnement identique dans l’exemple'}</Badge><p>{mode === 'mdd' ? 'Même type, recette et quantité candidates. Chaque enseigne possède sa propre référence.' : selectedProduct.packLabel}</p></div></section>}

    {selectedStores.length < 2 ? <section className="panel"><EmptyState title="Ajoutez un deuxième magasin" description="Il faut au moins deux contextes de vente pour calculer une comparaison commune." /></section> : <>
      <section className={styles.resultStrip}><div><span className={styles.coverageLabel}>{mode === 'basket' ? 'Couverture commune de l’exemple' : mode === 'mdd' ? 'Équivalents présents dans l’exemple' : 'Référence présente dans l’exemple'}</span><strong>{mode === 'basket' ? `${result.comparableCount} / ${rows.length}` : `${rows[0]?.cells.filter((cell) => cell.priceMinor != null).length ?? 0} / ${selectedStores.length}`}<small>{mode === 'basket' ? 'produits' : 'magasins'}</small></strong></div><div><Icon name="scales" size={23} /><p>{mode === 'basket' ? <>Les totaux portent uniquement sur les <strong>{result.comparableCount} mêmes références</strong> disponibles dans tous les magasins sélectionnés.</> : mode === 'mdd' ? <>Chaque prix correspond à une <strong>référence MDD distincte</strong>. Le rapprochement et ses critères restent à valider.</> : <>La variante et le contenu sont identiques dans ce jeu de démonstration. <strong>L’identité commerciale réelle reste à qualifier.</strong></>}</p></div><Badge tone="orange">Prix simulés</Badge></section>

      <div className={styles.totalGrid} style={{ '--columns': selectedStores.length } as CSSProperties}>{selectedStores.map((store, index) => {
        const cell = rows[0]?.cells[index];
        const value = mode === 'basket' ? result.comparableCount ? result.totals[index] : null : cell?.priceMinor;
        const isLowest = result.comparableCount > 0 && value === minTotal;
        const retailer = retailers.find((entry) => entry.id === store.retailerId)!;
        return <article className={`panel ${styles.totalCard} ${isLowest ? styles.lowestCard : ''}`} key={store.id}><div className={styles.totalHeader}><span className={styles.retailerMark} style={{ backgroundColor: retailer.color }}>{retailer.shortName.charAt(0)}</span><div><h3>{store.name}</h3><span>{store.commune}</span></div></div><p className={styles.totalLabel}>{mode === 'basket' ? `Sous-panier commun · ${result.comparableCount} références` : mode === 'mdd' ? cell?.product?.brand ?? 'Équivalent non identifié' : 'Prix du conditionnement'}</p><strong className={styles.totalValue}>{displayPrice(value)}</strong>{mode === 'basket' && value != null && maxTotal != null && maxTotal > 0 && <span className={styles.priceBar} aria-hidden="true"><span style={{ width: `${Math.min(100, value / maxTotal * 100)}%` }} /></span>}{mode !== 'basket' && cell?.product && <span className={styles.unitPrice}>{displayUnitPrice(cell.product, cell.observation, regime)}</span>}<div className={styles.totalFooter}>{mode === 'basket' && result.comparableCount > 0 ? <span>{isLowest ? 'Total le plus bas dans cet exemple' : `+${displayPrice((value ?? 0) - minTotal!)} sur le même sous-panier`}</span> : <span>{cell?.reason ?? 'Paiement illustratif · hors frais de service'}</span>}</div></article>;
      })}</div>

      {mode === 'basket' && result.comparableCount < rows.length && <p className={styles.missingNotice}><Icon name="info" size={17} />{rows.length - result.comparableCount} référence{rows.length - result.comparableCount > 1 ? 's' : ''} exclue{rows.length - result.comparableCount > 1 ? 's' : ''} de tous les totaux : donnée manquante, rupture ou conditionnement non comparable. Aucun remplacement silencieux.</p>}
    </>}

    <section className="panel">
      <div className="panel-header"><div><h2 className="panel-title">{titles[mode]}</h2><p className="panel-description">État illustratif du {dateLabel(datasetMeta.asOf)} · {channelLabel(selectedStores[0]?.channel ?? 'drive')} et autres canaux indiqués par magasin.</p></div><label className={styles.regimeControl}>Prix affiché<select className="select" value={regime} onChange={(event) => setRegime(event.target.value as PriceRegime)}><option value="regular">Prix ordinaire</option><option value="payable">Paiement immédiat</option></select></label></div>
      {mode === 'basket' && <div className={styles.tableToolbar}><label className={styles.search}><Icon name="search" size={17} /><input className="input" type="search" placeholder="Rechercher dans ce tableau" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Rechercher une référence dans le tableau" /></label><label className={styles.missingToggle}><input type="checkbox" checked={showMissing} onChange={(event) => setShowMissing(event.target.checked)} />Afficher les références manquantes</label></div>}
      {filteredRows.length ? <div className="table-wrap"><table className={`data-table ${styles.comparisonTable}`}><caption className="sr-only">{mode === 'mdd' ? 'Prix fictifs de références MDD équivalentes' : 'Prix fictifs des références candidates'} à {city.label}</caption><thead><tr><th>{mode === 'mdd' ? 'Type de produit' : 'Référence candidate'}</th>{selectedStores.map((store) => <th key={store.id}>{store.name}<small>{store.commune} · {channelLabel(store.channel)}</small></th>)}<th>Comparaison</th></tr></thead><tbody>{filteredRows.map((row) => <tr key={row.product.id} className={!row.comparable ? styles.incompleteRow : ''}><td><Link href={`/produits/${row.product.slug}?ville=${cityId}`} className={styles.productCell}><ProductArt kind={row.product.imageKind} name={row.product.name} /><span><strong>{row.product.name}</strong><small>{mode === 'mdd' ? 'Équivalents MDD' : row.product.brand} · {row.product.packLabel.split(' · ')[0]}</small></span></Link></td>{row.cells.map((cell) => <td key={cell.store.id}><strong className={cell.priceMinor == null ? styles.missingValue : ''}>{displayPrice(cell.priceMinor)}</strong><small>{cell.product && cell.priceMinor != null ? displayUnitPrice(cell.product, cell.observation, regime) : cell.reason}</small>{mode === 'mdd' && cell.product && <small>{cell.product.brand}</small>}</td>)}<td><Badge tone={row.comparable ? mode === 'mdd' ? 'blue' : 'green' : 'neutral'}>{row.comparable ? mode === 'mdd' ? 'Équivalents' : 'Référence commune' : 'Partielle'}</Badge></td></tr>)}</tbody>{mode === 'basket' && result.comparableCount > 0 && <tfoot><tr><th>Sous-panier commun<small>{result.comparableCount} mêmes références</small></th>{result.totals.map((total, index) => <td key={selectedStores[index]?.id}><strong>{displayPrice(total)}</strong></td>)}<td><Badge tone="orange">Illustration</Badge></td></tr></tfoot>}</table></div> : <EmptyState title="Aucune référence à afficher" description="Modifiez la recherche ou affichez les références manquantes. Les totaux du sous-panier ne changent pas avec le filtre de recherche." />}
      <div className={styles.tableNotes}><p><Icon name="info" size={16} />{mode === 'basket' ? 'La recherche filtre les lignes affichées, pas les totaux du sous-panier commun.' : 'Les avantages fidélité, achats multiples et frais de préparation ne sont pas déduits automatiquement.'}</p>{minTotal != null && maxTotal != null && mode === 'basket' && <p>Écart illustratif entre les totaux : <strong>{displayPrice(maxTotal - minTotal)}</strong> sur {result.comparableCount} mêmes références.</p>}</div>
    </section>

    <section className={`panel ${styles.methodCard}`}><span className={styles.methodIcon}><Icon name="method" size={27} /></span><div><h2>Une comparaison qui montre ses limites.</h2><p>Même sous-panier pour chaque magasin, quantités conservées et manquants visibles. Les MDD sont des équivalents ; ce panel n’établit pas un prix moyen de la ville.</p></div><Link className="button button-secondary" href="/methode">Consulter la méthode</Link></section>
  </div>;
}
