/**
 * Journal circulaire des requêtes HTTP (mémoire uniquement, redémarrage = vide).
 * Réservé à l’affichage admin — ne pas y stocker de secrets ni de corps de requête.
 */

const DEFAULT_MAX = 400

let maxEntries = DEFAULT_MAX
/** @type {Array<{ ts: string, method: string, path: string, status: number, ms: number, ip: string | null, ua: string | null }>} */
const buffer = []

/**
 * @param {{ ts?: string, method: string, path: string, status: number, ms: number, ip?: string | null, ua?: string | null }} entry
 */
export function pushHttpLog(entry) {
  const row = {
    ts: entry.ts ?? new Date().toISOString(),
    method: entry.method,
    path: entry.path,
    status: entry.status,
    ms: entry.ms,
    ip: entry.ip ?? null,
    ua: entry.ua ?? null,
  }
  buffer.push(row)
  while (buffer.length > maxEntries) buffer.shift()
}

/**
 * @param {number} [limit]
 */
export function getHttpLogs(limit = 150) {
  const n = Math.min(Math.max(1, limit), maxEntries)
  return buffer.slice(-n).reverse()
}

export function getHttpLogStats() {
  return { maxEntries, current: buffer.length }
}

export function setHttpLogMaxEntries(n) {
  if (Number.isFinite(n) && n >= 50 && n <= 2000) {
    maxEntries = Math.floor(n)
    while (buffer.length > maxEntries) buffer.shift()
  }
}
