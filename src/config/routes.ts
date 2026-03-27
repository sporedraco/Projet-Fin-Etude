/**
 * Correspondance URL ↔ vue pour la navigation latérale (AppLayout).
 * À garder aligné avec les `<Route path="...">` dans App.tsx (sinon l’onglet actif sera faux).
 */
import type { View } from '@/types'

export function pathToView(pathname: string): View {
  if (pathname === '/messages') return 'chat'
  if (pathname === '/profile' || (pathname.startsWith('/profile/') && pathname.length > '/profile/'.length)) return 'profile'
  if (pathname === '/admin') return 'admin'
  return 'feed'
}

export function viewToPath(view: View): string {
  if (view === 'chat') return '/messages'
  if (view === 'profile') return '/profile'
  if (view === 'admin') return '/admin'
  return '/feed'
}
