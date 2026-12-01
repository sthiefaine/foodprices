'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Icon } from '@/components/ui';
import { publicAreas } from '@/lib/open-data-types';
import type { CitySlug } from '@foodprices/data';
import { explorerHref } from './view-utils';
import styles from './explorer.module.css';

export default function PublicDataError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const params = useSearchParams();
  const requested = params.get('ville');
  const city = requested && Object.hasOwn(publicAreas, requested) ? requested as CitySlug : 'montpellier';
  const query = params.get('q')?.trim().slice(0, 120);
  return <section className={styles.empty} role="alert"><Icon name="refresh" size={32} /><h1>La consultation a été interrompue.</h1><p>Réessayez pour récupérer les données des sources publiques.</p><button className={styles.searchButton} onClick={reset} type="button">Réessayer</button><Link prefetch={false} href={explorerHref(city, query)}>Revenir aux produits</Link></section>;
}
