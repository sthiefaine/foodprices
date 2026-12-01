'use client';

import { useSyncExternalStore } from 'react';
import {
  SAVED_PRODUCTS_KEY,
  readSavedProducts,
  removeSavedProduct,
  toggleSavedProduct,
  writeSavedProducts,
  type SavedProduct,
} from './saved-products';

export const SAVED_PRODUCTS_CHANGE_EVENT = 'foodprices:saved-products:change';

interface SavedProductsSnapshot {
  ready: boolean;
  products: readonly SavedProduct[];
  persistence: 'local' | 'session';
  notice: string | null;
}

const initialSnapshot: SavedProductsSnapshot = { ready: false, products: [], persistence: 'local', notice: null };
const unreadableNotice = 'La liste enregistrée est illisible. Vos nouveaux choix remplaceront ce contenu.';
const localEventToken = {};
const listeners = new Set<() => void>();
let snapshot = initialSnapshot;
let sessionOnly = false;

function browserStorage(): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  try { return window.localStorage; } catch { return undefined; }
}

function notify() {
  for (const listener of listeners) listener();
}

function readBrowserSnapshot() {
  if (sessionOnly) return;
  const result = readSavedProducts(browserStorage());
  sessionOnly = !result.canPersist;
  snapshot = {
    ready: true,
    products: result.canPersist || !snapshot.ready ? result.products : snapshot.products,
    persistence: sessionOnly ? 'session' : 'local',
    notice: result.status === 'unsupported-version'
      ? 'Conservés pour cette session. Votre liste enregistrée utilise une version plus récente et reste intacte.'
      : sessionOnly ? 'Conservés pour cette session.'
      : result.discardedCount ? 'Certains éléments enregistrés ont été ignorés : doublons, données invalides ou limite de 20 produits.'
      : result.status === 'invalid' ? unreadableNotice : null,
  };
  notify();
}

function onStorage(event: StorageEvent) {
  const storage = browserStorage();
  if (!storage || event.storageArea !== storage || (event.key !== SAVED_PRODUCTS_KEY && event.key !== null)) return;
  readBrowserSnapshot();
}

function onLocalChange(event: Event) {
  if (event instanceof CustomEvent && event.detail === localEventToken) return;
  readBrowserSnapshot();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
    window.addEventListener(SAVED_PRODUCTS_CHANGE_EVENT, onLocalChange);
    readBrowserSnapshot();
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size && typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(SAVED_PRODUCTS_CHANGE_EVENT, onLocalChange);
    }
  };
}

function getSnapshot() { return snapshot; }
function getServerSnapshot() { return initialSnapshot; }

/** Storage is first read when React subscribes after mounting, never during SSR. */
export function useSavedProducts() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function commit(products: SavedProduct[]) {
  if (!sessionOnly) {
    const result = writeSavedProducts(browserStorage(), products);
    // A newer envelope is preserved; quota/security errors keep this tab usable.
    if (!result.ok) sessionOnly = true;
  }
  snapshot = {
    ready: true,
    products,
    persistence: sessionOnly ? 'session' : 'local',
    notice: sessionOnly ? snapshot.notice?.startsWith('Conservés pour cette session.') ? snapshot.notice : 'Conservés pour cette session.'
      : snapshot.notice === unreadableNotice ? 'Votre nouvelle liste a remplacé un contenu illisible.' : snapshot.notice,
  };
  notify();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SAVED_PRODUCTS_CHANGE_EVENT, { detail: localEventToken }));
  }
}

export function toggleSavedProductInStore(product: SavedProduct) {
  // Another tab may have written before its asynchronous storage event arrives.
  readBrowserSnapshot();
  const result = toggleSavedProduct(snapshot.products, product);
  if (result.changed) commit(result.products);
  return result.status;
}

export function removeSavedProductFromStore(code: string): boolean {
  readBrowserSnapshot();
  const products = removeSavedProduct(snapshot.products, code);
  if (products.length === snapshot.products.length) return false;
  commit(products);
  return true;
}
