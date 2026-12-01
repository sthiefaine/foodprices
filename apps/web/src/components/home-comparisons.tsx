'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import type { HomeComparisonCard } from '@/lib/home-comparisons';
import { euro, observedDate, priceBasis, priceUnit } from '@/app/explorer/view-utils';
import { PublicProductImage } from '@/app/explorer/product-image';
import { ComparisonCard } from './comparison-card';
import { HomeReference } from './home-reference';
import styles from './home-comparisons.module.css';

type Basis = 'kg' | 'L' | 'pack' | 'unknown';
const basisLabel = (basis: Basis) => basis === 'kg' ? '€/kg' : basis === 'L' ? '€/L' : basis === 'pack' ? 'Paquet' : 'Base inconnue';

export function ProductComparisonCard({ card, city, view }: { card: HomeComparisonCard; city: string; view: 'barres' | 'points' }) {
  const [basis, setBasis] = useState<Basis>(card.defaultBasis);
  const selected = card.byBasis[basis];
  const name = card.product?.name || card.label;
  const href = `/explorer/${card.code}?${new URLSearchParams({ ville: city, base: basis, ...(selected.groupKey ? { groupe: selected.groupKey } : {}), vue: view })}`;
  const first = selected.first, last = selected.last;
  const comparable = selected.state === 'comparison' && first && last;
  const latest = last ?? first;
  const max = comparable ? Math.max(first.priceMinor, last.priceMinor) : 0;
  const width = (value: number) => value / max * 242;
  const alternatives = (['kg', 'L', 'pack', 'unknown'] as const).filter(value => value === card.defaultBasis || value === 'pack' || card.byBasis[value].receivedCount > 0);
  return <div data-home-product={card.code} data-state={selected.state} data-basis={basis} className={styles.cardSlot}>
    <ComparisonCard title={name} href={href} eyebrow={card.category} badge="RELEVÉS LOCAUX · OPEN PRICES" photo={<PublicProductImage src={card.product?.imageUrl ?? null} name={name} />} footer={<><Link prefetch={false} href={href}>Voir le produit →</Link><span>Open Prices · ODbL</span></>}>
      <fieldset className={styles.bases}><legend className="sr-only">Unité pour {name}</legend>{alternatives.map(value => <button key={value} type="button" aria-pressed={basis === value} onClick={() => setBasis(value)}>{basisLabel(value)}{value === 'pack' && card.byBasis.pack.receivedCount > 0 ? <span className="sr-only"> · {card.byBasis.pack.receivedCount} relevés</span> : null}</button>)}</fieldset>
      {comparable ? <>
        <div className={styles.chartHeader}><span>{priceBasis(first.pricePer)}</span>{selected.changePercent != null && <strong>{selected.changePercent > 0 ? '+' : ''}{new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(selected.changePercent)} %</strong>}</div>
        <svg className={styles.chart} viewBox="0 0 280 108" role="img" data-local-comparison data-view={view} aria-label={`${name} : ${euro(first.priceMinor)} le ${observedDate(first.date)}, ${euro(last.priceMinor)} le ${observedDate(last.date)}. ${priceBasis(first.pricePer)}. ${first.location.name}.`}>
          <line x1="12" x2="254" y1="90" y2="90" stroke="#d7dbd2" /><text x="12" y="106" fontSize="12" fill="#6c7364">0</text><text x="254" y="106" fontSize="12" fill="#6c7364" textAnchor="end">{euro(max)}{priceUnit(first.pricePer)}</text>
          {view === 'barres' ? <><rect x="12" y="15" width={width(first.priceMinor)} height="22" rx="4" fill="#a0b7a5" /><rect x="12" y="53" width={width(last.priceMinor)} height="22" rx="4" fill="#2c5846" /></> : <><line x1="12" x2="254" y1="26" y2="26" stroke="#e1e4dc" /><line x1="12" x2="254" y1="64" y2="64" stroke="#e1e4dc" /><circle cx={12 + width(first.priceMinor)} cy="26" r="8" fill="#a0b7a5" /><circle cx={12 + width(last.priceMinor)} cy="64" r="8" fill="#2c5846" /></>}
        </svg>
        <div className={styles.readings}>{[first, last].map((point, i) => <a key={`${point.id}-${i}`} href={point.sourceUrl} target="_blank" rel="noopener noreferrer"><span><i data-last={i === 1} /><time dateTime={point.date}>{observedDate(point.date)}</time></span><strong>{euro(point.priceMinor)}<small>{priceUnit(point.pricePer)}</small></strong><span className="sr-only"> · Voir le relevé Open Prices</span></a>)}</div>
        <p className={styles.place}>{first.location.name}{first.location.city ? ` · ${first.location.city}` : ''}</p>
        <p className={styles.limit}>Sans promotion signalée · deux relevés, pas un prix continu.</p>
      </> : latest ? <div className={styles.single}><strong>{euro(latest.priceMinor)}<small>{priceUnit(latest.pricePer)}</small></strong><a href={latest.sourceUrl} target="_blank" rel="noopener noreferrer">{observedDate(latest.date)} · {latest.location.name}{latest.location.city ? ` · ${latest.location.city}` : ''} ↗</a><p>{priceBasis(latest.pricePer)} · {latest.discountKnown === false ? 'Promotion non renseignée.' : latest.discount ? 'Promotion signalée, conditions non documentées.' : 'Sans promotion signalée.'}</p><p>Pas encore deux relevés comparables.</p></div> : <div className={styles.empty}><strong>{card.historyStatus !== 'ok' ? 'Source momentanément indisponible' : `Aucun prix ${basis === 'kg' ? 'au kilo' : basis === 'L' ? 'au litre' : basis === 'pack' ? 'au paquet' : 'à base inconnue'} reçu`}</strong><p>{card.historyStatus !== 'ok' ? 'Réessayez depuis la fiche produit.' : card.coverage.receivedCount ? 'Des relevés existent sur une autre base. Choisissez leur unité ci-dessus.' : 'Pas de relevé dans cette sélection locale.'}</p></div>}
      {latest && <p className={styles.limit}>Format historique non confirmé.{card.coverage.partial ? ' Sélection partielle.' : ''}</p>}
    </ComparisonCard>
  </div>;
}

