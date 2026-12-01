import { mkdir, lstat, chmod, chown } from 'node:fs/promises';
import { resolve, join } from 'node:path';

/** Deployment-only directory initialisation; never reads or rewrites evidence. */
export async function initialiseMediaDirectories(root) {
  const absoluteRoot = resolve(root);
  if (absoluteRoot !== '/data/foodprices/media') throw new Error('Le déploiement initialise uniquement le volume média attendu.');
  for (const name of ['', 'products', 'proofs', 'tmp']) {
    const directory = name ? join(absoluteRoot, name) : absoluteRoot;
    await mkdir(directory, { recursive: true });
    const stat = await lstat(directory);
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Répertoire média invalide.');
    await chown(directory, 1001, 1001);
    await chmod(directory, name === 'proofs' || name === 'tmp' ? 0o700 : 0o750);
  }
}
