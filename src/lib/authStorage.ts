/**
 * Persistance de session : sessionStorage (pas localStorage).
 * Fermer l’onglet ou le navigateur = fin de session = déconnexion automatique.
 */
export const AUTH_USER_KEY = 'socialapp_user'
export const AUTH_TOKEN_KEY = 'socialapp_token'
export const BG_PREF_KEY = 'socialapp_background_preference'

function getStore(): Storage {
  if (typeof sessionStorage === 'undefined') return localStorage
  return sessionStorage
}

export const authSession = getStore()

/** Supprime l’ancienne persistance localStorage (évite de rester connecté après changement de stratégie). */
export function clearLegacyAuthFromLocalStorage() {
  try {
    localStorage.removeItem(AUTH_USER_KEY)
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(BG_PREF_KEY)
  } catch {
    /* ignore */
  }
}
