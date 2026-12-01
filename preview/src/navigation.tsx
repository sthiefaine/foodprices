import { createContext, useContext } from 'react';
export type PreviewNavigation = { pathname: string; search: string; push: (url: string) => void };
export const NavigationContext = createContext<PreviewNavigation>({ pathname: '/', search: '', push() {} });
export function usePathname() { return useContext(NavigationContext).pathname; }
export function useSearchParams() { return new URLSearchParams(useContext(NavigationContext).search); }
export function useRouter() { const nav = useContext(NavigationContext); return { push: nav.push, replace: nav.push, refresh() { window.dispatchEvent(new Event('hashchange')); }, back() { history.back(); }, forward() { history.forward(); }, prefetch() {} }; }
export function useParams() { const nav=useContext(NavigationContext); const pieces=nav.pathname.split('/').filter(Boolean); return { slug: pieces.at(-1), id: pieces.at(-1) }; }
export function notFound(): never { throw new Error('PREVIEW_NOT_FOUND'); }
export function redirect(url: string): never { window.location.hash=url; throw new Error('PREVIEW_REDIRECT'); }
