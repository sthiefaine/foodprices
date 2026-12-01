'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui';
import styles from './explorer.module.css';

function safeImage(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'images.openfoodfacts.org' && !url.username && !url.password && !url.port ? url.href : null;
  } catch { return null; }
}

export function PublicProductImage({ src, name, large = false }: { src: string | null; name: string; large?: boolean }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const url = safeImage(src);
  const available = !!url && failedSource !== url;
  return <div className={`${styles.productImage} ${large ? styles.largeImage : ''} ${!available ? styles.imageMissing : ''}`}>
    {available
      ? <img src={url} alt={name} width={large ? 360 : 220} height={large ? 360 : 220} loading="lazy" decoding="async" onError={() => setFailedSource(url)} />
      : <div className={styles.imagePlaceholder} role="img" aria-label={`Photo indisponible pour ${name}`}><Icon name="package" size={23} /><span>Sans photo</span></div>}
  </div>;
}
