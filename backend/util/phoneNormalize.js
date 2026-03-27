/**
 * Normalise un numéro pour stockage / recherche (chiffres uniquement, format international simplifié).
 * Ex. France : 06 12 34 56 78 → 33612345678 ; +33 6 12 34 56 78 → 33612345678
 * @param {string} input
 * @returns {string | null} null si invalide
 */
export function normalizePhone(input) {
  const raw = String(input ?? '').trim()
  if (!raw) return null
  let d = raw.replace(/\D/g, '')
  if (d.length === 0) return null
  // France : 10 chiffres commençant par 0 (mobile / fixe)
  if (d.length === 10 && d.startsWith('0')) {
    d = `33${d.slice(1)}`
  }
  // Déjà 33xxxxxxxxx
  if (d.length < 9 || d.length > 15) return null
  return d
}
