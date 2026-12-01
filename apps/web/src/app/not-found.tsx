import Link from 'next/link';
export default function NotFound() {
  return <section className="panel empty-state"><p className="page-eyebrow">Page introuvable</p><h1>Cette référence n’est pas encore suivie.</h1><p>Retrouvez les produits et magasins du catalogue de démonstration.</p><Link className="button button-primary" href="/produits">Explorer les produits</Link></section>;
}
