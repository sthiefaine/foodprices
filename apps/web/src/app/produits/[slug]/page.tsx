import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getProduct } from '@foodprices/data';
import { ProductDetail } from './product-detail';

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  return { title: product ? `${product.name} · ${product.brand}` : 'Produit introuvable' };
}
export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();
  return <Suspense fallback={<div className="panel" role="status">Chargement de la fiche produit…</div>}><ProductDetail product={product} /></Suspense>;
}
