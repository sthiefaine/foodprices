import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Comparison } from './comparison';
export const metadata: Metadata = { title: 'Comparer les magasins' };
export default function ComparePage() {
  return <Suspense fallback={<div className="panel" role="status">Chargement du comparateur…</div>}><Comparison /></Suspense>;
}
