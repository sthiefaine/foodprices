'use client';

import { createElement, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import {
  buildReferenceScene, decimal, defaultGraphicOptions, exampleValues, formatExample, formatExampleSvg,
  graphicMeasureLabel, graphicViewLabel, signedPercent,
  type GraphicNode, type GraphicOptions, type GraphicView,
} from '@/lib/format-graphic';
import { referenceMetricValue, referenceTimeline } from '@/lib/reference-timeline';
import { Icon } from './ui';
import styles from './format-graphic.module.css';

const views: { id: GraphicView; label: string; icon: string }[] = [
  { id: 'courbes', label: 'Courbes', icon: 'chart' },
  { id: 'barres', label: 'Barres', icon: 'overview' },
  { id: 'formats', label: 'Avant / après', icon: 'compare' },
];
const referenceImage = '/reference/lays-source-2026-11-30.jpg';

function PackPhoto({ pack }: { pack: 'old' | 'new' }) {
  const crop = pack === 'old' ? { x: 53.8, y: 32.7, width: 13.5, height: 26.3 } : { x: 73.3, y: 32.7, width: 15.6, height: 26.3 };
  return <figure className={styles.packPhoto}>
    <div className={styles.photoWindow} style={{ aspectRatio: String(crop.width / crop.height * (1536 / 1086)) }}>
      {/* CSS shows an attributed extract of the original infographic, without fabricating a pack photo. */}
      <img src={referenceImage} alt={`Emballage Lay’s ${pack === 'old' ? '130 g' : '120 g'}, extrait de l’illustration Le Web Grande Conso`} width={1536} height={1086} style={{ width: `${10000 / crop.width}%`, left: `${-crop.x / crop.width * 100}%`, top: `${-crop.y / crop.height * 100}%` }} />
    </div>
    <figcaption>{pack === 'old' ? 'Ancien · 130 g' : 'Nouveau · 120 g'}</figcaption>
  </figure>;
}

export function FormatGraphic({ city = 'montpellier', initialOptions = defaultGraphicOptions }: { city?: string; initialOptions?: GraphicOptions }) {
  const [options, setOptions] = useState(initialOptions);
  const [selectedIndex, setSelectedIndex] = useState(12);
  const [message, setMessage] = useState('');
  const chartRef = useRef<SVGSVGElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const scene = useMemo(() => buildReferenceScene(options), [options]);
  const selected = referenceTimeline[selectedIndex]!;
  const metric = options.measure === 'kilo' ? 'unit' : 'package';
  const unit = options.measure === 'kilo' ? '€/kg' : '€ / paquet';
  const oldValue = referenceMetricValue(selected, 'old', metric)!;
  const newValue = referenceMetricValue(selected, 'new', metric);

  useEffect(() => {
    // The final comparison is the initial point; keep November visible on a narrow screen.
    if (scrollRef.current) scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
  }, []);

  function choosePoint(index: number) {
    const next = Math.max(0, Math.min(referenceTimeline.length - 1, index));
    setSelectedIndex(next);
    const point = chartRef.current?.querySelector<SVGGElement>(`[data-reference-point="${next}"]`);
    const region = scrollRef.current;
    if (point && region) {
      const bounds = point.getBoundingClientRect(), viewport = region.getBoundingClientRect();
      // Move only this chart horizontally; keep the page and its controls under the user's finger.
      region.scrollLeft += bounds.left + bounds.width / 2 - viewport.left - viewport.width / 2;
    }
  }

  function updateOptions(next: GraphicOptions) {
    setOptions(next);
    const url = new URL(window.location.href);
    url.searchParams.set('vue', next.view); url.searchParams.set('mesure', next.measure);
    url.searchParams.set('diffusion', next.showDistribution ? 'oui' : 'non');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    setMessage(`${graphicViewLabel(next.view)} · ${graphicMeasureLabel(next.measure)}.`);
  }

  function pointKeyDown(event: KeyboardEvent<SVGGElement>, index: number) {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedIndex(index); return; }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const points = [...(chartRef.current?.querySelectorAll<SVGGElement>('[data-reference-point]') ?? [])];
    const current = points.indexOf(event.currentTarget);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + points.length) % points.length;
    const nextPoint = points[next];
    nextPoint?.focus({ preventScroll: true });
    if (nextPoint) choosePoint(Number(nextPoint.getAttribute('data-reference-point')));
  }

  function renderNode(value: GraphicNode, key: string): React.ReactNode {
    const pointIndex = value.pointIndex;
    const interactive = pointIndex === undefined ? {} : {
      onClick: (event: React.MouseEvent<SVGGElement>) => { setSelectedIndex(pointIndex); event.currentTarget.focus({ preventScroll: true }); },
      onFocus: () => setSelectedIndex(pointIndex),
      onKeyDown: (event: KeyboardEvent<SVGGElement>) => pointKeyDown(event, pointIndex),
      'data-selected': pointIndex === selectedIndex,
    };
    return createElement(value.tag, { ...value.attrs, ...interactive, key }, value.text, value.children?.map((child, index) => renderNode(child, `${key}-${index}`)));
  }

  async function share() {
    const url = window.location.href;
    const data = { title: `foodprices · ${graphicViewLabel(options.view)} · Exemple pédagogique`, text: 'Chips Lay’s : 130 g et 120 g. Illustration historique transcrite, aucun prix local actuel.', url };
    try {
      if (navigator.share) { await navigator.share(data); setMessage('Fiche partagée.'); }
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); setMessage('Lien copié avec la vue choisie.'); }
      else setMessage(`Lien à copier : ${url}`);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setMessage(`Lien à copier : ${url}`);
    }
  }

  function download() {
    const objectUrl = URL.createObjectURL(new Blob([formatExampleSvg(new Date().toISOString(), options)], { type: 'image/svg+xml;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = objectUrl; anchor.download = `foodprices-lays-${options.view}-${options.measure}-pedagogique.svg`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    setMessage('Graphique exporté avec la mesure choisie, les dates et la source.');
  }

  return <article className={styles.sheet} aria-labelledby="format-sheet-title">
    <div className={styles.masthead}><span>foodprices / PRIX & FORMATS</span><strong>Illustration historique · exemple pédagogique</strong></div>
    <header className={styles.sheetHeading}>
      <div className={styles.headline}><p className={styles.eyebrow}>CHIPS LAY’S CUITES AU FOUR</p><h2 id="format-sheet-title"><span className={styles.formatQuantity}>130 g</span> <span className={styles.headlineArrow}>→</span> <span className={styles.formatQuantity}>120 g</span></h2><p>Deux formats. Le même repère : le prix au kilo.</p></div>
      <div className={styles.packComparison}><PackPhoto pack="old" /><span className={styles.packArrow} aria-hidden="true">→</span><PackPhoto pack="new" /><div className={styles.callout}><strong>+17 %</strong><span>au kilo*</span></div></div>
    </header>
    <p className={styles.sourceLine}><a href={formatExample.sourceUrl} target="_blank" rel="noopener noreferrer">Dauvers × a3distrib / NielsenIQ</a><span>Année non indiquée · pas un prix local actuel</span></p>

    <section className={styles.playground} aria-label="Choisir le graphique">
      <div className={styles.controls}><div><span className={styles.controlLabel}>Que voulez-vous comparer ?</span><div className={styles.measureButtons} role="group" aria-label="Mesure à comparer"><button type="button" aria-pressed={options.measure === 'paquet'} onClick={() => updateOptions({ ...options, measure: 'paquet' })}>Prix du paquet</button><button type="button" aria-pressed={options.measure === 'kilo'} onClick={() => updateOptions({ ...options, measure: 'kilo' })}>Prix au kilo</button></div></div><div><span className={styles.controlLabel}>Votre graphique</span><div className={styles.viewButtons} role="group" aria-label="Type de graphique">{views.map(view => <button key={view.id} type="button" aria-pressed={options.view === view.id} onClick={() => updateOptions({ ...options, view: view.id })}><Icon name={view.icon} size={19} />{view.label}</button>)}</div></div></div>
      <div className={styles.graphToolbar}><h3>{graphicMeasureLabel(options.measure)} <span>· juin → novembre</span></h3>{options.view !== 'formats' && <label><input type="checkbox" checked={options.showDistribution} onChange={(event) => updateOptions({ ...options, showDistribution: event.target.checked })} />Voir la diffusion</label>}</div>
      {options.view === 'formats' ? <div className={styles.formatCards}>
        {(['old', 'new'] as const).map(pack => <section key={pack} className={pack === 'old' ? styles.oldFormatCard : styles.newFormatCard}><h4>{pack === 'old' ? 'Ancien format' : 'Nouveau format'}</h4><strong>{pack === 'old' ? '130 g' : '120 g'}</strong><b>{decimal(referenceMetricValue(referenceTimeline.at(-1)!, pack, metric)!)} <small>{unit}</small></b><span>Au 30 novembre de l’illustration</span></section>)}
        <p><strong>{signedPercent(options.measure === 'kilo' ? exampleValues.unitChange : exampleValues.packageChange)}</strong> entre les deux formats qui coexistent à cette date.</p>
      </div> : <div ref={scrollRef} className={styles.chartScroll} tabIndex={0} role="region" aria-label={`${scene.title}, graphique défilant sur petit écran`}><svg ref={chartRef} className={styles.chart} viewBox={`0 0 ${scene.width} ${scene.height}`} role="group" aria-label={scene.title}><title>{scene.title}</title><desc>{scene.description}</desc>{scene.nodes.map((value, index) => renderNode(value, `node-${index}`))}</svg></div>}
      {options.view !== 'formats' && <><p className={styles.scrollHint}>Glissez le graphique pour parcourir les dates <span aria-hidden="true">↔</span></p><div className={styles.pointNavigation}><button type="button" disabled={selectedIndex === 0} onClick={() => choosePoint(selectedIndex - 1)} aria-label="Date précédente">← Précédent</button><span>{selectedIndex + 1} / {referenceTimeline.length} dates</span><button type="button" disabled={selectedIndex === referenceTimeline.length - 1} onClick={() => choosePoint(selectedIndex + 1)} aria-label="Date suivante">Suivant →</button></div><div className={styles.pointDetail} aria-live="polite"><div><span>Point choisi</span><strong>{selected.label}</strong><small>année non indiquée</small></div><div><span>Ancien 130 g</span><strong>{decimal(oldValue)} <small>{unit}</small></strong></div><div><span>Nouveau 120 g</span><strong>{newValue === null ? 'Non indiqué' : `${decimal(newValue)} ${unit}`}</strong></div></div></>}
      <p className={styles.caption}>{options.view === 'formats' ? '* Comparaison des deux formats au 30 novembre dans l’illustration.' : 'Touchez un point pour lire ses valeurs. Au clavier : flèches pour passer au point suivant.'} Prix moyens France de l’illustration ; promotions non renseignées.</p>
    </section>

    <dl className={styles.deltas}><div><dt>Quantité</dt><dd>{signedPercent(exampleValues.quantityChange)}<span>10 g de moins</span></dd></div><div><dt>Prix du paquet</dt><dd>{signedPercent(exampleValues.packageChange)}<span>1,49 € → 1,61 €</span></dd></div><div className={styles.unitDelta}><dt>Prix au kilo</dt><dd>{signedPercent(exampleValues.unitChange)}<span>{decimal(exampleValues.oldUnit)} → {decimal(exampleValues.newUnit)} €/kg</span></dd></div></dl>
    <p className={styles.comparisonNote}>* Écarts entre les deux formats qui coexistent au 30 novembre, pas une hausse calculée depuis juin.</p>
    <div className={styles.actions}><button type="button" onClick={share}><Icon name="external" size={17} />Partager cette vue</button><button type="button" onClick={download}><Icon name="download" size={17} />Exporter le graphique</button></div>
    <details className={styles.method}><summary>Voir les données et le calcul</summary><p>Transcription des 13 dates de l’illustration fournie. L’article source est publié le 30 novembre 2026 ; l’année n’est pas écrite sur le graphique. La diffusion (DN, %) concerne les drives de l’illustration nationale et ne constitue pas un stock actuel.</p><div className={styles.dataTable}><table><caption>Prix moyens France et diffusion de l’illustration ; année non indiquée</caption><thead><tr><th>Date</th><th>130 g · €</th><th>120 g · €</th><th>130 g · DN %</th><th>120 g · DN %</th></tr></thead><tbody>{referenceTimeline.map(point => <tr key={point.monthDay}><th scope="row">{point.label}</th><td>{decimal(point.oldPriceMinor / 100)}</td><td>{point.newPriceMinor === null ? 'Non indiqué' : decimal(point.newPriceMinor / 100)}</td><td>{point.oldDistribution}</td><td>{point.newDistribution ?? 'Non indiqué'}</td></tr>)}</tbody></table></div><p>Prix au kilo = prix du paquet ÷ poids en kilogrammes. Les pourcentages utilisent les valeurs avant arrondi. Pour une fiche réelle, les quantités historiques et les conditions de comparaison doivent être documentées.</p><p>Photographies d’emballages : extraits de l’infographie originale, Le Web Grande Conso / Éditions Dauvers · a3distrib by NielsenIQ. L’export SVG contient la vue de données active et sa source ; ces extraits photographiques ne sont pas inclus.</p><Link href={`/methode?ville=${encodeURIComponent(city)}#formats`} prefetch={false}>Lire la méthode complète</Link></details>
    <p className={styles.feedback} role="status" aria-live="polite">{message}</p>
  </article>;
}
