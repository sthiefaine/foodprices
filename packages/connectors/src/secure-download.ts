import { lookup as dnsLookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { request as httpsRequest, type RequestOptions } from 'node:https';
import { createHash } from 'node:crypto';

export class DownloadPolicyError extends Error {
  readonly code = 'DOWNLOAD_POLICY_REJECTED';
  constructor(message: string) { super(message); this.name = 'DownloadPolicyError'; }
}
export interface ResolvedAddress { address: string; family: number }
export type HostResolver = (hostname: string) => Promise<ResolvedAddress[]>;
export interface DownloadPolicy {
  /** Exact hostnames only. No wildcard or suffix matching. */
  allowedHosts: readonly string[];
  maxBytes?: number;
  timeoutMs?: number;
  maxRedirects?: number;
  acceptedContentTypes?: readonly string[];
  /** Query keys safe to keep in provenance; all others are omitted there. */
  publicQueryParameters?: readonly string[];
}
export interface DownloadedResource {
  body: Buffer;
  sha256: string;
  sourceUrl: string;
  acquiredAt: string;
  contentType: string;
  etag: string | null;
}

function ipv4Number(address: string): number {
  return address.split('.').reduce((value, part) => value * 256 + Number(part), 0);
}
function ipv4InRange(address: string, prefix: string, bits: number): boolean {
  const block = 2 ** (32 - bits);
  return Math.floor(ipv4Number(address) / block) === Math.floor(ipv4Number(prefix) / block);
}
function ipv6Number(address: string): bigint | null {
  if (address.includes('%') || address.includes('.')) return null;
  const halves = address.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves[1] ? halves[1].split(':') : [];
  const parts = halves.length === 2 ? [...left, ...Array(8 - left.length - right.length).fill('0'), ...right] : left;
  if (parts.length !== 8 || parts.some((part) => !/^[0-9a-f]{1,4}$/i.test(part))) return null;
  return parts.reduce((value, part) => (value << 16n) + BigInt(`0x${part}`), 0n);
}

/** Restricts downloads to routable public addresses, including IPv6. */
export function isPublicAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const blocked: [string, number][] = [
      ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
      ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
      ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
      ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
    ];
    return !blocked.some(([prefix, bits]) => ipv4InRange(address, prefix, bits));
  }
  if (isIP(address) !== 6) return false;
  const value = ipv6Number(address);
  if (value === null) return false;
  // Global unicast only; mapped IPv4, localhost, ULA, link-local and NAT64 are excluded.
  if (value >> 125n !== 1n) return false;
  if (value >> 96n === 0x20010db8n) return false; // Documentation.
  if (value >> 112n === 0x2002n) return false; // 6to4 may embed private IPv4.
  if (value >> 105n === 0x20010000000000000000000000000000n >> 105n) return false; // IETF special-purpose /23.
  return true;
}

export function validateRemoteUrl(input: string | URL, policy: DownloadPolicy): URL {
  let url: URL;
  try { url = new URL(input); } catch { throw new DownloadPolicyError('URL distante invalide.'); }
  if (url.protocol !== 'https:' || (url.port !== '' && url.port !== '443')) throw new DownloadPolicyError('HTTPS sur le port 443 est obligatoire.');
  if (url.username || url.password || url.hash) throw new DownloadPolicyError('Authentifiants et fragments sont refusés dans les URL.');
  const host = url.hostname.toLowerCase();
  if (isIP(host.replace(/^\[|\]$/g, ''))) throw new DownloadPolicyError('Les adresses IP littérales sont refusées.');
  if (!policy.allowedHosts.some((allowed) => allowed.toLowerCase() === host)) throw new DownloadPolicyError('Le domaine distant n’est pas autorisé.');
  return url;
}

export async function resolvePublicHost(url: URL, resolver: HostResolver = async (hostname) => dnsLookup(hostname, { all: true, verbatim: true })): Promise<ResolvedAddress[]> {
  const addresses = await resolver(url.hostname);
  if (addresses.length === 0 || addresses.some((entry) => !isPublicAddress(entry.address) || ![4, 6].includes(entry.family))) {
    throw new DownloadPolicyError('La résolution DNS inclut une adresse non publique.');
  }
  return addresses;
}

