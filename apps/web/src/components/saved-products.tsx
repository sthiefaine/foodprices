'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { CitySlug } from '@foodprices/data';
import { PublicProductImage } from '@/app/explorer/product-image';
import { productHref } from '@/app/explorer/view-utils';
import { SAVED_PRODUCTS_LIMIT, type SavedProduct } from '@/lib/saved-products';
import { removeSavedProductFromStore, toggleSavedProductInStore, useSavedProducts } from '@/lib/saved-products-store';
import { Icon } from './ui';
import { QuickExplore } from './quick-explore';
import styles from './saved-products.module.css';

function Bookmark({ saved }: { saved: boolean }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill={saved ? 'currentColor' : 'none'} aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4V4Z" /></svg>;
}

export function FavoriteButton({ product, compact = false }: { product: SavedProduct; compact?: boolean }) {
  const { products, ready, notice } = useSavedProducts();
  const [message, setMessage] = useState('');
  const saved = products.some((item) => item.code === product.code);

  function toggle() {
    const status = toggleSavedProductInStore(product);
    if (status === 'limit') setMessage(`${SAVED_PRODUCTS_LIMIT} produits maximum. Retirez-en un dans Mes produits.`);
    else if (status === 'invalid') setMessage('Ce produit ne peut pas être enregistré.');
    else setMessage(status === 'added' ? 'Ajouté à Mes produits.' : 'Retiré de Mes produits.');
  }

  return <div className={`${styles.favorite} ${compact ? styles.compact : ''}`}>
    <button type="button" className={`${styles.favoriteButton} ${saved ? styles.isSaved : ''}`} aria-label={saved ? `Retirer ${product.name} de Mes produits` : `Garder ${product.name} dans Mes produits`} aria-pressed={saved} aria-busy={!ready} disabled={!ready} onClick={toggle}>
      <Bookmark saved={saved} /><span>{saved ? compact ? 'Gardé' : 'Produit gardé' : compact ? 'Garder' : 'Garder ce produit'}</span>
    </button>
    <span className={styles.feedback} role="status" aria-live="polite">{message}{message && notice ? ` ${notice}` : ''}</span>
  </div>;
}

export function SavedProductsView({ city }: { city: CitySlug }) {
  const { products, ready, notice } = useSavedProducts();
  const [message, setMessage] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const findProductRef = useRef<HTMLAnchorElement>(null);
  const pendingFocus = useRef<{ code: string | null } | null>(null);

  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const nextButton = target.code ? listRef.current?.querySelector<HTMLButtonElement>(`button[data-saved-remove="${target.code}"]`) : null;
    (nextButton ?? listRef.current?.querySelector<HTMLButtonElement>('button[data-saved-remove]') ?? findProductRef.current)?.focus();
  }, [products]);

  function remove(product: SavedProduct) {
    const index = products.findIndex((item) => item.code === product.code);
    pendingFocus.current = { code: (products[index + 1] ?? products[index - 1])?.code ?? null };
    if (removeSavedProductFromStore(product.code)) setMessage(`${product.name} retiré de Mes produits.`);
  }

  if (!ready) return <p className={styles.loading} role="status">Ouverture de votre liste…</p>;

  return <div className={styles.collection}>
    <div className={styles.toolbar}><p>{products.length} / {SAVED_PRODUCTS_LIMIT} produits</p><Link ref={findProductRef} href={`/explorer?ville=${city}`} prefetch={false}>Trouver un produit<Icon name="chevronRight" size={17} /></Link></div>
    {notice && <p className={styles.sessionNotice} role="note">{notice}</p>}
    {products.length ? <ul className={styles.list} ref={listRef}>{products.map((product) => <li className={styles.item} key={product.code}>
      <Link className={styles.productLink} href={productHref(product.code, city)} prefetch={false}>
        <div className={styles.thumbnail}><PublicProductImage src={product.imageUrl} name={product.name} /></div>
        <div className={styles.identity}>{product.brands && <span>{product.brands}</span>}<h2>{product.name}</h2><span className={styles.open}>Ouvrir la fiche<Icon name="chevronRight" size={15} /></span></div>
      </Link>
      <button type="button" className={styles.removeButton} data-saved-remove={product.code} onClick={() => remove(product)} aria-label={`Retirer ${product.name} de Mes produits`}><Icon name="close" size={17} /><span>Retirer</span></button>
    </li>)}</ul> : <section className={styles.empty} aria-labelledby="saved-empty-title"><h2 id="saved-empty-title">On garde un premier produit ?</h2><p>Choisissez un aliment, puis touchez « Garder » sur sa fiche.</p><QuickExplore city={city} /></section>}
    <p className={styles.listFeedback} role="status" aria-live="polite">{message}</p>
    <p className={styles.explanation}>La liste garde les produits, pas leurs prix. Ouvrez une fiche pour consulter ses relevés datés.</p>
  </div>;
}
