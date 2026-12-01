import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './comparison-card.module.css';

/** A compact, reusable frame; each chart keeps its own scope, units and sources. */
export function ComparisonCard({ title, href, eyebrow, badge, photo, children, footer, tone = 'plain' }: {
  title: string; href: string; eyebrow: string; badge: string; photo: ReactNode;
  children: ReactNode; footer: ReactNode; tone?: 'plain' | 'yellow';
}) {
  return <article className={`${styles.card} ${tone === 'yellow' ? styles.yellow : ''}`}>
    <div className={styles.badge}>{badge}</div>
    <header className={styles.header}><div><p>{eyebrow}</p><Link href={href} prefetch={false}><h3>{title}</h3></Link></div><div className={styles.photo}>{photo}</div></header>
    <div className={styles.content}>{children}</div>
    <footer className={styles.footer}>{footer}</footer>
  </article>;
}