export function HomeComparisons({ cards, city, cityLabel }: { cards: HomeComparisonCard[]; city: string; cityLabel: string }) {
  const [view, setView] = useState<'barres' | 'points'>('barres');
  const id = useId();
  return <section className={styles.section} aria-labelledby={`${id}-heading`}>
    <header className={styles.heading}><div><h2 id={`${id}-heading`}>Les comparaisons</h2><p>Relevés locaux : {cityLabel} · rayon de 20 km</p></div><fieldset className={styles.viewControls}><legend className="sr-only">Vue des comparaisons locales</legend>{(['barres', 'points'] as const).map(value => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)}>{value === 'barres' ? 'Barres' : 'Points'}</button>)}</fieldset></header>
    <div className={styles.grid}><HomeReference city={city} />{cards.map(card => <ProductComparisonCard key={card.code} card={card} city={city} view={view} />)}</div>
    <details className={styles.note}><summary>Sources, unités et couverture</summary><p>La carte Lay’s reprend une étude nationale historique identifiée. Les autres cartes utilisent les observations locales Open Prices, sans classement de ventes. Les prix au kilo ou au litre ne sont affichés que sur leur base déclarée ; aucun prix ancien n’est recalculé avec la quantité actuelle.</p><p>Comparaisons : même produit, magasin, base et statut promotionnel. Périodes sans relevé inconnues. Fiches et photos : Open Food Facts · photos CC BY-SA. Relevés : Open Prices · ODbL. Aucun prix ou stock actuel garanti.</p><ul>{cards.map(card => <li key={card.code}>{card.product?.name || card.label} : {card.coverage.receivedCount} relevé(s), consultation {observedDate(card.coverage.checkedAt)}{card.coverage.since ? `, depuis le ${observedDate(card.coverage.since)}` : ''}{card.coverage.partial ? ', sélection partielle' : ''}.{card.coverage.rejectedCount ? ` ${card.coverage.rejectedCount} entrée(s) écartée(s).` : ''} <a href={card.product?.sourceUrl ?? `https://world.openfoodfacts.org/product/${card.code}`} target="_blank" rel="noopener noreferrer">Fiche source ↗</a></li>)}</ul></details>
  </section>;
}
