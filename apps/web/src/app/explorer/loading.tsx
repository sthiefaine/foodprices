import styles from './explorer.module.css';

export default function LoadingPublicProducts() {
  return <section className={styles.loading} aria-busy="true" aria-label="Chargement des sources publiques"><h1>Consultation des sources…</h1><p>Nous récupérons les fiches et les relevés disponibles.</p><div className={styles.skeletonGrid} aria-hidden="true"><div className={styles.skeleton} /><div className={styles.skeleton} /><div className={styles.skeleton} /></div></section>;
}
