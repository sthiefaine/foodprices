import type { Metadata } from 'next';
import { AppShell } from '@/components/app-shell';
import './globals.css';
export const metadata: Metadata = {
  title: { default: 'foodprices · Prix, formats et relevés', template: '%s · foodprices' },
  description: 'Retrouvez un produit, consultez ses prix datés et comparez les formats. Fiches Open Food Facts et relevés Open Prices à Montpellier, Paris, Lyon, Bordeaux et Lille.'
};
export const dynamic = 'force-dynamic';
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr" data-scroll-behavior="smooth"><body><AppShell>{children}</AppShell></body></html>;
}
