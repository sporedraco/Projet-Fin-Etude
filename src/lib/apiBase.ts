/**
 * Base URL pour les routes Express `/api/*`.
 * Si VITE_API_URL est `http://localhost:8001` sans `/api`, les appels vers
 * `${base}/login/resend` deviennent `/login/resend` → 404. On ajoute donc `/api`.
 */
export function normalizeApiBaseUrl(raw: string | undefined): string {
  const s = (raw ?? '/api').trim()
  let base = s.replace(/\/+$/, '')
  if (!base) base = '/api'
  if (/^https?:\/\//i.test(base) && !/\/api$/i.test(base)) {
    base = `${base}/api`
  }
  return base.replace(/\/+$/, '')
}

export function getNormalizedApiBaseUrl(): string {
  return normalizeApiBaseUrl(import.meta.env.VITE_API_URL)
}
