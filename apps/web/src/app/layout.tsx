import type { Metadata } from 'next';
import { AppShell } from '@/components/app-shell';
import { getDataMode } from '@/lib/runtime';
import './globals.css';
export const metadata: Metadata = {
  title: { default: 'foodprices · Prix, formats et relevés', template: '%s · foodprices' },
  description: 'Retrouvez un produit, consultez ses prix datés et comparez les formats. Fiches Open Food Facts et relevés Open Prices à Montpellier, Paris, Lyon, Bordeaux et Lille.'
};
export const dynamic = 'force-dynamic';
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (getDataMode() !== 'demo') {
    return <html lang="fr" data-scroll-behavior="smooth"><body><main className="main-content"><section className="panel empty-state"><p className="page-eyebrow">Observatoire foodprices</p><h1>Les relevés réels restent à qualifier.</h1><p>Aucun prix n’est affiché dans ce mode. Les données de démonstration restent séparées des futurs relevés.</p></section></main></body></html>;
  }
  return <html lang="fr" data-scroll-behavior="smooth"><body><AppShell>{children}</AppShell></body></html>;
}
