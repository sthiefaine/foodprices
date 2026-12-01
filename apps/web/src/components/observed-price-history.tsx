'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { ObservedPrice } from '@/lib/open-data-types';
import { groupPriceHistory } from '@/lib/price-history';
import { euro, observedDate, priceBasis, priceUnit } from '@/app/explorer/view-utils';
import styles from './observed-price-history.module.css';

type Period = '3m' | '6m' | '1a';
type HistoryView = 'points' | 'barres';
type Props = { observations: ObservedPrice[]; name: string; code: string; city: string; cityLabel: string; checkedAt: string; initialGroup?: string; initialBasis?: ObservedPrice['pricePer']; initialPeriod?: string; initialObservation?: string; initialView?: HistoryView; hasMore: boolean; since?: string };
const DEFAULT_WIDTH = 760, HEIGHT = 300, LEFT = 65, RIGHT = 24, TOP = 35, BOTTOM = 53;
const periodLabels: Record<Period, string> = { '3m': '3 mois', '6m': '6 mois', '1a': '1 an' };
const shortDate = (date: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
const percentage = (value: number) => `${value > 0 ? '+' : ''}${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value)} %`;
const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
function amount(price: ObservedPrice) { return `${euro(price.priceMinor)}${priceUnit(price.pricePer)}`; }
function unitLabel(basis: ObservedPrice['pricePer']) { return basis === 'kg' ? 'Prix déclaré (€/kg)' : basis === 'L' ? 'Prix déclaré (€/L)' : 'Prix du paquet (€)'; }
function promotionLabel(discount: boolean) { return discount ? 'Promotions signalées · conditions non documentées' : 'Sans promotion signalée'; }

export function ObservedPriceHistory({ observations, name, code, city, cityLabel, checkedAt, initialGroup, initialBasis, initialPeriod, initialObservation, initialView, hasMore, since }: Props) {
  const groups = groupPriceHistory(observations);
  const [basis, setBasis] = useState(initialBasis);
  const basisGroups = groups.filter(group => !basis || group.pricePer === basis);
  const defaultGroup = basisGroups.find(group => group.key === initialGroup) ?? [...basisGroups].sort((a, b) => Number(b.pricePer === 'kg') - Number(a.pricePer === 'kg') || b.observations.length - a.observations.length || b.observations.at(-1)!.date.localeCompare(a.observations.at(-1)!.date))[0];
  const [groupKey, setGroupKey] = useState(defaultGroup?.key ?? '');
  const [period, setPeriod] = useState<Period>(initialPeriod === '3m' || initialPeriod === '6m' ? initialPeriod : '1a');
  const [selectedId, setSelectedId] = useState<number | null>(initialObservation && /^\d+$/.test(initialObservation) ? Number(initialObservation) : null);
  const [view, setView] = useState<HistoryView>(initialView === 'barres' ? 'barres' : 'points');
  const [chartWidth, setChartWidth] = useState(DEFAULT_WIDTH);
  const [feedback, setFeedback] = useState('');
  const [sharedUrl, setSharedUrl] = useState('');
  const svgRef = useRef<SVGSVGElement>(null);
  const plotContainerRef = useRef<HTMLDivElement>(null);
  const id = useId().replaceAll(':', '');
  const group = basisGroups.find(item => item.key === groupKey) ?? defaultGroup;
  const latestObservation = observations.filter(price => !basis || price.pricePer === basis).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)[0];
  const cutoff = new Date(checkedAt);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - (period === '3m' ? 3 : period === '6m' ? 6 : 12));
  const cutoffDate = cutoff.toISOString().slice(0, 10);
  const points = group?.observations.filter(point => point.date >= cutoffDate) ?? [];
  const first = points[0], last = points.at(-1);
  const selected = points.find(point => point.id === selectedId) ?? last;
  const dates = points.map(point => Date.parse(`${point.date}T00:00:00Z`));
  const start = dates[0] ?? 0, end = dates.at(-1) ?? 0;
  const maximum = Math.max(100, ...points.map(point => point.priceMinor)) * 1.12;
  const plotWidth = chartWidth - LEFT - RIGHT, plotHeight = HEIGHT - TOP - BOTTOM;
  const distinctDates = new Set(points.map(point => point.date)).size;
  const datesInOrder = [...new Set(points.map(point => point.date))];
  const countByDate = new Map<string, number>();
  const rankByDate = new Map<string, number>();
  for (const point of points) countByDate.set(point.date, (countByDate.get(point.date) ?? 0) + 1);
  const datePosition = (date: string) => end === start ? LEFT + plotWidth / 2 : LEFT + ((Date.parse(`${date}T00:00:00Z`) - start) / (end - start)) * plotWidth;
  const coords = points.map(point => {
    const x = datePosition(point.date);
    const dateIndex = datesInOrder.indexOf(point.date);
    const previousDate = datesInOrder[dateIndex - 1], nextDate = datesInOrder[dateIndex + 1];
    const nearestGap = Math.min(previousDate ? x - datePosition(previousDate) : Infinity, nextDate ? datePosition(nextDate) - x : Infinity);
    const count = countByDate.get(point.date)!;
    const rank = rankByDate.get(point.date) ?? 0;
    rankByDate.set(point.date, rank + 1);
    // Each date keeps its real time position. Same-day observations get separate bars.
    const groupWidth = Math.min(count === 1 ? 24 : 48, nearestGap * .7);
    const slot = groupWidth / count, barWidth = slot * .8;
    return { ...point, x, y: TOP + (1 - point.priceMinor / maximum) * plotHeight, barX: x - groupWidth / 2 + rank * slot + (slot - barWidth) / 2, barWidth };
  });
  const endpointConflict = first && last && (points.some(point => point.date === first.date && point.priceMinor !== first.priceMinor) || points.some(point => point.date === last.date && point.priceMinor !== last.priceMinor));
  const change = group && !group.discount && first && last && first.date !== last.date && !endpointConflict ? (last.priceMinor - first.priceMinor) / first.priceMinor * 100 : null;

  useEffect(() => {
    const container = plotContainerRef.current;
    if (!container) return;
    const measure = () => {
      const availableWidth = Math.round(container.getBoundingClientRect().width);
      if (availableWidth > 0) setChartWidth(Math.max(240, availableWidth));
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(container);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [group?.key, Boolean(first && last)]);

  function contextUrl(nextGroup = group?.key ?? groupKey, nextPeriod = period, nextObservation: number | null = selected?.id ?? null, nextView: HistoryView = view) {
    const url = new URL(window.location.href);
    url.searchParams.set('ville', city);
    if (nextGroup) url.searchParams.set('groupe', nextGroup); else url.searchParams.delete('groupe');
    const nextBasis = groups.find(item => item.key === nextGroup)?.pricePer ?? basis;
    if (nextBasis) url.searchParams.set('base', nextBasis); else url.searchParams.delete('base');
    url.searchParams.set('periode', nextPeriod);
    url.searchParams.set('vue', nextView);
    if (nextObservation != null) url.searchParams.set('releve', String(nextObservation)); else url.searchParams.delete('releve');
    url.hash = '';
    return url;
  }
  function keepContext(nextGroup: string, nextPeriod: Period, nextObservation: number | null, nextView: HistoryView = view) {
    window.history.replaceState(null, '', contextUrl(nextGroup, nextPeriod, nextObservation, nextView));
    setSharedUrl(''); setFeedback('');
  }
  function selectPoint(value: number) { setSelectedId(value); keepContext(groupKey, period, value); }
  function pointKey(event: KeyboardEvent<SVGGElement>, value: number) {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectPoint(value); }
  }
  async function share() {
    const url = contextUrl().href;
    try {
      if (navigator.share) { await navigator.share({ title: `${name} · relevés autour de ${cityLabel}`, url }); return; }
      setSharedUrl(url);
      if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); setFeedback(group ? 'Lien copié avec le magasin et la période.' : 'Lien de la fiche copié.'); }
      else setFeedback('Copiez le lien ci-dessous.');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) { setSharedUrl(url); setFeedback('Copiez le lien ci-dessous.'); }
    }
  }
  function download() {
    if (!svgRef.current || !group || !first || !last) return;
    const truncate = (text: string, length: number) => text.length > length ? `${text.slice(0, length - 1)}…` : text;
    const exportedChart = svgRef.current.cloneNode(true) as SVGSVGElement;
    exportedChart.setAttribute('x', '35'); exportedChart.setAttribute('y', '300'); exportedChart.setAttribute('width', '1130'); exportedChart.setAttribute('height', '450');
    exportedChart.setAttribute('role', 'img'); exportedChart.removeAttribute('class');
    exportedChart.querySelectorAll('[tabindex], [role="button"], [class]').forEach(element => { element.removeAttribute('tabindex'); element.removeAttribute('role'); element.removeAttribute('aria-pressed'); element.removeAttribute('class'); });
    const description = exportedChart.querySelector('desc');
    if (description) description.textContent = `${points.length} relevés Open Prices, vue ${view}. Format historique non confirmé. Les intervalles entre relevés restent inconnus.`;
    const chart = exportedChart.outerHTML;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="980" viewBox="0 0 1200 980"><title>${escapeXml(name)} — relevés Open Prices</title><rect width="1200" height="980" fill="#faf9f5"/><g fill="#232320" font-family="Arial,sans-serif"><text x="50" y="55" font-size="20" font-weight="700">foodprices · RELEVÉS CONTRIBUÉS</text><text x="50" y="110" font-size="32" font-weight="700">${escapeXml(truncate(name, 62))}</text><text x="50" y="150" font-size="19">${escapeXml(truncate(group.location.name, 70))} · autour de ${escapeXml(cityLabel)}</text><text x="50" y="185" font-size="19">${escapeXml(priceBasis(group.pricePer))} · ${escapeXml(promotionLabel(group.discount))}</text><text x="50" y="225" font-size="19">Du ${escapeXml(observedDate(first.date))} au ${escapeXml(observedDate(last.date))} · ${points.length} relevé(s) · vue ${view}</text><text x="50" y="275" font-size="25" font-weight="700">${escapeXml(amount(first))} → ${escapeXml(amount(last))}${change != null ? ` · écart ${escapeXml(percentage(change))}` : ''}</text>${chart}<text x="50" y="790" font-size="19" font-weight="700">Format au jour des relevés non confirmé.</text><text x="50" y="825" font-size="17">Ces prix passés ne garantissent pas le prix ni la disponibilité aujourd’hui.</text><text x="50" y="860" font-size="17">Source : Open Prices (ODbL) · consultation ${escapeXml(observedDate(checkedAt))} · code ${escapeXml(code)}</text>${hasMore ? '<text x="50" y="895" font-size="17">Sélection partielle des relevés disponibles.</text>' : ''}<a href="${escapeXml(contextUrl().href)}"><text x="50" y="940" font-size="17" text-decoration="underline">Ouvrir cette fiche, ses observations et leurs preuves</text></a></g></svg>`;
    const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    const link = document.createElement('a'); link.href = objectUrl; link.download = `foodprices-${code}-${first.date}-${last.date}-${view}.svg`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    setFeedback(`Fiche graphique SVG exportée en vue ${view}.`);
  }

  return <div className={styles.history}>
    {groups.length > 0 && <div className={styles.controls}>
      <label className={styles.groupControl}><span>Magasin et type de relevé</span><select value={group?.key ?? ''} onChange={event => { const nextGroup = groups.find(item => item.key === event.target.value); setGroupKey(event.target.value); setBasis(nextGroup?.pricePer ?? basis); setSelectedId(null); keepContext(event.target.value, period, null); }}>{!group && <option value="" disabled>{basis ? `${priceBasis(basis)} · aucun groupe disponible` : 'Choisir un groupe'}</option>}{groups.map(item => <option key={item.key} value={item.key}>{item.location.name}{item.location.city ? ` · ${item.location.city}` : ''} · {item.pricePer === 'pack' ? 'paquet' : item.pricePer === 'kg' ? '€/kg' : '€/L'} · {item.discount ? 'promotion signalée' : 'sans promotion signalée'}</option>)}</select></label>
      <fieldset className={styles.periods}><legend>Période</legend>{(['3m', '6m', '1a'] as const).map(value => <button key={value} type="button" aria-pressed={period === value} onClick={() => { setPeriod(value); setSelectedId(null); keepContext(groupKey, value, null); }}>{periodLabels[value]}</button>)}</fieldset>
    </div>}
    {group && first && last ? <>
      <div className={styles.chartHeader}><div><h3>{group.location.name}</h3><p>{priceBasis(group.pricePer)} · {promotionLabel(group.discount)}</p></div><p className={styles.periodRange}>{observedDate(first.date)} — {observedDate(last.date)}</p></div>
      <div className={styles.summary}>
        <div><span>Premier relevé affiché</span><strong>{amount(first)}</strong><time dateTime={first.date}>{observedDate(first.date)}</time></div>
        {first.id !== last.id && <div><span>Dernier relevé affiché</span><strong>{amount(last)}</strong><time dateTime={last.date}>{observedDate(last.date)}</time></div>}
        {change != null && <div><span>Écart des montants observés</span><strong>{percentage(change)}</strong><span>Format historique non confirmé</span></div>}
      </div>
      <fieldset className={styles.views}><legend>Comment voir ces relevés ?</legend>{(['points', 'barres'] as const).map(value => <button key={value} type="button" aria-pressed={view === value} onClick={() => { setView(value); keepContext(group.key, period, selected?.id ?? null, value); setFeedback(`Vue ${value} · ${points.length} relevé${points.length > 1 ? 's' : ''} · ${group.location.name}`); }}>{value === 'points' ? 'Points' : 'Barres'}</button>)}</fieldset>
      <p className={styles.chartHint}>{group.discount ? 'Les conditions des promotions ne sont pas documentées : ces relevés ne forment pas une série d’offres équivalentes.' : distinctDates < 3 ? 'Comparaison de relevés datés ; historique insuffisant pour tracer une tendance.' : 'Chaque relevé garde sa date. Les périodes sans observation restent inconnues.'}{view === 'barres' && distinctDates < points.length ? ' Les barres d’une même date sont regroupées côte à côte.' : ''}</p>
      <div ref={plotContainerRef} className={styles.plotScroll} tabIndex={0} role="region" aria-label="Graphique des prix observés">
        <svg ref={svgRef} data-view={view} className={styles.plot} viewBox={`0 0 ${chartWidth} ${HEIGHT}`} role="group" aria-labelledby={`${id}-title ${id}-desc`} xmlns="http://www.w3.org/2000/svg">
          <title id={`${id}-title`}>{`${unitLabel(group.pricePer)} — ${group.location.name} — vue ${view}`}</title><desc id={`${id}-desc`}>{`${points.length} observations, vue ${view}, du ${observedDate(first.date)} au ${observedDate(last.date)}. Format historique non confirmé. Les valeurs sont disponibles dans le tableau et chaque point peut être sélectionné au clavier.`}</desc>
          <text x={LEFT} y="17" fill="#55554f" fontSize="14" fontFamily="Arial,sans-serif">{unitLabel(group.pricePer)}</text>
          {[0, 1, 2, 3, 4].map(tick => { const y = TOP + plotHeight - plotHeight * tick / 4; return <g key={tick}><line x1={LEFT} y1={y} x2={chartWidth - RIGHT} y2={y} stroke="#deddd6" strokeWidth="1"/><text x={LEFT - 12} y={y + 5} textAnchor="end" fill="#55554f" fontSize="14" fontFamily="Arial,sans-serif">{new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(maximum * tick / 4 / 100)}</text></g>; })}
          {coords.map(point => <g key={point.id} role="button" tabIndex={0} aria-label={`${observedDate(point.date)}, ${amount(point)}, sélectionner le relevé`} aria-pressed={point.id === selected?.id} onClick={() => selectPoint(point.id)} onKeyDown={event => pointKey(event, point.id)} className={styles.point}>
            {view === 'points' ? <><circle cx={point.x} cy={point.y} r="28" fill="transparent" /><circle cx={point.x} cy={point.y} r={point.id === selected?.id ? 7 : 5} fill={point.id === selected?.id ? '#b93e2b' : '#faf9f5'} stroke="#b93e2b" strokeWidth="2.5" /></> : <><rect x={point.barX} y={point.y} width={point.barWidth} height={TOP + plotHeight - point.y} fill={point.id === selected?.id ? '#b93e2b' : '#d8b0a7'} stroke="#b93e2b" strokeWidth="1" /><circle cx={point.barX + point.barWidth / 2} cy={point.y} r="28" fill="transparent" /></>}
            <title>{`${observedDate(point.date)} · ${amount(point)}`}</title>
          </g>)}
          <text x={distinctDates === 1 ? LEFT + plotWidth / 2 : LEFT} textAnchor={distinctDates === 1 ? 'middle' : 'start'} y={HEIGHT - 26} fill="#55554f" fontSize="14" fontFamily="Arial,sans-serif">{shortDate(first.date)}</text>{distinctDates > 1 && <text x={chartWidth - RIGHT} y={HEIGHT - 26} textAnchor="end" fill="#55554f" fontSize="14" fontFamily="Arial,sans-serif">{shortDate(last.date)}</text>}<text x={chartWidth - RIGHT} y={HEIGHT - 4} textAnchor="end" fill="#55554f" fontSize="13" fontFamily="Arial,sans-serif">Date du relevé</text>
        </svg>
      </div>
      {selected && <div className={styles.selected} aria-live="polite" aria-atomic="true"><div><span>Relevé sélectionné · {observedDate(selected.date)}</span><strong>{amount(selected)}</strong><p>{selected.location.name}{selected.location.city ? ` · ${selected.location.city}` : ''}{selected.discount ? ' · Promotion signalée, conditions non documentées' : ' · Sans promotion signalée'}</p></div><div className={styles.selectedLinks}><a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer">Voir le relevé ↗</a>{selected.proofUrl && <a href={selected.proofUrl} target="_blank" rel="noopener noreferrer">Preuve associée ↗</a>}</div></div>}
      {selected && points.length > 1 && <div className={styles.browseObservations}><button type="button" aria-label="Sélectionner le relevé précédent" disabled={points[0]?.id === selected.id} onClick={() => { const index = points.findIndex(point => point.id === selected.id); if (index > 0) selectPoint(points[index - 1]!.id); }}>← Précédent</button><span>Relevé {points.findIndex(point => point.id === selected.id) + 1} / {points.length}</span><button type="button" aria-label="Sélectionner le relevé suivant" disabled={points.at(-1)?.id === selected.id} onClick={() => { const index = points.findIndex(point => point.id === selected.id); if (index < points.length - 1) selectPoint(points[index + 1]!.id); }}>Suivant →</button></div>}
      <div className={styles.actions}><button type="button" onClick={share}>Partager cette vue</button><button type="button" onClick={download}>Exporter la fiche SVG</button></div>
    </> : group ? <div className={styles.empty}><h3>Pas de relevé dans cette période</h3><button type="button" onClick={() => { setPeriod('1a'); keepContext(groupKey, '1a', null); }}>Afficher un an</button></div> : <>
      {latestObservation && <div className={styles.selected}>
        <div><span>Dernier relevé reçu · {observedDate(latestObservation.date)}</span><strong>{amount(latestObservation)}</strong><p>{priceBasis(latestObservation.pricePer)}</p><p>{latestObservation.location.name}{latestObservation.location.city ? ` · ${latestObservation.location.city}` : ''}</p><p>{latestObservation.discountKnown === false ? 'Présence d’une promotion non renseignée' : latestObservation.discount ? 'Promotion signalée · conditions non documentées' : 'Sans promotion signalée'}</p></div>
        <div className={styles.selectedLinks}><a href={latestObservation.sourceUrl} target="_blank" rel="noopener noreferrer">Voir le relevé ↗</a>{latestObservation.proofUrl && <a href={latestObservation.proofUrl} target="_blank" rel="noopener noreferrer">Preuve associée ↗</a>}</div>
      </div>}
      {latestObservation ? <p className={styles.note}>La base du prix ou la présence d’une promotion n’est pas précisée. Ces montants ne sont pas regroupés dans un graphique.</p> : <div className={styles.empty}><h3>Aucun relevé sur cette base</h3><p>{basis ? `${priceBasis(basis)} : aucun montant reçu sur cette base dans la sélection consultée.` : 'Aucun montant reçu dans la sélection consultée.'} Les relevés sur les autres bases restent dans le tableau ci-dessous ; choisissez un autre groupe pour les afficher.</p></div>}
      <div className={styles.actions}><button type="button" onClick={share}>Partager cette fiche</button></div>
    </>}
    {sharedUrl && <label className={styles.shareField}><span>Lien de cette vue</span><input aria-label="Lien à copier" readOnly value={sharedUrl} onFocus={event => event.target.select()} /></label>}
    <p className={styles.feedback} role="status">{feedback}</p>
    <p className={styles.note}>Format au jour des relevés non confirmé. Prix passés, disponibilité actuelle non vérifiée.{hasMore ? ' Cette sélection est partielle ; d’autres relevés peuvent être disponibles sur Open Prices.' : ''}</p>
    <details className={styles.rawData}><summary>Tous les relevés reçus ({observations.length})</summary><div className={styles.tableScroll}><table><caption>Observations Open Prices reçues autour de {cityLabel}{since ? ` depuis le ${observedDate(since)}` : ''}. Aucun prix au kilo n’est déduit du format actuel.</caption><thead><tr><th scope="col">Date</th><th scope="col">Magasin</th><th scope="col">Montant et base</th><th scope="col">Promotion</th><th scope="col">Source</th></tr></thead><tbody>{[...observations].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).map(point => <tr key={point.id}><td><time dateTime={point.date}>{observedDate(point.date)}</time></td><td>{point.location.name}{point.location.city && <small>{point.location.city}</small>}</td><td><strong>{amount(point)}</strong><small>{priceBasis(point.pricePer)}</small></td><td>{point.discountKnown === false ? 'Non renseignée' : point.discount ? 'Signalée · conditions à vérifier' : 'Non signalée'}</td><td><a href={point.sourceUrl} target="_blank" rel="noopener noreferrer">Relevé ↗</a></td></tr>)}</tbody></table></div></details>
  </div>;
}
