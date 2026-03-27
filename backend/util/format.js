/**
 * Utilitaires de formatage (dates, etc.).
 */
export function formatTimestamp(created_at) {
  if (!created_at) return ''
  const d = new Date(created_at)
  const diff = (Date.now() - d.getTime()) / 3600000
  if (diff < 1) return `Il y a ${Math.round(diff * 60)} min`
  if (diff < 24) return `Il y a ${Math.round(diff)} h`
  return `Il y a ${Math.round(diff / 24)} j`
}
