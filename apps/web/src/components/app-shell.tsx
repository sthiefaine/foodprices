'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, type ReactNode } from 'react';
import { DemoNotice, Icon } from './ui';

const navigation = [
  { href: '/explorer', label: 'Recherche' },
  { href: '/changements', label: 'Fiches graphiques' },
  { href: '/mes-produits', label: 'Mes produits' },
];
const zones = [['montpellier', 'Montpellier'], ['paris', 'Paris'], ['lyon', 'Lyon'], ['bordeaux', 'Bordeaux'], ['lille', 'Lille']];
const cityStorageKey = 'foodprices.preferences.v1';
const isCity = (value: unknown): value is string => typeof value === 'string' && zones.some(([id]) => id === value);

function rememberCity(city: string) {
  try { localStorage.setItem(cityStorageKey, JSON.stringify({ version: 1, city })); } catch { /* Navigation also works without local storage. */ }
}

function ShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const query = params.toString();
  const requestedCity = params.get('ville');
  const activeZone = isCity(requestedCity) ? requestedCity : 'montpellier';
  const demoRoute = ['/produits', '/comparer', '/matieres-premieres', '/admin'].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  useEffect(() => {
    if (isCity(requestedCity)) { rememberCity(requestedCity); return; }
    // An explicit URL, including an invalid value, takes precedence over a saved preference.
    if (requestedCity !== null) return;
    try {
      const saved = JSON.parse(localStorage.getItem(cityStorageKey) ?? 'null') as unknown;
      if (!saved || typeof saved !== 'object' || !('version' in saved) || saved.version !== 1 || !('city' in saved) || !isCity(saved.city)) return;
      const next = new URLSearchParams(query);
      next.set('ville', saved.city);
      next.delete('page');
      router.replace(`${pathname}?${next}`);
    } catch { /* A missing or malformed preference has no effect on the page. */ }
  }, [pathname, query, requestedCity, router]);

  function changeZone(value: string) {
    if (!isCity(value)) return;
    rememberCity(value);
    const next = new URLSearchParams(query);
    next.set('ville', value);
    next.delete('page');
    next.delete('magasin');
    next.delete('store');
    next.delete('groupe');
    next.delete('releve');
    router.push(`${pathname}?${next}`);
  }
  const hrefWithZone = (href: string) => `${href}?ville=${activeZone}`;
  const isActive = (href: string) => (href === '/explorer' && pathname === '/') || pathname === href || pathname.startsWith(`${href}/`);

  return <div className="app-shell">
    <header className="site-header">
      <div className="site-header-inner">
        <Link prefetch={false} className="brand" href={hrefWithZone('/')} aria-label="foodprices, accueil">food<span>prices</span><span className="brand-point" aria-hidden="true">.</span></Link>
        <nav className="primary-navigation" aria-label="Navigation principale">
          {navigation.map((item) => <Link prefetch={false} key={item.href} href={hrefWithZone(item.href)} aria-current={isActive(item.href) ? 'page' : undefined}>{item.label}</Link>)}
        </nav>
        <label className="city-control">
          <Icon name="location" size={17} />
          <span className="sr-only">Zone observée</span>
          <select aria-label="Zone observée" value={activeZone} onChange={(event) => changeZone(event.target.value)}>{zones.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
          <Icon name="chevron" size={13} />
        </label>
      </div>
    </header>
    <div className="main-wrapper">
      <main className="main-content" id="main-content">
        {demoRoute ? <DemoNotice methodHref={hrefWithZone('/methode')} /> : null}
        {children}
      </main>
      <footer className="site-footer">
        <div className="footer-source"><strong>foodprices</strong><span>Fiches : Open Food Facts · Photos CC BY-SA · Relevés : Open Prices.</span><Link prefetch={false} href={hrefWithZone('/methode')}>Sources et méthode</Link></div>
        <details className="footer-examples"><summary>Exemples et outils</summary><nav aria-label="Exemples simulés"><Link prefetch={false} href={hrefWithZone('/produits')}>Catalogue de démonstration</Link><Link prefetch={false} href={hrefWithZone('/comparer')}>Comparateur de démonstration</Link><Link prefetch={false} href={hrefWithZone('/matieres-premieres')}>Ingrédients de démonstration</Link><Link prefetch={false} href={hrefWithZone('/admin')}>Administration</Link></nav></details>
      </footer>
    </div>
  </div>;
}

export function AppShell({ children }: { children: ReactNode }) {
  return <><a href="#main-content" className="skip-link">Aller au contenu</a><Suspense fallback={<div className="shell-loading">Chargement de foodprices…</div>}><ShellContent>{children}</ShellContent></Suspense></>;
}

export default AppShell;
