import { createHash } from 'node:crypto';

export function localCollectionDate(at: Date): string {
  if (Number.isNaN(at.getTime())) throw new Error('Date de collecte invalide.');
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function collectionRunKey(connectorId: string, contextId: string, at: Date, calendarVersion = 'daily-v1'): string {
  if (!connectorId || !contextId) throw new Error('Connecteur et contexte requis.');
  return JSON.stringify([connectorId, contextId, localCollectionDate(at), calendarVersion]);
}
export function classifyRetailSlot(scheduledAt: Date, now: Date): 'current' | 'missed' {
  if (scheduledAt.getTime() > now.getTime()) throw new Error('Un créneau futur ne peut pas être exécuté.');
  return localCollectionDate(scheduledAt) === localCollectionDate(now) ? 'current' : 'missed';
}
/** Stable UUID for queue delivery; domain uniqueness still enforces run/offer idempotence. */
export function jobIdForDedupeKey(key: string): string {
  if (!key) throw new Error('Clé de déduplication obligatoire.');
  const bytes = createHash('sha256').update(key).digest().subarray(0, 16);
  bytes[6] = (bytes[6]! & 0x0f) | 0x80;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
