/**
 * Construit l'URL WebSocket à partir de l'URL de l'API (ex. http://localhost:8001/api → ws://localhost:8001/ws).
 */
export function getWebSocketUrl(apiUrl: string, path = '/ws'): string {
  if (!apiUrl || !apiUrl.startsWith('http')) return ''
  const url = apiUrl.replace(/\/api\/?$/, '').trim()
  const base = url.replace(/^http/, 'ws')
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}
