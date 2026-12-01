import type { Metadata } from 'next';
import Link from 'next/link';
import { cities } from '@foodprices/data';
import { FormatGraphic } from '@/components/format-graphic';
import { parseGraphicOptions } from '@/lib/format-graphic';
import styles from '@/components/format-graphic.module.css';

export const metadata: Metadata = {
  title: 'Fiches graphiques · Prix et formats',
  description: 'Lire les changements de quantité, de prix du paquet et de prix au kilo. Étude historique publiée, distincte des relevés locaux.',
};

export default async function ChangesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const cityInput = Array.isArray(params.ville) ? params.ville[0] : params.ville;
  const city = cities.find(item => item.id === cityInput)?.id ?? 'montpellier';
  const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
  const options = parseGraphicOptions({ vue: first(params.vue), mesure: first(params.mesure), diffusion: first(params.diffusion) });
  return <div className={styles.page}>
    <header className={styles.pageHeading}><div><p className={styles.eyebrow}>PRIX & FORMATS</p><h1>Fiches graphiques</h1></div><p>Choisissez une mesure, puis une vue.</p></header>
    <FormatGraphic key={`${city}:${options.view}:${options.measure}:${options.showDistribution}`} city={city} initialOptions={options} />
    <section className={styles.nextStep}><div><h2>Et pour vos produits ?</h2><p>Les fiches réelles présentent les prix contribués, leur magasin et leur date. Un changement de format demande des preuves supplémentaires.</p></div><Link href={`/explorer?ville=${city}`} prefetch={false}>Rechercher un produit <span aria-hidden="true">→</span></Link></section>
  </div>;
}
