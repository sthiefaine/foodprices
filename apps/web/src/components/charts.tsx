'use client';

import { useId } from 'react';
import styles from './charts.module.css';

export interface ChartPoint { date: string; value: number }
function finitePoints(data: ChartPoint[]) { return data.filter(point => Number.isFinite(point.value)); }
function shortDate(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(date); }
function number(value: number) { return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value); }

export function PriceChart({ data, comparisonData, color = '#087f7a', height = 260, unit = '€', label = 'Évolution illustrative du prix' }: { data: ChartPoint[]; comparisonData?: ChartPoint[]; color?: string; height?: number; unit?: string; label?: string }) {
  const id = useId().replace(/:/g, '');
  const points = finitePoints(data).sort((a, b) => a.date.localeCompare(b.date));
  const secondary = comparisonData ? finitePoints(comparisonData) : [];
  if (!points.length) return <div className="chart-empty" role="status">L’historique n’est pas encore disponible.</div>;
  const width = 740, top = 25, right = 26, bottom = 40, left = 58, plotHeight = Math.max(height, 160) - top - bottom, plotWidth = width - left - right;
  const all = [...points, ...secondary].map(point => point.value);
  const low = Math.min(...all), high = Math.max(...all), padding = Math.max((high - low) * .23, Math.abs(high) * .035, .02);
  const min = low - padding, max = high + padding;
  const dates = [...new Set([...points, ...secondary].map(point => point.date))].sort();
  const coord = (items: ChartPoint[]) => [...items].sort((a, b) => a.date.localeCompare(b.date)).map(point => ({ ...point, x: left + (dates.length === 1 ? plotWidth / 2 : dates.indexOf(point.date) / (dates.length - 1) * plotWidth), y: top + (max - point.value) / (max - min) * plotHeight }));
  const primaryCoords = coord(points), secondaryCoords = coord(secondary);
  const line = (coords: { x: number; y: number }[]) => coords.map((point, i) => `${i ? 'L' : 'M'}${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ');
  const area = `${line(primaryCoords)} L${primaryCoords.at(-1)!.x},${top + plotHeight} L${primaryCoords[0].x},${top + plotHeight}Z`;
  return <div className="chart-container"><div className={styles.summary} aria-label="Résumé du graphique"><div><span>Début</span><strong>{number(points[0].value)} {unit}</strong><time dateTime={points[0].date}>{shortDate(points[0].date)}</time></div><div><span>Dernier point</span><strong>{number(points.at(-1)!.value)} {unit}</strong><time dateTime={points.at(-1)!.date}>{shortDate(points.at(-1)!.date)}</time></div></div><svg className="price-chart" viewBox={`0 0 ${width} ${Math.max(height, 160)}`} role="img" aria-labelledby={`${id}-title ${id}-desc`}><title id={`${id}-title`}>{label}</title><desc id={`${id}-desc`}>Données de démonstration. {points.length} points, de {number(points[0].value)} à {number(points.at(-1)!.value)} {unit}. Le tableau de données est disponible après le graphique.</desc><defs><linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".13"/><stop offset="100%" stopColor={color} stopOpacity=".015"/></linearGradient></defs>{[0,1,2,3,4].map(tick => { const value = min + (max-min) * tick/4; const y = top + plotHeight - plotHeight*tick/4; return <g key={tick}><line x1={left} y1={y} x2={width-right} y2={y} stroke="#e9eef1" strokeDasharray={tick ? '4 5' : undefined}/><text className={styles.axis} x={left-14} y={y+4} textAnchor="end" fontSize="12" fill="#7a8b95" fontFamily="inherit">{number(value)}</text></g>; })}<path d={area} fill={`url(#${id}-fill)`}/>{secondary.length > 0 && <path d={line(secondaryCoords)} fill="none" stroke="#db9259" strokeWidth="2.5" strokeDasharray="6 5" strokeLinejoin="round"/>}<path d={line(primaryCoords)} fill="none" stroke={color} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>{primaryCoords.map((point,i) => <g key={`${point.date}-${i}`}><circle cx={point.x} cy={point.y} r="4" fill="white" stroke={color} strokeWidth="2"><title>{point.date} : {number(point.value)} {unit}</title></circle>{(i === 0 || i === points.length-1 || points.length < 9 || i%Math.ceil(points.length/7) === 0) && <text className={styles.axis} x={point.x} y={top+plotHeight+26} textAnchor="middle" fontSize="12" fill="#7a8b95" fontFamily="inherit">{shortDate(point.date)}</text>}</g>)}</svg><details className="chart-table-details"><summary>Voir les données du graphique</summary><div className="table-wrap"><table className="data-table"><caption className="sr-only">{label} — données simulées</caption><thead><tr><th>Période</th><th>Valeur simulée</th>{secondary.length > 0 && <th>Série de comparaison simulée</th>}</tr></thead><tbody>{points.map((point,i) => <tr key={`${point.date}-${i}`}><td>{point.date}</td><td>{number(point.value)} {unit}</td>{secondary.length > 0 && <td>{secondary.find(item => item.date === point.date) ? `${number(secondary.find(item => item.date === point.date)!.value)} ${unit}` : 'Non disponible'}</td>}</tr>)}</tbody></table></div></details></div>;
}

export function Sparkline({ data, color = '#087f7a' }: { data: ChartPoint[]; color?: string }) {
  const points = finitePoints(data);
  if (!points.length) return <span className="muted">—</span>;
  const values = points.map(point => point.value), min = Math.min(...values), max = Math.max(...values), span = Math.max(max-min,.001);
  const path = points.map((point,i) => `${i ? 'L' : 'M'}${(3+i/Math.max(points.length-1,1)*100).toFixed(1)},${(30-(point.value-min)/span*24).toFixed(1)}`).join(' ');
  return <svg className="sparkline" viewBox="0 0 106 36" role="img" aria-label="Tendance illustrative"><path d={path} stroke={color} fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
