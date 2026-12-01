'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { referenceTimeline, referenceFinalComparison as comparison, referenceMetricValue } from '@/lib/reference-timeline';
import styles from './home-reference.module.css';

const decimal = (n: number) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const percent = (n: number) => `${n > 0 ? '+' : '−'}${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(Math.abs(n))} %`;
const source = 'https://www.olivierdauvers.fr/2026/11/30/vers-le-retour-de-la-shrinkflation-lexemple-de-lays/';

function ReferencePack({ old }: { old: boolean }) {
  const crop = old ? { x: 53.8, y: 32.7, w: 13.5, h: 26.3 } : { x: 73.3, y: 32.7, w: 15.6, h: 26.3 };
  return <div className={styles.pack} style={{ aspectRatio: `${crop.w / crop.h * 1536 / 1086}` }}><img src="/reference/lays-source-2026-11-30.jpg" alt={`Paquet Lay’s ${old ? '130' : '120'} g, extrait de l’illustration source`} width="1536" height="1086" style={{ width: `${10000 / crop.w}%`, left: `${-crop.x / crop.w * 100}%`, top: `${-crop.y / crop.h * 100}%` }} /></div>;
}

export function HomeReference({ city }: { city: string }) {
  const [measure, setMeasure] = useState<'paquet' | 'kilo'>('paquet');
  const [view, setView] = useState<'courbes' | 'barres'>('courbes');
  const id = useId();
  const metric = measure === 'kilo' ? 'unit' : 'package';
  const unit = measure === 'kilo' ? '€/kg' : '€ / paquet';
  const old = measure === 'kilo' ? comparison.oldUnit : comparison.oldPriceMinor / 100;
  const current = measure === 'kilo' ? comparison.newUnit : comparison.newPriceMinor / 100;
  const values = referenceTimeline.flatMap(p => [referenceMetricValue(p, 'old', metric)!, referenceMetricValue(p, 'new', metric) ?? 0]);
  const max = Math.max(...values) * 1.15;
  const x = (day: number) => 38 + day / 182 * 510;
  const y = (v: number) => 206 - v / max * 166;
  const line = (pack: 'old' | 'new') => referenceTimeline.flatMap(p => { const v = referenceMetricValue(p, pack, metric); return v === null ? [] : [`${x(p.dayOffset)},${y(v)}`]; }).join(' ');
  return <section className={styles.feature} aria-labelledby={`${id}-heading`}>
    <div className={styles.story}>
      <p className={styles.kicker}><span />À LA LOUPE · CHIPS LAY’S</p>
      <h2 id={`${id}-heading`}>Moins de chips.<br />Plus cher au kilo.</h2>
      <p className={styles.deck}>Deux formats d’un même produit.<br />Le changement se lit en un coup d’œil.</p>
      <div className={styles.packs}><div><ReferencePack old /><span>Ancien format</span><strong>130 g</strong></div><span className={styles.arrow} aria-hidden="true">→</span><div><ReferencePack old={false} /><span>Nouveau format</span><strong>120 g</strong></div></div>
      <div className={styles.takeaway}><strong>{percent(comparison.unitChange)}</strong><span>au kilo entre les deux formats<br />au 30 novembre dans l’illustration</span></div>
    </div>
    <div className={styles.graphic}>
      <div className={styles.graphicTop}><span>LE PRIX SOUS LA LOUPE</span><span className={styles.referenceBadge}>Référence historique</span></div>
      <div className={styles.controls}>
        <fieldset><legend className="sr-only">Mesure du graphique de référence</legend>{(['paquet', 'kilo'] as const).map(value => <button key={value} type="button" aria-pressed={measure === value} onClick={() => setMeasure(value)}>{value === 'paquet' ? 'Prix du paquet' : 'Prix au kilo'}</button>)}</fieldset>
        <fieldset className={styles.views}><legend className="sr-only">Vue du graphique de référence</legend>{(['courbes', 'barres'] as const).map(value => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)}>{value === 'courbes' ? 'Courbes' : 'Barres'}</button>)}</fieldset>
      </div>
      <figure className={styles.chart}>
        <div className={styles.legend}><span><i />130 g</span><span><i />120 g</span><span>{unit}</span></div>
        <svg data-home-reference data-view={view} data-measure={measure} viewBox="0 0 600 252" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
          <title id={`${id}-title`}>{`Lay’s · ${view} · ${unit}`}</title><desc id={`${id}-desc`}>{`Transcription de l’illustration Le Web Grande Conso. Au 30 novembre, ancien format : ${decimal(old)} ${unit}, nouveau format : ${decimal(current)} ${unit}. Année non documentée. Prix moyens France, aucun prix local actuel.`}</desc>
          {[0, 1, 2, 3].map(tick => <g key={tick}><line x1="38" x2="563" y1={206 - tick / 3 * 166} y2={206 - tick / 3 * 166} stroke="#d7d4ca" strokeDasharray={tick ? '3 6' : undefined} /><text x="28" y={211 - tick / 3 * 166} textAnchor="end" fontSize="12" fill="#65645b">{decimal(max * tick / 3)}</text></g>)}
          {view === 'courbes' ? <>
            <polyline points={line('old')} fill="none" stroke="#306458" strokeWidth="3" strokeLinejoin="round" />
            <polyline points={line('new')} fill="none" stroke="#b13d24" strokeWidth="3" strokeLinejoin="round" />
            {referenceTimeline.map(p => <g key={p.monthDay}>{(['old', 'new'] as const).map(pack => { const v = referenceMetricValue(p, pack, metric); return v === null ? null : <circle key={pack} cx={x(p.dayOffset)} cy={y(v)} r="3.5" fill={pack === 'old' ? '#306458' : '#b13d24'}><title>{`${p.label} · ${pack === 'old' ? '130 g' : '120 g'} · ${decimal(v)} ${unit}`}</title></circle>; })}</g>)}
            {[[0, '1 juin'], [92, '1 sept.'], [182, '30 nov.']].map(([day, label]) => <text key={label} x={x(Number(day))} y="232" textAnchor={day === 0 ? 'start' : day === 182 ? 'end' : 'middle'} fill="#65645b" fontSize="13">{label}</text>)}
          </> : <>
            <rect x="133" y={y(old)} width="120" height={206 - y(old)} rx="5" fill="#306458" /><rect x="347" y={y(current)} width="120" height={206 - y(current)} rx="5" fill="#b13d24" />
            <text x="193" y={y(old) - 12} textAnchor="middle" fontSize="20" fontWeight="700" fill="#306458">{decimal(old)}</text><text x="407" y={y(current) - 12} textAnchor="middle" fontSize="20" fontWeight="700" fill="#b13d24">{decimal(current)}</text>
            <text x="193" y="232" textAnchor="middle" fontSize="14" fill="#306458">130 g</text><text x="407" y="232" textAnchor="middle" fontSize="14" fill="#b13d24">120 g</text>
          </>}
        </svg>
        <figcaption className={styles.readout} aria-live="polite" aria-atomic="true"><div><span>130 g · 30 novembre</span><strong>{decimal(old)} <small>{unit}</small></strong></div><span className={styles.readoutArrow} aria-hidden="true">→</span><div><span>120 g · 30 novembre</span><strong>{decimal(current)} <small>{unit}</small></strong></div><span className={styles.difference}>{percent(measure === 'kilo' ? comparison.unitChange : comparison.packageChange)}</span></figcaption>
      </figure>
      <div className={styles.source}><p>Illustration Le Web Grande Conso / a3distrib · prix moyens France. Année et promotions non documentées. Transcription pédagogique, aucun relevé local actuel. Prix au kilo calculés avec les poids indiqués dans l’illustration.</p><div><a href={source} target="_blank" rel="noopener noreferrer">Source et photos ↗</a><Link prefetch={false} href={`/changements?ville=${city}&vue=${view}&mesure=${measure}`}>La fiche complète →</Link></div></div>
    </div>
  </section>;
}
