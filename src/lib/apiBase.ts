/**
 * Base URL pour les routes Express `/api/*`.
 * Si VITE_API_URL est `http://localhost:8001` sans `/api`, les appels vers
 * `${base}/login/resend` deviennent `/login/resend` → 404. On ajoute donc `/api`.
 */
export function normalizeApiBaseUrl(raw: string | undefined): string {
  const trimmedInput = (raw ?? '/api').trim()
  let baseUrl = trimmedInput.replace(/\/+$/, '')
  if (!baseUrl) baseUrl = '/api'
  if (/^https?:\/\//i.test(baseUrl) && !/\/api$/i.test(baseUrl)) {
    baseUrl = `${baseUrl}/api`
  }
  return baseUrl.replace(/\/+$/, '')
}

export function getNormalizedApiBaseUrl(): string {
  return normalizeApiBaseUrl(import.meta.env.VITE_API_URL)
}
