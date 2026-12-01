'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import type { HomeComparisonCard } from '@/lib/home-comparisons';
import { euro, observedDate, priceBasis, priceUnit } from '@/app/explorer/view-utils';
import { PublicProductImage } from '@/app/explorer/product-image';
import styles from './home-comparisons.module.css';

export function HomeComparisons({ cards, city, cityLabel }: { cards: HomeComparisonCard[]; city: string; cityLabel: string }) {
  const [view, setView] = useState<'barres' | 'points'>('barres');
  const id = useId();
  return <section className={styles.section} aria-labelledby={`${id}-heading`}>
    <header className={styles.heading}><div><p className={styles.eyebrow}>LES PRODUITS DU QUOTIDIEN</p><h2 id={`${id}-heading`}>Et dans vos rayons ?</h2><p>{cityLabel} · rayon de 20 km</p></div><fieldset className={styles.viewControls}><legend className="sr-only">Vue des comparaisons locales</legend>{(['barres', 'points'] as const).map(value => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)} aria-label={value === 'barres' ? 'Barres' : 'Points'}><span aria-hidden="true">{value === 'barres' ? '▥ ' : '⠂ '}</span>{value === 'barres' ? 'Barres' : 'Points'}</button>)}</fieldset></header>
    <div className={styles.grid}>
      {cards.map((card, index) => {
        const name = card.product?.name || card.label;
        const href = `/explorer/${card.code}?${new URLSearchParams({ ville: city, ...(card.groupKey ? { groupe: card.groupKey } : {}), vue: view })}`;
        const first = card.first, last = card.last;
        const comparable = card.state === 'comparison' && first && last;
        const latest = last ?? first;
        const max = comparable ? Math.max(first.priceMinor, last.priceMinor) : 0;
        const width = (value: number) => value / max * 242;
        return <article className={styles.card} key={card.code} data-home-product={card.code} data-state={card.state}>
          <div className={`${styles.productTop} ${styles[`tone${index % 4}`]}`}><span className={styles.category}>{card.category}</span><div className={styles.photo}><PublicProductImage src={card.product?.imageUrl ?? null} name={name} /></div><Link prefetch={false} href={href} className={styles.productName}><span>{card.product?.brands || 'Fiche produit'}</span><h3>{name}</h3></Link></div>
          <div className={styles.cardBody}>
            {comparable ? <>
              <div className={styles.chartHeader}><span>{priceBasis(first.pricePer)}</span>{card.changePercent != null && <strong>{card.changePercent > 0 ? '+' : ''}{new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(card.changePercent)} %</strong>}</div>
              <svg className={styles.chart} viewBox="0 0 280 108" role="img" data-local-comparison data-view={view} aria-label={`${name} : ${euro(first.priceMinor)} le ${observedDate(first.date)}, ${euro(last.priceMinor)} le ${observedDate(last.date)}. ${priceBasis(first.pricePer)}. ${first.location.name}.`}>
                <line x1="12" x2="254" y1="90" y2="90" stroke="#d7dbd2" /><text x="12" y="106" fontSize="12" fill="#6c7364">0</text><text x="254" y="106" fontSize="12" fill="#6c7364" textAnchor="end">{euro(max)}{priceUnit(first.pricePer)}</text>
                {view === 'barres' ? <><rect x="12" y="15" width={width(first.priceMinor)} height="22" rx="4" fill="#a0b7a5" /><rect x="12" y="53" width={width(last.priceMinor)} height="22" rx="4" fill="#2c5846" /></> : <><line x1="12" x2="254" y1="26" y2="26" stroke="#e1e4dc" /><line x1="12" x2="254" y1="64" y2="64" stroke="#e1e4dc" /><circle cx={12 + width(first.priceMinor)} cy="26" r="8" fill="#a0b7a5" /><circle cx={12 + width(last.priceMinor)} cy="64" r="8" fill="#2c5846" /></>}
              </svg>
              <div className={styles.readings}>{[first, last].map((point, i) => <a key={`${point.id}-${i}`} href={point.sourceUrl} target="_blank" rel="noopener noreferrer"><span><i data-last={i === 1} /><time dateTime={point.date}>{observedDate(point.date)}</time></span><strong>{euro(point.priceMinor)}<small>{priceUnit(point.pricePer)}</small></strong><span className="sr-only"> · Voir le relevé Open Prices</span></a>)}</div>
              <p className={styles.place}>{first.location.name}{first.location.city ? ` · ${first.location.city}` : ''}</p>
              <p className={styles.limit}>{first.discount ? 'Promotion signalée · conditions non documentées' : 'Sans promotion signalée'}. Deux relevés datés, pas un prix continu.</p>
            </> : latest ? <div className={styles.single}><span>Un relevé reçu</span><strong>{euro(latest.priceMinor)}<small>{priceUnit(latest.pricePer)}</small></strong><p>{priceBasis(latest.pricePer)}</p><a href={latest.sourceUrl} target="_blank" rel="noopener noreferrer">{observedDate(latest.date)} · {latest.location.name} ↗</a><p>{latest.discountKnown === false ? 'Promotion non renseignée.' : latest.discount ? 'Promotion signalée, conditions non documentées.' : 'Sans promotion signalée.'}</p><p>Pas encore deux relevés comparables.</p></div> : <div className={styles.empty}><span aria-hidden="true">↗</span><strong>{card.historyStatus === 'ok' ? 'La comparaison attend ses relevés.' : 'La source fait une pause.'}</strong><p>{card.historyStatus === 'ok' ? 'Pas de relevé local reçu pour ce produit dans la sélection consultée.' : 'Relevés indisponibles pour le moment. Réessayez depuis la fiche.'}</p></div>}
            {latest && <p className={styles.limit}>Format historique non confirmé.{card.coverage.partial ? ' Sélection partielle.' : ''}</p>}
            <div className={styles.cardFooter}><Link prefetch={false} href={href}>Voir le produit <span aria-hidden="true">→</span></Link><span>Open Prices · ODbL</span></div>
          </div>
        </article>;
      })}
    </div>
    <div className={styles.note}><p>Sélection éditoriale de produits du quotidien, sans classement de ventes. Comparaisons d’un même produit, dans un même magasin et sur une même base. Les périodes sans relevé restent inconnues.</p><details><summary>Sources et limites</summary><p>Fiches et photos : Open Food Facts · photos CC BY-SA. Relevés contribués : Open Prices · ODbL. La quantité de la fiche actuelle n’est jamais utilisée pour recalculer un ancien prix au kilo. Aucun relevé passé ne garantit le prix ou le stock aujourd’hui.</p><ul>{cards.map(card => <li key={card.code}>{card.product?.name || card.label} : {card.coverage.receivedCount} relevé(s) reçu(s), consultation {observedDate(card.coverage.checkedAt)}{card.coverage.since ? `, depuis le ${observedDate(card.coverage.since)}` : ''}{card.coverage.partial ? ', sélection partielle' : ''}.{card.coverage.rejectedCount ? ` ${card.coverage.rejectedCount} entrée(s) écartée(s).` : ''} <a href={card.product?.sourceUrl ?? `https://world.openfoodfacts.org/product/${card.code}`} target="_blank" rel="noopener noreferrer">Fiche source ↗</a></li>)}</ul></details></div>
  </section>;
}
