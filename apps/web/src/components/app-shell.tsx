'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState, type ReactNode } from 'react';
import { DemoNotice, Icon } from './ui';

const navigation = [
  { href: '/', label: 'Vue d’ensemble', icon: 'overview' },
  { href: '/produits', label: 'Produits', icon: 'products' },
  { href: '/comparer', label: 'Comparer les prix', icon: 'compare' },
  { href: '/matieres-premieres', label: 'Matières premières', icon: 'ingredients' },
  { href: '/changements', label: 'Changements de format', icon: 'changes' },
];
const zones = [ ['montpellier', 'Montpellier'], ['paris', 'Paris'], ['lyon', 'Lyon'], ['bordeaux', 'Bordeaux'], ['lille', 'Lille'] ];

function ShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeZone = zones.some(([id]) => id === params.get('ville')) ? params.get('ville')! : 'montpellier';
  function changeZone(value: string) { const next = new URLSearchParams(params.toString()); next.set('ville', value); router.push(`${pathname}?${next.toString()}`); }
  function hrefWithZone(href: string) { return `${href}?ville=${activeZone}`; }
  return <div className="app-shell">
    {mobileOpen && <button className="sidebar-scrim" aria-label="Fermer la navigation" onClick={() => setMobileOpen(false)}/>}
    <aside className={`sidebar ${mobileOpen ? 'is-open' : ''}`} aria-label="Navigation principale">
      <Link className="brand" href={hrefWithZone('/')} onClick={() => setMobileOpen(false)} aria-label="foodprices, accueil"><span className="brand-symbol"><svg viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M6 21V12M15 21V6M24 21v-5" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/><path d="M4 26h23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></span><span>food<span className="brand-accent">prices</span><small>L’observatoire du quotidien</small></span></Link>
      <p className="nav-label">EXPLORER</p>
      <nav className="main-nav">{navigation.map(item => { const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href); return <Link key={item.href} className={`nav-item ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined} href={hrefWithZone(item.href)} onClick={() => setMobileOpen(false)}><Icon name={item.icon} size={21}/><span>{item.label}</span>{active && <span className="nav-active-marker"/>}</Link>; })}</nav>
      <div className="sidebar-note"><span className="sidebar-note-icon"><Icon name="ingredients" size={22}/></span><strong>Comprendre ce que l’on paie.</strong><p>Le prix, la quantité et les ingrédients, avec leur contexte.</p><Link href={hrefWithZone('/methode')} onClick={() => setMobileOpen(false)}>Notre démarche <Icon name="chevronRight" size={15}/></Link></div>
      <div className="sidebar-bottom"><Link className={`nav-item ${pathname === '/methode' ? 'active' : ''}`} href={hrefWithZone('/methode')} onClick={() => setMobileOpen(false)}><Icon name="method" size={20}/><span>Méthode et sources</span></Link><Link className={`nav-item ${pathname.startsWith('/admin') ? 'active' : ''}`} href={hrefWithZone('/admin')} onClick={() => setMobileOpen(false)}><Icon name="admin" size={20}/><span>Administration</span></Link><div className="sidebar-status"><span className="sidebar-status-mark">D</span><span><strong>Espace de démonstration</strong><small>Collecte réelle non démarrée</small></span></div></div>
    </aside>
    <div className="main-wrapper"><header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-expanded={mobileOpen} aria-label="Ouvrir la navigation"><Icon name="menu" size={23}/></button><span className="topbar-title">Observatoire des prix alimentaires</span><span className="topbar-divider"/><span className="topbar-mode">Démonstration</span></div><div className="topbar-right"><label className="zone-selector"><Icon name="location" size={18}/><span className="sr-only">Zone observée</span><select aria-label="Zone observée" value={activeZone} onChange={event => changeZone(event.target.value)}>{zones.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select><Icon name="chevron" size={15}/></label><Link className="topbar-about" href={hrefWithZone('/methode')} aria-label="Méthode et sources"><Icon name="info" size={21}/></Link></div></header><main className="main-content" id="main-content"><DemoNotice/>{children}</main><footer className="site-footer"><span>foodprices · Des prix observés, des comparaisons expliquées.</span><Link href={hrefWithZone('/methode')}>Méthode et sources</Link></footer></div>
  </div>;
}

export function AppShell({ children }: { children: ReactNode }) {
  return <><a href="#main-content" className="skip-link">Aller au contenu</a><Suspense fallback={<div className="shell-loading">Chargement de foodprices…</div>}><ShellContent>{children}</ShellContent></Suspense></>;
}

export default AppShell;
