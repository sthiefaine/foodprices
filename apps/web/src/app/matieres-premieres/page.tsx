import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { cities, commodities } from '@foodprices/data';
import { calculatePercentageChange } from '@foodprices/domain';
import { Badge, EmptyState, Icon, PageHeading, StatCard } from '@/components/ui';
import { Sparkline } from '@/components/charts';
import styles from './commodities.module.css';

export const metadata: Metadata = { title: 'Matières premières' };
const frequencyLabels = { weekly: 'Hebdomadaire', monthly: 'Mensuelle', annual: 'Annuelle' };
type Search = Promise<Record<string, string | string[] | undefined>>;
const scalar = (value: string | string[] | undefined) => typeof value === 'string' ? value : '';
const number = (value: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value);

export default async function CommoditiesPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const query = scalar(params.recherche).trim().slice(0, 200);
  const source = scalar(params.source);
  const frequency = scalar(params.frequence);
  const city = cities.some(value => value.id === scalar(params.ville)) ? scalar(params.ville) : 'montpellier';
  const normalized = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filtered = commodities.filter(item => {
    const text = `${item.name} ${item.sourceName}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return (!normalized || text.includes(normalized)) && (!source || item.sourceName === source) && (!frequency || item.frequency === frequency);
  });
  const sources = [...new Set(commodities.map(item => item.sourceName))];
  return <>
    <PageHeading eyebrow="Comprendre les évolutions" title="Les ingrédients, en perspective." description="Des indicateurs amont pour explorer ce qui se passe avant le rayon. Chaque matière garde sa source, son marché et sa fréquence." />
    <div className={styles.intro}><div className={styles.introIcon}><Icon name="ingredients" size={25}/></div><div><h2>Du cours d’une matière au prix d’un produit</h2><p>Le lait cru n’est pas le coût d’un yaourt, et le prix des graines n’est pas celui d’une bouteille d’huile. Ces rapprochements aident à lire les évolutions ; ils ne mesurent pas la marge des fabricants.</p></div></div>
    <div className="stats-grid"><StatCard label="Indicateurs candidats" value={commodities.length} detail="Séries à qualifier" icon="ingredients"/><StatCard label="Sources prioritaires" value={sources.length} detail="DG AGRI et Banque mondiale" icon="globe"/><StatCard label="Séries réellement importées" value="0" detail="Courbes de démonstration" icon="chart"/><StatCard label="Lectures proposées" value="Base 100" detail="Sur des dates communes" icon="compare"/></div>
    <form key={`${city}|${query}|${source}|${frequency}`} className={styles.filters} action="/matieres-premieres" method="get">
      {city && <input type="hidden" name="ville" value={city}/>}
      <div><label htmlFor="commodity-query">Rechercher une matière</label><input id="commodity-query" className="input" name="recherche" defaultValue={query} maxLength={200} placeholder="Lait, avoine, cacao…"/></div>
      <div><label htmlFor="commodity-source">Source</label><select id="commodity-source" className="select" name="source" defaultValue={source}><option value="">Toutes les sources</option>{sources.map(name => <option key={name} value={name}>{name}</option>)}</select></div>
      <div><label htmlFor="commodity-frequency">Fréquence de la source</label><select id="commodity-frequency" className="select" name="frequence" defaultValue={frequency}><option value="">Toutes les fréquences</option><option value="weekly">Hebdomadaire</option><option value="monthly">Mensuelle</option><option value="annual">Annuelle</option></select></div>
      <button type="submit" className="button button-primary"><Icon name="filter" size={17}/>Appliquer</button>
    </form>
    <div className={styles.summary}><p>{filtered.length} indicateur{filtered.length > 1 ? 's' : ''} affiché{filtered.length > 1 ? 's' : ''} · valeurs entièrement simulées</p>{(query || source || frequency) && <Link className={styles.sourceLink} href={`/matieres-premieres?ville=${city}`}>Réinitialiser les filtres</Link>}</div>
    {!filtered.length ? <div className="panel"><EmptyState title="Aucune matière ne correspond." description="Modifiez la recherche ou élargissez les filtres pour retrouver les indicateurs candidats."/></div> : <div className={styles.grid}>{filtered.map(item => {
      const first = item.data[0]?.value;
      const last = item.data.at(-1)?.value;
      const change = first && last !== undefined ? Number(calculatePercentageChange(String(first), String(last))) : null;
      return <article className={styles.card} key={item.id} style={{ '--series-color': item.color } as CSSProperties}><div className={styles.cardTop}><span className={styles.categoryIcon}><Icon name={item.id.includes('lait') || item.id === 'beurre' ? 'layers' : 'ingredients'} size={22}/></span><Badge tone="neutral">Démonstration</Badge></div><Link href={`/matieres-premieres/${item.id}?ville=${city}`}><h2>{item.name}</h2></Link><p className={styles.source}>{item.sourceName}</p><div className={styles.value}>{last === undefined ? '—' : number(last)} <small>{item.nativeUnit}</small></div><div className={styles.trend}>{change !== null && <strong className={change > 0 ? 'negative' : 'positive'}>{change > 0 ? '+' : ''}{number(change)} %</strong>}<span>sur l’exemple illustratif</span></div><div className={styles.cardChart}><Sparkline data={item.data} color={item.color}/></div><div className={styles.cardFoot}><span>{frequencyLabels[item.frequency]}</span><Link className={styles.sourceLink} href={`/matieres-premieres/${item.id}?ville=${city}`}>Explorer la série</Link></div></article>;
    })}</div>}
    <p className={styles.explanation}>Les cartes présentent des points mensuels synthétiques, quelle que soit la fréquence native indiquée. Aucune source n’est encore connectée. Les graines de tournesol, le colza et l’avoine nécessitent notamment une qualification précise avant toute publication réelle.</p>
  </>;
}
