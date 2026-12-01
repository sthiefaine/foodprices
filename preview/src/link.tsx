import type { AnchorHTMLAttributes, ReactNode } from 'react';
type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string | { pathname?: string; query?: Record<string, string> }; children?: ReactNode; prefetch?: boolean; replace?: boolean; scroll?: boolean };
export default function PreviewLink({ href, prefetch: _prefetch, replace: _replace, scroll: _scroll, ...props }: Props) {
  const url=typeof href==='string'?href:`${href.pathname??'/'}?${new URLSearchParams(href.query??{}).toString()}`;
  return <a {...props} href={url.startsWith('/')?'#'+url:url} />;
}
