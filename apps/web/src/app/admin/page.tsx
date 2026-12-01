import type { Metadata } from 'next';
import Link from 'next/link';
import { cities, stores, products, commodities, collectionRuns } from '@foodprices/data';
import { Badge, Icon, PageHeading, StatCard } from '@/components/ui';
import { getDataMode } from '@/lib/runtime';
import styles from './admin.module.css';

export const metadata: Metadata = { title: 'Administration · aperçu en lecture seule', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
const channelLabels = { drive: 'Drive', 'retrait-pieton': 'Retrait piéton', 'retrait-magasin': 'Retrait magasin' };
const frequencyLabels = { weekly: 'Hebdomadaire', monthly: 'Mensuelle', annual: 'Annuelle' };

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const selectedCity = typeof params.ville === 'string' && cities.some(city => city.id === params.ville) ? params.ville : undefined;
  const shownStores = stores.filter(store => !selectedCity || store.cityId === selectedCity);
  const mode = getDataMode();
  return <div className="stack">
    <PageHeading eyebrow="Pilotage de l’observatoire" title="Préparer des relevés fiables." description="Aperçu de l’administration. Les sources et points de vente sont candidats ; toutes les actions réelles restent désactivées.">
      <Badge tone="orange">Lecture seule</Badge>
    </PageHeading>

    <div className={styles.readonly} role="note"><span className={styles.lock}><Icon name="lock" size={24}/></span><div><strong>Aucune collecte n’est lancée depuis cet écran.</strong><p>L’authentification administrative, les accès aux sources et les contrôles de qualification doivent être terminés avant toute action réelle.</p></div></div>
    {mode !== 'demo' && <div className={styles.warning} role="alert"><strong>Mode réel indisponible</strong><p>Le repository réel n’est pas encore qualifié. Les API et le contrôle de disponibilité refusent ce mode ; les valeurs ci-dessous décrivent uniquement le périmètre candidat.</p></div>}

    <div className="stats-grid">
      <StatCard label="Magasins qualifiés" value="0" detail={`${stores.length} points de vente candidats`} icon="store"/>
      <StatCard label="Références candidates" value={products.length} detail="43 nationales et 65 MDD" icon="products"/>
      <StatCard label="Sources qualifiées" value="0" detail={`${commodities.length} indicateurs à examiner`} icon="ingredients"/>
      <StatCard label="Collectes lancées" value="0" detail="Planification désactivée" icon="clock"/>
    </div>

    <section className="panel">
      <div className="panel-header"><div><p className="page-eyebrow">Points de vente</p><h2 className="panel-title">Qualifier chaque contexte de vente</h2><p className="panel-description">Commune, canal et catalogue doivent être vérifiés séparément. Une page magasin ne prouve pas un accès à ses prix.</p></div><Badge>{shownStores.length} candidats</Badge></div>
      <form className={styles.filters} action="/admin"><label htmlFor="admin-city">Zone suivie</label><select id="admin-city" name="ville" className="select" defaultValue={selectedCity ?? ''}><option value="">Les cinq zones</option>{cities.map(city => <option key={city.id} value={city.id}>{city.label}</option>)}</select><button type="submit" className="button button-secondary">Filtrer</button></form>
      <div className="table-wrap"><table className="data-table"><thead><tr><th scope="col">Point candidat</th><th scope="col">Commune</th><th scope="col">Canal</th><th scope="col">Statut</th><th scope="col">Source</th></tr></thead><tbody>{shownStores.map(store => <tr key={store.id}><td><strong>{store.name}</strong><span className={styles.cellNote}>{store.phase === 'core' ? 'Socle initial' : 'Complément envisagé'}</span></td><td>{store.commune}{store.addressNote && <span className={styles.cellNote}>Adresse à confirmer</span>}</td><td>{channelLabels[store.channel]}</td><td><Badge tone="orange">À qualifier</Badge></td><td><a href={store.sourceUrl} target="_blank" rel="noopener noreferrer" className={styles.sourceLink}>Fiche officielle <Icon name="external" size={15}/></a></td></tr>)}</tbody></table></div>
    </section>

    <div className="two-column">
      <section className="panel"><div className="panel-header"><div><p className="page-eyebrow">Avant d’ouvrir la collecte</p><h2 className="panel-title">Les portes de validation</h2></div></div><ol className={styles.gates}>
        <li><span>1</span><div><strong>Identifier le contexte exact</strong><p>Magasin, canal, référence, format et méthode d’accès documentés.</p></div></li>
        <li><span>2</span><div><strong>Contrôler vingt produits</strong><p>Premier passage entièrement vérifié à Montpellier, dont huiles, avoine et yaourt.</p></div></li>
        <li><span>3</span><div><strong>Observer pendant sept jours</strong><p>Au moins 90 % des passages prévus correctement classifiés, avec les erreurs visibles.</p></div></li>
        <li><span>4</span><div><strong>Tester la restauration</strong><p>Base et fichiers restaurés ensemble avant la publication de relevés réels.</p></div></li>
      </ol></section>
      <section className="panel"><div className="panel-header"><div><p className="page-eyebrow">Configuration actuelle</p><h2 className="panel-title">Un démarrage contrôlé</h2></div></div><dl className={styles.config}>
        <div><dt>Données du site</dt><dd><Badge tone="blue">Démonstration</Badge></dd></div>
        <div><dt>Administration</dt><dd>Lecture seule</dd></div>
        <div><dt>Écritures et collectes</dt><dd>Désactivées</dd></div>
        <div><dt>Planification réelle</dt><dd>Aucune tâche</dd></div>
        <div><dt>Relevés réels publiés</dt><dd>0</dd></div>
        <div><dt>Preuves privées</dt><dd>Accès refusé sans authentification</dd></div>
      </dl><p className={styles.footnote}>Les {collectionRuns.length} configurations candidates décrivent le futur périmètre ; elles ne sont pas des tâches programmées.</p><Link className="button button-secondary" href="/methode">Lire la méthode</Link></section>
    </div>

    <section className="panel"><div className="panel-header"><div><p className="page-eyebrow">Indicateurs amont</p><h2 className="panel-title">Registre des séries candidates</h2><p className="panel-description">Les courbes actuelles sont illustratives. Une source documentée doit encore être qualifiée sur son marché, sa qualité et son unité.</p></div></div><div className="table-wrap"><table className="data-table"><thead><tr><th scope="col">Indicateur</th><th scope="col">Source envisagée</th><th scope="col">Fréquence source</th><th scope="col">Qualification</th></tr></thead><tbody>{commodities.map(commodity => <tr key={commodity.id}><td><Link href={`/matieres-premieres/${commodity.id}`}>{commodity.name}</Link><span className={styles.cellNote}>{commodity.nativeUnit} · {commodity.relationship === 'proxy' ? 'Proxy explicite' : 'Indicateur amont'}</span></td><td>{commodity.sourceName}</td><td>{frequencyLabels[commodity.frequency]}</td><td><Badge tone={commodity.status === 'needs-qualification' ? 'orange' : 'neutral'}>À qualifier</Badge></td></tr>)}</tbody></table></div></section>

    <section className={`panel ${styles.apiPanel}`}><div><p className="page-eyebrow">Contrats de lecture</p><h2 className="panel-title">Explorer les réponses de démonstration</h2><p className="panel-description">Les réponses JSON indiquent leur origine simulée. Aucun de ces liens ne déclenche une collecte.</p></div><div className={styles.apiLinks}><a href="/api/v1/metadata" className="button button-secondary">Métadonnées</a><a href="/api/v1/products?limit=10" className="button button-secondary">Catalogue JSON</a><a href="/api/v1/commodity-series?limit=20" className="button button-secondary">Indicateurs JSON</a></div></section>
  </div>;
}
