'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { DemoNotice, Icon } from './ui';

const navigation = [
  { href: '/', label: 'Accueil', icon: 'overview', demo: false },
  { href: '/explorer', label: 'Produits', icon: 'products', demo: false },
  { href: '/comparer', label: 'Comparer', icon: 'compare', demo: true },
  { href: '/changements', label: 'Formats', icon: 'changes', demo: true },
  { href: '/matieres-premieres', label: 'Ingrédients', icon: 'ingredients', demo: true },
];
const zones = [['montpellier', 'Montpellier'], ['paris', 'Paris'], ['lyon', 'Lyon'], ['bordeaux', 'Bordeaux'], ['lille', 'Lille']];
const mobileNavigation = [
  { href: '/explorer', label: 'Produits', icon: 'products', demo: false },
  { href: '/comparer', label: 'Comparer', icon: 'compare', demo: true },
  { href: '/methode', label: 'Comprendre', icon: 'method', demo: false },
];

function Wordmark() {
  return <><span className="brand-symbol"><svg viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M6 21V12M15 21V6M24 21v-5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><path d="M4 26h23" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></span><span>food<span className="brand-accent">prices</span></span></>;
}

function ShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const activeZone = zones.some(([id]) => id === params.get('ville')) ? params.get('ville')! : 'montpellier';
  const publicRoute = pathname === '/' || pathname === '/explorer' || pathname.startsWith('/explorer/');
  const demoRoute = ['/produits', '/comparer', '/changements', '/matieres-premieres', '/admin'].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  function changeZone(value: string) {
    const next = new URLSearchParams(params.toString());
    next.set('ville', value);
    next.delete('page');
    router.push(`${pathname}?${next.toString()}`);
  }
  function hrefWithZone(href: string) { return `${href}?ville=${activeZone}`; }
  function isActive(href: string) { return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`); }

  return <div className="app-shell">
    <aside className="sidebar" aria-label="Navigation principale">
      <Link prefetch={false} className="brand" href={hrefWithZone('/')} aria-label="foodprices, accueil"><Wordmark /></Link>
      <p className="nav-label">VOS REPÈRES</p>
      <nav className="main-nav">{navigation.map((item) => <Link prefetch={false} key={item.href} className={`nav-item ${isActive(item.href) ? 'active' : ''}`} aria-current={isActive(item.href) ? 'page' : undefined} href={hrefWithZone(item.href)}><Icon name={item.icon} size={21} /><span>{item.label}</span>{item.demo ? <small className="nav-demo">Démo</small> : isActive(item.href) ? <span className="nav-active-marker" /> : null}</Link>)}</nav>
      <div className="sidebar-sources"><Icon name="globe" size={23} /><strong>Des données ouvertes.</strong><span>Open Food Facts<br />Open Prices</span><Link prefetch={false} href={hrefWithZone('/methode')}>Voir les sources</Link></div>
      <div className="sidebar-bottom"><Link prefetch={false} className={`nav-item ${isActive('/methode') ? 'active' : ''}`} aria-current={isActive('/methode') ? 'page' : undefined} href={hrefWithZone('/methode')}><Icon name="method" size={20} /><span>Comprendre</span></Link><div className="sidebar-secondary"><Link prefetch={false} href={hrefWithZone('/produits')}>Catalogue de démo</Link><Link prefetch={false} href={hrefWithZone('/admin')}>Administration</Link></div></div>
    </aside>
    <div className="main-wrapper">
      <header className="topbar">
        <div className="topbar-left"><Link prefetch={false} className="mobile-brand" href={hrefWithZone('/')} aria-label="foodprices, accueil"><Wordmark /></Link><span className="topbar-title">Les prix, dans leur contexte.</span><span className={`topbar-mode ${publicRoute ? 'public-mode' : ''}`}>{publicRoute ? 'Sources publiques' : demoRoute ? 'Exemples simulés' : 'La méthode'}</span></div>
        <div className="topbar-right"><label className="zone-selector"><Icon name="location" size={18} /><span className="sr-only">Zone observée</span><select aria-label="Zone observée" value={activeZone} onChange={(event) => changeZone(event.target.value)}>{zones.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select><Icon name="chevron" size={15} /></label><Link prefetch={false} className="topbar-about" href={hrefWithZone('/methode')} aria-label="Méthode et sources"><Icon name="info" size={21} /></Link></div>
      </header>
      <nav className="mobile-tabs" aria-label="Navigation mobile">{mobileNavigation.map((item) => <Link prefetch={false} href={hrefWithZone(item.href)} key={item.href} className={isActive(item.href) ? 'active' : ''} aria-current={isActive(item.href) ? 'page' : undefined}><Icon name={item.icon} size={19} /><span>{item.label}</span>{item.demo && <small>Démo</small>}</Link>)}</nav>
      <main className="main-content" id="main-content">
        {demoRoute ? <DemoNotice methodHref={hrefWithZone('/methode')} /> : publicRoute ? <div className="source-notice" role="note"><Icon name="globe" size={17} /><span>Fiches <strong>Open Food Facts</strong><span className="source-divider">·</span>Relevés <strong>Open Prices</strong></span></div> : null}
        {children}
      </main>
      <footer className="site-footer"><span>foodprices · Le produit, le lieu et la date.</span><div><Link prefetch={false} href={hrefWithZone('/produits')}>Exemples simulés</Link><Link prefetch={false} href={hrefWithZone('/methode')}>Méthode et sources</Link></div></footer>
    </div>
  </div>;
}

export function AppShell({ children }: { children: ReactNode }) {
  return <><a href="#main-content" className="skip-link">Aller au contenu</a><Suspense fallback={<div className="shell-loading">Chargement de foodprices…</div>}><ShellContent>{children}</ShellContent></Suspense></>;
}

export default AppShell;
