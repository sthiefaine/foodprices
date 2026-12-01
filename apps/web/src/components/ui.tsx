import type { ReactNode } from 'react';

const paths: Record<string, ReactNode> = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/></>,
  products: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 0 9 9 5 9-5V8M12 13v9M7.5 5.5l9 5"/></>,
  compare: <><path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/></>,
  ingredients: <><path d="M20.5 3.5c-8-1-15 2-15 8.5 0 3 2 5 5 5 6.5 0 9.5-7 10-13.5Z"/><path d="M3 21 15 9M9 15H5m8-4V7"/></>,
  changes: <><path d="m4 8 4-4 4 4M8 4v13M20 16l-4 4-4-4M16 20V7"/></>,
  method: <><path d="M12 4v16M4 4h4a4 4 0 0 1 4 4 4 4 0 0 1 4-4h4v16h-4a4 4 0 0 0-4 1 4 4 0 0 0-4-1H4V4Z"/></>,
  admin: <><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  location: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  chevron: <path d="m8 10 4 4 4-4"/>,
  chevronRight: <path d="m9 6 6 6-6 6"/>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  chart: <><path d="M4 3v17h17M7 14l4-5 4 3 5-7"/></>,
  trend: <><path d="m3 17 6-6 4 4 8-10M15 5h6v6"/></>,
  down: <><path d="m3 7 6 6 4-4 8 10M15 19h6v-6"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></>,
  filter: <><path d="M4 6h16M7 12h10M10 18h4"/><circle cx="8" cy="6" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none"/></>,
  basket: <><path d="m4 9 2 11h12l2-11H4Zm4 0 4-6 4 6M9 13v3M15 13v3"/></>,
  scales: <><path d="M12 3v17M6 20h12M4 7h16M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7Z"/></>,
  store: <><path d="M4 10v11h16V10M3 4h18l1 6a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2l1-6ZM9 21v-6h6v6"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></>,
  external: <><path d="M14 3h7v7M21 3 10 14M10 4H4v16h16v-6"/></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></>,
  globe: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
  refresh: <><path d="M20 8V3l-3 3a8 8 0 0 0-13 6m0 4v5l3-3a8 8 0 0 0 13-6M20 3h-5M4 21h5"/></>,
  alert: <><path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5M12 17h.01"/></>,
  layers: <><path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/></>,
};

export function Icon({ name, size = 20, className = '' }: { name: string; size?: number; className?: string }) {
  const aliases: Record<string, string> = { package: 'products', leaf: 'ingredients', map: 'location', 'map-pin': 'location', dashboard: 'overview', shopping: 'basket', 'shopping-basket': 'basket', 'trending-up': 'trend', 'trending-down': 'down', shield: 'admin', book: 'method', 'bar-chart': 'chart', 'bar-chart-3': 'chart', box: 'products', arrowUp: 'trend', arrowDown: 'down', calendar: 'clock' };
  return <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[aliases[name] ?? name] ?? paths.chart}</svg>;
}

export function PageHeading({ eyebrow, title, description, children }: { eyebrow?: string; title: string; description?: string; children?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <p className="page-eyebrow">{eyebrow}</p>}<h1 className="page-title">{title}</h1>{description && <p className="page-description">{description}</p>}</div>{children && <div className="page-heading-actions">{children}</div>}</div>;
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'green' | 'orange' | 'red' | 'blue' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function StatCard({ label, value, detail, icon }: { label: string; value: ReactNode; detail?: ReactNode; icon?: string }) {
  return <div className="stat-card"><div className="stat-card-top"><span className="stat-label">{label}</span>{icon && <span className="stat-icon"><Icon name={icon} size={20}/></span>}</div><div className="stat-value">{value}</div>{detail && <div className="stat-detail">{detail}</div>}</div>;
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="empty-state"><span className="empty-state-icon"><Icon name="search" size={26}/></span><h3>{title}</h3><p>{description}</p></div>;
}

export function DemoNotice() {
  return <div className="demo-notice" role="note"><Icon name="info" size={18}/><p><strong>Version de démonstration.</strong> Les prix et les courbes sont simulés pour explorer le site. Aucun magasin n’est encore qualifié.</p><span className="demo-notice-label">Données illustratives</span></div>;
}
