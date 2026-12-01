import Link from 'next/link';
import type { CitySlug } from '@foodprices/data';
import { Icon } from './ui';
import styles from './quick-explore.module.css';

const choices = [
  { label: 'Huile', query: 'huile', kind: 'oil' },
  { label: 'Avoine', query: 'flocons avoine', kind: 'oats' },
  { label: 'Yaourt', query: 'yaourt nature', kind: 'yogurt' },
] as const;

function FoodSymbol({ kind }: { kind: typeof choices[number]['kind'] }) {
  return <svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'oil' ? <><path d="M20 5h8v9l5 8v18a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V22l5-8V5Z" /><path d="M20 10h8M15 25h18M15 36h18" /><path d="M24 28c-1.6 2-3 3.2-3 4.5a3 3 0 0 0 6 0c0-1.3-1.4-2.5-3-4.5Z" /></> : kind === 'oats' ? <><path d="M24 43V7M24 16c-7 0-10-4-10-9 7 0 10 4 10 9ZM24 25c-8 0-12-4-12-9 8 0 12 4 12 9ZM24 34c-8 0-12-4-12-9 8 0 12 4 12 9ZM24 20c7 0 10-4 10-9-7 0-10 4-10 9ZM24 29c8 0 12-4 12-9-8 0-12 4-12 9ZM24 38c8 0 12-4 12-9-8 0-12 4-12 9Z" /></> : <><path d="M12 17h24l-4 23H16l-4-23ZM10 17h28M16 25h16M17 33h14" /><path d="M30 17 35 5M24 17c0-5-3-7-7-7M15 8l2 2-2 2" /><path d="M20 40h8" /></>}
  </svg>;
}

/** Native links open real search results in one action; route loading provides feedback. */
export function QuickExplore({ city }: { city: CitySlug }) {
  return <nav className={styles.choices} aria-label="Choisir un aliment à rechercher">
    {choices.map((choice) => <Link key={choice.kind} className={styles.choice} prefetch={false} href={`/explorer?${new URLSearchParams({ ville: city, q: choice.query })}`} aria-label={`Voir les produits : ${choice.label}`}>
      <span className={styles.symbol}><FoodSymbol kind={choice.kind} /></span>
      <span className={styles.label}>{choice.label}</span>
      <span className={styles.action}>Voir les produits<Icon name="chevronRight" size={16} /></span>
    </Link>)}
  </nav>;
}
