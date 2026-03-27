/**
 * Chemin de base pour les images uploadées.
 * Les images envoyées au backend sont servies depuis le dossier "upload".
 * En local, les images sont en base64 en mémoire ; avec un backend, l’API
 * renverra des URLs du type /upload/nom-fichier.jpg
 */
export const UPLOAD_PATH = '/upload'

/** Construit l’URL d’une image uploadée (quand le backend renvoie un nom de fichier). */
export function getApiBase(): string {
  return (import.meta.env.VITE_API_URL ?? '').replace(/\/api\/?$/, '')
}

/** URL complète pour afficher une image (path /upload/xxx ou URL absolue). */
export function getImageFullUrl(url: string | undefined): string {
  if (!url) return ''
  const raw = String(url).trim()
  if (!raw) return ''
  if (raw.startsWith('data:')) return raw
  if (/^https?:\/\//i.test(raw)) return raw.replace(/\/api\/upload\//i, '/upload/')
  const normalized = raw.startsWith('upload/') ? `/${raw}` : raw
  const prefixed = normalized.replace(/^\/?api\/upload\//i, '/upload/')
  const base = getApiBase()
  return base ? `${base}${prefixed.startsWith('/') ? '' : '/'}${prefixed}` : prefixed
}

export function uploadImageUrl(filename: string): string {
  const base = getApiBase()
  return base ? `${base}${UPLOAD_PATH}/${filename}` : `${UPLOAD_PATH}/${filename}`
}
