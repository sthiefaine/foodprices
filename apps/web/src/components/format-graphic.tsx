'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { decimal, exampleValues, formatExample, formatExampleSvg, signedPercent } from '@/lib/format-graphic';
import { Icon } from './ui';
import styles from './format-graphic.module.css';

export function FormatGraphic({ city = 'montpellier' }: { city?: string }) {
  const [basis, setBasis] = useState<'unit' | 'pack'>('unit');
  const [message, setMessage] = useState('');
  const chartId = useId();
  const oldValue = basis === 'unit' ? exampleValues.oldUnit : formatExample.oldPriceMinor / 100;
  const newValue = basis === 'unit' ? exampleValues.newUnit : formatExample.newPriceMinor / 100;
  const unit = basis === 'unit' ? '€/kg' : '€ / paquet';
  const max = Math.max(oldValue, newValue);

  async function share() {
    const url = window.location.href;
    const data = { title: 'foodprices · Exemple pédagogique de changement de format', text: '130 g → 120 g : quantité, prix du paquet et prix au kilo. Exemple pédagogique, aucune évolution locale vérifiée.', url };
    try {
      if (navigator.share) { await navigator.share(data); setMessage('Fiche partagée.'); }
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); setMessage('Lien copié. Le statut pédagogique reste visible sur la fiche.'); }
      else setMessage(`Lien à copier : ${url}`);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setMessage(`Lien à copier : ${url}`);
    }
  }

  function download() {
    const objectUrl = URL.createObjectURL(new Blob([formatExampleSvg(new Date().toISOString())], { type: 'image/svg+xml;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = objectUrl; anchor.download = 'foodprices-exemple-pedagogique-formats.svg';
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    setMessage('Fiche SVG exportée avec son statut pédagogique et ses sources.');
  }

  return <article className={styles.sheet} aria-labelledby="format-sheet-title">
    <div className={styles.masthead}><span>foodprices / ÉTUDE DE FORMAT</span><strong>Exemple pédagogique</strong></div>
    <header className={styles.sheetHeading}>
      <div><h2 id="format-sheet-title">130 g → 120 g</h2><p>{formatExample.name} · exemple issu de l’illustration partagée</p></div>
      <div className={styles.actions}><button type="button" onClick={share}><Icon name="external" size={17} />Partager</button><button type="button" onClick={download}><Icon name="download" size={17} />Exporter SVG</button></div>
    </header>
    <p className={styles.status} role="note">Aucune évolution locale vérifiée. Dates des relevés et magasin non documentés dans cet exemple.</p>

    <div className={styles.formats}>
      <section className={styles.format} aria-labelledby="old-format-title"><div className={styles.formatName}><span className={styles.oldMark} aria-hidden="true" /><h3 id="old-format-title">Ancien format illustré</h3></div><strong className={styles.grams}>130 <span>g</span></strong><div className={styles.formatPrices}><span><b>1,49 €</b> le paquet</span><span>{decimal(exampleValues.oldUnit)} €/kg</span></div></section>
      <div className={styles.quantityChange}><span aria-hidden="true">→</span><strong>10 g de moins</strong><small>{signedPercent(exampleValues.quantityChange)}</small></div>
      <section className={styles.format} aria-labelledby="new-format-title"><div className={styles.formatName}><span className={styles.newMark} aria-hidden="true" /><h3 id="new-format-title">Nouveau format illustré</h3></div><strong className={styles.grams}>120 <span>g</span></strong><div className={styles.formatPrices}><span><b>1,61 €</b> le paquet</span><span>{decimal(exampleValues.newUnit)} €/kg</span></div></section>
    </div>

    <section className={styles.comparison} aria-labelledby={`${chartId}-heading`}>
      <div className={styles.chartHeader}><div><p className={styles.eyebrow}>COMPARAISON DES DEUX VALEURS</p><h3 id={`${chartId}-heading`}>{basis === 'unit' ? 'À quantité égale, le prix augmente davantage.' : 'Le paquet coûte aussi plus cher.'}</h3></div><div className={styles.switcher} role="group" aria-label="Mesure à comparer"><button type="button" aria-pressed={basis === 'pack'} onClick={() => setBasis('pack')}>Prix du paquet</button><button type="button" aria-pressed={basis === 'unit'} onClick={() => setBasis('unit')}>Prix au kilo</button></div></div>
      <div className={styles.bars} role="img" aria-label={`Comparaison pédagogique du ${basis === 'unit' ? 'prix au kilo' : 'prix du paquet'} : ancien format ${decimal(oldValue)} ${unit}, nouveau format ${decimal(newValue)} ${unit}. Échelle de zéro à ${decimal(max)} ${unit}.`}>
        <div className={styles.barRow}><span>Ancien format</span><div className={styles.barTrack}><div className={styles.oldBar} style={{ width: `${oldValue / max * 100}%` }} /></div><strong>{decimal(oldValue)} <small>{unit}</small></strong></div>
        <div className={styles.barRow}><span>Nouveau format</span><div className={styles.barTrack}><div className={styles.newBar} style={{ width: `${newValue / max * 100}%` }} /></div><strong>{decimal(newValue)} <small>{unit}</small></strong></div>
        <div className={styles.axis}><span>0</span><span>{decimal(max)} {unit}</span></div>
      </div>
      <p className={styles.caption}>Deux valeurs comparées, sans chronologie reconstituée. Les prix au kilo sont calculés à partir des poids et prix de cet exemple.</p>
    </section>

    <dl className={styles.deltas}><div><dt>Quantité</dt><dd>{signedPercent(exampleValues.quantityChange)}<span>10 g de moins</span></dd></div><div><dt>Prix du paquet</dt><dd>{signedPercent(exampleValues.packageChange)}<span>0,12 € de plus</span></dd></div><div className={styles.unitDelta}><dt>Prix au kilo</dt><dd>{signedPercent(exampleValues.unitChange)}<span>{decimal(exampleValues.newUnit - exampleValues.oldUnit)} €/kg de plus</span></dd></div></dl>
    <div className={styles.source}><strong>Source de l’exemple</strong><p>{formatExample.source}. Calculs foodprices, variations avant arrondi.</p></div>
    <details className={styles.method}><summary>Calculs et conditions d’une fiche réelle</summary><p>Prix au kilo = prix du paquet ÷ poids en kilogrammes. Ainsi, 1,49 € ÷ 0,130 kg = {decimal(exampleValues.oldUnit)} €/kg ; 1,61 € ÷ 0,120 kg = {decimal(exampleValues.newUnit)} €/kg. Les pourcentages utilisent les valeurs avant arrondi.</p><p>Cet exemple ne documente ni les dates de fabrication ou de relevé, ni un magasin, ni un remplacement commercial actuel. Une fiche réelle exige des formats historiques prouvés et des prix comparables : même magasin, canal et conditions promotionnelles. Deux tailles vendues simultanément ne prouvent pas une réduction de format.</p><p>Les photographies historiques ne sont pas documentées dans cet exemple. La quantité actuelle d’une fiche produit ne sera jamais appliquée à un ancien prix pour compléter les inconnues.</p><Link href={`/methode?ville=${encodeURIComponent(city)}#formats`} prefetch={false}>Lire la méthode complète</Link></details>
    <p className={styles.feedback} role="status" aria-live="polite">{message}</p>
  </article>;
}
