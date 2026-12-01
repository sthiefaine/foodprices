import { describe, expect, it } from 'vitest';
import { canImportCommodity, commoditySourceRegistry } from './commodities';
import { getRetailerAdapter } from './retailers';
import { isPublicAddress, resolvePublicHost, validateRemoteUrl } from './secure-download';
import type { SalesContext } from './contracts';

describe('politique réseau des collecteurs', () => {
  const policy = { allowedHosts: ['example.org'] };
  it.each([
    'http://example.org/', 'https://example.org:444/', 'https://user:pass@example.org/',
    'https://example.org/#secret', 'https://example.org.attacker.test/', 'https://127.0.0.1/', 'file:///etc/passwd',
  ])('refuse %s', (url) => expect(() => validateRemoteUrl(url, policy)).toThrow());
  it('autorise seulement le domaine exact en HTTPS', () => {
    expect(validateRemoteUrl('https://example.org/path?id=42', policy).hostname).toBe('example.org');
    expect(() => validateRemoteUrl('https://sub.example.org/', policy)).toThrow();
  });
  it.each([
    '127.0.0.1', '10.1.2.3', '172.31.255.255', '192.168.2.3', '169.254.169.254', '100.64.0.1',
    '0.0.0.0', '224.0.0.1', '198.18.0.1', '203.0.113.1', '::1', 'fc00::1', 'fe80::1',
    '::ffff:127.0.0.1', '::ffff:7f00:1', '2001:db8::1', '2002:7f00:1::', 'not-an-ip',
  ])('bloque l’adresse réservée %s', (address) => expect(isPublicAddress(address)).toBe(false));
  it.each(['1.1.1.1', '8.8.8.8', '2606:4700:4700::1111', '2001:4860:4860::8888'])('reconnaît une adresse publique %s', (address) => expect(isPublicAddress(address)).toBe(true));
  it('refuse un DNS mêlant adresse publique et réseau interne', async () => {
    await expect(resolvePublicHost(new URL('https://example.org/'), async () => [{ address: '1.1.1.1', family: 4 }, { address: '10.0.0.1', family: 4 }])).rejects.toThrow('non publique');
  });
  it('refuse le DNS vide sans lancer de requête', async () => {
    await expect(resolvePublicHost(new URL('https://example.org/'), async () => [])).rejects.toThrow();
  });
});

describe('qualification explicite', () => {
  const context: SalesContext = { id: 'lattes:primary', storeId: 'lattes', retailerId: 'carrefour', channel: 'drive', sourceUrl: 'https://www.carrefour.fr/magasin/lattes/drive' };
  it('refuse la découverte marchand non qualifiée', async () => {
    await expect(getRetailerAdapter('carrefour').discover(context, { text: 'avoine' })).rejects.toMatchObject({ code: 'SOURCE_NOT_QUALIFIED' });
  });
  it('ne transforme pas le refus de collecte en rupture ou prix', async () => {
    const results = [];
    for await (const result of getRetailerAdapter('carrefour').collect(context, [{ offerId: 'offer-1', sourceProductId: 'source-1', packVersionId: 'pack-1', sourceUrl: 'https://www.carrefour.fr/' }])) results.push(result);
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ technicalStatus: 'access-denied', availability: 'unknown' });
    expect(results[0]?.observation).toBeUndefined();
  });
  it('suspend une confusion entre enseignes', async () => {
    expect((await getRetailerAdapter('leclerc').qualify(context)).status).toBe('suspended');
  });
  it('n’active aucune série depuis un lien de documentation', () => {
    expect(commoditySourceRegistry.length).toBeGreaterThan(8);
    expect(commoditySourceRegistry.every((source) => !canImportCommodity(source) && source.dataEndpoint === null)).toBe(true);
    expect(commoditySourceRegistry.find((source) => source.id === 'lait-cru-france')?.frequency).toBe('monthly');
    expect(commoditySourceRegistry.find((source) => source.id === 'avoine-alimentaire')?.frequency).toBe('to-qualify');
  });
});