interface HttpResult {
  status: number;
  headers: import('node:http').IncomingHttpHeaders;
  body: Buffer;
}
function requestPinned(url: URL, address: ResolvedAddress, maxBytes: number, timeoutMs: number): Promise<HttpResult> {
  return new Promise((resolve, reject) => {
    const options: RequestOptions = {
      method: 'GET', hostname: url.hostname, port: 443, path: `${url.pathname}${url.search}`,
      servername: url.hostname, agent: false,
      headers: { 'User-Agent': 'foodprices/0.1 (source qualification)', Accept: '*/*', 'Accept-Encoding': 'identity' },
      lookup: (_host, _options, callback) => callback(null, address.address, address.family),
    };
    const request = httpsRequest(options, (response) => {
      const status = response.statusCode ?? 0;
      if ([301, 302, 303, 307, 308].includes(status)) {
        response.resume(); resolve({ status, headers: response.headers, body: Buffer.alloc(0) }); return;
      }
      const encoding = response.headers['content-encoding'];
      if (encoding && encoding !== 'identity') { response.destroy(); reject(new DownloadPolicyError('Réponse compressée non autorisée.')); return; }
      const contentLength = Number(response.headers['content-length']);
      if (Number.isFinite(contentLength) && contentLength > maxBytes) { response.destroy(); reject(new DownloadPolicyError('Réponse distante trop volumineuse.')); return; }
      const chunks: Buffer[] = []; let length = 0;
      response.on('data', (chunk: Buffer) => {
        length += chunk.length;
        if (length > maxBytes) { response.destroy(new DownloadPolicyError('Limite de taille dépassée.')); return; }
        chunks.push(chunk);
      });
      response.once('error', reject);
      response.once('end', () => resolve({ status, headers: response.headers, body: Buffer.concat(chunks) }));
    });
    const timer = setTimeout(() => request.destroy(new DownloadPolicyError('Délai de téléchargement dépassé.')), timeoutMs);
    request.once('close', () => clearTimeout(timer));
    request.once('error', reject);
    request.end();
  });
}

/** Validates every redirect, rejects mixed/private DNS and pins the selected IP at connection time. */
export async function secureDownload(input: string | URL, policy: DownloadPolicy): Promise<DownloadedResource> {
  const maxBytes = policy.maxBytes ?? 5 * 1024 * 1024;
  const timeoutMs = policy.timeoutMs ?? 20_000;
  const maxRedirects = policy.maxRedirects ?? 3;
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 50 * 1024 * 1024) throw new DownloadPolicyError('Limite de taille invalide.');
  if (!Number.isFinite(timeoutMs) || timeoutMs < 1 || timeoutMs > 120_000) throw new DownloadPolicyError('Délai invalide.');
  if (!Number.isSafeInteger(maxRedirects) || maxRedirects < 0 || maxRedirects > 5) throw new DownloadPolicyError('Limite de redirections invalide.');
  const deadline = Date.now() + timeoutMs;
  let url = validateRemoteUrl(input, policy);
  for (let redirects = 0; redirects <= maxRedirects; redirects++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new DownloadPolicyError('Délai de téléchargement dépassé.');
    let dnsTimer: ReturnType<typeof setTimeout> | undefined;
    const addresses = await Promise.race([
      resolvePublicHost(url),
      new Promise<never>((_, reject) => { dnsTimer = setTimeout(() => reject(new DownloadPolicyError('Délai DNS dépassé.')), remaining); dnsTimer.unref(); }),
    ]).finally(() => { if (dnsTimer) clearTimeout(dnsTimer); });
    const result = await requestPinned(url, addresses[0]!, maxBytes, Math.max(1, deadline - Date.now()));
    if ([301, 302, 303, 307, 308].includes(result.status)) {
      if (!result.headers.location || redirects === maxRedirects) throw new DownloadPolicyError('Redirection refusée ou trop nombreuse.');
      url = validateRemoteUrl(new URL(result.headers.location, url), policy);
      continue;
    }
    if (result.status !== 200) throw new DownloadPolicyError(`Réponse HTTP ${result.status} ; source à examiner avant reprise.`);
    const contentType = String(result.headers['content-type'] ?? '').split(';')[0]!.trim().toLowerCase();
    if (policy.acceptedContentTypes?.length && !policy.acceptedContentTypes.includes(contentType)) throw new DownloadPolicyError('Type de contenu non autorisé.');
    const sourceUrl = new URL(url);
    for (const key of [...sourceUrl.searchParams.keys()]) if (!policy.publicQueryParameters?.includes(key)) sourceUrl.searchParams.delete(key);
    return { body: result.body, sha256: createHash('sha256').update(result.body).digest('hex'), sourceUrl: sourceUrl.toString(), acquiredAt: new Date().toISOString(), contentType, etag: typeof result.headers.etag === 'string' ? result.headers.etag : null };
  }
  throw new DownloadPolicyError('Redirection non résolue.');
}
